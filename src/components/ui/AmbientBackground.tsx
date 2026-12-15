import { useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { usePointerCapability } from '../../hooks/usePointerCapability';

interface BubbleSpec {
  id: string;
  sizeClass: string;
  positionClass: string;
  parallaxStrength: number;
  toneClass: string;
  delay: string;
}

const FLOATING_BUBBLES: BubbleSpec[] = [
  {
    id: 'bubble-sky-top',
    sizeClass: 'w-44 h-44',
    positionClass: 'top-12 left-[6%]',
    parallaxStrength: 18,
    toneClass:
      'bg-gradient-to-br from-white/80 via-sky-card/75 to-lavender-card/35 dark:from-dark-primary/15 dark:via-dark-primary/5 dark:to-transparent border border-light-primary/25 dark:border-dark-primary/15',
    delay: '0s',
  },
  {
    id: 'bubble-lavender-mid',
    sizeClass: 'w-56 h-56',
    positionClass: 'top-[32%] right-[5%]',
    parallaxStrength: -22,
    toneClass:
      'bg-gradient-to-tl from-white/75 via-lavender-card/70 to-sky-card/35 dark:from-dark-tertiary/15 dark:via-dark-tertiary/5 dark:to-transparent border border-light-tertiary/25 dark:border-dark-tertiary/15',
    delay: '-5s',
  },
  {
    id: 'bubble-mint-low',
    sizeClass: 'w-36 h-36',
    positionClass: 'bottom-[16%] left-[12%]',
    parallaxStrength: 14,
    toneClass:
      'bg-gradient-to-tr from-white/75 via-light-secondary-container/55 to-sky-card/30 dark:from-dark-secondary/12 dark:via-dark-secondary/5 dark:to-transparent border border-light-secondary/22 dark:border-dark-secondary/15',
    delay: '-10s',
  },
  {
    id: 'bubble-small-accent',
    sizeClass: 'w-24 h-24',
    positionClass: 'bottom-[24%] right-[14%]',
    parallaxStrength: 26,
    toneClass:
      'bg-gradient-to-br from-white/85 via-sky-card/65 to-lavender-card/40 dark:from-dark-primary/14 dark:to-transparent border border-light-primary/30 dark:border-dark-primary/15',
    delay: '-14s',
  },
];

function ParallaxGlassBubble({
  spec,
  normX,
  normY,
}: {
  spec: BubbleSpec;
  normX: ReturnType<typeof useSpring>;
  normY: ReturnType<typeof useSpring>;
}) {
  const x = useTransform(normX, [-1, 1], [-spec.parallaxStrength, spec.parallaxStrength]);
  const y = useTransform(normY, [-1, 1], [-spec.parallaxStrength, spec.parallaxStrength]);

  return (
    <motion.div
      style={{ x, y }}
      className={`absolute ${spec.positionClass} ${spec.sizeClass}`}
    >
      <div
        className={`ambient-orb relative w-full h-full rounded-full backdrop-blur-[4px] shadow-[inset_0_4px_16px_rgba(255,255,255,0.95),inset_0_-8px_18px_rgba(24,99,139,0.12),0_16px_36px_rgba(24,99,139,0.14)] dark:shadow-[inset_0_3px_14px_rgba(255,255,255,0.1),0_12px_30px_rgba(0,0,0,0.28)] ${spec.toneClass}`}
        style={{ animationDelay: spec.delay }}
      >
        <span className="absolute top-[14%] left-[18%] w-[38%] h-[18%] -rotate-24 rounded-full bg-white/85 dark:bg-white/12 blur-[1.5px]" />
        <span className="absolute bottom-[16%] right-[18%] w-[18%] h-[10%] -rotate-20 rounded-full bg-lavender-card/80 dark:bg-dark-tertiary/15 blur-[2px]" />
      </div>
    </motion.div>
  );
}

function DesktopParallaxBackground() {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const normX = useSpring(rawX, { stiffness: 65, damping: 22, mass: 1.1 });
  const normY = useSpring(rawY, { stiffness: 65, damping: 22, mass: 1.1 });

  useEffect(() => {
    let rafId = 0;
    let latestX = 0;
    let latestY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      latestX = (e.clientX / vw - 0.5) * 2;
      latestY = (e.clientY / vh - 0.5) * 2;
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rawX.set(latestX);
          rawY.set(latestY);
          rafId = 0;
        });
      }
    };

    const handlePointerLeave = () => {
      rawX.set(0);
      rawY.set(0);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div className="ambient-orb absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-card/85 dark:bg-dark-primary/10 blur-3xl opacity-85 dark:opacity-75" />
      <div
        className="ambient-orb absolute top-1/3 -right-28 w-[26rem] h-[26rem] rounded-full bg-lavender-card/85 dark:bg-dark-tertiary/10 blur-3xl opacity-80 dark:opacity-70"
        style={{ animationDelay: '-7s' }}
      />
      <div
        className="ambient-orb absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-light-secondary-container/60 dark:bg-dark-secondary/10 blur-3xl opacity-75 dark:opacity-60"
        style={{ animationDelay: '-14s' }}
      />

      {FLOATING_BUBBLES.map((spec) => (
        <ParallaxGlassBubble
          key={spec.id}
          spec={spec}
          normX={normX}
          normY={normY}
        />
      ))}
    </div>
  );
}

export function AmbientBackground() {
  const { canHoverPhysics } = usePointerCapability();

  // On touch / mobile devices, render static zero-blur CSS radial gradients for locked 60fps scrolling
  if (!canHoverPhysics) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(214,238,255,0.85)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(143,205,250,0.12)_0%,transparent_70%)]" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(221,224,252,0.8)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(211,187,255,0.1)_0%,transparent_70%)]" />
        <div className="absolute -bottom-20 left-1/4 w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(167,243,198,0.55)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(140,214,171,0.09)_0%,transparent_70%)]" />
      </div>
    );
  }

  return <DesktopParallaxBackground />;
}
