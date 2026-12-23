import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, GitCompare, Info } from 'lucide-react';
import { analysisApi, analyticsApi, getErrorMessage, reportsApi } from '../services/api';
import { BLOOM_LEVELS } from '../utils/bloom';
import { ChartTooltip, useChartTheme } from '../components/ChartUI';
import AuroraButton from '../components/AuroraButton';

const TARGET_PRESETS = {
  AICTE_OBE: {
    label: 'AICTE Outcome-Based Exam Balance',
    pct: { Remember: 15, Understand: 25, Apply: 30, Analyze: 15, Evaluate: 10, Create: 5 },
  },
  BALANCED_UNDERGRAD: {
    label: 'Balanced Engineering Mid-Term',
    pct: { Remember: 20, Understand: 20, Apply: 25, Analyze: 15, Evaluate: 10, Create: 10 },
  },
  HIGHER_ORDER_DESIGN: {
    label: 'Higher-Order / Final Year Capstone',
    pct: { Remember: 5, Understand: 15, Apply: 25, Analyze: 25, Evaluate: 15, Create: 15 },
  },
};

export default function AnalyticsPage() {
  const chart = useChartTheme();
  const [dashboard, setDashboard] = useState(null);
  const [batches, setBatches] = useState([]);
  const [presetKey, setPresetKey] = useState('AICTE_OBE');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([analyticsApi.getDashboard(), analysisApi.getBatches(25)])
      .then(([dashData, batchList]) => {
        if (!active) return;
        setDashboard(dashData);
        const list = Array.isArray(batchList) ? batchList : [];
        setBatches(list);
        if (list.length >= 1) setCompareA(list[0].job_id);
        if (list.length >= 2) setCompareB(list[1].job_id);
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

  const totalAccountQuestions = dashboard?.total_questions_analyzed || 0;
  const preset = TARGET_PRESETS[presetKey];

  const targetComparisonData = BLOOM_LEVELS.map((b) => {
    const count = dashboard?.bloom_distribution?.[b.name] || 0;
    const actualPct =
      totalAccountQuestions > 0 ? Number(((count / totalAccountQuestions) * 100).toFixed(1)) : 0;
    return {
      name: b.name,
      actualPct,
      targetPct: preset.pct[b.name],
      count,
    };
  });

  const jobA = batches.find((b) => b.job_id === compareA);
  const jobB = batches.find((b) => b.job_id === compareB);

  const paperComparisonData = BLOOM_LEVELS.map((b) => ({
    name: b.name,
    paperA: jobA ? Number((jobA.bloom_percentage?.[b.name] || 0).toFixed(1)) : 0,
    paperB: jobB ? Number((jobB.bloom_percentage?.[b.name] || 0).toFixed(1)) : 0,
    countA: jobA?.bloom_distribution?.[b.name] || 0,
    countB: jobB?.bloom_distribution?.[b.name] || 0,
  }));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="page-banner flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-cyan-500 flex items-center justify-center text-white shadow-glow shrink-0">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Assessment Analytics &amp; Paper Comparison
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Compare your actual question Bloom distributions against educator targets and analyze processed papers across sessions.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="surface-card p-4 border-rose-300 text-rose-600 text-xs">
          {error}
        </div>
      )}

      {/* Target Comparison */}
      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-600" />
              Actual vs. Educator Target Distribution (%)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shows how your analyzed questions ({totalAccountQuestions} total) differ from the selected curriculum target.
            </p>
          </div>
          <select
            value={presetKey}
            onChange={(e) => setPresetKey(e.target.value)}
            className="input-field w-auto text-xs"
            aria-label="Target distribution preset"
          >
            {Object.entries(TARGET_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="h-64 surface-muted animate-pulse" />
        ) : totalAccountQuestions === 0 ? (
          <div className="p-8 text-center surface-muted text-xs text-slate-500 dark:text-slate-400">
            Insufficient account data: analyze questions or upload a CSV/PDF paper to compare against targets.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={targetComparisonData}>
                  <defs>
                    <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                      <stop offset="100%" stopColor="#4338ca" stopOpacity={0.85} />
                    </linearGradient>
                    <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2dd4bf" stopOpacity={1} />
                      <stop offset="100%" stopColor="#0d9488" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridStroke} vertical={false} />
                  <XAxis dataKey="name" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                  <YAxis unit="%" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                  <Tooltip cursor={{ fill: chart.cursorFill }} content={<ChartTooltip suffix="%" />} />
                  <Legend wrapperStyle={chart.legendStyle} />
                  <Bar dataKey="actualPct" name="Your Actual" fill="url(#actualGrad)" radius={[6, 6, 2, 2]} />
                  <Bar dataKey="targetPct" name="Target" fill="url(#targetGrad)" radius={[6, 6, 2, 2]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 text-xs">
              {targetComparisonData.map((row) => {
                const diff = (row.actualPct - row.targetPct).toFixed(1);
                return (
                  <div key={row.name} className="surface-muted px-3 py-2 flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{row.name}</span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.actualPct}% vs {row.targetPct}%{' '}
                      <span className={Number(diff) >= 0 ? 'text-teal-600' : 'text-amber-600'}>
                        ({Number(diff) >= 0 ? `+${diff}%` : `${diff}%`})
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Historical Paper Comparison */}
      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-teal-600" />
              Processed Paper Comparison (Normalized % &amp; Absolute Counts)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select two uploaded CSV/PDF assessment jobs to compare cognitive demand balance.
            </p>
          </div>
        </div>

        {batches.length === 0 ? (
          <div className="p-8 text-center surface-muted text-xs text-slate-500 dark:text-slate-400">
            No processed CSV or PDF papers found yet. Upload papers in Batch CSV or PDF Analyzer first.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Paper / Batch A
                </label>
                <div className="flex gap-2">
                  <select
                    value={compareA}
                    onChange={(e) => setCompareA(e.target.value)}
                    className="input-field text-xs"
                  >
                    {batches.map((b) => (
                      <option key={b.job_id} value={b.job_id}>
                        {b.filename || b.job_id.slice(0, 8)} ({b.valid_questions} Qs)
                      </option>
                    ))}
                  </select>
                  {jobA && (
                    <AuroraButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      hueOffset={1}
                      onClick={() => reportsApi.downloadPdf(jobA.job_id, `report_${jobA.job_id.slice(0, 6)}.pdf`)}
                      title="Download PDF Report"
                      aria-label="Download Paper A PDF Report"
                    >
                      <Download className="w-4 h-4" />
                    </AuroraButton>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Paper / Batch B
                </label>
                <div className="flex gap-2">
                  <select
                    value={compareB}
                    onChange={(e) => setCompareB(e.target.value)}
                    className="input-field text-xs"
                  >
                    <option value="">Select second paper...</option>
                    {batches.map((b) => (
                      <option key={b.job_id} value={b.job_id}>
                        {b.filename || b.job_id.slice(0, 8)} ({b.valid_questions} Qs)
                      </option>
                    ))}
                  </select>
                  {jobB && (
                    <AuroraButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      hueOffset={4}
                      onClick={() => reportsApi.downloadPdf(jobB.job_id, `report_${jobB.job_id.slice(0, 6)}.pdf`)}
                      title="Download PDF Report"
                      aria-label="Download Paper B PDF Report"
                    >
                      <Download className="w-4 h-4" />
                    </AuroraButton>
                  )}
                </div>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paperComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridStroke} vertical={false} />
                  <XAxis dataKey="name" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                  <YAxis unit="%" tick={chart.axisTick} axisLine={chart.axisLine} tickLine={false} />
                  <Tooltip cursor={{ fill: chart.cursorFill }} content={<ChartTooltip suffix="%" />} />
                  <Legend wrapperStyle={chart.legendStyle} />
                  <Bar
                    dataKey="paperA"
                    name={jobA ? `${jobA.filename || 'Paper A'}` : 'Paper A'}
                    fill="#6366f1"
                    radius={[6, 6, 2, 2]}
                  />
                  {jobB && (
                    <Bar
                      dataKey="paperB"
                      name={jobB.filename || 'Paper B'}
                      fill="#f59e0b"
                      radius={[6, 6, 2, 2]}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                Note: Normalized percentages are displayed alongside counts when papers have differing total question counts. Automated paper predictions are not teacher-verified labels.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
