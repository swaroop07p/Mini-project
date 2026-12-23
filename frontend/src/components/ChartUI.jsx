import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Shared Recharts theme tokens adapting axes, gridlines, and hover cursors
 * seamlessly between Crisp Light and Obsidian Sapphire Dark themes.
 */
export function useChartTheme() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    isDark,
    axisTick: {
      fill: isDark ? '#94a3b8' : '#475569',
      fontSize: 11,
      fontWeight: 500,
    },
    axisLine: {
      stroke: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.14)',
    },
    gridStroke: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    cursorFill: isDark ? 'rgba(99, 102, 241, 0.1)' : 'rgba(79, 70, 229, 0.06)',
    legendStyle: {
      fontSize: '12px',
      color: isDark ? '#cbd5e1' : '#334155',
      paddingTop: '8px',
    },
  };
}

/**
 * Reusable frosted glass Recharts tooltip conforming to dark & light obsidian styling.
 */
export function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-[#0d1428]/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl text-xs">
      {label && (
        <div className="font-bold text-slate-900 dark:text-white mb-1.5 pb-1 border-b border-slate-200/70 dark:border-slate-700/70">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.color || '#6366f1' }}
              />
              {entry.name || 'Value'}
            </span>
            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              {entry.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
