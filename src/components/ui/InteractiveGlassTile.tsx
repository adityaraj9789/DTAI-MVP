import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';
import { usePointerCapability } from '../../hooks/usePointerCapability';
import { RippleLayer, useRipple } from './RippleLayer';

interface InteractiveGlassTileProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  maxTilt?: number;
  maxPull?: number;
  fullWidth?: boolean;
}

function DesktopPhysicsTile({
  children,
  className = '',
  maxTilt = 2.2,
  maxPull = 2,
  fullWidth = false,
  type = 'button',
  onPointerDown,
  ...props
}: InteractiveGlassTileProps) {
  const { ripples, triggerRipple } = useRipple();
  const physics = useLiquidGlassPhysics({
    maxPull,
    maxTilt,
    lightRadius: 215,
    lightOpacity: 0.32,
    borderGlowOpacity: 0.72,
    disabled: Boolean(props.disabled),
  });

  return (
    <div
      style={physics.active ? { perspective: 920 } : undefined}
      className={fullWidth ? 'h-full w-full' : 'inline-flex'}
    >
      <motion.button
        type={type}
        style={
          physics.active
            ? {
                x: physics.x,
                y: physics.y,
                rotateX: physics.rotateX,
                rotateY: physics.rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        whileHover={physics.active ? { y: -2.5, scale: 1.008 } : undefined}
        whileTap={{ scale: 0.968 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25, mass: 0.56 }}
        onPointerEnter={physics.handlers.onPointerEnter}
        onPointerMove={physics.handlers.onPointerMove}
        onPointerLeave={physics.handlers.onPointerLeave}
        onPointerDown={(e) => {
          triggerRipple(e);
          onPointerDown?.(e);
        }}
        className={`relative overflow-hidden ${className}`}
        {...props}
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
        <RippleLayer ripples={ripples} tone="light" />
        <div className="relative z-10 w-full h-full flex flex-col gap-[inherit] items-stretch justify-between">
          {children}
        </div>
      </motion.button>
    </div>
  );
}

export function InteractiveGlassTile({
  children,
  className = '',
  maxTilt = 2.2,
  maxPull = 2,
  fullWidth = false,
  type = 'button',
  onPointerDown,
  ...props
}: InteractiveGlassTileProps) {
  const { canHoverPhysics } = usePointerCapability();

  if (canHoverPhysics && !props.disabled) {
    return (
      <DesktopPhysicsTile
        className={className}
        maxTilt={maxTilt}
        maxPull={maxPull}
        fullWidth={fullWidth}
        type={type}
        onPointerDown={onPointerDown}
        {...props}
      >
        {children}
      </DesktopPhysicsTile>
    );
  }

  return (
    <div className={fullWidth ? 'h-full w-full' : 'inline-flex'}>
      <button
        type={type}
        onPointerDown={onPointerDown as React.PointerEventHandler<HTMLButtonElement> | undefined}
        className={`relative overflow-hidden active:scale-[0.98] transition-transform duration-100 ${className}`}
        {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        <div className="relative z-10 w-full h-full flex flex-col gap-[inherit] items-stretch justify-between">
          {children}
        </div>
      </button>
    </div>
  );
}
