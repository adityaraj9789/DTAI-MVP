import React from 'react';
import {
  BadgeCheck,
  Clock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { TaskStatus } from '../../types/care';

export type StatusTone =
  | TaskStatus
  | 'allergy'
  | 'verified'
  | 'peach'
  | 'lavender'
  | 'neutral';

interface StatusBubbleProps {
  tone: StatusTone;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<StatusTone, { bg: string; defaultIcon: React.ReactNode }> = {
  completed: {
    bg: 'bg-light-secondary-container text-light-on-secondary-container',
    defaultIcon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  'in-progress': {
    bg: 'bg-yellow-card text-on-yellow-card',
    defaultIcon: <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  upcoming: {
    bg: 'bg-sky-card text-on-sky-card',
    defaultIcon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  allergy: {
    bg: 'bg-light-error-container text-light-on-error-container border border-light-error/20',
    defaultIcon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  verified: {
    bg: 'bg-white dark:bg-dark-surface-container-lowest text-light-secondary dark:text-dark-secondary shadow-xs',
    defaultIcon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  peach: {
    bg: 'bg-peach-pill text-on-peach-pill',
    defaultIcon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  lavender: {
    bg: 'bg-lavender-card text-on-lavender-card',
    defaultIcon: <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  neutral: {
    bg: 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant',
    defaultIcon: null,
  },
};

export function StatusBubble({
  tone,
  label,
  icon,
  className = '',
}: StatusBubbleProps) {
  const cfg = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm tabular-nums whitespace-nowrap shrink-0 ${cfg.bg} ${className}`}
    >
      {icon !== undefined ? icon : cfg.defaultIcon}
      <span>{label}</span>
    </span>
  );
}
