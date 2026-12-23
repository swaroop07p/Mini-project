import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspaceState } from '../contexts/WorkspaceStateContext';
import {
  analysisApi,
  getErrorMessage,
  labApi,
  questionBankApi,
  reportsApi,
} from '../services/api';
import PredictionResultCard from '../components/PredictionResultCard';
import FeedbackModal from '../components/FeedbackModal';
import AuroraButton from '../components/AuroraButton';

export default function SingleAnalyzerPage() {
  const { capabilities } = useAuth();
  const { singleState, setSingleState, resetSingleState } = useWorkspaceState();
  const { questionText, branch, subject, marks, saveToHistory, result, qualityData } = singleState;

  const [loading, setLoading] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [qualityLoading, setQualityLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const patchSingle = (updates) => setSingleState((prev) => ({ ...prev, ...updates }));

  const taxonomy = capabilities?.engineering_taxonomy || {};
  const availableSubjects =
    branch && taxonomy[branch] ? Object.keys(taxonomy[branch].subjects || {}) : [];

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (questionText.trim().length < 2) {
      setError('Please enter at least 2 characters.');
      return;
    }
    setError('');
    setNotice('');
    patchSingle({ qualityData: null });
    setLoading(true);
    try {
      const data = await analysisApi.analyzeSingle({
        question_text: questionText.trim(),
        branch: branch || null,
        subject: subject || null,
        marks: marks ? Number(marks) : null,
        save_to_history: saveToHistory,
      });
      patchSingle({ result: data });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    resetSingleState();
    setError('');
    setNotice('');
  };

  const handleSaveToBank = async () => {
    if (!result) return;
    setSavingBank(true);
    setNotice('');
    setError('');
    try {
      await questionBankApi.create({
        question_text: result.question_text,
        branch: result.engineering_analysis?.branch || branch || 'CSE',
        subject: result.engineering_analysis?.subject || subject || 'General Engineering',
        topic: result.engineering_analysis?.topic || 'General',
        bloom_level: result.predicted_bloom_level,
        marks: result.marks || (marks ? Number(marks) : 10),
        tags: [result.engineering_analysis?.branch || 'engineering'].filter(Boolean),
        source: 'analyzed',
      });
      setNotice('Saved question to your personal Question Bank.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingBank(false);
    }
  };

  const handleCheckQualityAndDuplicates = async () => {
    if (!result?.question_text) return;
    setQualityLoading(true);
    try {
      const data = await labApi.checkSimilarity(result.question_text);
      patchSingle({ qualityData: data });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setQualityLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-glow shrink-0">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Single Question Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Full Bloom classification, engineering course/topic detection, quality audit, question bank saving, and correction submission.
            </p>
          </div>
        </div>

        {(questionText || result) && (
          <AuroraButton
            type="button"
            variant="secondary"
            tone="rose"
            size="sm"
            hueOffset={5}
            onClick={handleClear}
          >
            <RotateCcw className="w-4 h-4" />
            Clear &amp; Re-analyze
          </AuroraButton>
        )}
      </div>

      <form onSubmit={handleAnalyze} className="surface-card p-5 sm:p-6 space-y-4">
        <div>
          <label htmlFor="single-q-text" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Question Text *
          </label>
          <textarea
            id="single-q-text"
            rows={4}
            value={questionText}
            onChange={(e) => patchSingle({ questionText: e.target.value })}
            placeholder="Paste an engineering exam question, viva question, or assignment prompt..."
            className="input-field resize-y"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="single-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Engineering Branch (Optional Override)
            </label>
            <select
              id="single-branch"
              value={branch}
              onChange={(e) => patchSingle({ branch: e.target.value, subject: '' })}
              className="input-field"
            >
              <option value="">Auto-Detect Branch</option>
              {(capabilities?.engineering_branches || []).map((b) => (
                <option key={b.code} value={b.code}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="single-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Course / Subject (Optional Override)
            </label>
            <select
              id="single-subject"
              value={subject}
              onChange={(e) => patchSingle({ subject: e.target.value })}
              className="input-field"
              disabled={!branch}
            >
              <option value="">{branch ? 'Auto-Detect Subject' : 'Select branch to filter'}</option>
              {availableSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="single-marks" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Marks (Optional)
            </label>
            <input
              id="single-marks"
              type="number"
              min="0.5"
              step="0.5"
              value={marks}
              onChange={(e) => patchSingle({ marks: e.target.value })}
              placeholder="e.g., 10"
              className="input-field"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={saveToHistory}
              onChange={(e) => patchSingle({ saveToHistory: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>Save result to my analysis history</span>
          </label>

          <AuroraButton type="submit" disabled={loading} size="md" hueOffset={1}>
            <Search className="w-4 h-4" />
            {loading ? 'Analyzing...' : 'Analyze Question'}
          </AuroraButton>
        </div>
      </form>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div role="status" className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {result && (
        <>
          <PredictionResultCard
            result={result}
            onSaveToBank={handleSaveToBank}
            savingBank={savingBank}
            onOpenFeedback={() => setFeedbackOpen(true)}
            onExportCsv={() => reportsApi.downloadCsv(result.id, `question_${result.id.slice(0, 8)}.csv`)}
            onExportPdf={() => reportsApi.downloadPdf(result.id, `question_${result.id.slice(0, 8)}.pdf`)}
          />

          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-teal-600" />
                  Question Quality &amp; Duplicate Audit
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Checks structural clarity and scans your Question Bank &amp; History for exact or semantic duplicates.
                </p>
              </div>
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={3}
                onClick={handleCheckQualityAndDuplicates}
                disabled={qualityLoading}
              >
                <Sparkles className="w-4 h-4" />
                {qualityLoading ? 'Scanning...' : 'Run Quality & Duplicate Check'}
              </AuroraButton>
            </div>

            {qualityData && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Structural Quality Suggestions
                  </div>
                  {qualityData.quality_findings.map((f, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl text-xs border ${
                        f.severity === 'warning'
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono font-bold mr-2">[{f.code}]</span>
                      {f.message}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Similarity Matches (Compared {qualityData.compared_records_count} saved items)
                  </div>
                  {qualityData.matches.length === 0 ? (
                    <div className="p-3 rounded-xl surface-muted text-xs text-slate-500 dark:text-slate-400">
                      No exact or closely similar questions found in your saved records.
                    </div>
                  ) : (
                    qualityData.matches.map((m) => (
                      <div key={m.record_id} className="p-3 rounded-xl surface-muted space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold uppercase text-brand-600 dark:text-brand-400">
                            {m.match_type === 'exact_duplicate' ? 'Exact Duplicate' : 'Semantically Similar'}
                          </span>
                          <span className="font-mono font-bold">
                            {Math.round(m.similarity_score * 100)}% similarity
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                          {m.question_text}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {feedbackOpen && (
        <FeedbackModal
          analysis={result}
          onClose={() => setFeedbackOpen(false)}
          onSubmitted={() => setNotice('Teacher correction submitted to review queue.')}
        />
      )}
    </div>
  );
}
