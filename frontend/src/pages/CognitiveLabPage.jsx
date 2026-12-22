import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookmarkPlus,
  CheckCircle2,
  FlaskConical,
  Layers,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Split,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspaceState } from '../contexts/WorkspaceStateContext';
import { getErrorMessage, labApi, questionBankApi } from '../services/api';
import { BLOOM_LEVELS } from '../utils/bloom';
import { BloomBadge } from '../components/BloomBadge';

const TABS = [
  { id: 'robustness', label: 'Robustness Engine', icon: ShieldCheck },
  { id: 'progression', label: '6-Level Studio', icon: Layers },
  { id: 'upgrader', label: 'Question Upgrader', icon: ArrowUpRight },
  { id: 'decompose', label: 'Compound Decomposer', icon: Split },
  { id: 'blueprint', label: 'Blueprint Optimiser', icon: ListChecks },
  { id: 'similarity', label: 'Duplicate & Quality', icon: Sparkles },
];

export default function CognitiveLabPage() {
  const { capabilities } = useAuth();
  const { labState, setLabState, resetLabState } = useWorkspaceState();
  const {
    activeTab,
    robQuestion,
    robResult,
    progTopic,
    progBranch,
    progSubject,
    progResult,
    upgQuestion,
    upgTarget,
    upgResult,
    decQuestion,
    decResult,
    bpTitle,
    bpBranch,
    bpSubject,
    bpTotalMarks,
    bpTotalQs,
    bpResult,
    simQuestion,
    simResult,
  } = labState;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const patchLab = (updates) => setLabState((prev) => ({ ...prev, ...updates }));

  const taxonomy = capabilities?.engineering_taxonomy || {};
  const branches = capabilities?.engineering_branches || [];

  const saveQuestionToBank = async (text, level, subj, br) => {
    setNotice('');
    try {
      await questionBankApi.create({
        question_text: text,
        bloom_level: level,
        subject: subj || 'Engineering',
        branch: br || 'CSE',
        source: 'generated',
      });
      setNotice('Saved question to your Question Bank for reuse.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const runAction = async (fn) => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const hasAnyLabResult = Boolean(
    robResult || progResult || upgResult || decResult || bpResult || simResult
  );

  const clearActiveTabResult = () => {
    setError('');
    setNotice('');
    if (activeTab === 'robustness') patchLab({ robQuestion: '', robResult: null });
    else if (activeTab === 'progression') patchLab({ progTopic: '', progResult: null });
    else if (activeTab === 'upgrader') patchLab({ upgQuestion: '', upgResult: null });
    else if (activeTab === 'decompose') patchLab({ decQuestion: '', decResult: null });
    else if (activeTab === 'blueprint') patchLab({ bpResult: null });
    else if (activeTab === 'similarity') patchLab({ simQuestion: '', simResult: null });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FlaskConical className="w-6 h-6 text-brand-600" />
            Cognitive Intelligence Lab
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Offline template-assisted &amp; trained-ML workbench: stress-test paraphrase sensitivity, elevate cognitive levels, decompose compound prompts, and build feasible exam blueprints.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearActiveTabResult}
            className="btn-secondary text-xs text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Tab
          </button>
          {hasAnyLabResult && (
            <button
              type="button"
              onClick={() => {
                resetLabState();
                setError('');
                setNotice('');
              }}
              className="btn-secondary text-xs"
            >
              Reset All Lab Tabs
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => {
              patchLab({ activeTab: id });
              setError('');
              setNotice('');
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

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

      {/* TAB 1: ROBUSTNESS ENGINE */}
      {activeTab === 'robustness' && (
        <div className="surface-card p-6 space-y-5">
          <div className="space-y-3">
            <label htmlFor="rob-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Question to Stress-Test for Wording Sensitivity
            </label>
            <textarea
              id="rob-input"
              rows={3}
              value={robQuestion}
              onChange={(e) => patchLab({ robQuestion: e.target.value })}
              placeholder="Enter a question to test robustness across paraphrases..."
              className="input-field"
            />
            <button
              type="button"
              disabled={loading || robQuestion.trim().length < 5}
              onClick={() => runAction(async () => patchLab({ robResult: await labApi.testRobustness(robQuestion) }))}
              className="btn-primary"
            >
              {loading ? 'Testing Paraphrases...' : 'Run Robustness Test (PCS)'}
            </button>
          </div>

          {robResult && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="surface-muted p-4">
                  <div className="text-xs text-slate-500">Paraphrase Consistency Score</div>
                  <div className="text-2xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                    {robResult.paraphrase_consistency_score.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {robResult.prediction_agreement_count} / {robResult.total_paraphrases} consistent
                  </div>
                </div>
                <div className="surface-muted p-4">
                  <div className="text-xs text-slate-500">Baseline Prediction</div>
                  <div className="mt-1">
                    <BloomBadge level={robResult.original_bloom_level} name={robResult.original_bloom_name} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono">
                    {Math.round(robResult.original_confidence * 100)}% confidence
                  </div>
                </div>
                <div className="surface-muted p-4">
                  <div className="text-xs text-slate-500">Confidence Std Dev</div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                    ±{robResult.confidence_variation.toFixed(3)}
                  </div>
                </div>
              </div>

              {robResult.robustness_warning && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs border border-amber-200 dark:border-amber-800">
                  {robResult.robustness_warning}
                </div>
              )}

              <div className="space-y-2">
                {robResult.paraphrase_results.map((p, idx) => (
                  <div key={idx} className="surface-muted p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs text-slate-700 dark:text-slate-200">&ldquo;{p.paraphrase}&rdquo;</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <BloomBadge level={p.predicted_bloom_level} name={p.predicted_bloom_name} size="sm" />
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${p.is_consistent ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'}`}>
                        {p.is_consistent ? 'Matches Baseline' : 'Shifted'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SIX-LEVEL PROGRESSION STUDIO */}
      {activeTab === 'progression' && (
        <div className="surface-card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Topic *</label>
              <input
                type="text"
                value={progTopic}
                onChange={(e) => patchLab({ progTopic: e.target.value })}
                className="input-field"
                placeholder="e.g., Dijkstra's Algorithm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={progBranch}
                onChange={(e) => {
                  const b = e.target.value;
                  const firstSubj = Object.keys(taxonomy[b]?.subjects || {})[0];
                  patchLab({
                    progBranch: b,
                    ...(firstSubj ? { progSubject: firstSubj } : {}),
                  });
                }}
                className="input-field"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>{b.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={progSubject}
                onChange={(e) => patchLab({ progSubject: e.target.value })}
                className="input-field"
              >
                {Object.keys(taxonomy[progBranch]?.subjects || {}).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || progTopic.trim().length < 2}
            onClick={() =>
              runAction(async () =>
                patchLab({
                  progResult: await labApi.generateProgression({
                    topic: progTopic,
                    subject: progSubject,
                    branch: progBranch,
                  }),
                })
              )
            }
            className="btn-primary"
          >
            {loading ? 'Generating & Verifying...' : 'Generate 6-Level Progression'}
          </button>

          {progResult && (
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Classifier Intent Alignment: <span className="font-mono text-brand-600">{progResult.overall_alignment_score.toFixed(1)}%</span> (Template suggestions verified against trained model; review before use)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {progResult.questions.map((q) => (
                  <div key={q.intended_bloom_level} className="surface-muted p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-slate-500">
                        Intended: L{q.intended_bloom_level} {q.intended_bloom_name}
                      </span>
                      <BloomBadge level={q.predicted_bloom_level} name={`Model: ${q.predicted_bloom_name}`} size="sm" />
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">{q.question_text}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className={`text-[11px] font-semibold ${q.matches_intent ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {q.matches_intent ? 'Matches Target' : 'Model Predicts Adjacent Level'}
                      </span>
                      <button
                        type="button"
                        onClick={() => saveQuestionToBank(q.question_text, q.intended_bloom_level, progSubject, progBranch)}
                        className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        Save to Bank
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: QUESTION UPGRADER */}
      {activeTab === 'upgrader' && (
        <div className="surface-card p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Original Question</label>
            <textarea
              rows={3}
              value={upgQuestion}
              onChange={(e) => patchLab({ upgQuestion: e.target.value })}
              placeholder="Enter an existing question to elevate to a target Bloom level..."
              className="input-field"
            />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-semibold mb-1">Target Bloom Level</label>
              <select
                value={upgTarget}
                onChange={(e) => patchLab({ upgTarget: Number(e.target.value) })}
                className="input-field"
              >
                {BLOOM_LEVELS.map((b) => (
                  <option key={b.level} value={b.level}>
                    Level {b.level} — {b.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={loading || upgQuestion.trim().length < 5}
              onClick={() =>
                runAction(async () =>
                  patchLab({
                    upgResult: await labApi.upgradeQuestion({
                      question_text: upgQuestion,
                      target_bloom_level: upgTarget,
                    }),
                  })
                )
              }
              className="btn-primary"
            >
              {loading ? 'Transforming...' : 'Transform & Verify'}
            </button>
          </div>

          {upgResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="surface-muted p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase text-slate-500">Original Question</span>
                  <BloomBadge level={upgResult.current_bloom_level} name={upgResult.current_bloom_name} size="sm" />
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{upgResult.original_question}</p>
              </div>
              <div className="surface-muted p-4 space-y-2 border-brand-200 dark:border-brand-800">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase text-brand-600">Suggested Transformation</span>
                  <BloomBadge level={upgResult.modified_predicted_level} name={upgResult.modified_predicted_name} size="sm" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{upgResult.modified_question}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {upgResult.pedagogical_difference} · {upgResult.targeted_cognitive_operation}
                </p>
                <button
                  type="button"
                  onClick={() => saveQuestionToBank(upgResult.modified_question, upgResult.target_bloom_level)}
                  className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1 pt-1"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Approve &amp; Save to Question Bank
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COMPOUND DECOMPOSER */}
      {activeTab === 'decompose' && (
        <div className="surface-card p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Compound / Multi-Part Question</label>
            <textarea
              rows={3}
              value={decQuestion}
              onChange={(e) => patchLab({ decQuestion: e.target.value })}
              placeholder="Enter a multi-instruction question containing multiple verbs/clauses..."
              className="input-field"
            />
          </div>
          <button
            type="button"
            disabled={loading || decQuestion.trim().length < 5}
            onClick={() => runAction(async () => patchLab({ decResult: await labApi.decomposeQuestion(decQuestion) }))}
            className="btn-primary"
          >
            {loading ? 'Decomposing...' : 'Decompose & Classify Components'}
          </button>

          {decResult && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Detected {decResult.num_components} task component(s) · Policy: <code>{decResult.overall_aggregation_policy}</code>
                </span>
                <BloomBadge level={decResult.dominant_bloom_level} name={`Overall: ${decResult.dominant_bloom_name}`} />
              </div>
              <div className="space-y-2.5">
                {decResult.components.map((c) => (
                  <div key={c.component_index} className="surface-muted p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-brand-600">
                        Component #{c.component_index} · Cue: &ldquo;{c.cognitive_cue}&rdquo;
                      </span>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 mt-0.5">{c.sub_text}</p>
                    </div>
                    <BloomBadge level={c.predicted_bloom_level} name={c.predicted_bloom_name} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: BLUEPRINT OPTIMISER */}
      {activeTab === 'blueprint' && (
        <div className="surface-card p-6 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selects eligible questions strictly from your saved Question Bank without inventing new questions.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Blueprint Title</label>
              <input
                type="text"
                value={bpTitle}
                onChange={(e) => patchLab({ bpTitle: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={bpBranch}
                onChange={(e) => {
                  const b = e.target.value;
                  const firstSubj = Object.keys(taxonomy[b]?.subjects || {})[0];
                  patchLab({
                    bpBranch: b,
                    ...(firstSubj ? { bpSubject: firstSubj } : {}),
                  });
                }}
                className="input-field"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>{b.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={bpSubject}
                onChange={(e) => patchLab({ bpSubject: e.target.value })}
                className="input-field"
              >
                {Object.keys(taxonomy[bpBranch]?.subjects || {}).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Questions</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={bpTotalQs}
                  onChange={(e) => patchLab({ bpTotalQs: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Marks</label>
                <input
                  type="number"
                  min={5}
                  value={bpTotalMarks}
                  onChange={(e) => patchLab({ bpTotalMarks: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              runAction(async () =>
                patchLab({
                  bpResult: await labApi.optimizeBlueprint({
                    title: bpTitle,
                    branch: bpBranch,
                    subject: bpSubject,
                    total_marks: bpTotalMarks,
                    total_questions: bpTotalQs,
                    target_bloom_distribution: [
                      { bloom_level: 1, target_percentage: 20 },
                      { bloom_level: 2, target_percentage: 20 },
                      { bloom_level: 3, target_percentage: 30 },
                      { bloom_level: 4, target_percentage: 20 },
                      { bloom_level: 5, target_percentage: 10 },
                    ],
                  }),
                })
              )
            }
            className="btn-primary"
          >
            {loading ? 'Solving Blueprint...' : 'Generate Feasible Paper Blueprint'}
          </button>

          {bpResult && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${bpResult.is_feasible ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  Constraint Status: {bpResult.constraint_status}
                </span>
                {bpResult.is_feasible && (
                  <span className="text-xs font-mono">Total Selected Marks: {bpResult.total_marks}</span>
                )}
              </div>
              {bpResult.missing_requirements_explanation ? (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs">
                  {bpResult.missing_requirements_explanation} Add matching questions in Question Bank or Cognitive Studio first.
                </div>
              ) : (
                <div className="space-y-2">
                  {bpResult.selected_questions.map((sq, idx) => (
                    <div key={sq.question_id} className="surface-muted p-3 flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-mono font-bold mr-2">Q{idx + 1}.</span>
                        {sq.question_text}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <BloomBadge level={sq.bloom_level} name={sq.bloom_name} size="sm" />
                        <span className="font-mono text-xs">{sq.marks}M</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: DUPLICATE & QUALITY */}
      {activeTab === 'similarity' && (
        <div className="surface-card p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Question to Audit Against Question Bank &amp; History</label>
            <textarea
              rows={3}
              value={simQuestion}
              onChange={(e) => patchLab({ simQuestion: e.target.value })}
              placeholder="Paste a question to check for duplicates, semantic similarity, or structural quality warnings..."
              className="input-field"
            />
          </div>
          <button
            type="button"
            disabled={loading || simQuestion.trim().length < 5}
            onClick={() => runAction(async () => patchLab({ simResult: await labApi.checkSimilarity(simQuestion) }))}
            className="btn-primary"
          >
            {loading ? 'Checking Corpus...' : 'Run Duplicate & Quality Audit'}
          </button>

          {simResult && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-2">
                {simResult.quality_findings.map((f, i) => (
                  <div key={i} className="surface-muted p-3 text-xs">
                    <strong className="font-mono mr-2">[{f.code}]</strong>
                    {f.message}
                  </div>
                ))}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Similarity Matches ({simResult.matches.length} found out of {simResult.compared_records_count} saved records)
              </div>
              {simResult.matches.map((m) => (
                <div key={m.record_id} className="surface-muted p-3 flex justify-between gap-3 text-xs">
                  <span>{m.question_text}</span>
                  <span className="font-mono font-bold shrink-0">
                    {Math.round(m.similarity_score * 100)}% ({m.match_type})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
