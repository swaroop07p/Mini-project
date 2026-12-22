import React, { useState, useMemo } from 'react';
import {
  Search,
  Copy,
  Check,
  PlusCircle,
  CornerDownRight,
  Sparkles,
  CheckCircle2,
  Cpu,
  Clock,
  RefreshCw,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { analysisApi } from '../../services/api';

const BLOOM_COLORS = {
  1: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  2: 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  3: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  4: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  5: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  6: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 border-rose-200 dark:border-rose-800',
};

export default function AnalyzedQuestionsPanel({
  items,
  loading,
  error,
  onRefresh,
  onInsertQuestion,
  onCloseDrawer,
  isDrawer = false,
}) {
  const [search, setSearch] = useState('');
  const [bloomFilter, setBloomFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [copiedId, setCopiedId] = useState(null);

  // Quick Inline Analyzer (reuses POST /api/analyses/single without duplicating ML)
  const [showQuickAnalyze, setShowQuickAnalyze] = useState(false);
  const [quickText, setQuickText] = useState('');
  const [quickMarks, setQuickMarks] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [quickError, setQuickError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter((item) => {
      if (bloomFilter !== 'all' && String(item.effective_bloom_level) !== bloomFilter) {
        return false;
      }
      if (verifiedFilter === 'verified' && item.verification_status !== 'teacher_verified') {
        return false;
      }
      if (verifiedFilter === 'model' && item.verification_status === 'teacher_verified') {
        return false;
      }
      if (!q) return true;
      return (
        (item.question_text || '').toLowerCase().includes(q) ||
        (item.effective_bloom_name || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q) ||
        (item.branch || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, bloomFilter, verifiedFilter]);

  const verifiedCount = useMemo(
    () => (items || []).filter((i) => i.verification_status === 'teacher_verified').length,
    [items]
  );

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.question_text || '');
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1800);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = item.question_text || '';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1800);
    }
  };

  const handleQuickAnalyze = async (e) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    setAnalyzing(true);
    setQuickError('');
    try {
      await analysisApi.analyzeSingle({
        question_text: quickText.trim(),
        marks: quickMarks ? parseInt(quickMarks, 10) : undefined,
      });
      setQuickText('');
      setQuickMarks('');
      setShowQuickAnalyze(false);
      await onRefresh();
    } catch (err) {
      setQuickError(err?.response?.data?.detail || 'Failed to analyze question.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <aside className="flex flex-col h-full bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Analyzed Questions
            </h2>
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
              {items?.length || 0}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {verifiedCount} teacher-verified • synced with Bloom model
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowQuickAnalyze((s) => !s)}
            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors"
          >
            + Analyze
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Sync latest analyzed questions"
            aria-label="Refresh analyzed questions"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              autoFocus
              aria-label="Close analyzed questions panel"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Quick Bloom Analyzer */}
      {showQuickAnalyze && (
        <form
          onSubmit={handleQuickAnalyze}
          className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 shrink-0"
        >
          <textarea
            rows={2}
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Paste or type a question to classify with Bloom's Taxonomy..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="100"
              value={quickMarks}
              onChange={(e) => setQuickMarks(e.target.value)}
              placeholder="Marks"
              className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
            />
            <button
              type="submit"
              disabled={analyzing || quickText.trim().length < 3}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-1.5 px-3 disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {analyzing ? 'Classifying...' : 'Classify & Add'}
            </button>
          </div>
          {quickError && <p className="text-[11px] text-rose-600">{quickError}</p>}
        </form>
      )}

      {/* Search & Filters */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search analyzed questions..."
            aria-label="Search analyzed questions"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Filter by Bloom level"
            value={bloomFilter}
            onChange={(e) => setBloomFilter(e.target.value)}
            className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Bloom Levels</option>
            <option value="1">L1 Remember</option>
            <option value="2">L2 Understand</option>
            <option value="3">L3 Apply</option>
            <option value="4">L4 Analyze</option>
            <option value="5">L5 Evaluate</option>
            <option value="6">L6 Create</option>
          </select>

          <select
            aria-label="Filter by verification status"
            value={verifiedFilter}
            onChange={(e) => setVerifiedFilter(e.target.value)}
            className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Model + Verified</option>
            <option value="verified">Teacher-Verified Only</option>
            <option value="model">Model Predictions Only</option>
          </select>
        </div>
      </div>

      {/* Question Cards List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {loading && (!items || items.length === 0) ? (
          <div className="py-12 flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
            <p className="text-xs">Syncing analyzed questions...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 px-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              No analyzed questions found
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Click <strong>+ Analyze</strong> above or analyze questions in Single Analyzer / Paper Uploader to populate this library.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isVerified = item.verification_status === 'teacher_verified';
            const isPending = item.verification_status === 'pending_review';
            const levelClass = BLOOM_COLORS[item.effective_bloom_level] || BLOOM_COLORS[2];

            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-3 hover:border-brand-300 dark:hover:border-brand-700 transition-colors"
              >
                {/* Badges Header */}
                <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${levelClass}`}
                    >
                      L{item.effective_bloom_level} {item.effective_bloom_name}
                    </span>

                    {item.marks != null && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200 tabular-nums">
                        {item.marks}M
                      </span>
                    )}
                  </div>

                  {/* Prediction vs Teacher Correction Attribution */}
                  {isVerified ? (
                    <span
                      title={`Teacher-verified correction (Model originally predicted L${item.model_bloom_level} ${item.model_bloom_name})`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Teacher-Verified
                    </span>
                  ) : isPending ? (
                    <span
                      title="Correction submitted, awaiting approval"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300"
                    >
                      <Clock className="w-3 h-3" />
                      Model • Review Pending
                    </span>
                  ) : (
                    <span
                      title={`ML model prediction (${Math.round((item.confidence || 0) * 100)}% confidence)`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                    >
                      <Cpu className="w-3 h-3" />
                      Model ({Math.round((item.confidence || 0) * 100)}%)
                    </span>
                  )}
                </div>

                {/* Question Text */}
                <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed select-all">
                  {item.question_text}
                </p>

                {/* Original model prediction note if overridden */}
                {isVerified && item.model_bloom_level !== item.effective_bloom_level && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Original model prediction: L{item.model_bloom_level} ({item.model_bloom_name})
                  </p>
                )}

                {/* Meta & Actions */}
                <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                    {item.subject || item.branch || item.source_type}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600 font-semibold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onInsertQuestion(item, 'cursor')}
                      title="Insert question at current cursor position"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <CornerDownRight className="w-3 h-3" />
                      <span>Cursor</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onInsertQuestion(item, 'append_row')}
                      title="Insert directly as a structured question row"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold transition-colors"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>Insert</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </aside>
  );
}
