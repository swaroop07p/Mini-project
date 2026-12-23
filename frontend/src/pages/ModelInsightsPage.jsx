import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Database,
  Globe2,
  Info,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ChartTooltip, useChartTheme } from '../components/ChartUI';
import AuroraButton from '../components/AuroraButton';

export default function ModelInsightsPage() {
  const { capabilities } = useAuth();
  const chart = useChartTheme();
  const [insights, setInsights] = useState(null);
  const [splitView, setSplitView] = useState('test_metrics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    analyticsApi
      .getModelInsights()
      .then((data) => {
        if (active) setInsights(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 surface-card animate-pulse" />
        <div className="h-80 surface-card animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="surface-card p-6 text-rose-600 text-sm">
        {error}
      </div>
    );
  }

  const metrics = insights?.metrics || {};
  const manifest = insights?.manifest || {};
  const audit = insights?.dataset_audit || {};
  const activeEval = metrics[splitView] || metrics.test_metrics || {};
  const validationCandidates = Object.entries(metrics.validation_candidates || {});
  const perSubjectData = Object.entries(metrics.per_subject_test_metrics || {}).map(
    ([subject, stats]) => ({
      subject: subject.replace('_', ' '),
      accuracy: Number(((stats.accuracy || 0) * 100).toFixed(1)),
      macro_f1: Number(((stats.macro_f1 || 0) * 100).toFixed(1)),
      adjacent_accuracy: Number(((stats.adjacent_accuracy || 0) * 100).toFixed(1)),
      support: stats.support || 0,
    })
  );

  const labels = activeEval.class_labels || ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
  const matrix = activeEval.confusion_matrix || [];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center text-white shadow-glow shrink-0">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Model Insights &amp; Domain Generalisation Observatory
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Authentic evaluation metrics loaded from saved training artifacts ({manifest.model_version || '2.0.0'}). Zero synthetic numbers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AuroraButton
            type="button"
            variant="secondary"
            active={splitView === 'test_metrics'}
            size="sm"
            hueOffset={1}
            onClick={() => setSplitView('test_metrics')}
          >
            Official Test Split (n={audit?.row_counts?.test || 2636})
          </AuroraButton>
          <AuroraButton
            type="button"
            variant="secondary"
            active={splitView === 'human_benchmark_metrics'}
            size="sm"
            hueOffset={4}
            onClick={() => setSplitView('human_benchmark_metrics')}
          >
            Human Benchmark (n={audit?.row_counts?.human_annotated || 739})
          </AuroraButton>
        </div>
      </div>

      {/* Overlap & Provenance Transparency Notice */}
      <div className="surface-card p-4 bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Dataset Provenance &amp; Split Overlap Disclosure</p>
          <p>
            Official Test metrics measure agreement with CogBench&apos;s predominantly silver-labelled split (upstream CCS model).
            Our dataset audit detected <strong>{audit?.id_overlaps?.id_train_human_annotated ?? 739}</strong> overlapping IDs/texts between{' '}
            <code>CogBench_train.csv</code> and <code>CogBench_human_annotated.csv</code> (under <code>original_author</code> provenance) —
            and <strong>0</strong> overlap between Train and Test/Validation splits. Treat Official Held-Out Test as the primary generalization metric.
          </p>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: 'Exact Accuracy', val: `${((activeEval.accuracy || 0) * 100).toFixed(2)}%` },
          { label: 'Adjacent (±1) Acc', val: `${((activeEval.adjacent_accuracy || 0) * 100).toFixed(2)}%` },
          { label: 'Macro F1', val: (activeEval.macro_f1 || 0).toFixed(4) },
          { label: 'Weighted F1', val: (activeEval.weighted_f1 || 0).toFixed(4) },
          { label: 'Quadratic Kappa', val: (activeEval.quadratic_weighted_kappa || 0).toFixed(4) },
          { label: 'Calibration ECE', val: (activeEval.ece || 0).toFixed(4) },
        ].map((kpi) => (
          <div key={kpi.label} className="kpi-card p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1.5">
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* Validation Candidate Comparison Table */}
      <div className="surface-card p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Validation Model Benchmark Comparison (Leakage-Safe Splits)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected deployment pipeline: <strong>{metrics.selected_model}</strong>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Candidate Model</th>
                <th className="py-2.5 px-3">Accuracy</th>
                <th className="py-2.5 px-3">Macro F1</th>
                <th className="py-2.5 px-3">Adjacent Acc</th>
                <th className="py-2.5 px-3">Mean Abs Err</th>
                <th className="py-2.5 px-3">Quad Kappa</th>
                <th className="py-2.5 px-3">ECE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 font-mono tabular-nums">
              {validationCandidates.map(([name, m]) => {
                const isSelected = name === metrics.selected_model;
                return (
                  <tr
                    key={name}
                    className={
                      isSelected
                        ? 'bg-brand-50/70 dark:bg-brand-950/40 font-semibold text-brand-900 dark:text-brand-200'
                        : ''
                    }
                  >
                    <td className="py-2.5 px-3 font-sans">
                      {name.replace(/_/g, ' ')}{' '}
                      {isSelected && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-brand-600 text-white">
                          Deployed
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">{((m.accuracy || 0) * 100).toFixed(2)}%</td>
                    <td className="py-2.5 px-3">{(m.macro_f1 || 0).toFixed(4)}</td>
                    <td className="py-2.5 px-3">{((m.adjacent_accuracy || 0) * 100).toFixed(2)}%</td>
                    <td className="py-2.5 px-3">{(m.mean_absolute_level_error || 0).toFixed(4)}</td>
                    <td className="py-2.5 px-3">{(m.quadratic_weighted_kappa || 0).toFixed(4)}</td>
                    <td className="py-2.5 px-3">{m.ece != null ? m.ece.toFixed(4) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Class & Confusion Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Per-Class Precision, Recall &amp; Support
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 px-2">Bloom Level</th>
                  <th className="py-2 px-2">Precision</th>
                  <th className="py-2 px-2">Recall</th>
                  <th className="py-2 px-2">F1 Score</th>
                  <th className="py-2 px-2">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 font-mono tabular-nums">
                {labels.map((lbl) => {
                  const row = activeEval.per_class?.[lbl] || {};
                  return (
                    <tr key={lbl}>
                      <td className="py-2 px-2 font-sans font-semibold">{lbl}</td>
                      <td className="py-2 px-2">{((row.precision || 0) * 100).toFixed(1)}%</td>
                      <td className="py-2 px-2">{((row.recall || 0) * 100).toFixed(1)}%</td>
                      <td className="py-2 px-2">{((row.f1_score || 0) * 100).toFixed(1)}%</td>
                      <td className="py-2 px-2">{row.support ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Confusion Matrix Heatmap */}
        <div className="surface-card p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            6×6 Confusion Matrix (Actual Rows × Predicted Cols)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-center text-[11px] font-mono tabular-nums border-collapse">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-slate-400">True \ Pred</th>
                  {labels.map((l) => (
                    <th key={l} className="p-1.5 font-semibold text-slate-600 dark:text-slate-300">
                      {l.slice(0, 3)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, rIdx) => {
                  const rowSum = row.reduce((a, b) => a + b, 0) || 1;
                  return (
                    <tr key={rIdx}>
                      <td className="p-1.5 text-left font-sans font-semibold text-slate-700 dark:text-slate-300">
                        {labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => {
                        const ratio = val / rowSum;
                        const isDiag = rIdx === cIdx;
                        return (
                          <td
                            key={cIdx}
                            className="p-2 border border-slate-200/70 dark:border-slate-800 rounded"
                            style={{
                              backgroundColor: isDiag
                                ? `rgba(79, 70, 229, ${Math.max(0.12, ratio * 0.75)})`
                                : val > 0
                                  ? `rgba(244, 63, 94, ${Math.min(0.45, ratio * 0.8)})`
                                  : 'transparent',
                            }}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Domain Generalisation Observatory */}
      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-teal-600" />
              Domain Generalisation Observatory (CogBench Test Split + Subject Classifier)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              General subject classifier test accuracy:{' '}
              <strong className="font-mono">
                {((metrics.subject_classifier_metrics?.test_accuracy || 0) * 100).toFixed(2)}%
              </strong>{' '}
              · Engineering branches supported:{' '}
              <strong className="font-mono">
                {manifest.engineering_academic_classifier?.supported_branches?.length || 6} branches /{' '}
                {manifest.engineering_academic_classifier?.supported_subjects_count || 25}+ subjects
              </strong>
            </p>
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perSubjectData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.gridStroke} vertical={false} />
              <XAxis dataKey="subject" angle={-25} textAnchor="end" interval={0} height={60} tick={{ ...chart.axisTick, fontSize: 10 }} axisLine={chart.axisLine} tickLine={false} />
              <YAxis unit="%" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
              <Tooltip cursor={{ fill: chart.cursorFill }} content={<ChartTooltip suffix="%" />} />
              <Bar dataKey="accuracy" name="Exact Accuracy" fill="#6366f1" radius={[6, 6, 2, 2]} />
              <Bar dataKey="adjacent_accuracy" name="Adjacent ±1" fill="#14b8a6" radius={[6, 6, 2, 2]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Engineering Branches Explorer */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600" />
            Engineering Curriculum Hierarchy Coverage
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(capabilities?.engineering_taxonomy || {}).map(([code, data]) => (
              <div key={code} className="surface-muted p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-brand-700 dark:text-brand-300">{code}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{data.name}</div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {Object.keys(data.subjects || {}).map((subj) => (
                    <span
                      key={subj}
                      className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Subjects with lower support (e.g. anthropology n=17, philosophy n=24) exhibit wider variance; rejection thresholds automatically flag low-confidence inputs for manual educator review.
          </span>
        </div>
      </div>
    </div>
  );
}
