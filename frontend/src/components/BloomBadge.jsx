import React from 'react';
import { getBloomMeta, getStatusMeta } from '../utils/bloom';
import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

export function BloomBadge({ level, name, size = 'md' }) {
  const meta = getBloomMeta(level || name);
  const sizeClass =
    size === 'sm'
      ? 'text-xs px-2 py-0.5 gap-1'
      : size === 'lg'
        ? 'text-sm px-3 py-1.5 gap-2'
        : 'text-xs px-2.5 py-1 gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border tabular-nums ${meta.badgeClass} ${sizeClass}`}
    >
      <span className="font-mono text-[11px] opacity-80">{meta.short}</span>
      <span>{name || meta.name}</span>
    </span>
  );
}

export function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  const Icon =
    status === 'available'
      ? CheckCircle2
      : status === 'caution'
        ? AlertTriangle
        : ShieldAlert;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${meta.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
