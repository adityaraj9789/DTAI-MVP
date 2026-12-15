import React from 'react';
import { motion } from 'motion/react';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface GlassSegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  ariaLabel: string;
  className?: string;
  fullWidth?: boolean;
}

export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className = '',
  fullWidth = false,
}: GlassSegmentedControlProps<T>) {
  const physics = useLiquidGlassPhysics({
    maxPull: 0,
    maxTilt: 0,
    lightRadius: 150,
    lightOpacity: 0.24,
    borderGlowOpacity: 0.55,
  });

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onPointerEnter={physics.handlers.onPointerEnter}
      onPointerMove={physics.handlers.onPointerMove}
      onPointerLeave={physics.handlers.onPointerLeave}
      className={`relative overflow-x-auto liquid-glass-subtle p-1.5 rounded-full inline-flex items-center gap-1 ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {physics.active && (
        <motion.span
          aria-hidden="true"
          style={{
            background: physics.surfaceLight,
            opacity: physics.spotlightOpacity,
          }}
          className="pointer-events-none absolute inset-0 rounded-full z-0"
        />
      )}
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <motion.button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(opt.id)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="absolute inset-0 rounded-full bg-gradient-to-r from-[#CBE7FF] via-[#DCEBFF] to-[#E6E0FF] dark:from-dark-primary/30 dark:via-dark-surface-container-highest dark:to-dark-surface-container-highest border border-light-primary/40 dark:border-dark-primary/35 shadow-[0_6px_16px_rgba(24,99,139,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
