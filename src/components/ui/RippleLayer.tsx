import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePointerCapability } from '../../hooks/usePointerCapability';

export interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function useRipple() {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const { reducedMotion } = usePointerCapability();

  const triggerRipple = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.4;
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();

      setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 520);
    },
    [reducedMotion]
  );

  return { ripples, triggerRipple };
}

export function RippleLayer({
  ripples,
  tone = 'light',
}: {
  ripples: RippleItem[];
  tone?: 'light' | 'mint';
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] z-0"
    >
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ opacity: 0.58, scale: 0.12 }}
            animate={{ opacity: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            style={{
              left: r.x - r.size / 2,
              top: r.y - r.size / 2,
              width: r.size,
              height: r.size,
            }}
            className={`absolute rounded-full ${
              tone === 'mint'
                ? 'bg-white/65'
                : 'bg-gradient-to-br from-light-primary/32 via-light-tertiary/24 to-sky-card/55 dark:from-dark-primary/40 dark:to-dark-tertiary/30'
            }`}
          />
        ))}
      </AnimatePresence>
    </span>
  );
}
