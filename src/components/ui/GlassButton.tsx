import React from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';
import { usePointerCapability } from '../../hooks/usePointerCapability';
import { RippleLayer, useRipple } from './RippleLayer';

type GlassButtonVariant = 'primary' | 'primary-blue' | 'secondary' | 'subtle' | 'danger';
type GlassButtonSize = 'sm' | 'md' | 'lg';

interface GlassButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  isLoading?: boolean;
  isSuccess?: boolean;
  isError?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<GlassButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-mint-button via-[#A4E3B0] to-light-secondary-container text-on-mint-button border border-white/80 shadow-[0_8px_20px_rgba(30,107,72,0.18),inset_0_1.5px_0_rgba(255,255,255,0.88)] hover:shadow-[0_14px_30px_rgba(30,107,72,0.26),inset_0_1.5px_0_rgba(255,255,255,0.96)]',
  'primary-blue':
    'bg-gradient-to-r from-light-primary to-light-primary-container dark:from-dark-primary dark:to-[#6BB6EA] text-light-on-primary dark:text-dark-on-primary border border-white/50 shadow-[0_8px_20px_rgba(24,99,139,0.22),inset_0_1.5px_0_rgba(255,255,255,0.58)] hover:shadow-[0_14px_30px_rgba(24,99,139,0.3),inset_0_1.5px_0_rgba(255,255,255,0.75)]',
  secondary:
    'liquid-glass text-light-on-surface dark:text-dark-on-surface hover:bg-white/92 hover:border-light-primary/45 hover:shadow-[0_12px_26px_rgba(24,99,139,0.14)] dark:hover:bg-dark-surface-container-high/90',
  subtle:
    'liquid-glass-subtle text-light-primary dark:text-dark-primary hover:bg-sky-card/75 hover:border-light-primary/40 dark:hover:bg-dark-surface-container/85',
  danger:
    'bg-light-error-container text-light-on-error-container border border-light-error/30 shadow-[0_8px_18px_rgba(186,26,26,0.12),inset_0_1px_0_rgba(255,255,255,0.78)]',
};

const SIZE_CLASSES: Record<GlassButtonSize, string> = {
  sm: 'min-h-[38px] px-4 py-1.5 text-label-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-label-md',
  lg: 'min-h-[48px] px-6 py-3 text-label-lg',
};

function DesktopPhysicsGlassButton({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isSuccess = false,
  isError = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  onPointerDown,
  ...props
}: GlassButtonProps) {
  const isDisabled = Boolean(disabled || isLoading);
  const { ripples, triggerRipple } = useRipple();
  const physics = useLiquidGlassPhysics({
    maxPull: fullWidth ? 3 : 5.5,
    maxTilt: 0,
    lightRadius: 155,
    lightOpacity: 0.4,
    borderGlowOpacity: 0.78,
    disabled: isDisabled,
  });

  const activeVariant: GlassButtonVariant = isError ? 'danger' : variant;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      style={physics.active ? { x: physics.x, y: physics.y } : undefined}
      whileHover={isDisabled || !physics.active ? undefined : { scale: 1.028, y: -1.5 }}
      whileTap={isDisabled ? undefined : { scale: 0.945 }}
      transition={{ type: 'spring', stiffness: 430, damping: 24, mass: 0.52 }}
      onPointerEnter={physics.handlers.onPointerEnter}
      onPointerMove={physics.handlers.onPointerMove}
      onPointerLeave={physics.handlers.onPointerLeave}
      onPointerDown={(e) => {
        if (!isDisabled) triggerRipple(e);
        onPointerDown?.(e);
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full font-label whitespace-nowrap shrink-0 transition-[box-shadow,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[activeVariant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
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
            className="pointer-events-none absolute inset-0 rounded-full z-0"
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
            className="pointer-events-none absolute inset-0 rounded-full z-0"
          />
        </>
      )}

      <RippleLayer
        ripples={ripples}
        tone={activeVariant === 'primary' || activeVariant === 'primary-blue' ? 'mint' : 'light'}
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : isSuccess ? (
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && !isSuccess && !isError && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </span>
    </motion.button>
  );
}

export function GlassButton({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isSuccess = false,
  isError = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  onPointerDown,
  ...props
}: GlassButtonProps) {
  const { canHoverPhysics } = usePointerCapability();
  const isDisabled = Boolean(disabled || isLoading);
  const activeVariant: GlassButtonVariant = isError ? 'danger' : variant;

  if (canHoverPhysics && !isDisabled) {
    return (
      <DesktopPhysicsGlassButton
        variant={variant}
        size={size}
        isLoading={isLoading}
        isSuccess={isSuccess}
        isError={isError}
        leftIcon={leftIcon}
        rightIcon={rightIcon}
        fullWidth={fullWidth}
        disabled={disabled}
        className={className}
        type={type}
        onPointerDown={onPointerDown}
        {...props}
      >
        {children}
      </DesktopPhysicsGlassButton>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      onPointerDown={onPointerDown as React.PointerEventHandler<HTMLButtonElement> | undefined}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full font-label whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[activeVariant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : isSuccess ? (
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && !isSuccess && !isError && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </span>
    </button>
  );
}
