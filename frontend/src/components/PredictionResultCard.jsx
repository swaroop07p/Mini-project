import React from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Cpu,
  Download,
  Flag,
  GraduationCap,
  Info,
  Layers,
  Sparkles,
} from 'lucide-react';
import { BloomBadge, StatusBadge } from './BloomBadge';
import { BLOOM_LEVELS, getBloomMeta } from '../utils/bloom';
import AuroraButton from './AuroraButton';

/**
 * Renders a complete structured prediction response conforming to prompt.md Section 14.4:
 * - Visually separates ML model evidence from lexical cues
 * - Shows calibrated confidence, uncertainty status, alternative class, and engineering domain hierarchy
 * - Displays mandatory pedagogical estimate disclaimer
 */
export default function PredictionResultCard({
  result,
  onSaveToBank,
  onOpenFeedback,
  onExportCsv,
  onExportPdf,
  savingBank = false,
}) {
  if (!result) return null;

  const {
    question_text,
    predicted_bloom_level,
    predicted_bloom_name,
    confidence = 0,
    class_probabilities = {},
    alternative_class,
    status,
    status_reason,
    engineering_analysis,
    subject_prediction,
    lexical_cues = [],
    model_evidence = [],
    is_out_of_domain,
    model_version,
    disclaimer,
    marks,
  } = result;

  const confPct = Math.round(confidence * 100);
  const bloomMeta = getBloomMeta(predicted_bloom_level || predicted_bloom_name);

  return (
    <div className="surface-card overflow-hidden animate-fadeIn">
      {/* Accent Top Beam */}
      <div
        className="h-1 w-full"
        style={{
          background: `linear-gradient(90deg, ${bloomMeta.color}, #6366f1 60%, #14b8a6)`,
        }}
      />

      <div className="p-5 sm:p-6 space-y-6">
        {/* Top Status & Action Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-brand-50 dark:bg-indigo-500/15 text-brand-700 dark:text-indigo-300 border border-brand-200/60 dark:border-indigo-400/25">
                Model Prediction v{model_version || '2.0.0'}
              </span>
              <StatusBadge status={status} />
              {is_out_of_domain && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  Out-of-Domain / Unsupported Notice
                </span>
              )}
            </div>
            <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed max-w-4xl font-medium">
              &ldquo;{question_text}&rdquo;
            </p>
          </div>

        {(onSaveToBank || onOpenFeedback || onExportCsv || onExportPdf) && (
          <div className="flex flex-wrap items-center gap-2">
            {onSaveToBank && (
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={1}
                onClick={onSaveToBank}
                disabled={savingBank}
              >
                <BookmarkPlus className="w-4 h-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                {savingBank ? 'Saving...' : 'Save to Bank'}
              </AuroraButton>
            )}
            {onOpenFeedback && (
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={2}
                onClick={onOpenFeedback}
              >
                <Flag className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                Submit Correction
              </AuroraButton>
            )}
            {onExportCsv && result.id && (
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={3}
                onClick={onExportCsv}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                CSV
              </AuroraButton>
            )}
            {onExportPdf && result.id && (
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                hueOffset={4}
                onClick={onExportPdf}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                PDF
              </AuroraButton>
            )}
          </div>
        )}
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Primary Bloom Prediction */}
        <div className="surface-muted p-4 space-y-3.5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dominant Cognitive Demand
            </span>
            {marks != null && (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-[#232936] border border-slate-200 dark:border-slate-600/80 text-slate-700 dark:text-indigo-200">
                {marks} Marks
              </span>
            )}
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className="w-13 h-13 min-w-[52px] min-h-[52px] rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${bloomMeta.color}, ${bloomMeta.color}dd)`,
                boxShadow: `0 8px 20px -4px ${bloomMeta.color}66`,
              }}
            >
              L{predicted_bloom_level || '?'}
            </div>
            <div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {predicted_bloom_name || 'Undetermined'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {bloomMeta.operation}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-medium">
                Calibrated Confidence
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {confPct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200/90 dark:bg-[#191e28] border border-slate-300/40 dark:border-slate-600/70 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(5, confPct)}%`,
                  backgroundColor: bloomMeta.color,
                  boxShadow: `0 0 10px ${bloomMeta.color}88`,
                }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
              {status_reason}
            </p>
          </div>

          {alternative_class && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Secondary candidate:</span>
              <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                {alternative_class.name} ({Math.round(alternative_class.probability * 100)}%)
              </span>
            </div>
          )}
        </div>

        {/* 2. Hierarchical Engineering Academic Domain */}
        <div className="surface-muted p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <GraduationCap className="w-4 h-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span>Engineering Domain &amp; Subject</span>
          </div>

          {engineering_analysis ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Branch</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800">
                  {engineering_analysis.branch} · {Math.round(engineering_analysis.branch_confidence * 100)}%
                </span>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Course / Subject</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {engineering_analysis.subject}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Subject fit: {Math.round(engineering_analysis.subject_confidence * 100)}% ·{' '}
                  {engineering_analysis.is_engineering ? 'Engineering Corpus Supported' : 'General / Non-Engineering'}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">Estimated Syllabus Topic</div>
                <div className="text-xs font-semibold text-teal-700 dark:text-teal-300 mt-0.5">
                  {engineering_analysis.topic}
                </div>
              </div>
              {subject_prediction && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  General CogBench domain:{' '}
                  <span className="font-medium capitalize text-slate-700 dark:text-slate-300">
                    {subject_prediction.predicted_subject?.replace('_', ' ')}
                  </span>{' '}
                  ({Math.round(subject_prediction.confidence * 100)}%)
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Engineering domain information unavailable for this prompt.
            </p>
          )}
        </div>

        {/* 3. Six-Class Probability Distribution */}
        <div className="surface-muted p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>Calibrated Class Probabilities</span>
          </div>

          <div className="space-y-2 pt-1">
            {BLOOM_LEVELS.map((b) => {
              const prob = class_probabilities?.[b.name] ?? 0;
              const pct = Math.round(prob * 100);
              const isPred = b.level === predicted_bloom_level;
              return (
                <div key={b.level} className="space-y-0.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-medium ${
                        isPred
                          ? 'text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {b.short} · {b.name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(2, pct)}%`,
                        backgroundColor: b.color,
                        opacity: isPred ? 1 : 0.65,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Explainability Section: Clearly Separate Model Evidence from Lexical Cues */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Cpu className="w-4 h-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>Model Feature Evidence (Trained Pipeline)</span>
            </div>
            <span className="text-[11px] text-slate-400">Coefficients × TF-IDF</span>
          </div>
          {model_evidence.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {model_evidence.map((ev, i) => (
                <span
                  key={`${ev.feature}-${i}`}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-brand-50/70 dark:bg-brand-950/40 text-brand-800 dark:text-brand-200 border border-brand-200/70 dark:border-brand-800/70 font-mono"
                >
                  <span>{ev.feature}</span>
                  <span className="text-[10px] opacity-75">+{ev.contribution.toFixed(2)}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No dominant sparse linear feature contributions extracted for this input.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Heuristic Lexical Cues (Auxiliary Lexicon)</span>
            </div>
            <span className="text-[11px] text-slate-400">Non-binding cues</span>
          </div>
          {lexical_cues.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {lexical_cues.map((cue, idx) => (
                <span
                  key={`${cue.term}-${idx}`}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    &ldquo;{cue.term}&rdquo;
                  </span>
                  <BloomBadge level={cue.bloom_level} name={cue.bloom_name} size="sm" />
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No direct Bloom taxonomy action verbs matched; prediction relied on full contextual phrasing.
            </p>
          )}
        </div>
      </div>

      {/* Responsible-Use Estimate Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl bg-slate-100/80 dark:bg-[#2e3545] border border-slate-200/80 dark:border-slate-600/70 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-500 dark:text-indigo-400" aria-hidden="true" />
        <span>
          {disclaimer ||
            "Predictions estimate suggested cognitive demand based on Question Intelligence System's trained models. They assist educators and do not replace pedagogical judgment."}
        </span>
      </div>
      </div>
    </div>
  );
}
