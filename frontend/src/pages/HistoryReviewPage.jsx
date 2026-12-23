import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileSpreadsheet,
  Flag,
  History,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  analysisApi,
  feedbackApi,
  getErrorMessage,
  reportsApi,
} from '../services/api';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';
import FeedbackModal from '../components/FeedbackModal';
import AuroraButton from '../components/AuroraButton';

export default function HistoryReviewPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('single');
  const [singleHistory, setSingleHistory] = useState([]);
  const [batches, setBatches] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackTarget, setFeedbackTarget] = useState(null);

  const canReview = user?.role === 'teacher' || user?.role === 'admin';

  const loadAll = async () => {
    setLoading(true);
    try {
      const [h, b, f] = await Promise.all([
        analysisApi.getHistory(100, 0),
        analysisApi.getBatches(25),
        feedbackApi.list(),
      ]);
      setSingleHistory(Array.isArray(h) ? h : []);
      setBatches(Array.isArray(b) ? b : []);
      setFeedbackList(Array.isArray(f) ? f : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDeleteSingle = async (id) => {
    try {
      await analysisApi.deleteById(id);
      setSingleHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleReviewFeedback = async (id, status) => {
    try {
      const updated = await feedbackApi.review(id, status);
      setFeedbackList((prev) => prev.map((f) => (f.id === id ? updated : f)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const agreementDisagreementStats = {
    total: feedbackList.length,
    pending: feedbackList.filter((f) => f.status === 'pending').length,
    approved: feedbackList.filter((f) => f.status === 'approved').length,
    rejected: feedbackList.filter((f) => f.status === 'rejected').length,
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-brand-600 flex items-center justify-center text-white shadow-glow shrink-0">
          <History className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            History, Reports &amp; Human–AI Review Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Revisit saved analyses, download formatted CSV/PDF reports, and review teacher corrections safely without auto-retraining.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 pb-1">
        {[
          { id: 'single', label: `Saved Single Analyses (${singleHistory.length})`, icon: History },
          { id: 'batches', label: `Processed Papers / CSVs (${batches.length})`, icon: FileSpreadsheet },
          { id: 'feedback', label: `Feedback & Review Queue (${feedbackList.length})`, icon: Flag },
        ].map(({ id, label, icon: Icon }, idx) => (
          <AuroraButton
            key={id}
            type="button"
            variant="secondary"
            active={tab === id}
            size="sm"
            hueOffset={idx * 2}
            onClick={() => setTab(id)}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </AuroraButton>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-48 surface-card animate-pulse" />
      ) : (
        <>
          {/* Single Analyses */}
          {tab === 'single' && (
            <div className="space-y-3">
              {singleHistory.length === 0 ? (
                <div className="surface-card p-8 text-center text-xs text-slate-500">
                  No saved single analyses yet.
                </div>
              ) : (
                singleHistory.map((item) => (
                  <div key={item.id} className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {item.question_text}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <BloomBadge level={item.predicted_bloom_level} name={item.predicted_bloom_name} size="sm" />
                        <StatusBadge status={item.status} />
                        <span>{item.engineering_analysis?.branch} · {item.engineering_analysis?.subject}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <AuroraButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        hueOffset={1}
                        onClick={() => setFeedbackTarget(item)}
                      >
                        <Flag className="w-3.5 h-3.5 text-amber-500" />
                        Correct
                      </AuroraButton>
                      <AuroraButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        hueOffset={2}
                        onClick={() => reportsApi.downloadCsv(item.id, `analysis_${item.id.slice(0, 6)}.csv`)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        CSV
                      </AuroraButton>
                      <AuroraButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        hueOffset={3}
                        onClick={() => reportsApi.downloadPdf(item.id, `analysis_${item.id.slice(0, 6)}.pdf`)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </AuroraButton>
                      <button
                        type="button"
                        onClick={() => handleDeleteSingle(item.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        aria-label="Delete analysis"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Processed Batches */}
          {tab === 'batches' && (
            <div className="space-y-3">
              {batches.length === 0 ? (
                <div className="surface-card p-8 text-center text-xs text-slate-500">
                  No CSV or PDF paper jobs processed yet.
                </div>
              ) : (
                batches.map((b) => (
                  <div key={b.job_id} className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {b.filename || `Batch Job ${b.job_id.slice(0, 8)}`}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {b.valid_questions} questions · {b.total_marks != null ? `${b.total_marks} total marks · ` : ''}
                        Branches: {Object.keys(b.branch_distribution || {}).join(', ') || 'General'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <AuroraButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        hueOffset={1}
                        onClick={() => reportsApi.downloadCsv(b.job_id, `paper_${b.job_id.slice(0, 6)}.csv`)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        CSV Report
                      </AuroraButton>
                      <AuroraButton
                        type="button"
                        size="sm"
                        hueOffset={3}
                        onClick={() => reportsApi.downloadPdf(b.job_id, `paper_${b.job_id.slice(0, 6)}.pdf`)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF Report
                      </AuroraButton>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Feedback & Review Queue */}
          {tab === 'feedback' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Corrections', val: agreementDisagreementStats.total },
                  { label: 'Pending Review', val: agreementDisagreementStats.pending },
                  { label: 'Approved (Curated)', val: agreementDisagreementStats.approved },
                  { label: 'Rejected', val: agreementDisagreementStats.rejected },
                ].map((s) => (
                  <div key={s.label} className="surface-card p-4">
                    <div className="text-xs text-slate-500">{s.label}</div>
                    <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                      {s.val}
                    </div>
                  </div>
                ))}
              </div>

              {feedbackList.length === 0 ? (
                <div className="surface-card p-8 text-center text-xs text-slate-500">
                  No Human–AI correction records submitted yet.
                </div>
              ) : (
                feedbackList.map((f) => (
                  <div key={f.id} className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-500">Model:</span>
                        <BloomBadge level={f.original_bloom_level} name={f.original_bloom_name} size="sm" />
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-500">Teacher Suggested:</span>
                        <BloomBadge level={f.corrected_bloom_level} name={f.corrected_bloom_name} size="sm" />
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            f.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : f.status === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {f.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{f.question_text}</p>
                      {f.reason && <p className="text-xs text-slate-500 italic">Reason: {f.reason}</p>}
                    </div>

                    {canReview && f.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <AuroraButton
                          type="button"
                          variant="secondary"
                          tone="emerald"
                          size="xs"
                          hueOffset={4}
                          onClick={() => handleReviewFeedback(f.id, 'approved')}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </AuroraButton>
                        <AuroraButton
                          type="button"
                          variant="secondary"
                          tone="rose"
                          size="xs"
                          hueOffset={5}
                          onClick={() => handleReviewFeedback(f.id, 'rejected')}
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </AuroraButton>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {feedbackTarget && (
        <FeedbackModal
          analysis={feedbackTarget}
          onClose={() => setFeedbackTarget(null)}
          onSubmitted={() => {
            loadAll();
          }}
        />
      )}
    </div>
  );
}
