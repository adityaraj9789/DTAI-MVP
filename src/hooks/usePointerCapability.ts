import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export function usePointerCapability() {
  const reducedMotion = Boolean(useReducedMotion());
  const [isFinePointer, setIsFinePointer] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setIsFinePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return {
    canHoverPhysics: isFinePointer && !reducedMotion,
    reducedMotion,
  };
}
