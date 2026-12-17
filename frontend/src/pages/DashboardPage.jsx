import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookMarked,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analysisApi, analyticsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { BLOOM_LEVELS } from '../utils/bloom';
import { BloomBadge, StatusBadge } from '../components/BloomBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [recentHistory, setRecentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([analyticsApi.getDashboard(), analysisApi.getHistory(6, 0)])
      .then(([dashData, histData]) => {
        if (!active) return;
        setDashboard(dashData);
        setRecentHistory(Array.isArray(histData) ? histData : []);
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

  const bloomChartData = BLOOM_LEVELS.map((b) => ({
    name: b.name,
    short: b.short,
    count: dashboard?.bloom_distribution?.[b.name] || 0,
    color: b.color,
  }));

  const branchEntries = Object.entries(dashboard?.branch_distribution || {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Personal assessment overview computed exclusively from your real saved analyses and processed papers.
          </p>
        </div>
        <Link to="/analyze" className="btn-primary text-xs sm:text-sm">
          <Search className="w-4 h-4" />
          New Question Analysis
        </Link>
      </div>

      {error && (
        <div role="alert" className="surface-card p-4 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Account Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-5 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Questions Analyzed
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {loading ? '—' : dashboard?.total_questions_analyzed ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Across single &amp; batch papers
          </p>
        </div>

        <div className="surface-card p-5 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Papers Processed
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {loading ? '—' : dashboard?.papers_processed ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            CSV batches &amp; PDF papers
          </p>
        </div>

        <div className="surface-card p-5 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Items Needing Review
          </div>
          <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
            {loading ? '—' : dashboard?.pending_review_count ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Caution or manual review flags
          </p>
        </div>

        <div className="surface-card p-5 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Global Model Benchmark
          </div>
          <div className="text-xl font-extrabold text-brand-600 dark:text-brand-400 tabular-nums mt-1">
            {loading
              ? '—'
              : `${((dashboard?.model_evaluation_metrics?.test_accuracy || 0) * 100).toFixed(1)}% Test · ${((dashboard?.model_evaluation_metrics?.adjacent_accuracy || 0) * 100).toFixed(1)}% Adj`}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {dashboard?.model_evaluation_metrics?.selected_model || 'Soft_Voting_Ensemble'} (separate from account data)
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: '/batch-csv', title: 'Upload CSV Dataset', desc: 'Map columns & batch analyze', icon: FileSpreadsheet },
          { to: '/pdf-paper', title: 'Upload PDF Paper', desc: 'Extract, review & analyze marks', icon: FileText },
          { to: '/lab', title: 'Cognitive Lab', desc: 'Robustness, Upgrader & Blueprint', icon: FlaskConical },
          { to: '/question-bank', title: 'Question Bank', desc: 'Manage curated course items', icon: BookMarked },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="surface-card p-4 hover:border-brand-300 dark:hover:border-brand-700 transition-all group flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 shrink-0">
                <item.icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.desc}</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 transition-colors shrink-0" />
          </Link>
        ))}
      </div>

      {/* Charts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bloom Distribution Chart */}
        <div className="surface-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Your Saved Questions — Bloom Distribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Actual question counts across the 6 Revised Bloom levels
              </p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5" />
              Deep Analytics
            </Link>
          </div>

          {(dashboard?.total_questions_analyzed || 0) === 0 && !loading ? (
            <div className="h-60 flex flex-col items-center justify-center text-center p-6 surface-muted">
              <Sparkles className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No analyzed questions yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                Analyze a single question or upload a CSV/PDF paper to populate your real cognitive analytics.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bloomChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {bloomChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Branch Distribution */}
        <div className="surface-card p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Engineering Branch Coverage
          </h2>
          {branchEntries.length === 0 ? (
            <div className="py-10 text-center surface-muted px-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Branch statistics appear once you analyze questions in your account.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {branchEntries.map(([branch, count]) => {
                const total = branchEntries.reduce((acc, [, c]) => acc + c, 0);
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={branch} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700 dark:text-slate-200">{branch}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Saved Analyses */}
      <div className="surface-card p-5 space-y-4 cv-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Recent Saved Single Analyses
          </h2>
          <Link to="/history" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
            View Full History
          </Link>
        </div>

        {recentHistory.length === 0 ? (
          <div className="p-6 text-center surface-muted">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No saved single-question analyses recorded for this account yet.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {recentHistory.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.question_text}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{item.engineering_analysis?.branch || 'General'}</span>
                    <span>·</span>
                    <span>{item.engineering_analysis?.subject || 'Auto'}</span>
                    <span>·</span>
                    <span className="font-mono">{Math.round((item.confidence || 0) * 100)}% conf</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <BloomBadge level={item.predicted_bloom_level} name={item.predicted_bloom_name} size="sm" />
                  <StatusBadge status={item.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
