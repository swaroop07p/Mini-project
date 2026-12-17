import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { analysisApi, getErrorMessage, reportsApi } from '../services/api';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';

export default function PdfPaperPage() {
  const [file, setFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const [extraction, setExtraction] = useState(null);
  const [editableQuestions, setEditableQuestions] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);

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
                onClick={() => setAnalysisResult(null)}
                className="btn-secondary text-xs"
              >
                Re-edit Extracted Questions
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

          <div className="surface-card p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Q#</th>
                  <th className="py-2.5 px-3">Question</th>
                  <th className="py-2.5 px-3">Bloom</th>
                  <th className="py-2.5 px-3">Subject / Branch</th>
                  <th className="py-2.5 px-3">Marks</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {analysisResult.results.map((r) => (
                  <tr key={r.row_index}>
                    <td className="py-3 px-3 font-mono text-slate-400">{r.row_index}</td>
                    <td className="py-3 px-3 text-slate-800 dark:text-slate-200 max-w-lg">{r.question_text}</td>
                    <td className="py-3 px-3">
                      <BloomBadge level={r.prediction.predicted_bloom_level} name={r.prediction.predicted_bloom_name} size="sm" />
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold">{r.prediction.engineering_analysis?.branch || 'General'}</span>
                      <div className="text-[11px] text-slate-500">{r.prediction.engineering_analysis?.subject}</div>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">{r.marks ?? '—'}</td>
                    <td className="py-3 px-3"><StatusBadge status={r.prediction.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
