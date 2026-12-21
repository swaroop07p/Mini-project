import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import api, { analysisApi, feedbackApi, getErrorMessage, questionBankApi, reportsApi } from '../services/api';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';

const BLOOM_ORDER = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
const BLOOM_COLORS = ['#64748b', '#0ea5e9', '#10b981', '#f59e0b', '#f97316', '#8b5cf6'];

export default function PdfPaperPage() {
  const [file, setFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const [extraction, setExtraction] = useState(null);
  const [editableQuestions, setEditableQuestions] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);

  // Interactive per-row editing, re-prediction, correction & bank saving
  const [editingRowIdx, setEditingRowIdx] = useState(null);
  const [editDraft, setEditDraft] = useState({ question_text: '', marks: '' });
  const [repredictingIdx, setRepredictingIdx] = useState(null);
  const [correctionDrafts, setCorrectionDrafts] = useState({});
  const [correctedRows, setCorrectedRows] = useState({});
  const [savedBankRows, setSavedBankRows] = useState({});
  const [savingAllBank, setSavingAllBank] = useState(false);
  const [rowSearch, setRowSearch] = useState('');
  const [rowFilter, setRowFilter] = useState('all'); // all | attention | corrected
  const [toastMsg, setToastMsg] = useState('');
  const [taxonomy, setTaxonomy] = useState({});

  useEffect(() => {
    api.get('/public/capabilities')
      .then((res) => setTaxonomy(res.data?.engineering_taxonomy || {}))
      .catch(() => {});
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  // Recompute live Bloom counts & percentages from current results (reflects inline edits & corrections)
  const liveStats = useMemo(() => {
    if (!analysisResult?.results) return null;
    const counts = Object.fromEntries(BLOOM_ORDER.map((b) => [b, 0]));
    let totalMarks = 0;
    for (const r of analysisResult.results) {
      const name = r.prediction?.predicted_bloom_name;
      if (counts[name] !== undefined) counts[name] += 1;
      if (r.marks != null && !Number.isNaN(Number(r.marks))) totalMarks += Number(r.marks);
    }
    const total = analysisResult.results.length || 1;
    const pct = Object.fromEntries(BLOOM_ORDER.map((b) => [b, (counts[b] / total) * 100]));
    const lotPct = pct.Remember + pct.Understand + pct.Apply;
    const hotPct = pct.Analyze + pct.Evaluate + pct.Create;
    return { counts, pct, total: analysisResult.results.length, totalMarks, lotPct, hotPct };
  }, [analysisResult]);

  const filteredResults = useMemo(() => {
    if (!analysisResult?.results) return [];
    return analysisResult.results.filter((r) => {
      if (rowFilter === 'attention' && r.prediction?.status === 'available') return false;
      if (rowFilter === 'corrected' && !correctedRows[r.row_index]) return false;
      if (rowSearch.trim()) {
        const q = rowSearch.toLowerCase();
        const text = (r.question_text || '').toLowerCase();
        const subj = (r.prediction?.engineering_analysis?.subject || '').toLowerCase();
        if (!text.includes(q) && !subj.includes(q)) return false;
      }
      return true;
    });
  }, [analysisResult, rowFilter, rowSearch, correctedRows]);

  const handleStartRowEdit = (r) => {
    setEditingRowIdx(r.row_index);
    setEditDraft({
      question_text: r.question_text,
      marks: r.marks ?? '',
    });
  };

  const handleRepredictRow = async (rowIndex) => {
    const text = editDraft.question_text.trim();
    if (text.length < 5) {
      setError('Question text must be at least 5 characters.');
      return;
    }
    setRepredictingIdx(rowIndex);
    setError('');
    try {
      const pred = await analysisApi.analyzeSingle({ question_text: text });
      const parsedMarks = editDraft.marks !== '' && !Number.isNaN(Number(editDraft.marks))
        ? Number(editDraft.marks)
        : null;
      setAnalysisResult((prev) => ({
        ...prev,
        results: prev.results.map((r) =>
          r.row_index === rowIndex
            ? { ...r, question_text: text, marks: parsedMarks, prediction: pred }
            : r
        ),
      }));
      setEditingRowIdx(null);
      showToast(`Q${rowIndex} re-predicted as L${pred.predicted_bloom_level} (${pred.predicted_bloom_name}).`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRepredictingIdx(null);
    }
  };

  const handleSubmitCorrection = async (r) => {
    const origLvl = r.prediction.predicted_bloom_level;
    const origBranch = r.prediction.engineering_analysis?.branch || 'NON_ENGINEERING';
    const origSubject = r.prediction.engineering_analysis?.subject || 'General / Non-Engineering';

    const draft = correctionDrafts[r.row_index] || {};
    const newLvl = Number(draft.bloom_level ?? origLvl);
    const newBranch = draft.branch ?? origBranch;
    const newSubject = draft.subject ?? origSubject;

    if (newLvl === origLvl && newBranch === origBranch && newSubject === origSubject) {
      showToast(`Change Bloom, Branch, or Subject for Q${r.row_index} before saving.`);
      return;
    }
    try {
      await feedbackApi.submit({
        analysis_id: r.prediction.analysis_id || null,
        question_text: r.question_text,
        original_bloom_level: origLvl,
        corrected_bloom_level: newLvl,
        corrected_branch: newBranch,
        corrected_subject: newSubject,
        reason: `Corrected from PDF Analyzer (${analysisResult.filename})`,
      });
      const newName = BLOOM_ORDER[newLvl - 1];
      setAnalysisResult((prev) => ({
        ...prev,
        results: prev.results.map((item) =>
          item.row_index === r.row_index
            ? {
                ...item,
                prediction: {
                  ...item.prediction,
                  predicted_bloom_level: newLvl,
                  predicted_bloom_name: newName,
                  status: 'available',
                  engineering_analysis: {
                    ...(item.prediction.engineering_analysis || {}),
                    branch: newBranch,
                    subject: newSubject,
                    is_engineering: newBranch !== 'NON_ENGINEERING',
                  },
                },
              }
            : item
        ),
      }));
      setCorrectedRows((prev) => ({ ...prev, [r.row_index]: true }));
      showToast(`Saved Q${r.row_index} correction (${newName} · ${newBranch} / ${newSubject}) for training!`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveToBank = async (r) => {
    try {
      await questionBankApi.create({
        question_text: r.question_text,
        branch: r.prediction.engineering_analysis?.branch || 'CSE',
        subject: r.prediction.engineering_analysis?.subject || 'General',
        topic: r.prediction.engineering_analysis?.topic || 'General',
        bloom_level: r.prediction.predicted_bloom_level,
        marks: r.marks ?? 10,
        source: 'uploaded',
      });
      setSavedBankRows((prev) => ({ ...prev, [r.row_index]: true }));
      showToast(`Q${r.row_index} saved to Question Bank.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveAllToBank = async () => {
    if (!analysisResult?.results?.length) return;
    setSavingAllBank(true);
    let saved = 0;
    try {
      for (const r of analysisResult.results) {
        if (savedBankRows[r.row_index]) continue;
        await questionBankApi.create({
          question_text: r.question_text,
          branch: r.prediction.engineering_analysis?.branch || 'CSE',
          subject: r.prediction.engineering_analysis?.subject || 'General',
          topic: r.prediction.engineering_analysis?.topic || 'General',
          bloom_level: r.prediction.predicted_bloom_level,
          marks: r.marks ?? 10,
          source: 'uploaded',
        });
        saved += 1;
        setSavedBankRows((prev) => ({ ...prev, [r.row_index]: true }));
      }
      showToast(`Saved ${saved} questions to Question Bank.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingAllBank(false);
    }
  };

  const handleQuickAnalyzePdf = async (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid .pdf file.');
      return;
    }
    setFile(selectedFile);
    setError('');
    setExtraction(null);
    setAnalysisResult(null);
    setAnalyzing(true);
    try {
      const res = await analysisApi.uploadPdfDirect(selectedFile);
      setAnalysisResult(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExtractPdf = async (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid .pdf file.');
      return;
    }
    setFile(selectedFile);
    setError('');
    setAnalysisResult(null);
    setExtraction(null);
    setExtracting(true);

    try {
      const res = await analysisApi.extractPdfForReview(selectedFile);
      setExtraction(res);
      setEditableQuestions(
        (res.questions || []).map((q, idx) => ({
          id: idx + 1,
          question_text: q.question_text,
          marks: q.marks ?? '',
        }))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExtracting(false);
    }
  };

  const updateQuestion = (idx, field, value) => {
    setEditableQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q))
    );
  };

  const removeQuestion = (idx) => {
    setEditableQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const addBlankQuestion = () => {
    setEditableQuestions((prev) => [
      ...prev,
      { id: Date.now(), question_text: '', marks: '' },
    ]);
  };

  const handleConfirmAndAnalyze = async () => {
    const valid = editableQuestions
      .map((q) => ({
        question_text: q.question_text.trim(),
        marks: q.marks !== '' && !Number.isNaN(Number(q.marks)) ? Number(q.marks) : null,
      }))
      .filter((q) => q.question_text.length >= 2);

    if (valid.length === 0) {
      setError('Ensure at least one valid question is present before analyzing.');
      return;
    }

    setError('');
    setAnalyzing(true);
    try {
      const res = await analysisApi.analyzeBatchQuestions({
        filename: extraction?.filename || file?.name || 'Exam_Paper.pdf',
        questions: valid,
      });
      setAnalysisResult(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          PDF Question-Paper Analyzer
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Two-step verified workflow: extract &amp; segment numbered questions + marks from digital PDFs, review or fix errors, then classify.
        </p>
      </div>

      {/* Step 1: Upload PDF */}
      <div className="surface-card p-6 space-y-4">
        <label
          htmlFor="pdf-upload"
          className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-brand-500 hover:bg-brand-50/30 dark:hover:bg-brand-950/20 transition-colors text-center"
        >
          <Upload className="w-8 h-8 text-brand-600 dark:text-brand-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {file ? file.name : 'Click to upload an engineering exam paper (.pdf)'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Extracts digital text, segments Q1/Q2/1(a) patterns, and detects bracketed marks like [10M] or (5 marks)
          </span>
          <input
            id="pdf-upload"
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(e) => handleExtractPdf(e.target.files?.[0])}
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Uploading above extracts questions for review first, or run one-step direct analysis:
          </span>
          <label className="btn-primary text-xs cursor-pointer">
            <Sparkles className="w-4 h-4" />
            {analyzing ? 'Analyzing PDF...' : 'One-Step Quick Analyze PDF'}
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleQuickAnalyzePdf(e.target.files?.[0])}
            />
          </label>
        </div>

        {extracting && (
          <div className="text-xs font-medium text-brand-600 dark:text-brand-400 flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
            Extracting selectable text and segmenting questions...
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 2: Review Extracted Questions */}
      {extraction && !analysisResult && (
        <div className="surface-card p-6 space-y-4 animate-fadeIn">
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Extraction Review Required:</strong> {extraction.extraction_notice}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-600" />
              Segmented Questions ({editableQuestions.length})
            </h2>
            <button type="button" onClick={addBlankQuestion} className="btn-secondary text-xs py-1.5 min-h-[34px]">
              <Plus className="w-3.5 h-3.5" />
              Add Question Manually
            </button>
          </div>

          <div className="space-y-3">
            {editableQuestions.map((q, idx) => (
              <div key={q.id} className="surface-muted p-3.5 flex flex-col sm:flex-row gap-3 items-start">
                <span className="font-mono text-xs font-bold text-slate-400 pt-2">
                  Q{idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={q.question_text}
                  onChange={(e) => updateQuestion(idx, 'question_text', e.target.value)}
                  className="input-field flex-1 text-xs"
                />
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="Marks"
                    value={q.marks}
                    onChange={(e) => updateQuestion(idx, 'marks', e.target.value)}
                    className="input-field w-24 text-xs"
                    aria-label={`Marks for question ${idx + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    className="p-2.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label={`Remove question ${idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleConfirmAndAnalyze}
              disabled={analyzing || editableQuestions.length === 0}
              className="btn-primary px-6"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Classifying Paper...' : 'Confirm & Analyze Paper'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Paper Classification Results */}
      {analysisResult && (
        <div className="space-y-6 animate-fadeIn">
          <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Paper Analysis Complete — {analysisResult.filename}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {analysisResult.valid_questions} questions classified
                  {analysisResult.total_marks != null ? ` · Total verified marks: ${analysisResult.total_marks}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (editableQuestions.length === 0 && analysisResult?.results?.length > 0) {
                    setEditableQuestions(
                      analysisResult.results.map((r, idx) => ({
                        id: idx + 1,
                        question_text: r.question_text,
                        marks: r.marks ?? '',
                      }))
                    );
                    setExtraction({
                      filename: analysisResult.filename,
                      total_extracted: analysisResult.results.length,
                      extraction_notice: 'Loaded from quick analysis for editing.',
                    });
                  }
                  setAnalysisResult(null);
                }}
                className="btn-secondary text-xs"
              >
                Re-edit Extracted Questions
              </button>
              <button
                type="button"
                onClick={handleSaveAllToBank}
                disabled={savingAllBank}
                className="btn-secondary text-xs"
              >
                <BookmarkPlus className="w-4 h-4" />
                {savingAllBank ? 'Saving...' : 'Save All to Bank'}
              </button>
              <button
                type="button"
                onClick={() => reportsApi.downloadCsv(analysisResult.job_id, `paper_${analysisResult.job_id.slice(0, 8)}.csv`)}
                className="btn-secondary text-xs"
              >
                <Download className="w-4 h-4" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => reportsApi.downloadPdf(analysisResult.job_id, `paper_${analysisResult.job_id.slice(0, 8)}.pdf`)}
                className="btn-primary text-xs"
              >
                <Download className="w-4 h-4" />
                PDF Report
              </button>
            </div>
          </div>

          {toastMsg && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* 6-Category Bloom's Taxonomy Percentage Breakdown */}
          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bloom&apos;s Taxonomy Percentage Breakdown (All 6 Categories)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold">
                  Lower-Order (L1–L3): {(liveStats?.lotPct ?? 0).toFixed(1)}%
                </span>
                <span className="px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 font-semibold">
                  Higher-Order (L4–L6): {(liveStats?.hotPct ?? 0).toFixed(1)}%
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {liveStats?.total ?? analysisResult.valid_questions} Qs · {liveStats?.totalMarks ?? 0} Marks
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {BLOOM_ORDER.map((cat, idx) => {
                const pct = Number(liveStats?.pct?.[cat] ?? 0);
                const cnt = Number(liveStats?.counts?.[cat] ?? 0);
                return (
                  <div
                    key={cat}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span>{cat}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: BLOOM_COLORS[idx] }}
                      />
                    </div>
                    <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {pct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cnt} {cnt === 1 ? 'question' : 'questions'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={BLOOM_ORDER.map((cat, idx) => ({
                    name: cat,
                    percentage: Number((liveStats?.pct?.[cat] ?? 0).toFixed(1)),
                    count: Number(liveStats?.counts?.[cat] ?? 0),
                    color: BLOOM_COLORS[idx],
                  }))}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val, _name, props) => [`${val}% (${props.payload.count} Qs)`, 'Share']} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {BLOOM_ORDER.map((cat, idx) => (
                      <Cell key={cat} fill={BLOOM_COLORS[idx]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="surface-card p-5 space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rowSearch}
                  onChange={(e) => setRowSearch(e.target.value)}
                  placeholder="Filter questions or subjects..."
                  className="input-field pl-9 py-1.5 text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `All (${analysisResult.results.length})` },
                  { id: 'attention', label: 'Needs Review' },
                  { id: 'corrected', label: `Corrected (${Object.keys(correctedRows).length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRowFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      rowFilter === tab.id
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Q#</th>
                  <th className="py-2.5 px-3">Question</th>
                  <th className="py-2.5 px-3">Bloom &amp; Correct</th>
                  <th className="py-2.5 px-3">Subject / Branch</th>
                  <th className="py-2.5 px-3">Marks</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {filteredResults.map((r) => {
                  const isEditing = editingRowIdx === r.row_index;
                  const currentLvl = r.prediction.predicted_bloom_level;
                  const currentBranch = r.prediction.engineering_analysis?.branch || 'NON_ENGINEERING';
                  const currentSubject = r.prediction.engineering_analysis?.subject || 'General / Non-Engineering';
                  const draftObj = correctionDrafts[r.row_index] || {};
                  const draftLvl = draftObj.bloom_level ?? currentLvl;
                  const draftBranch = draftObj.branch ?? currentBranch;
                  const branchSubjects = Object.keys(taxonomy[draftBranch]?.subjects || {});
                  const subjectOptions = branchSubjects.length > 0 ? branchSubjects : [currentSubject];
                  const draftSubject = draftObj.subject ?? (subjectOptions.includes(currentSubject) ? currentSubject : subjectOptions[0]);
                  const isCorrected = !!correctedRows[r.row_index];
                  const isSaved = !!savedBankRows[r.row_index];

                  return (
                    <tr key={r.row_index} className="align-top">
                      <td className="py-3 px-3 font-mono text-slate-400">{r.row_index}</td>
                      <td className="py-3 px-3 text-slate-800 dark:text-slate-200 max-w-md">
                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={editDraft.question_text}
                              onChange={(e) => setEditDraft((d) => ({ ...d, question_text: e.target.value }))}
                              className="input-field text-xs"
                            />
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                value={editDraft.marks}
                                onChange={(e) => setEditDraft((d) => ({ ...d, marks: e.target.value }))}
                                placeholder="Marks"
                                className="input-field text-xs w-24 py-1"
                              />
                              <button
                                type="button"
                                onClick={() => handleRepredictRow(r.row_index)}
                                disabled={repredictingIdx === r.row_index}
                                className="btn-primary text-xs py-1 px-2.5"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${repredictingIdx === r.row_index ? 'animate-spin' : ''}`} />
                                {repredictingIdx === r.row_index ? 'Predicting...' : 'Re-Predict'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRowIdx(null)}
                                className="btn-secondary text-xs py-1 px-2"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <p>{r.question_text}</p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <StatusBadge status={r.prediction.status} />
                              {isCorrected && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                  Corrected &amp; Saved for Training
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 space-y-1.5">
                        <BloomBadge level={r.prediction.predicted_bloom_level} name={r.prediction.predicted_bloom_name} size="sm" />
                        <div className="flex items-center gap-1">
                          <select
                            value={draftLvl}
                            onChange={(e) =>
                              setCorrectionDrafts((prev) => ({
                                ...prev,
                                [r.row_index]: { ...(prev[r.row_index] || {}), bloom_level: Number(e.target.value) },
                              }))
                            }
                            className="input-field py-1 px-1.5 text-[11px] w-28"
                            aria-label={`Correct Bloom level for question ${r.row_index}`}
                          >
                            {BLOOM_ORDER.map((bName, i) => (
                              <option key={bName} value={i + 1}>
                                L{i + 1} {bName}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleSubmitCorrection(r)}
                            title="Submit Bloom / Branch / Subject correction for training"
                            className="p-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950 dark:text-brand-300"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3 space-y-1.5">
                        <select
                          value={draftBranch}
                          onChange={(e) => {
                            const nextB = e.target.value;
                            const nextSubjs = Object.keys(taxonomy[nextB]?.subjects || {});
                            setCorrectionDrafts((prev) => ({
                              ...prev,
                              [r.row_index]: {
                                ...(prev[r.row_index] || {}),
                                branch: nextB,
                                subject: nextSubjs[0] || 'General / Non-Engineering',
                              },
                            }));
                          }}
                          className="input-field py-1 px-1.5 text-[11px] w-32 font-semibold"
                          aria-label={`Correct Branch for question ${r.row_index}`}
                        >
                          {Object.keys(taxonomy).map((bCode) => (
                            <option key={bCode} value={bCode}>{bCode}</option>
                          ))}
                          <option value="NON_ENGINEERING">NON_ENGINEERING</option>
                        </select>
                        <select
                          value={draftSubject}
                          onChange={(e) =>
                            setCorrectionDrafts((prev) => ({
                              ...prev,
                              [r.row_index]: { ...(prev[r.row_index] || {}), subject: e.target.value },
                            }))
                          }
                          className="input-field py-1 px-1.5 text-[11px] w-44"
                          aria-label={`Correct Subject for question ${r.row_index}`}
                        >
                          {subjectOptions.map((subj) => (
                            <option key={subj} value={subj}>{subj}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">{r.marks ?? '—'}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStartRowEdit(r)}
                            title="Edit text & Re-Predict"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveToBank(r)}
                            disabled={isSaved}
                            title={isSaved ? 'Saved to Question Bank' : 'Save to Question Bank'}
                            className={`p-1.5 rounded-lg ${
                              isSaved
                                ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950'
                                : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {isSaved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
