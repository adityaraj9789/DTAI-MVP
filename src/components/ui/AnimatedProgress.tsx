import { Heart } from 'lucide-react';
import { motion } from 'motion/react';

interface AnimatedProgressProps {
  percent: number;
  variant?: 'ring' | 'bar';
  size?: 'md' | 'lg';
  showHeart?: boolean;
  label?: string;
}

export function AnimatedProgress({
  percent,
  variant = 'ring',
  size = 'lg',
  showHeart = false,
  label = 'Care progress',
}: AnimatedProgressProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  if (variant === 'bar') {
    return (
      <div
        className="w-full h-3 rounded-full bg-light-surface-container-highest/90 dark:bg-dark-surface-container-highest border border-light-primary/15 dark:border-dark-outline-variant/25 overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#2D825A] via-[#569F78] to-mint-button shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    );
  }

  if (size === 'md') {
    const radius = 22;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clamped / 100) * circumference;

    return (
      <div
        className="relative w-14 h-14 flex items-center justify-center shrink-0"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            className="stroke-light-surface-container-highest dark:stroke-dark-surface-container-highest"
            strokeWidth="5"
          />
          <motion.circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="#569F78"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={false}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        {showHeart ? (
          <Heart
            className="w-4 h-4 text-light-secondary dark:text-dark-secondary fill-current absolute"
            aria-hidden="true"
          />
        ) : (
          <span className="absolute font-label text-label-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {clamped}%
          </span>
        )}
      </div>
    );
  }

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative w-16 h-16 flex items-center justify-center shrink-0"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          className="stroke-light-surface-container-highest dark:stroke-dark-surface-container-highest"
          strokeWidth="6"
        />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#569F78"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}
