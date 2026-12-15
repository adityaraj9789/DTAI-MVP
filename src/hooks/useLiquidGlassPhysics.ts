import React, { useCallback } from 'react';
import { useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { useCare } from '../context/CareContext';
import { usePointerCapability } from './usePointerCapability';

interface LiquidGlassPhysicsOptions {
  maxPull?: number;
  maxTilt?: number;
  lightRadius?: number;
  lightOpacity?: number;
  borderGlowOpacity?: number;
  disabled?: boolean;
}

const SPRING_CONFIG = { stiffness: 250, damping: 24, mass: 0.58 };
const LIGHT_SPRING = { stiffness: 210, damping: 26, mass: 0.48 };

export function useLiquidGlassPhysics({
  maxPull = 4,
  maxTilt = 2,
  lightRadius = 180,
  lightOpacity = 0.28,
  borderGlowOpacity = 0.62,
  disabled = false,
}: LiquidGlassPhysicsOptions = {}) {
  const { darkMode } = useCare();
  const { canHoverPhysics } = usePointerCapability();
  const active = canHoverPhysics && !disabled;

  const rawPullX = useMotionValue(0);
  const rawPullY = useMotionValue(0);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawLightX = useMotionValue(50);
  const rawLightY = useMotionValue(50);
  const rawOpacity = useMotionValue(0);

  const x = useSpring(rawPullX, SPRING_CONFIG);
  const y = useSpring(rawPullY, SPRING_CONFIG);
  const rotateX = useSpring(rawRotateX, SPRING_CONFIG);
  const rotateY = useSpring(rawRotateY, SPRING_CONFIG);
  const lightX = useSpring(rawLightX, LIGHT_SPRING);
  const lightY = useSpring(rawLightY, LIGHT_SPRING);
  const spotlightOpacity = useSpring(rawOpacity, LIGHT_SPRING);

  const lightSkyCore = Math.min(0.42, lightOpacity * 1.15);
  const lightLavenderHalo = Math.min(0.32, lightOpacity * 0.88);
  const lightPearlEdge = Math.min(0.55, lightOpacity * 1.35);

  const lightBorderBlue = Math.min(0.88, borderGlowOpacity * 1.18);
  const lightBorderLavender = Math.min(0.62, borderGlowOpacity * 0.85);

  const surfaceLight = useMotionTemplate`radial-gradient(${lightRadius}px circle at ${lightX}% ${lightY}%, ${
    darkMode
      ? `rgba(255, 255, 255, ${lightOpacity}), rgba(143, 205, 250, ${
          lightOpacity * 0.55
        }) 42%, rgba(211, 187, 255, ${lightOpacity * 0.28}) 64%, transparent 80%`
      : `rgba(255, 255, 255, ${lightPearlEdge}), rgba(122, 194, 244, ${lightSkyCore}) 34%, rgba(164, 142, 232, ${lightLavenderHalo}) 58%, transparent 80%`
  })`;

  const borderLight = useMotionTemplate`radial-gradient(${
    lightRadius * 0.92
  }px circle at ${lightX}% ${lightY}%, ${
    darkMode
      ? `rgba(255, 255, 255, ${borderGlowOpacity}), rgba(143, 205, 250, ${
          borderGlowOpacity * 0.45
        }) 45%, transparent 72%`
      : `rgba(24, 99, 139, ${lightBorderBlue}), rgba(105, 78, 159, ${lightBorderLavender}) 46%, transparent 74%`
  })`;

  const handlePointerEnter = useCallback(() => {
    if (!active) return;
    rawOpacity.set(1);
  }, [active, rawOpacity]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!active) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = (e.clientX - rect.left) / rect.width; // 0..1
      const ny = (e.clientY - rect.top) / rect.height; // 0..1
      const cx = (nx - 0.5) * 2; // -1..1
      const cy = (ny - 0.5) * 2; // -1..1

      rawPullX.set(cx * maxPull);
      rawPullY.set(cy * maxPull);
      rawRotateX.set(-cy * maxTilt);
      rawRotateY.set(cx * maxTilt);
      rawLightX.set(nx * 100);
      rawLightY.set(ny * 100);
      rawOpacity.set(1);
    },
    [active, maxPull, maxTilt, rawLightX, rawLightY, rawOpacity, rawPullX, rawPullY, rawRotateX, rawRotateY]
  );

  const handlePointerLeave = useCallback(() => {
    rawPullX.set(0);
    rawPullY.set(0);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawOpacity.set(0);
  }, [rawOpacity, rawPullX, rawPullY, rawRotateX, rawRotateY]);

  return {
    active,
    x,
    y,
    rotateX,
    rotateY,
    spotlightOpacity,
    surfaceLight,
    borderLight,
    handlers: {
      onPointerEnter: handlePointerEnter,
      onPointerMove: handlePointerMove,
      onPointerLeave: handlePointerLeave,
    },
  };
}
