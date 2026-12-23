import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analysisApi, getErrorMessage, reportsApi } from '../services/api';
import { useWorkspaceState } from '../contexts/WorkspaceStateContext';
import { parseCsvPreview } from '../utils/csvParser';
import { BLOOM_LEVELS } from '../utils/bloom';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';
import { ChartTooltip, useChartTheme } from '../components/ChartUI';
import AuroraButton from '../components/AuroraButton';

export default function PaperBatchPage() {
  const chart = useChartTheme();
  const { batchPaperState, setBatchPaperState, resetBatchPaperState } = useWorkspaceState();
  const {
    fileName,
    fileType,
    parsedCsv,
    qCol,
    marksCol,
    subjectCol,
    branchCol,
    pdfExtraction,
    editableQuestions,
    analysisResult,
    filterBloom,
    searchTerm,
  } = batchPaperState;

  const [isDragging, setIsDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const dragCounter = useRef(0);
  const fileInputRef = useRef(null);

  const patchState = (updates) => {
    setBatchPaperState((prev) => ({ ...prev, ...updates }));
  };

  const handleClearWorkspace = () => {
    resetBatchPaperState();
    setError('');
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleIncomingFile = async (selectedFile) => {
    if (!selectedFile) return;
    const lowerName = selectedFile.name.toLowerCase();
    const isCsv = lowerName.endsWith('.csv') || selectedFile.type === 'text/csv';
    const isPdf = lowerName.endsWith('.pdf') || selectedFile.type === 'application/pdf';

    if (!isCsv && !isPdf) {
      setError('Unsupported file format. Please drop or select a .csv or .pdf file.');
      return;
    }

    setError('');

    if (isCsv) {
      try {
        const text = await selectedFile.text();
        const csvData = parseCsvPreview(text, 25);
        if (csvData.headers.length === 0) {
          setError('The uploaded CSV file appears empty.');
          return;
        }
        const findHeader = (candidates) =>
          csvData.headers.find((h) => candidates.includes(h.toLowerCase().trim())) || '';

        patchState({
          fileName: selectedFile.name,
          fileType: 'csv',
          parsedCsv: csvData,
          qCol:
            findHeader(['question_text', 'question', 'questions', 'q_text', 'prompt']) ||
            csvData.headers[0],
          marksCol: findHeader(['marks', 'mark', 'score', 'weightage']),
          subjectCol: findHeader(['subject', 'course', 'course_name']),
          branchCol: findHeader(['branch', 'dept', 'department']),
          pdfExtraction: null,
          editableQuestions: [],
          analysisResult: null,
          filterBloom: 'ALL',
          searchTerm: '',
        });
      } catch {
        setError('Unable to read the selected CSV file.');
      }
      return;
    }

    // PDF Workflow: Extract questions for review
    setExtracting(true);
    patchState({
      fileName: selectedFile.name,
      fileType: 'pdf',
      parsedCsv: null,
      pdfExtraction: null,
      editableQuestions: [],
      analysisResult: null,
      filterBloom: 'ALL',
      searchTerm: '',
    });

    try {
      const res = await analysisApi.extractPdfForReview(selectedFile);
      patchState({
        pdfExtraction: res,
        editableQuestions: (res.questions || []).map((q, idx) => ({
          id: `${Date.now()}-${idx}`,
          question_text: q.question_text,
          marks: q.marks ?? '',
        })),
      });
    } catch (err) {
      setError(getErrorMessage(err));
      patchState({ fileName: '', fileType: '' });
    } finally {
      setExtracting(false);
    }
  };

  // Drag-and-drop handlers
  const onDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      setIsDragging(false);
      dragCounter.current = 0;
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleIncomingFile(droppedFile);
    }
  };

  // CSV row validation count
  const validCsvRowCount = useMemo(() => {
    if (!parsedCsv || !qCol) return 0;
    return parsedCsv.allRows.filter((r) => String(r[qCol] || '').trim().length >= 2).length;
  }, [parsedCsv, qCol]);

  const handleRunCsvAnalysis = async () => {
    if (!parsedCsv || !qCol) return;
    const mappedQuestions = parsedCsv.allRows
      .map((r) => ({
        question_text: String(r[qCol] || '').trim(),
        marks:
          marksCol && r[marksCol] !== '' && !Number.isNaN(Number(r[marksCol]))
            ? Number(r[marksCol])
            : null,
        subject: subjectCol && r[subjectCol] ? String(r[subjectCol]).trim() : null,
        branch: branchCol && r[branchCol] ? String(r[branchCol]).trim() : null,
      }))
      .filter((r) => r.question_text.length >= 2);

    if (mappedQuestions.length === 0) {
      setError('No valid non-empty questions found in the selected column.');
      return;
    }
    if (mappedQuestions.length > 500) {
      setError('Maximum 500 questions per batch upload.');
      return;
    }

    setError('');
    setProcessing(true);
    try {
      const res = await analysisApi.analyzeBatchQuestions({
        filename: fileName || 'uploaded_batch.csv',
        questions: mappedQuestions,
      });
      patchState({ analysisResult: res });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  // PDF editable list helpers
  const updatePdfQuestion = (idx, field, value) => {
    patchState({
      editableQuestions: editableQuestions.map((q, i) =>
        i === idx ? { ...q, [field]: value } : q
      ),
    });
  };

  const removePdfQuestion = (idx) => {
    patchState({
      editableQuestions: editableQuestions.filter((_, i) => i !== idx),
    });
  };

  const addBlankPdfQuestion = () => {
    patchState({
      editableQuestions: [
        ...editableQuestions,
        { id: `${Date.now()}-${Math.random()}`, question_text: '', marks: '' },
      ],
    });
  };

  const handleConfirmAndAnalyzePdf = async () => {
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
    setProcessing(true);
    try {
      const res = await analysisApi.analyzeBatchQuestions({
        filename: pdfExtraction?.filename || fileName || 'Exam_Paper.pdf',
        questions: valid,
      });
      patchState({ analysisResult: res });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!analysisResult?.results) return [];
    return analysisResult.results.filter((item) => {
      const matchesBloom =
        filterBloom === 'ALL' || item.prediction.predicted_bloom_name === filterBloom;
      const matchesSearch =
        !searchTerm ||
        item.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.prediction.engineering_analysis?.subject || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (item.prediction.engineering_analysis?.topic || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      return matchesBloom && matchesSearch;
    });
  }, [analysisResult, filterBloom, searchTerm]);

  const bloomChartData = BLOOM_LEVELS.map((b) => ({
    name: b.name,
    count: analysisResult?.bloom_distribution?.[b.name] || 0,
    marks: analysisResult?.marks_by_bloom?.[b.name] || 0,
    color: b.color,
  }));

  const hasAnyFileOrResult = Boolean(fileName || parsedCsv || pdfExtraction || analysisResult);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-500 to-brand-600 flex items-center justify-center text-white shadow-glow-teal shrink-0">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Paper &amp; Batch Question Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Unified workspace for CSV collections and PDF exam papers — drag &amp; drop any file, map columns or review extracted questions, analyze, and export reports.
            </p>
          </div>
        </div>

        {hasAnyFileOrResult && (
          <AuroraButton
            type="button"
            variant="secondary"
            tone="rose"
            size="sm"
            hueOffset={5}
            onClick={handleClearWorkspace}
          >
            <RotateCcw className="w-4 h-4" />
            Clear &amp; Upload Another
          </AuroraButton>
        )}
      </div>

      {/* Unified Drag-and-Drop Zone */}
      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Drag and drop a CSV or PDF question paper here, or press Enter to browse files"
          className={`bg-dot-grid flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 sm:p-11 cursor-pointer transition-all text-center select-none ${
            isDragging
              ? 'border-brand-500 bg-brand-50/80 dark:bg-indigo-500/15 scale-[1.01] shadow-glow'
              : 'border-slate-300 dark:border-slate-700/80 hover:border-brand-500 dark:hover:border-indigo-400 hover:bg-brand-50/30 dark:hover:bg-indigo-500/10'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500/15 to-teal-500/15 border border-brand-200/70 dark:border-indigo-400/30 text-brand-600 dark:text-indigo-300 flex items-center justify-center mb-3 shadow-sm">
            <UploadCloud className="w-7 h-7" aria-hidden="true" />
          </div>

          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            {isDragging
              ? 'Drop your CSV or PDF file here'
              : fileName
                ? `Loaded: ${fileName} (Drop another file here to replace)`
                : 'Drag & drop a PDF exam paper or CSV file here, or click to browse'}
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              .CSV Batch (column mapping + marks)
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
              <FileText className="w-3.5 h-3.5" />
              .PDF Paper (auto-segmentation + review)
            </span>
          </div>

          <input
            ref={fileInputRef}
            id="unified-paper-upload"
            type="file"
            accept=".csv,.pdf,text/csv,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleIncomingFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {extracting && (
          <div className="text-xs font-medium text-brand-600 dark:text-brand-400 flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
            Extracting selectable text and segmenting questions &amp; marks from PDF...
          </div>
        )}

        {/* CSV Mapping Configuration */}
        {fileType === 'csv' && parsedCsv && !analysisResult && (
          <div className="space-y-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                CSV Column Mapping &amp; Validation
              </h2>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Valid rows: <strong>{validCsvRowCount}</strong> / {parsedCsv.totalRows}
                {parsedCsv.totalRows - validCsvRowCount > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 ml-2">
                    ({parsedCsv.totalRows - validCsvRowCount} blank/invalid skipped)
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Question Text Column *
                </label>
                <select
                  value={qCol}
                  onChange={(e) => patchState({ qCol: e.target.value })}
                  className="input-field"
                >
                  {parsedCsv.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Marks Column (Optional)
                </label>
                <select
                  value={marksCol}
                  onChange={(e) => patchState({ marksCol: e.target.value })}
                  className="input-field"
                >
                  <option value="">None</option>
                  {parsedCsv.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Column (Optional)
                </label>
                <select
                  value={subjectCol}
                  onChange={(e) => patchState({ subjectCol: e.target.value })}
                  className="input-field"
                >
                  <option value="">Auto-Detect</option>
                  {parsedCsv.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Branch Column (Optional)
                </label>
                <select
                  value={branchCol}
                  onChange={(e) => patchState({ branchCol: e.target.value })}
                  className="input-field"
                >
                  <option value="">Auto-Detect</option>
                  {parsedCsv.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2 font-semibold">#</th>
                    <th className="px-3 py-2 font-semibold">Question Preview ({qCol})</th>
                    {marksCol && <th className="px-3 py-2 font-semibold">Marks</th>}
                    {subjectCol && <th className="px-3 py-2 font-semibold">Subject</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {parsedCsv.dataRows.slice(0, 3).map((r) => (
                    <tr key={r.__rowIndex}>
                      <td className="px-3 py-2 font-mono text-slate-400">{r.__rowIndex}</td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-200 max-w-md truncate">
                        {r[qCol] || <span className="text-amber-600 italic">Blank row</span>}
                      </td>
                      {marksCol && <td className="px-3 py-2 font-mono">{r[marksCol] || '—'}</td>}
                      {subjectCol && <td className="px-3 py-2">{r[subjectCol] || '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2">
              <AuroraButton
                type="button"
                onClick={handleRunCsvAnalysis}
                disabled={processing || validCsvRowCount === 0}
                size="md"
                hueOffset={2}
              >
                <Sparkles className="w-4 h-4" />
                {processing ? `Processing ${validCsvRowCount} Questions...` : `Analyze ${validCsvRowCount} Questions`}
              </AuroraButton>
            </div>
          </div>
        )}

        {/* PDF Segmented Questions Review */}
        {fileType === 'pdf' && pdfExtraction && !analysisResult && (
          <div className="space-y-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 animate-fadeIn">
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Extraction Review Required:</strong> {pdfExtraction.extraction_notice}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-600" />
                Segmented Questions ({editableQuestions.length})
              </h2>
              <AuroraButton
                type="button"
                variant="secondary"
                size="xs"
                hueOffset={3}
                onClick={addBlankPdfQuestion}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question Manually
              </AuroraButton>
            </div>

            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {editableQuestions.map((q, idx) => (
                <div key={q.id} className="surface-muted p-3.5 flex flex-col sm:flex-row gap-3 items-start">
                  <span className="font-mono text-xs font-bold text-slate-400 pt-2">
                    Q{idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    value={q.question_text}
                    onChange={(e) => updatePdfQuestion(idx, 'question_text', e.target.value)}
                    className="input-field flex-1 text-xs"
                  />
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="Marks"
                      value={q.marks}
                      onChange={(e) => updatePdfQuestion(idx, 'marks', e.target.value)}
                      className="input-field w-24 text-xs"
                      aria-label={`Marks for question ${idx + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => removePdfQuestion(idx)}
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
              <AuroraButton
                type="button"
                onClick={handleConfirmAndAnalyzePdf}
                disabled={processing || editableQuestions.length === 0}
                size="md"
                hueOffset={4}
              >
                <Sparkles className="w-4 h-4" />
                {processing ? 'Classifying Paper...' : 'Confirm & Analyze Paper'}
              </AuroraButton>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Unified Batch / Paper Results Dashboard */}
      {analysisResult && (
        <div className="space-y-6 animate-fadeIn">
          <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400">
                    {fileType === 'pdf' ? 'PDF Paper Report' : 'CSV Batch Report'}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {analysisResult.filename || fileName}
                  </div>
                </div>
              </div>

              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Questions Analyzed</div>
                <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {analysisResult.valid_questions}
                </div>
              </div>

              {analysisResult.total_marks != null && (
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Total Marks</div>
                  <div className="text-xl font-extrabold tabular-nums text-brand-600 dark:text-brand-400">
                    {analysisResult.total_marks}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Branches Detected</div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1">
                  {Object.keys(analysisResult.branch_distribution || {}).join(', ') || 'General'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={1}
                onClick={() => patchState({ analysisResult: null })}
              >
                {fileType === 'pdf' ? 'Edit Extracted Questions' : 'Edit Column Mapping'}
              </AuroraButton>
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={3}
                onClick={() =>
                  reportsApi.downloadCsv(
                    analysisResult.job_id,
                    `paper_${analysisResult.job_id.slice(0, 8)}.csv`
                  )
                }
              >
                <Download className="w-4 h-4" />
                CSV
              </AuroraButton>
              <AuroraButton
                type="button"
                size="sm"
                hueOffset={5}
                onClick={() =>
                  reportsApi.downloadPdf(
                    analysisResult.job_id,
                    `paper_${analysisResult.job_id.slice(0, 8)}.pdf`
                  )
                }
              >
                <Download className="w-4 h-4" />
                PDF Report
              </AuroraButton>
            </div>
          </div>

          {/* Count vs Marks-Weighted Charts */}
          <div className={`grid grid-cols-1 ${analysisResult.total_marks != null ? 'lg:grid-cols-2' : ''} gap-6`}>
            <div className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Question Count by Bloom Level
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bloomChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chart.gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                    <YAxis allowDecimals={false} tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                    <Tooltip cursor={{ fill: chart.cursorFill }} content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Questions" radius={[8, 8, 2, 2]}>
                      {bloomChartData.map((e) => (
                        <Cell key={e.name} fill={e.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {analysisResult.total_marks != null && (
              <div className="surface-card p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Marks-Weighted Bloom Distribution
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bloomChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chart.gridStroke} vertical={false} />
                      <XAxis dataKey="name" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                      <YAxis tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                      <Tooltip cursor={{ fill: chart.cursorFill }} content={<ChartTooltip suffix=" Marks" />} />
                      <Bar dataKey="marks" name="Total Marks" radius={[8, 8, 2, 2]}>
                        {bloomChartData.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Filterable Question Table */}
          <div className="surface-card p-5 space-y-4 cv-auto">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                Question-Level Classification Results ({filteredRows.length})
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => patchState({ searchTerm: e.target.value })}
                  placeholder="Filter question, subject, topic..."
                  className="input-field py-1.5 text-xs w-52"
                />
                <select
                  value={filterBloom}
                  onChange={(e) => patchState({ filterBloom: e.target.value })}
                  className="input-field py-1.5 text-xs w-40"
                >
                  <option value="ALL">All Bloom Levels</option>
                  {BLOOM_LEVELS.map((b) => (
                    <option key={b.level} value={b.name}>
                      {b.short} · {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Question</th>
                    <th className="py-2.5 px-3 font-semibold">Bloom Level</th>
                    <th className="py-2.5 px-3 font-semibold">Conf</th>
                    <th className="py-2.5 px-3 font-semibold">Branch / Subject / Topic</th>
                    <th className="py-2.5 px-3 font-semibold">Marks</th>
                    <th className="py-2.5 px-3 font-semibold">Reliability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {filteredRows.map((item) => (
                    <tr key={item.row_index} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-mono text-slate-400">{item.row_index}</td>
                      <td className="py-3 px-3 text-slate-800 dark:text-slate-200 max-w-md">
                        {item.question_text}
                      </td>
                      <td className="py-3 px-3">
                        <BloomBadge
                          level={item.prediction.predicted_bloom_level}
                          name={item.prediction.predicted_bloom_name}
                          size="sm"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {Math.round((item.prediction.confidence || 0) * 100)}%
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          {item.prediction.engineering_analysis?.branch || 'General'} ·{' '}
                          {item.prediction.engineering_analysis?.subject || '—'}
                        </div>
                        <div className="text-[11px] text-teal-700 dark:text-teal-400">
                          {item.prediction.engineering_analysis?.topic || ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {item.marks ?? '—'}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={item.prediction.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
