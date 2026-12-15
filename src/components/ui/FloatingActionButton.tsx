import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';
import { RippleLayer, useRipple } from './RippleLayer';

type FabTone = 'glass' | 'mint' | 'lavender-glass';

interface FloatingActionButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  icon: React.ReactNode;
  label: string;
  tone?: FabTone;
  badge?: boolean;
  size?: 'md' | 'lg';
}

const TONE_CLASSES: Record<FabTone, string> = {
  glass:
    'liquid-glass text-light-on-surface dark:text-dark-on-surface hover:bg-white/92 hover:border-light-primary/45 hover:shadow-[0_14px_30px_rgba(24,99,139,0.18)] dark:hover:bg-dark-surface-container-high/90',
  mint:
    'bg-gradient-to-br from-mint-button to-light-secondary-container text-on-mint-button border-2 border-white/90 dark:border-dark-surface-container-low shadow-[0_12px_28px_rgba(30,107,72,0.28)]',
  'lavender-glass':
    'bg-white/25 backdrop-blur-md border border-white/45 text-on-lavender-hero shadow-[0_8px_20px_rgba(16,28,44,0.2),inset_0_1px_0_rgba(255,255,255,0.5)] hover:bg-white/35',
};

export function FloatingActionButton({
  icon,
  label,
  tone = 'glass',
  badge = false,
  size = 'md',
  className = '',
  type = 'button',
  onPointerDown,
  ...props
}: FloatingActionButtonProps) {
  const sizeClass = size === 'lg' ? 'w-12 h-12' : 'w-11 h-11';
  const { ripples, triggerRipple } = useRipple();
  const physics = useLiquidGlassPhysics({
    maxPull: 6,
    maxTilt: 0,
    lightRadius: 105,
    lightOpacity: 0.46,
    borderGlowOpacity: 0.8,
    disabled: Boolean(props.disabled),
  });

  return (
    <motion.button
      type={type}
      aria-label={label}
      style={physics.active ? { x: physics.x, y: physics.y } : undefined}
      whileHover={physics.active ? { scale: 1.075, y: -1 } : undefined}
      whileTap={{ scale: 0.91 }}
      transition={{ type: 'spring', stiffness: 450, damping: 23, mass: 0.5 }}
      onPointerEnter={physics.handlers.onPointerEnter}
      onPointerMove={physics.handlers.onPointerMove}
      onPointerLeave={physics.handlers.onPointerLeave}
      onPointerDown={(e) => {
        triggerRipple(e);
        onPointerDown?.(e);
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center rounded-full shrink-0 transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${sizeClass} ${TONE_CLASSES[tone]} ${className}`}
      {...props}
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
      <RippleLayer ripples={ripples} tone={tone === 'mint' ? 'mint' : 'light'} />
      <span className="relative z-10 inline-flex items-center justify-center">{icon}</span>
      {badge && (
        <span
          role="status"
          aria-label="New activity"
          className="absolute top-2 right-2 z-20 w-2.5 h-2.5 rounded-full bg-light-secondary dark:bg-dark-secondary ring-2 ring-white dark:ring-dark-surface-container-high"
        />
      )}
    </motion.button>
  );
}
