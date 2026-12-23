import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { labApi, publicApi, questionBankApi } from '../services/api';
import { useWorkspaceState } from '../contexts/WorkspaceStateContext';
import { BloomBadge } from '../components/BloomBadge';
import { BLOOM_LEVELS } from '../utils/bloom';
import {
  ShieldCheck,
  Layers,
  ArrowUpRight,
  Split,
  ListChecks,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  BookmarkPlus,
  Search,
  ChevronDown,
  X,
  HelpCircle,
  Cpu,
  Wand2,
  SlidersHorizontal,
} from 'lucide-react';

const TABS = [
  { id: 'robustness', label: 'Robustness Engine', shortDesc: '5x Reword Check', icon: ShieldCheck },
  { id: 'progression', label: '6-Level Studio', shortDesc: 'Topic to L1–L6', icon: Layers },
  { id: 'upgrader', label: 'Question Upgrader', shortDesc: 'Reframe L1–L6', icon: ArrowUpRight },
  { id: 'decompose', label: 'Compound Decomposer', shortDesc: 'Split Multi-Task', icon: Split },
  { id: 'blueprint', label: 'Blueprint Optimiser', shortDesc: 'Exam Auto-Select', icon: ListChecks },
  { id: 'similarity', label: 'Duplicate & Quality', shortDesc: 'Clarity & Overlap', icon: Sparkles },
];

const DEFAULT_BP_TARGETS = { 1: 15, 2: 20, 3: 25, 4: 20, 5: 10, 6: 10 };

const BP_PRESETS = [
  { label: 'Balanced Engineering', targets: { 1: 15, 2: 20, 3: 25, 4: 20, 5: 10, 6: 10 } },
  { label: 'Foundation / Mid-Term', targets: { 1: 25, 2: 30, 3: 25, 4: 15, 5: 5, 6: 0 } },
  { label: 'Higher-Order Design', targets: { 1: 5, 2: 10, 3: 20, 4: 25, 5: 20, 6: 20 } },
];

/**
 * Reusable accessible, searchable combobox dropdown for Branch & Subject selection.
 */
function SearchableSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Type to search or pick...',
  helperText,
}) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        String(o.value).toLowerCase().includes(q) ||
        (o.hint && o.hint.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, open]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const chooseOption = (opt) => {
    onChange(opt.value);
    setQuery('');
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      if (filtered[highlightIdx]) {
        chooseOption(filtered[highlightIdx]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
    }
  };

  const displayText = open ? query : selectedOption ? selectedOption.label : value || '';

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" aria-hidden="true" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck="false"
          value={displayText}
          placeholder={selectedOption ? selectedOption.label : placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="input-field pl-9 pr-16"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {(query || value) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                if (options[0]?.allowClearToDefault) {
                  onChange(options[0].value);
                } else if (open) {
                  setQuery('');
                } else {
                  setOpen(true);
                }
              }}
              title="Clear search / reset"
              aria-label={`Clear ${label} filter`}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setOpen((o) => !o)}
            aria-label={`Toggle ${label} options`}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
      {helperText && (
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{helperText}</p>
      )}

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} options`}
          className="absolute z-40 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0d152a] shadow-xl py-1.5 text-sm"
        >
          {filtered.length === 0 ? (
            <li className="px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              No matching options for &ldquo;{query}&rdquo;.
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(query.trim());
                    setQuery('');
                    setOpen(false);
                  }}
                  className="ml-2 text-brand-600 dark:text-indigo-400 font-semibold hover:underline"
                >
                  Use &ldquo;{query.trim()}&rdquo;
                </button>
              )}
            </li>
          ) : (
            filtered.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHi = idx === highlightIdx;
              return (
                <li
                  key={opt.value + idx}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    chooseOption(opt);
                  }}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2 cursor-pointer transition-colors ${
                    isHi
                      ? 'bg-brand-50 dark:bg-indigo-950/70 text-brand-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                      {opt.label}
                    </div>
                    {opt.hint && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {opt.hint}
                      </div>
                    )}
                  </div>
                  {opt.badge && (
                    <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                      {opt.badge}
                    </span>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

/**
 * Easy-to-understand guide banner rendered at the top of each Lab feature tab.
 */
function FeatureGuideCard({ title, whatItDoes, steps, poweredBy }) {
  return (
    <div className="rounded-2xl border border-indigo-200/70 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-50/75 via-white to-sky-50/50 dark:from-indigo-950/35 dark:via-[#0d162c]/90 dark:to-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>How {title} Works</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed max-w-4xl">
            {whatItDoes}
          </p>
        </div>
        {poweredBy && (
          <div className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-[#111c38] border border-indigo-200/80 dark:border-indigo-500/30 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shadow-sm">
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>{poweredBy}</span>
          </div>
        )}
      </div>

      {steps && steps.length > 0 && (
        <div className="mt-3.5 pt-3 border-t border-indigo-200/60 dark:border-indigo-500/20 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {steps.map((step, i) => (
            <div
              key={i}
              className="flex items-start gap-2 rounded-xl bg-white/80 dark:bg-[#091124]/80 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300"
            >
              <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-[11px] tabular-nums">
                {i + 1}
              </span>
              <span className="leading-snug">{step}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GenerationSourceBadge({ source, model, notice }) {
  const isGemini = source === 'gemini';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
          isGemini
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
            : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
        }`}
      >
        <Wand2 className="w-3.5 h-3.5" />
        {isGemini ? `Gemini LLM (${model || 'gemini-3.5-flash-lite'}) + ML Pipeline` : 'Offline Fallback Engine + ML Pipeline'}
      </span>
      {notice && !isGemini && (
        <span className="text-xs text-amber-700 dark:text-amber-300">{notice}</span>
      )}
    </div>
  );
}

class LabErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(err) {
    return { hasError: true, errorMessage: err?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="surface-card p-6 space-y-4">
          <div className="flex items-start gap-3 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-bold">Cognitive Lab Recoverable Error</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {this.state.errorMessage}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              this.props.onReset?.();
              this.setState({ hasError: false, errorMessage: '' });
            }}
            className="btn-primary"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Lab Workspace &amp; Recover
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function CognitiveLabInner() {
  const { labState, setLabState, resetLabState } = useWorkspaceState();
  const activeTab = labState.activeTab || 'robustness';

  const [capabilities, setCapabilities] = useState(null);
  const [labStatus, setLabStatus] = useState(null);
  const [bankSummary, setBankSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [robEngineMode, setRobEngineMode] = useState('gemini');
  const [decEngineMode, setDecEngineMode] = useState('gemini');
  const [copiedId, setCopiedId] = useState('');

  // Studio / Upgrader save-to-workspace toggles (true by default per user workflow)
  const [autoSaveProg, setAutoSaveProg] = useState(true);
  const [autoSaveUpg, setAutoSaveUpg] = useState(true);
  const [manualSavedKeys, setManualSavedKeys] = useState({});

  // Aliased workspace fields
  const robQuestion = labState.robQuestion;
  const robResult = labState.robResult;
  const progTopic = labState.progTopic;
  const progBranch = labState.progBranch;
  const progSubject = labState.progSubject;
  const progResult = labState.progResult;
  const upgQuestion = labState.upgQuestion;
  const upgBranch = labState.upgBranch || '';
  const upgSubject = labState.upgSubject || '';
  const upgResult = labState.upgResult;
  const decQuestion = labState.decQuestion;
  const decResult = labState.decResult;
  const bpTitle = labState.bpTitle;
  const bpBranch = labState.bpBranch;
  const bpSubject = labState.bpSubject;
  const bpTotalMarks = labState.bpTotalMarks;
  const bpTotalQs = labState.bpTotalQs;
  const bpTargets = labState.bpTargets || DEFAULT_BP_TARGETS;
  const bpResult = labState.bpResult;
  const simQuestion = labState.simQuestion;
  const simResult = labState.simResult;

  const setField = (key, value) => setLabState((prev) => ({ ...prev, [key]: value }));

  const refreshBankSummary = () => {
    questionBankApi
      .list()
      .then((items) => setBankSummary(Array.isArray(items) ? items : []))
      .catch(() => {});
  };

  useEffect(() => {
    publicApi.getCapabilities().then(setCapabilities).catch(() => {});
    labApi.getStatus().then(setLabStatus).catch(() => {});
    refreshBankSummary();
  }, []);

  const taxonomy = capabilities?.engineering_taxonomy || {};
  const branches = capabilities?.engineering_branches || [];

  const getSubjectsForBranch = (branchCode) => {
    const raw = taxonomy?.[branchCode]?.subjects;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : Object.keys(raw);
  };

  // Aggregate live counts from Question Bank for super-helpful searchable comboboxes
  const bankCountsByBranch = useMemo(() => {
    const map = {};
    bankSummary.forEach((q) => {
      const b = (q.branch || 'CSE').toUpperCase();
      map[b] = (map[b] || 0) + 1;
    });
    return map;
  }, [bankSummary]);

  const bankCountsBySubject = useMemo(() => {
    const map = {};
    bankSummary.forEach((q) => {
      const s = (q.subject || '').trim();
      if (s) map[s.toLowerCase()] = (map[s.toLowerCase()] || 0) + 1;
    });
    return map;
  }, [bankSummary]);

  const buildBranchOptions = (includeAll = false) => {
    const list = [];
    if (includeAll) {
      list.push({
        value: 'ALL',
        label: 'All Engineering Branches',
        hint: 'Search across every branch in your Question Bank',
        badge: `${bankSummary.length} Qs`,
        allowClearToDefault: true,
      });
    }
    const knownCodes = new Set(branches.map((b) => b.code));
    branches.forEach((b) => {
      const cnt = bankCountsByBranch[b.code.toUpperCase()] || 0;
      const subjCount = getSubjectsForBranch(b.code).length || b.subjects_count || 0;
      list.push({
        value: b.code,
        label: `${b.code} — ${b.name}`,
        hint: `${subjCount} syllabus subjects`,
        badge: includeAll || cnt > 0 ? `${cnt} saved` : undefined,
      });
    });
    Object.keys(bankCountsByBranch).forEach((bCode) => {
      if (!knownCodes.has(bCode)) {
        list.push({
          value: bCode,
          label: bCode,
          hint: 'Custom branch from your Question Bank',
          badge: `${bankCountsByBranch[bCode]} saved`,
        });
      }
    });
    return list;
  };

  const buildSubjectOptions = (selectedBranch, { includeAll = false, includeAuto = false } = {}) => {
    const list = [];
    if (includeAuto) {
      list.push({
        value: '',
        label: 'Auto-detect from question text',
        hint: 'Let the ML Engineering classifier detect subject automatically',
        allowClearToDefault: true,
      });
    }
    if (includeAll) {
      const branchPoolCount =
        selectedBranch === 'ALL'
          ? bankSummary.length
          : bankSummary.filter(
              (q) => (q.branch || '').toUpperCase() === String(selectedBranch).toUpperCase()
            ).length;
      list.push({
        value: 'ALL',
        label: 'All Subjects in Selected Branch',
        hint: 'Optimize across the full branch question pool',
        badge: `${branchPoolCount} Qs`,
        allowClearToDefault: true,
      });
    }

    const seen = new Set();
    const targetBranches =
      !selectedBranch || selectedBranch === 'ALL' ? Object.keys(taxonomy) : [selectedBranch];

    targetBranches.forEach((bCode) => {
      getSubjectsForBranch(bCode).forEach((subj) => {
        if (!seen.has(subj.toLowerCase())) {
          seen.add(subj.toLowerCase());
          const cnt = bankCountsBySubject[subj.toLowerCase()] || 0;
          list.push({
            value: subj,
            label: subj,
            hint: bCode,
            badge: includeAll || cnt > 0 ? `${cnt} Qs` : undefined,
          });
        }
      });
    });

    // Also include any custom subjects stored in user's Question Bank
    bankSummary.forEach((q) => {
      const subj = (q.subject || '').trim();
      const qBranch = (q.branch || '').toUpperCase();
      if (
        subj &&
        !seen.has(subj.toLowerCase()) &&
        (!selectedBranch || selectedBranch === 'ALL' || qBranch === selectedBranch.toUpperCase())
      ) {
        seen.add(subj.toLowerCase());
        const cnt = bankCountsBySubject[subj.toLowerCase()] || 0;
        list.push({
          value: subj,
          label: subj,
          hint: `${qBranch || 'Saved Bank'} · Custom`,
          badge: `${cnt} Qs`,
        });
      }
    });

    // Sort subjects with saved questions first on Blueprint Optimiser
    if (includeAll) {
      const head = list.slice(0, includeAuto ? 2 : 1);
      const rest = list.slice(includeAuto ? 2 : 1).sort((a, b) => {
        const ca = bankCountsBySubject[a.value.toLowerCase()] || 0;
        const cb = bankCountsBySubject[b.value.toLowerCase()] || 0;
        return cb - ca || a.label.localeCompare(b.label);
      });
      return [...head, ...rest];
    }
    return list;
  };

  const handleCopyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Fallback
    }
  };

  const handleManualSaveItem = async (key, payload) => {
    try {
      await questionBankApi.create(payload);
      setManualSavedKeys((prev) => ({ ...prev, [key]: true }));
      refreshBankSummary();
    } catch {
      setError('Failed to save question to Question Bank.');
    }
  };

  const switchTab = (tabId) => {
    setError('');
    setField('activeTab', tabId);
  };

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchTab(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      switchTab(TABS[0].id);
    } else if (e.key === 'End') {
      e.preventDefault();
      switchTab(TABS[TABS.length - 1].id);
    }
  };

  const runAction = async (fn) => {
    setError('');
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(err.response?.data?.detail || 'Cognitive Lab operation failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  // Blueprint % helpers
  const bpTotalPct = useMemo(
    () => BLOOM_LEVELS.reduce((acc, b) => acc + Number(bpTargets[b.level] || 0), 0),
    [bpTargets]
  );

  const normalizeBpTargets = () => {
    if (bpTotalPct <= 0) {
      setField('bpTargets', DEFAULT_BP_TARGETS);
      return;
    }
    const next = {};
    let running = 0;
    BLOOM_LEVELS.forEach((b, idx) => {
      if (idx === BLOOM_LEVELS.length - 1) {
        next[b.level] = Math.max(0, Math.round((100 - running) * 10) / 10);
      } else {
        const val = Math.round(((Number(bpTargets[b.level] || 0) / bpTotalPct) * 100) * 10) / 10;
        next[b.level] = val;
        running += val;
      }
    });
    setField('bpTargets', next);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="page-banner flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Cognitive Intelligence Lab
            </h1>
            {labStatus && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  labStatus.gemini_configured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {labStatus.gemini_configured
                  ? 'Gemini LLM + Trained ML Ready'
                  : 'Offline Mode (Set GEMINI_API_KEY in .env for LLM)'}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate, reword, upgrade across all 6 Bloom levels, decompose multi-part prompts,
            optimise exam blueprints, and audit duplicates using Gemini LLM + our trained Bloom ML classifier.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetLabState();
            setError('');
            setManualSavedKeys({});
          }}
          className="btn-secondary shrink-0 self-start xl:self-auto"
          title="Clear current Cognitive Lab inputs and outputs"
        >
          <RotateCcw className="w-4 h-4" />
          Clear Workspace
        </button>
      </div>

      {/* Single-Row Scrollable Accessible Tablist (modern-web-guidance) */}
      <div
        role="tablist"
        aria-label="Cognitive Intelligence Lab Features"
        className="flex items-center gap-2 overflow-x-auto pb-1.5 scroll-smooth"
      >
        {TABS.map((t, idx) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => switchTab(t.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`relative flex-none inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all duration-150 ${
                active
                  ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white border-transparent shadow-md'
                  : 'bg-white dark:bg-[#0f172d] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:border-brand-300 dark:hover:border-indigo-500/40 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
              <span
                className={`hidden sm:inline text-[11px] font-medium px-1.5 py-0.5 rounded-md ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.shortDesc}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 px-4 py-3 text-sm text-rose-700 dark:text-rose-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: ROBUSTNESS ENGINE                                            */}
      {/* =================================================================== */}
      {activeTab === 'robustness' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-robustness"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="Robustness Engine"
            whatItDoes="Tests whether changing the wording of an exam question accidentally changes its predicted Bloom level. Gemini LLM rewrites your question 5 different ways while keeping the exact same meaning and cognitive rigor, then our trained ML pipeline classifies all 5 rewordings so you can verify classification stability."
            steps={[
              'Paste any exam question (or click a quick example below).',
              'Click "Generate 5 Rewordings & Check Stability".',
              'Check the Paraphrase Consistency Score (PCS) to see if all 5 stayed at the same Bloom level.',
            ]}
            poweredBy="Gemini 5x Paraphrase + Trained Bloom ML"
          />

          <div className="surface-card p-6 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="rob-question-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Original Question to Stress-Test
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Explain the working principle of virtual memory and demand paging in operating systems.',
                    'Compare B+ Trees and Hash Indexing for range queries in relational databases.',
                    'Design a fault-tolerant load balancer for microservices architecture.',
                  ].map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setField('robQuestion', sample)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                    >
                      Sample {i + 1}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="rob-question-input"
                rows={3}
                value={robQuestion}
                onChange={(e) => setField('robQuestion', e.target.value)}
                placeholder="Enter an engineering question to generate 5 reworded versions..."
                className="input-field resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-900 text-xs">
                <button
                  type="button"
                  onClick={() => setRobEngineMode('gemini')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    robEngineMode === 'gemini'
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Gemini API
                </button>
                <button
                  type="button"
                  onClick={() => setRobEngineMode('local_ml')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    robEngineMode === 'local_ml'
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Local ML (Flan-T5)
                </button>
              </div>
              <button
                type="button"
                disabled={loading || robQuestion.trim().length < 5}
                onClick={() =>
                  runAction(async () => {
                    const res = await labApi.testRobustness(robQuestion, robEngineMode);
                    setField('robResult', res);
                  })
                }
                className="btn-primary"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Rewording & Classifying...' : 'Generate 5 Rewordings & Check Stability'}
              </button>
            </div>

            {robResult && (
              <div className="space-y-5 pt-5 border-t border-slate-200 dark:border-slate-800">
                <GenerationSourceBadge
                  source={robResult.generation_source}
                  model={robResult.llm_model}
                  notice={robResult.llm_notice}
                />

                {/* Beginner-friendly Summary Scorecard */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="surface-muted p-4 space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      1. Original Question Level
                    </span>
                    <div className="flex items-center gap-2.5">
                      <BloomBadge level={robResult.baseline_level} name={robResult.baseline_name} size="lg" />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                        {Math.round(robResult.baseline_confidence * 100)}% confident
                      </span>
                    </div>
                  </div>

                  <div className="surface-muted p-4 space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      2. Paraphrase Consistency (PCS)
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {robResult.paraphrase_consistency_score}%
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        (
                        {robResult.paraphrase_results.filter((p) => p.match_baseline).length} of{' '}
                        {robResult.paraphrase_results.length} matched baseline)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          robResult.paraphrase_consistency_score >= 80
                            ? 'bg-emerald-500'
                            : robResult.paraphrase_consistency_score >= 50
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${robResult.paraphrase_consistency_score}%` }}
                      />
                    </div>
                  </div>

                  <div className="surface-muted p-4 space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      3. Stability Verdict
                    </span>
                    <div
                      className={`text-base font-bold ${
                        robResult.paraphrase_consistency_score >= 80
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : robResult.paraphrase_consistency_score >= 50
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {robResult.stability_status}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                      {robResult.paraphrase_consistency_score >= 80
                        ? 'Great! Your question wording clearly conveys its Bloom level even after heavy rephrasing.'
                        : 'Notice some rewordings shifted Bloom level — consider using a sharper primary action verb.'}
                    </p>
                  </div>
                </div>

                {/* 5 Reworded Cards */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    5 Reworded Variants Tested by Trained ML Pipeline
                  </h3>
                  {robResult.paraphrase_results.map((pr, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                            Rewording #{idx + 1}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-700/40">
                            {pr.variation_style || 'Academic Paraphrase'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                          {pr.paraphrase}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <BloomBadge level={pr.predicted_level} name={pr.predicted_name} />
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {Math.round(pr.confidence * 100)}%
                        </span>
                        {pr.match_baseline ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Same as Baseline
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
                            <AlertTriangle className="w-3.5 h-3.5" /> Shifted to L{pr.predicted_level}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyText(pr.paraphrase, `rob-${idx}`)}
                          className="btn-ghost px-2 py-1 text-xs"
                          title="Copy reworded question"
                        >
                          {copiedId === `rob-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: 6-LEVEL PROGRESSION STUDIO                                   */}
      {/* =================================================================== */}
      {activeTab === 'progression' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-progression"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="6-Level Studio"
            whatItDoes="Creates a full 6-question ladder spanning every Bloom's Taxonomy level (L1 Remember to L6 Create) for any syllabus topic. Gemini LLM writes original, domain-accurate exam questions, our trained ML model verifies every predicted Bloom level, and all 6 questions automatically save to your Question Bank, History, and Paper Studio."
            steps={[
              'Pick your Engineering Branch, Subject, and type a syllabus Topic.',
              'Click "Generate 6 Bloom Questions" (auto-save is enabled by default).',
              'Use generated questions directly in Paper Studio or Blueprint Optimiser.',
            ]}
            poweredBy="Gemini Question Generation + ML Verification + Auto-Sync"
          />

          <div className="surface-card p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SearchableSelect
                label="Engineering Branch"
                value={progBranch}
                onChange={(val) => {
                  const nextSubj = getSubjectsForBranch(val)[0] || 'Engineering';
                  setLabState((prev) => ({
                    ...prev,
                    progBranch: val,
                    progSubject: nextSubj,
                  }));
                }}
                options={buildBranchOptions(false)}
                placeholder="Search branch (CSE, ECE, MECH...)"
              />

              <SearchableSelect
                label="Subject"
                value={progSubject}
                onChange={(val) => setField('progSubject', val)}
                options={buildSubjectOptions(progBranch)}
                placeholder="Search or enter subject..."
              />

              <div>
                <label
                  htmlFor="prog-topic-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Syllabus Topic
                </label>
                <input
                  id="prog-topic-input"
                  type="text"
                  value={progTopic}
                  onChange={(e) => setField('progTopic', e.target.value)}
                  placeholder="e.g., Binary Search Trees, MOSFET, Normalization"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSaveProg}
                  onChange={(e) => setAutoSaveProg(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  Automatically save generated questions to <strong>Question Bank</strong>,{' '}
                  <strong>History</strong> &amp; <strong>Paper Studio Analyzed Questions</strong>
                </span>
              </label>

              <button
                type="button"
                disabled={loading || progTopic.trim().length < 2}
                onClick={() =>
                  runAction(async () => {
                    const res = await labApi.generateProgression({
                      topic: progTopic,
                      branch: progBranch,
                      subject: progSubject,
                      save_to_workspace: autoSaveProg,
                    });
                    setField('progResult', res);
                    refreshBankSummary();
                  })
                }
                className="btn-primary"
              >
                <Layers className="w-4 h-4" />
                {loading ? 'Generating 6 Bloom Levels...' : 'Generate 6 Bloom Questions'}
              </button>
            </div>

            {progResult && (
              <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <GenerationSourceBadge
                    source={progResult.generation_source}
                    model={progResult.llm_model}
                    notice={progResult.llm_notice}
                  />

                  {(progResult.saved_to_bank_count > 0 || progResult.saved_to_history_count > 0) && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Synced {progResult.saved_to_bank_count} to Question Bank &amp;{' '}
                        {progResult.saved_to_history_count} to History / Paper Studio
                      </span>
                      <Link
                        to="/question-bank"
                        className="underline ml-1 hover:text-emerald-900 dark:hover:text-white"
                      >
                        Bank
                      </Link>
                      <span>·</span>
                      <Link
                        to="/paper-studio"
                        className="underline hover:text-emerald-900 dark:hover:text-white"
                      >
                        Paper Studio
                      </Link>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {progResult.questions.map((item) => {
                    const mKey = `prog-${item.level}`;
                    const isAlreadySynced = Boolean(item.saved_question_bank_id) || manualSavedKeys[mKey];
                    return (
                      <div
                        key={item.level}
                        className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <BloomBadge level={item.level} name={item.level_name} />
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                                {item.suggested_marks || 8} Marks
                              </span>
                            </div>

                            {item.is_verified_alignment ? (
                              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                ML Verified ({Math.round((item.predicted_confidence || 0) * 100)}%)
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                ML Predicted: L{item.predicted_level} ({item.predicted_name})
                              </span>
                            )}
                          </div>

                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                            {item.question_text}
                          </p>

                          {item.cognitive_rationale && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                              {item.cognitive_rationale}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => handleCopyText(item.question_text, mKey)}
                            className="btn-ghost px-2.5 py-1 text-xs"
                          >
                            {copiedId === mKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy Question
                              </>
                            )}
                          </button>

                          {isAlreadySynced ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Saved to Workspace
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleManualSaveItem(mKey, {
                                  question_text: item.question_text,
                                  branch: progResult.branch,
                                  subject: progResult.subject,
                                  topic: progResult.topic,
                                  bloom_level: item.predicted_level || item.level,
                                  marks: item.suggested_marks || 8,
                                  source: 'lab_progression',
                                })
                              }
                              className="text-xs font-semibold text-brand-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" /> Save to Bank
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: QUESTION UPGRADER (ALL 6 LEVELS AT ONCE + WORKSPACE SYNC)    */}
      {/* =================================================================== */}
      {activeTab === 'upgrader' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-upgrader"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="Question Upgrader"
            whatItDoes="Take any seed question (for example a simple L1 definition) and automatically transform its exact concept across ALL 6 Bloom levels (Remember through Create) in one click. Gemini LLM rewrites each cognitive version, our trained ML model classifies every version, and all 6 save to your Question Bank, History, and Paper Studio."
            steps={[
              'Enter any base question you want to scale up or adapt across difficulties.',
              'Optionally hint the Branch/Subject, or leave it on Auto-detect.',
              'Click "Transform Into All 6 Bloom Levels" to get L1–L6 ready for exam setting.',
            ]}
            poweredBy="Gemini 6-Level Transform + Trained Bloom ML"
          />

          <div className="surface-card p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SearchableSelect
                label="Engineering Branch (Optional)"
                value={upgBranch}
                onChange={(val) => setLabState((prev) => ({ ...prev, upgBranch: val, upgSubject: '' }))}
                options={[
                  {
                    value: '',
                    label: 'Auto-detect branch from question',
                    hint: 'Recommended unless you want to lock a specific stream',
                    allowClearToDefault: true,
                  },
                  ...buildBranchOptions(false),
                ]}
                placeholder="Auto-detect or search branch..."
              />

              <SearchableSelect
                label="Subject Hint (Optional)"
                value={upgSubject}
                onChange={(val) => setField('upgSubject', val)}
                options={buildSubjectOptions(upgBranch || 'ALL', { includeAuto: true })}
                placeholder="Auto-detect or search subject..."
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="upg-question-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Seed Question to Transform Across L1–L6
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Define an operational amplifier.',
                    'List the ACID properties in a database management system.',
                    'Explain how Dijkstra shortest path algorithm works.',
                  ].map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setField('upgQuestion', sample)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                    >
                      Example {i + 1}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="upg-question-input"
                rows={3}
                value={upgQuestion}
                onChange={(e) => setField('upgQuestion', e.target.value)}
                placeholder="Paste a simple or low-level question to transform across all 6 Bloom levels..."
                className="input-field resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSaveUpg}
                  onChange={(e) => setAutoSaveUpg(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  Save all 6 transformed questions to <strong>Question Bank</strong>,{' '}
                  <strong>History</strong> &amp; <strong>Paper Studio Analyzed Questions</strong>
                </span>
              </label>

              <button
                type="button"
                disabled={loading || upgQuestion.trim().length < 5}
                onClick={() =>
                  runAction(async () => {
                    const res = await labApi.upgradeQuestion({
                      question_text: upgQuestion,
                      branch: upgBranch || null,
                      subject: upgSubject || null,
                      save_to_workspace: autoSaveUpg,
                    });
                    setField('upgResult', res);
                    refreshBankSummary();
                  })
                }
                className="btn-primary"
              >
                <ArrowUpRight className="w-4 h-4" />
                {loading ? 'Transforming Across All 6 Levels...' : 'Transform Into All 6 Bloom Levels'}
              </button>
            </div>

            {upgResult && (
              <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <GenerationSourceBadge
                    source={upgResult.generation_source}
                    model={upgResult.llm_model}
                    notice={upgResult.llm_notice}
                  />

                  {(upgResult.saved_to_bank_count > 0 || upgResult.saved_to_history_count > 0) && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Saved {upgResult.saved_to_bank_count} to Question Bank &amp;{' '}
                        {upgResult.saved_to_history_count} to Paper Studio Analyzed Panel
                      </span>
                      <Link
                        to="/paper-studio"
                        className="underline ml-1 hover:text-emerald-900 dark:hover:text-white"
                      >
                        Open Paper Studio
                      </Link>
                    </div>
                  )}
                </div>

                {/* Baseline Seed Question Summary */}
                <div className="surface-muted p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Original Seed Question · {upgResult.detected_branch} / {upgResult.detected_subject}
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {upgResult.original_question}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Detected Baseline:</span>
                    <BloomBadge
                      level={upgResult.current_bloom_level}
                      name={upgResult.current_bloom_name}
                    />
                  </div>
                </div>

                {/* All 6 Upgraded Level Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(upgResult.upgraded_levels || []).map((lvlItem) => {
                    const uKey = `upg-${lvlItem.target_bloom_level}`;
                    const isSynced = Boolean(lvlItem.saved_question_bank_id) || manualSavedKeys[uKey];
                    return (
                      <div
                        key={lvlItem.target_bloom_level}
                        className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <BloomBadge
                                level={lvlItem.target_bloom_level}
                                name={lvlItem.target_bloom_name}
                              />
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                                {lvlItem.suggested_marks || 8} Marks
                              </span>
                            </div>

                            {lvlItem.is_aligned ? (
                              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                ML Verified ({Math.round((lvlItem.predicted_confidence || 0) * 100)}%)
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                ML Predicted: L{lvlItem.predicted_bloom_level} ({lvlItem.predicted_bloom_name})
                              </span>
                            )}
                          </div>

                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                            {lvlItem.upgraded_question}
                          </p>

                          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs space-y-1">
                            <div className="text-slate-700 dark:text-slate-200">
                              <strong className="font-semibold">Cognitive Target:</strong>{' '}
                              {lvlItem.targeted_cognitive_operation}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">
                              <strong className="font-semibold">Pedagogical Shift:</strong>{' '}
                              {lvlItem.pedagogical_difference}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => handleCopyText(lvlItem.upgraded_question, uKey)}
                            className="btn-ghost px-2.5 py-1 text-xs"
                          >
                            {copiedId === uKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy
                              </>
                            )}
                          </button>

                          {isSynced ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Saved to Workspace
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleManualSaveItem(uKey, {
                                  question_text: lvlItem.upgraded_question,
                                  branch: upgResult.detected_branch,
                                  subject: upgResult.detected_subject,
                                  topic: 'Upgraded Prompt',
                                  bloom_level: lvlItem.predicted_bloom_level,
                                  marks: lvlItem.suggested_marks || 8,
                                  source: 'lab_upgrader',
                                })
                              }
                              className="text-xs font-semibold text-brand-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" /> Save to Bank
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: COMPOUND DECOMPOSER                                          */}
      {/* =================================================================== */}
      {activeTab === 'decompose' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-decompose"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="Compound Decomposer"
            whatItDoes="Long exam questions often pack multiple different tasks into one sentence (e.g., 'Define X, derive Y, and evaluate Z'). Gemini LLM cleanly separates the compound question into standalone sub-questions without breaking equations, and our trained ML model grades each sub-task separately."
            steps={[
              'Paste any long or multi-part exam question into the box.',
              'Click "Decompose & Grade Sub-Tasks".',
              'Inspect the Bloom level of each part plus the Highest Demand overall score.',
            ]}
            poweredBy="Gemini Linguistic Splitting + Per-Task ML"
          />

          <div className="surface-card p-6 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="dec-question-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Compound / Multi-Clause Question
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Explain the working principle of a transformer, derive its EMF equation, and calculate its efficiency under half-load.',
                    'Define normalization in DBMS, compare 3NF vs BCNF with an example, and design a normalized schema for a hospital system.',
                  ].map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setField('decQuestion', sample)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                    >
                      Compound Sample {i + 1}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="dec-question-input"
                rows={3}
                value={decQuestion}
                onChange={(e) => setField('decQuestion', e.target.value)}
                placeholder="Paste a compound question combining multiple verbs or clauses..."
                className="input-field resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-900 text-xs">
                <button
                  type="button"
                  onClick={() => setDecEngineMode('gemini')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    decEngineMode === 'gemini'
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Gemini API
                </button>
                <button
                  type="button"
                  onClick={() => setDecEngineMode('local_ml')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    decEngineMode === 'local_ml'
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Local ML (Flan-T5)
                </button>
              </div>
              <button
                type="button"
                disabled={loading || decQuestion.trim().length < 5}
                onClick={() =>
                  runAction(async () => {
                    const res = await labApi.decomposeQuestion(decQuestion, decEngineMode);
                    setField('decResult', res);
                  })
                }
                className="btn-primary"
              >
                <Split className="w-4 h-4" />
                {loading ? 'Decomposing & Grading...' : 'Decompose & Grade Sub-Tasks'}
              </button>
            </div>

            {decResult && (
              <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                <GenerationSourceBadge
                  source={decResult.generation_source}
                  model={decResult.llm_model}
                  notice={decResult.llm_notice}
                />

                <div className="surface-muted p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {decResult.is_compound
                          ? `Compound Question (${decResult.component_count} Sub-Tasks Found)`
                          : 'Single Atomic Task'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {decResult.decomposition_summary || decResult.aggregation_rule}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Overall Demand:
                    </span>
                    <BloomBadge
                      level={decResult.overall_bloom_level}
                      name={decResult.overall_bloom_name}
                      size="lg"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  {(decResult.components || []).map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-brand-600 dark:text-indigo-400 uppercase tabular-nums">
                            Part {idx + 1}
                          </span>
                          {c.task_role && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {c.task_role}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                          {c.sub_question}
                        </p>
                        {(c.detected_cues || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {(c.detected_cues || []).map((cue, cIdx) => (
                              <span
                                key={cIdx}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium"
                              >
                                verb: {cue}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <BloomBadge level={c.predicted_level} name={c.predicted_name} />
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {Math.round(c.confidence * 100)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(c.sub_question, `dec-${idx}`)}
                          className="btn-ghost px-2 py-1 text-xs"
                          title="Copy standalone sub-question"
                        >
                          {copiedId === `dec-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: BLUEPRINT OPTIMISER (STRICT TARGET SOLVER + SEARCHABLE UX)   */}
      {/* =================================================================== */}
      {activeTab === 'blueprint' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-blueprint"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="Blueprint Optimiser"
            whatItDoes="Automatically picks the best set of questions from your Question Bank to match your exact exam paper targets: total question count, total marks, and desired % per Bloom level (L1–L6). Instead of picking sequentially, our multi-pass optimiser solves for your exact Bloom percentage distribution and marks budget."
            steps={[
              'Search and pick a Branch & Subject (shows how many bank questions you have for each).',
              'Set Question Count, Total Marks, and customize Target Bloom % weights (or pick a preset).',
              'Click "Optimise Question Paper Set" to inspect Target vs Selected percentages.',
            ]}
            poweredBy="Target-Quota & Swap Solver + Question Bank"
          />

          <div className="surface-card p-6 space-y-5">
            {/* Searchable & Filterable Exam Config */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="bp-title-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Blueprint / Exam Title
                </label>
                <input
                  id="bp-title-input"
                  type="text"
                  value={bpTitle}
                  onChange={(e) => setField('bpTitle', e.target.value)}
                  className="input-field"
                />
              </div>

              <SearchableSelect
                label="Branch Pool"
                value={bpBranch}
                onChange={(val) => {
                  const firstSubj =
                    val === 'ALL' ? 'ALL' : getSubjectsForBranch(val)[0] || 'ALL';
                  setLabState((prev) => ({
                    ...prev,
                    bpBranch: val,
                    bpSubject: firstSubj,
                  }));
                }}
                options={buildBranchOptions(true)}
                placeholder="Search branch or choose All..."
                helperText={`${bankSummary.length} total question(s) in your Question Bank`}
              />

              <SearchableSelect
                label="Subject Filter (Searchable)"
                value={bpSubject}
                onChange={(val) => setField('bpSubject', val)}
                options={buildSubjectOptions(bpBranch, { includeAll: true })}
                placeholder="Type subject name to filter..."
                helperText="Sorted with your saved Question Bank subjects first"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="bp-marks-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Total Marks
                  </label>
                  <input
                    id="bp-marks-input"
                    type="number"
                    min={1}
                    value={bpTotalMarks}
                    onChange={(e) => setField('bpTotalMarks', e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bp-qs-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Questions
                  </label>
                  <input
                    id="bp-qs-input"
                    type="number"
                    min={1}
                    max={50}
                    value={bpTotalQs}
                    onChange={(e) => setField('bpTotalQs', e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Target Bloom Percentage Designer */}
            <div className="surface-muted p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-brand-500" />
                  <span>Target Bloom&apos;s Taxonomy Distribution (%)</span>
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-full tabular-nums ${
                      Math.abs(bpTotalPct - 100) < 0.5
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    Total: {Math.round(bpTotalPct)}%
                  </span>
                  {Math.abs(bpTotalPct - 100) >= 0.5 && (
                    <button
                      type="button"
                      onClick={normalizeBpTargets}
                      className="text-[11px] font-semibold text-brand-600 dark:text-indigo-400 hover:underline"
                    >
                      Normalize to 100%
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BP_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setField('bpTargets', preset.targets)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-[#0f172d] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-400 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {BLOOM_LEVELS.map((b) => (
                  <div
                    key={b.level}
                    className="rounded-xl bg-white dark:bg-[#0b1326] border border-slate-200/80 dark:border-slate-700/70 p-2.5"
                  >
                    <label
                      htmlFor={`bp-target-${b.level}`}
                      className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      <span>
                        {b.short} {b.name}
                      </span>
                      <span className="text-[11px] text-slate-400">%</span>
                    </label>
                    <input
                      id={`bp-target-${b.level}`}
                      type="number"
                      min={0}
                      max={100}
                      value={bpTargets[b.level] ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setField('bpTargets', { ...bpTargets, [b.level]: val });
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-brand-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tip: Questions generated in <strong>6-Level Studio</strong> and{' '}
                <strong>Question Upgrader</strong> are automatically available in this optimisation pool!
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runAction(async () => {
                    const res = await labApi.optimizeBlueprint({
                      blueprint_title: bpTitle,
                      branch: bpBranch,
                      subject: bpSubject,
                      total_marks: Number(bpTotalMarks) || 50,
                      total_questions: Number(bpTotalQs) || 5,
                      target_bloom_distribution: BLOOM_LEVELS.map((b) => ({
                        bloom_level: b.level,
                        target_percentage: Number(bpTargets[b.level] || 0),
                      })),
                    });
                    setField('bpResult', res);
                  })
                }
                className="btn-primary"
              >
                <ListChecks className="w-4 h-4" />
                {loading ? 'Optimising Selection...' : 'Optimise Question Paper Set'}
              </button>
            </div>

            {bpResult && (
              <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                {/* Feasibility & Alignment Summary */}
                <div
                  className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    bpResult.is_feasible
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  <div className="space-y-0.5 text-sm">
                    <div className="font-bold">
                      {bpResult.is_feasible
                        ? `Optimised Set Ready: ${bpResult.total_questions_selected} Questions · ${bpResult.total_marks_selected} Total Marks`
                        : 'Insufficient Questions in Selected Pool'}
                    </div>
                    <div className="text-xs opacity-90">
                      Pool examined: {bpResult.available_pool_count} question(s).{' '}
                      {bpResult.missing_requirements_explanation ||
                        'Exact Bloom targets and marks balance achieved cleanly.'}
                    </div>
                  </div>
                  {bpResult.is_feasible && (
                    <div className="shrink-0 flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[11px] uppercase tracking-wider font-semibold opacity-80">
                          Bloom Fit Score
                        </div>
                        <div className="text-xl font-extrabold tabular-nums">
                          {bpResult.bloom_alignment_score}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Target % vs Selected Actual % Grid */}
                {bpResult.is_feasible && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {BLOOM_LEVELS.map((b) => {
                      const targetP = bpResult.target_bloom_distribution?.[b.name] ?? bpTargets[b.level] ?? 0;
                      const actualP = bpResult.actual_bloom_distribution?.[b.name] ?? 0;
                      const actualC = bpResult.actual_bloom_counts?.[b.name] ?? 0;
                      return (
                        <div
                          key={b.level}
                          className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-700 dark:text-slate-200">
                              {b.short} {b.name}
                            </span>
                            <span className="text-slate-400 tabular-nums">{actualC} Qs</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400">Target: {targetP}%</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              Got: {actualP}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${b.barClass}`}
                              style={{ width: `${Math.min(100, actualP)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Questions */}
                <div className="space-y-2.5">
                  {bpResult.selected_questions.map((q, idx) => (
                    <div
                      key={q.id || idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            Q{idx + 1}.
                          </span>
                          <span>{q.branch}</span>
                          <span>·</span>
                          <span>{q.subject}</span>
                          {q.topic && (
                            <>
                              <span>·</span>
                              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                                {q.topic}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {q.question_text}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                          {q.marks} Marks
                        </span>
                        <BloomBadge level={q.bloom_level} name={q.bloom_name} size="sm" />
                        <button
                          type="button"
                          onClick={() => handleCopyText(q.question_text, `bp-${idx}`)}
                          className="btn-ghost px-2 py-1 text-xs"
                          title="Copy question"
                        >
                          {copiedId === `bp-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 6: DUPLICATE & QUALITY AUDIT                                    */}
      {/* =================================================================== */}
      {activeTab === 'similarity' && (
        <div
          role="tabpanel"
          aria-labelledby="tab-similarity"
          className="space-y-5"
        >
          <FeatureGuideCard
            title="Duplicate & Quality Audit"
            whatItDoes="Reviews your candidate question for common authoring flaws (too brief, too long, vague grading terms, or compound tasks) and scans your Question Bank & past History using TF-IDF cosine similarity to catch near-duplicate questions before they appear on an exam."
            steps={[
              'Paste a candidate exam question into the box.',
              'Click "Run Quality & Duplicate Audit".',
              'Review your 0–100 Clarity Score, warnings, and similar saved questions.',
            ]}
            poweredBy="NLP Clarity Audit + TF-IDF Similarity Search"
          />

          <div className="surface-card p-6 space-y-5">
            <div>
              <label
                htmlFor="sim-question-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Question to Audit for Quality &amp; Duplication
              </label>
              <textarea
                id="sim-question-input"
                rows={3}
                value={simQuestion}
                onChange={(e) => setField('simQuestion', e.target.value)}
                placeholder="Paste a question to check clarity, vagueness, compound traps, and Question Bank overlap..."
                className="input-field resize-y"
              />
            </div>

            <button
              type="button"
              disabled={loading || simQuestion.trim().length < 5}
              onClick={() =>
                runAction(async () => {
                  const res = await labApi.checkSimilarity(simQuestion, 0.35);
                  setField('simResult', res);
                })
              }
              className="btn-primary"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Auditing...' : 'Run Quality & Duplicate Audit'}
            </button>

            {simResult && (
              <div className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Clarity Quality Score
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {simResult.quality_score}/100
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          simResult.quality_score >= 85
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {simResult.quality_status}
                      </span>
                    </div>
                  </div>

                  <div className="surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Word Count &amp; Structure
                    </span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {simResult.word_count} words ·{' '}
                      {simResult.is_compound ? 'Multi-Task' : 'Atomic'}
                    </div>
                  </div>

                  <div className="surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Near-Duplicates Found
                    </span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {simResult.matches_found} match(es)
                    </div>
                  </div>
                </div>

                {(simResult.ambiguity_flags || []).length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Authoring Diagnostics
                    </h3>
                    {(simResult.ambiguity_flags || []).map((f, i) => (
                      <div
                        key={i}
                        className="text-xs px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/70 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Clean question! Zero ambiguity, verbosity, or vagueness flags found.
                  </div>
                )}

                {(simResult.matches || []).length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Similar Questions in Bank &amp; History
                    </h3>
                    {(simResult.matches || []).map((m) => (
                      <div
                        key={m.id || m.record_id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0b1326]/90 p-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                            {m.question_text}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {m.subject} · {m.bloom_name}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 tabular-nums">
                          {Math.round((m.similarity_score || 0) * 100)}% overlap
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CognitiveLabPage() {
  const { resetLabState } = useWorkspaceState();
  return (
    <LabErrorBoundary onReset={resetLabState}>
      <CognitiveLabInner />
    </LabErrorBoundary>
  );
}
