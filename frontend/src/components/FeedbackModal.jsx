import React, { useState } from 'react';
import { X, Flag, CheckCircle2, AlertCircle } from 'lucide-react';
import { BLOOM_LEVELS } from '../utils/bloom';
import { feedbackApi, getErrorMessage } from '../services/api';
import { BloomBadge } from './BloomBadge';
import AuroraButton from './AuroraButton';

export default function FeedbackModal({ analysis, onClose, onSubmitted }) {
  const [correctedLevel, setCorrectedLevel] = useState(
    analysis?.predicted_bloom_level || 3
  );
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!analysis) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const saved = await feedbackApi.submit({
        analysis_id: analysis.id || null,
        question_text: analysis.question_text,
        original_bloom_level: analysis.predicted_bloom_level || 1,
        corrected_bloom_level: Number(correctedLevel),
        reason: reason.trim() || null,
      });
      setSuccess(true);
      if (onSubmitted) onSubmitted(saved);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div className="surface-card w-full max-w-lg p-6 space-y-5 relative animate-fadeIn border-slate-200/90 dark:border-indigo-500/25 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close feedback modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <Flag className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="feedback-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              Submit Teacher Bloom Correction
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Corrections enter the pending review queue and never overwrite original predictions or auto-retrain live.
            </p>
          </div>
        </div>

        <div className="surface-muted p-3.5 space-y-2">
          <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3">
            &ldquo;{analysis.question_text}&rdquo;
          </p>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Original Model Prediction:</span>
            <BloomBadge
              level={analysis.predicted_bloom_level}
              name={analysis.predicted_bloom_name}
              size="sm"
            />
          </div>
        </div>

        {success ? (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Correction queued for authorised review</span>
            </div>
            <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80">
              Your feedback is saved as <strong>pending</strong>. Only approved corrections are exported for offline model training.
            </p>
            <div className="flex justify-end">
              <AuroraButton type="button" onClick={onClose} size="sm" hueOffset={4}>
                Done
              </AuroraButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="corrected-bloom" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Suggested Bloom&apos;s Taxonomy Level *
              </label>
              <select
                id="corrected-bloom"
                value={correctedLevel}
                onChange={(e) => setCorrectedLevel(Number(e.target.value))}
                className="input-field"
                required
              >
                {BLOOM_LEVELS.map((b) => (
                  <option key={b.level} value={b.level}>
                    Level {b.level} — {b.name} ({b.operation})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="correction-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pedagogical Reason (Optional)
              </label>
              <textarea
                id="correction-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why this question demands a different cognitive operation..."
                className="input-field resize-y"
                maxLength={1000}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <AuroraButton type="button" variant="secondary" size="sm" hueOffset={5} onClick={onClose}>
                Cancel
              </AuroraButton>
              <AuroraButton type="submit" disabled={submitting} size="sm" hueOffset={2}>
                {submitting ? 'Submitting...' : 'Submit Correction'}
              </AuroraButton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
