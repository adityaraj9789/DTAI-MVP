import React from 'react';
import { motion } from 'motion/react';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';
import { usePointerCapability } from '../../hooks/usePointerCapability';

export type GlassCardVariant =
  | 'clinical'
  | 'glass'
  | 'sky-clinical'
  | 'yellow'
  | 'lavender'
  | 'sky'
  | 'mint';

interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassCardVariant;
  className?: string;
  delayIndex?: number;
  interactive?: boolean;
  enableTilt?: boolean;
  disableMotion?: boolean;
  ariaLabel?: string;
  id?: string;
}

const VARIANT_CLASSES: Record<GlassCardVariant, string> = {
  clinical:
    'clinical-card hover:border-light-primary/35 dark:hover:border-dark-primary/30 text-light-on-surface dark:text-dark-on-surface',
  glass: 'liquid-glass text-light-on-surface dark:text-dark-on-surface',
  'sky-clinical':
    'glass-sheen-anim bg-gradient-to-br from-[#CDE8FF]/95 via-white/95 to-[#E2DFFF]/92 dark:from-dark-surface-container-high/95 dark:via-dark-surface-container/95 dark:to-dark-secondary-container/50 lg:backdrop-blur-xl border border-light-primary/35 dark:border-dark-outline-variant/40 shadow-[0_12px_28px_rgba(24,99,139,0.12),inset_0_1.5px_0_rgba(255,255,255,0.98)] lg:shadow-[0_18px_44px_rgba(24,99,139,0.16),0_4px_14px_rgba(105,78,159,0.1),inset_0_1.5px_0_rgba(255,255,255,0.98)] text-light-on-surface dark:text-dark-on-surface',
  yellow:
    'bg-yellow-card/98 text-on-yellow-card lg:backdrop-blur-md border border-on-yellow-card/15 shadow-[0_10px_22px_rgba(59,40,0,0.1),inset_0_1.5px_0_rgba(255,255,255,0.8)]',
  lavender:
    'bg-lavender-card/98 text-on-lavender-card lg:backdrop-blur-md border border-light-tertiary/30 shadow-[0_10px_22px_rgba(30,27,75,0.1),inset_0_1.5px_0_rgba(255,255,255,0.85)]',
  sky: 'bg-sky-card/98 text-on-sky-card lg:backdrop-blur-md border border-light-primary/30 shadow-[0_10px_22px_rgba(0,52,77,0.1),inset_0_1.5px_0_rgba(255,255,255,0.85)]',
  mint: 'bg-light-secondary-container/98 text-light-on-secondary-container lg:backdrop-blur-md border border-light-secondary/25 shadow-[0_10px_22px_rgba(30,107,72,0.1),inset_0_1.5px_0_rgba(255,255,255,0.85)]',
};

function DesktopPhysicsGlassCard({
  children,
  variant = 'clinical',
  className = '',
  delayIndex = 0,
  enableTilt = false,
  disableMotion = false,
  ariaLabel,
  id,
}: GlassCardProps) {
  const physics = useLiquidGlassPhysics({
    maxPull: 0,
    maxTilt: enableTilt && !disableMotion ? 1.8 : 0,
    lightRadius: 260,
    lightOpacity: variant === 'glass' ? 0.34 : 0.24,
    borderGlowOpacity: 0.68,
    disabled: disableMotion,
  });

  return (
    <div style={physics.active && enableTilt ? { perspective: 980 } : undefined}>
      <motion.section
        id={id}
        aria-label={ariaLabel}
        initial={disableMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.28,
          delay: disableMotion ? 0 : Math.min(delayIndex * 0.045, 0.22),
          ease: [0.22, 1, 0.36, 1],
        }}
        style={
          physics.active && enableTilt
            ? {
                rotateX: physics.rotateX,
                rotateY: physics.rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        onPointerEnter={physics.handlers.onPointerEnter}
        onPointerMove={physics.handlers.onPointerMove}
        onPointerLeave={physics.handlers.onPointerLeave}
        className={`relative overflow-hidden rounded-3xl ${VARIANT_CLASSES[variant]} ${className}`}
      >
        {physics.active && (
          <>
            <motion.span
              aria-hidden="true"
              style={{
                background: physics.surfaceLight,
                opacity: physics.spotlightOpacity,
              }}
              className="pointer-events-none absolute inset-0 rounded-[inherit] z-0"
            />
            <motion.span
              aria-hidden="true"
              style={{
                background: physics.borderLight,
                opacity: physics.spotlightOpacity,
                mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                maskComposite: 'exclude',
                WebkitMaskComposite: 'xor',
                padding: '1px',
              }}
              className="pointer-events-none absolute inset-0 rounded-[inherit] z-0"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col gap-[inherit] h-full w-full">
          {children}
        </div>
      </motion.section>
    </div>
  );
}

export function GlassCard(props: GlassCardProps) {
  const { canHoverPhysics } = usePointerCapability();
  const {
    children,
    variant = 'clinical',
    className = '',
    disableMotion = false,
    ariaLabel,
    id,
  } = props;

  // Fast zero-spring path for mobile & coarse pointers
  if (!canHoverPhysics || disableMotion) {
    return (
      <section
        id={id}
        aria-label={ariaLabel}
        className={`relative overflow-hidden rounded-3xl ${VARIANT_CLASSES[variant]} ${className}`}
      >
        <div className="relative z-10 flex flex-col gap-[inherit] h-full w-full">
          {children}
        </div>
      </section>
    );
  }

  return <DesktopPhysicsGlassCard {...props} />;
}
