import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  GraduationCap,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useWorkspaceState } from '../contexts/WorkspaceStateContext';
import { publicApi, getErrorMessage } from '../services/api';
import { BLOOM_LEVELS, SAMPLE_QUESTIONS } from '../utils/bloom';
import PredictionResultCard from '../components/PredictionResultCard';
import AuroraButton from '../components/AuroraButton';

export default function HomePage() {
  const { isAuthenticated, user, capabilities } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { guestState, setGuestState, resetGuestState } = useWorkspaceState();
  const { questionText, branch, subject, marks, result } = guestState;

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const patchGuest = (updates) => setGuestState((prev) => ({ ...prev, ...updates }));

  const taxonomy = capabilities?.engineering_taxonomy || {};
  const availableSubjects =
    branch && taxonomy[branch] ? Object.keys(taxonomy[branch].subjects || {}) : [];

  const handleAnalyze = async (e) => {
    e.preventDefault();
    const trimmed = questionText.trim();
    if (trimmed.length < 2) {
      setError('Please enter a valid educational or engineering exam question.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const payload = {
        question_text: trimmed,
        branch: branch || null,
        subject: subject || null,
        marks: marks ? Number(marks) : null,
        save_to_history: false,
      };
      const data = await publicApi.analyzeGuest(payload);
      patchGuest({ result: data });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const applySample = (sample) => {
    patchGuest({
      questionText: sample.text,
      branch: sample.branch || '',
      subject: '',
    });
    setError('');
  };

  const handleClearGuest = () => {
    resetGuestState();
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col app-canvas-backdrop">
      {/* Adaptive Frosted Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-700/80 bg-white/70 dark:bg-[#1c212b]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 via-indigo-600 to-teal-500 flex items-center justify-center text-white shadow-glow">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white">
                Question Intelligence System
              </span>
              <span className="hidden md:inline-block ml-2 text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#2a3140] border border-slate-200/80 dark:border-slate-600/80 text-slate-600 dark:text-indigo-300">
                v{capabilities?.version || '2.0.0'}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary">
            <a href="#analyzer" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              Analyzer
            </a>
            <a href="#how-it-works" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              How It Works
            </a>
            <a href="#bloom-framework" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              Bloom&apos;s Taxonomy
            </a>
            <a href="#domains" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              Supported Domains
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <AuroraButton
              type="button"
              variant="secondary"
              size="sm"
              hueOffset={5}
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-brand-600" />}
            </AuroraButton>

            {isAuthenticated ? (
              <AuroraButton to="/dashboard" variant="primary" size="sm" hueOffset={0}>
                Workspace ({user?.name?.split(' ')[0]})
                <ArrowRight className="w-4 h-4" />
              </AuroraButton>
            ) : (
              <>
                <AuroraButton to="/login" variant="secondary" size="sm" hueOffset={2}>
                  Login
                </AuroraButton>
                <AuroraButton to="/signup" variant="primary" size="sm" hueOffset={0}>
                  Sign Up
                </AuroraButton>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero & Live Public Analyzer */}
        <section id="analyzer" className="relative py-10 sm:py-14 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto space-y-8 relative">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50/90 dark:bg-indigo-500/15 border border-brand-200/80 dark:border-indigo-400/30 text-brand-700 dark:text-indigo-200 text-xs font-bold shadow-sm">
                <BrainCircuit className="w-4 h-4 text-brand-600 dark:text-indigo-400" aria-hidden="true" />
                <span>CogBench-Trained · Engineering Academics Ready · Zero External LLM Dependency</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                Beyond Bloom Classification:{' '}
                <span className="bg-gradient-to-r from-brand-600 via-indigo-500 to-teal-400 bg-clip-text text-transparent">
                  Explainable Question Intelligence
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Estimate Revised Bloom&apos;s Taxonomy cognitive demand, detect Engineering branches, courses &amp;
                syllabus topics, inspect feature-level model evidence, and evaluate prediction reliability — instantly.
              </p>
            </div>

            {/* Guest Single-Question Analyzer Card */}
            <div className="surface-card p-5 sm:p-7 space-y-5 border-brand-200/50 dark:border-indigo-500/25 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Public Single-Question Analyzer
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Try the live trained ML pipeline without signing in. Guest inputs are not saved by default.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                    Try sample:
                  </span>
                  {SAMPLE_QUESTIONS.map((s, sIdx) => (
                    <AuroraButton
                      key={s.label}
                      type="button"
                      variant="secondary"
                      size="2xs"
                      hueOffset={sIdx}
                      onClick={() => applySample(s)}
                    >
                      {s.label}
                    </AuroraButton>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAnalyze} className="space-y-4">
                <div>
                  <label htmlFor="guest-question" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Question Text *
                  </label>
                  <textarea
                    id="guest-question"
                    rows={3}
                    value={questionText}
                    onChange={(e) => patchGuest({ questionText: e.target.value })}
                    placeholder="Enter an exam or assignment question (e.g., 'Design a 4-bit synchronous binary counter using JK flip-flops...')"
                    className="input-field resize-y text-sm sm:text-base"
                    maxLength={5000}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="guest-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Engineering Branch (Optional)
                    </label>
                    <select
                      id="guest-branch"
                      value={branch}
                      onChange={(e) => patchGuest({ branch: e.target.value, subject: '' })}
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
                    <label htmlFor="guest-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Subject / Course (Optional)
                    </label>
                    <select
                      id="guest-subject"
                      value={subject}
                      onChange={(e) => patchGuest({ subject: e.target.value })}
                      className="input-field"
                      disabled={!branch}
                    >
                      <option value="">{branch ? 'Auto-Detect Subject' : 'Auto-Detect (or select branch)'}</option>
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="guest-marks" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Assigned Marks (Optional)
                    </label>
                    <input
                      id="guest-marks"
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={marks}
                      onChange={(e) => patchGuest({ marks: e.target.value })}
                      placeholder="e.g., 10"
                      className="input-field"
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Subject selector serves as context metadata and never alters the text-based Bloom classification model.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {(questionText || result) && (
                      <AuroraButton
                        type="button"
                        variant="secondary"
                        tone="rose"
                        size="sm"
                        hueOffset={5}
                        onClick={handleClearGuest}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Clear &amp; Reset
                      </AuroraButton>
                    )}
                    <AuroraButton
                      type="submit"
                      disabled={analyzing}
                      size="md"
                      hueOffset={2}
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      {analyzing ? 'Running ML Inference...' : 'Analyze Cognitive Demand'}
                    </AuroraButton>
                  </div>
                </div>
              </form>
            </div>

            {/* Live Prediction Result */}
            {result && <PredictionResultCard result={result} />}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-12 px-4 sm:px-6 border-t border-slate-200/80 dark:border-slate-700/75 bg-white/35 dark:bg-[#1f2531]/65 backdrop-blur-[2px]">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                How the Prediction &amp; Reliability Pipeline Works
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Built around validated CogBench &amp; Engineering corpora with explicit uncertainty checks instead of fragile verb lookup rules.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Conservative Preprocessing',
                  desc: 'Preserves task phrasing, mathematical notation, operators, and negations across training and inference.',
                  icon: BookOpen,
                },
                {
                  step: '02',
                  title: 'Soft-Voting NLP Ensemble',
                  desc: 'Combines Word + Char TF-IDF n-grams and 32 position-weighted cognitive structural cues.',
                  icon: BrainCircuit,
                },
                {
                  step: '03',
                  title: 'Calibration & OOD Checks',
                  desc: 'Evaluates calibrated probabilities and curriculum similarity to flag Caution or Manual Review.',
                  icon: ShieldCheck,
                },
                {
                  step: '04',
                  title: 'Engineering Hierarchy',
                  desc: 'Resolves Engineering Branch, Subject, and Syllabus Topic across 6 streams and 25+ courses.',
                  icon: GraduationCap,
                },
              ].map((item) => (
                <div key={item.step} className="kpi-card space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-brand-50 dark:bg-indigo-500/15 text-brand-700 dark:text-indigo-300 border border-brand-200/60 dark:border-indigo-500/30">
                      STEP {item.step}
                    </span>
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#2d3546] text-brand-600 dark:text-indigo-400">
                      <item.icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">{item.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Six Bloom Levels */}
        <section id="bloom-framework" className="py-12 px-4 sm:px-6 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="max-w-6xl mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Revised Bloom&apos;s Taxonomy Six-Class Framework
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Consistent ordinal classification used across training, inference, analytics, and assessment blueprints.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BLOOM_LEVELS.map((b) => (
                <div key={b.level} className="surface-card overflow-hidden hover:-translate-y-0.5 transition-all">
                  <div className="h-1 w-full" style={{ backgroundColor: b.color }} />
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-2 text-xs font-bold px-2.5 py-1 rounded-full text-white shadow-sm"
                        style={{ backgroundColor: b.color }}
                      >
                        Level {b.level} · {b.name}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{b.operation}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                      Example: &ldquo;{b.example}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Supported Domains & Educator Tools */}
        <section id="domains" className="py-12 px-4 sm:px-6 border-t border-slate-200/80 dark:border-slate-700/75 bg-white/35 dark:bg-[#1f2531]/65 backdrop-blur-[2px]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Supported Engineering Branches &amp; Academic Domains
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Trained on CogBench across 16 multi-disciplinary subjects and extended with hierarchical Engineering curriculum profiles:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(capabilities?.engineering_branches || []).map((b) => (
                  <div key={b.code} className="surface-muted p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-brand-700 dark:text-brand-300">{b.code}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{b.name}</div>
                    </div>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      {b.subjects_count} courses
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-card p-6 space-y-5 border-brand-200 dark:border-brand-800/70">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Unlock Educator &amp; Assessment Workspace</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Sign up for full paper analysis &amp; Cognitive Lab
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {[
                  { icon: FileSpreadsheet, text: 'Batch CSV upload with column mapping & blank-row flagging' },
                  { icon: FileText, text: 'PDF exam paper segmentation, marks extraction & review screen' },
                  { icon: BarChart3, text: 'Marks-weighted Bloom analytics & downloadable CSV/PDF reports' },
                  { icon: FlaskConical, text: 'Cognitive Robustness testing, Upgrader, Decomposition & Blueprint Optimiser' },
                  { icon: CheckCircle2, text: 'Personal Question Bank, History & Human–AI Feedback Review Queue' },
                ].map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <f.icon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{f.text}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <AuroraButton
                  to={isAuthenticated ? '/dashboard' : '/signup'}
                  variant="primary"
                  size="md"
                  hueOffset={1}
                >
                  {isAuthenticated ? 'Go to Dashboard' : 'Create Free Educator Account'}
                  <ArrowRight className="w-4 h-4" />
                </AuroraButton>
                {!isAuthenticated && (
                  <AuroraButton to="/login" variant="secondary" size="md" hueOffset={3}>
                    Sign In
                  </AuroraButton>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Attribution & Limitations Footer (prompt.md Section 7.5 & 25.1) */}
      <footer className="border-t border-slate-200/80 dark:border-slate-700/80 py-8 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400 bg-white/80 dark:bg-[#181c25]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Question Intelligence System — Explainable Assessment Analytics
            </p>
            <p>
              Dataset attribution: CogBench (CC BY 4.0) · Note: CogBench contains predominantly silver-labelled items (~26,360) alongside 739 human-derived items. Predictions estimate suggested cognitive demand and assist, never replace, educator judgement.
            </p>
          </div>
          <div className="shrink-0 font-mono text-[11px]">
            Model v{capabilities?.version || '2.0.0'}
          </div>
        </div>
      </footer>
    </div>
  );
}
