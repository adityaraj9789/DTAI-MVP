import React from 'react';
import {
  Building2,
  CalendarCheck2,
  ClipboardList,
  FileCheck2,
  Home,
  MessageCirclePlus,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCare } from '../../context/CareContext';
import { useDischarge } from '../../context/DischargeContext';
import { PATIENT_PROFILE } from '../../data/initialCareData';
import { useLiquidGlassPhysics } from '../../hooks/useLiquidGlassPhysics';
import { NavTab } from '../../types/care';
import { FloatingActionButton } from './FloatingActionButton';
import { GlassButton } from './GlassButton';

const DESKTOP_NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'care-plan', label: 'Care Plan', icon: CalendarCheck2 },
  { id: 'updates', label: 'Updates', icon: ClipboardList },
  { id: 'discharge', label: 'Discharge', icon: FileCheck2 },
  { id: 'campus', label: 'Campus', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV_ITEMS = DESKTOP_NAV_ITEMS.filter((item) => item.id !== 'settings');

export function GlassNavigation() {
  const {
    activeTab,
    setActiveTab,
    hasUnreadUpdates,
    darkMode,
    toggleDarkMode,
    completedCount,
    totalCount,
  } = useCare();
  const { session, mode, demoModeEnabled, activeAdmission } = useDischarge();
  const hasUnreadDischarge = Boolean(
    activeAdmission?.notifications.some((n) => !n.read)
  );

  const sidebarPhysics = useLiquidGlassPhysics({
    maxPull: 0,
    maxTilt: 0,
    lightRadius: 260,
    lightOpacity: 0.24,
    borderGlowOpacity: 0.62,
  });

  const handleAskDoctor = () => {
    setActiveTab('care-plan');
    window.setTimeout(() => {
      document.getElementById('questions-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
  };

  return (
    <>
      {/* Mobile & Tablet Top Brand Bar */}
      <header className="lg:hidden w-full max-w-[440px] mx-auto px-5 pt-4 pb-1 flex items-center justify-between gap-2 z-20">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="text-left rounded-xl py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary active:scale-[0.98] transition-transform duration-100"
        >
          <span className="font-headline text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
            SwasthyaLink
            {demoModeEnabled && mode === 'demo' && (
              <span className="px-2 py-0.5 rounded-full bg-yellow-card text-on-yellow-card font-label text-[10px] tracking-wide">
                DEMO
              </span>
            )}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-10 h-10 rounded-full liquid-glass inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            {darkMode ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label="Open Settings"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`w-10 h-10 rounded-full liquid-glass inline-flex items-center justify-center active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              activeTab === 'settings'
                ? 'text-light-primary dark:text-dark-primary ring-1 ring-light-primary/45 dark:ring-dark-primary/45'
                : 'text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Desktop Liquid Glass Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        onPointerEnter={sidebarPhysics.handlers.onPointerEnter}
        onPointerMove={sidebarPhysics.handlers.onPointerMove}
        onPointerLeave={sidebarPhysics.handlers.onPointerLeave}
        className="hidden lg:flex flex-col justify-between w-72 shrink-0 sticky top-6 h-[calc(100vh-48px)] rounded-[28px] liquid-glass-strong p-5 z-20 overflow-hidden"
      >
        {sidebarPhysics.active && (
          <>
            <motion.span
              aria-hidden="true"
              style={{
                background: sidebarPhysics.surfaceLight,
                opacity: sidebarPhysics.spotlightOpacity,
              }}
              className="pointer-events-none absolute inset-0 rounded-[28px] z-0"
            />
            <motion.span
              aria-hidden="true"
              style={{
                background: sidebarPhysics.borderLight,
                opacity: sidebarPhysics.spotlightOpacity,
                mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                maskComposite: 'exclude',
                WebkitMaskComposite: 'xor',
                padding: '1px',
              }}
              className="pointer-events-none absolute inset-0 rounded-[28px] z-0"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col gap-5">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 px-1">
            <motion.button
              type="button"
              whileHover={{ x: 1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab('home')}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-xl"
            >
              <span className="font-headline text-headline-md tracking-tight text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
                SwasthyaLink
                {demoModeEnabled && mode === 'demo' && (
                  <span className="px-2 py-0.5 rounded-full bg-yellow-card text-on-yellow-card font-label text-[10px] tracking-wide">
                    DEMO
                  </span>
                )}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeAdmission?.hospitalName ?? PATIENT_PROFILE.hospitalName}
              </span>
            </motion.button>
            <FloatingActionButton
              icon={
                darkMode ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )
              }
              label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              tone="glass"
              onClick={toggleDarkMode}
            />
          </div>

          {/* Nav Links */}
          <nav className="flex flex-col gap-1.5">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.975 }}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full min-h-[44px] px-4 py-2 rounded-full flex items-center justify-between gap-3 font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 29 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#C8E6FF] via-[#DCEBFF] to-[#E6E0FF] dark:from-dark-primary/28 dark:to-dark-surface-container-highest border border-light-primary/40 dark:border-dark-primary/35 shadow-[0_6px_18px_rgba(24,99,139,0.2),inset_0_1px_0_rgba(255,255,255,0.96)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3">
                    <motion.span
                      animate={{ scale: isActive ? 1.08 : 1 }}
                      transition={{ duration: 0.18 }}
                      className="inline-flex"
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </motion.span>
                    <span className="whitespace-nowrap">{item.label}</span>
                  </span>
                  {((item.id === 'updates' && hasUnreadUpdates) ||
                    (item.id === 'discharge' && hasUnreadDischarge)) &&
                    !isActive && (
                      <span
                        aria-label="Unread updates"
                        className="relative z-10 w-2 h-2 rounded-full bg-light-secondary dark:bg-dark-secondary"
                      />
                    )}
                </motion.button>
              );
            })}
          </nav>

          {/* High-Contrast Solid Clinical Patient Snapshot */}
          <div className="clinical-card rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {session?.roleLabel ?? 'Inpatient Ward'}
              </span>
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                {completedCount}/{totalCount} tasks
              </span>
            </div>
            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {activeAdmission?.patientName ?? PATIENT_PROFILE.patientName}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {activeAdmission?.roomAndBed ?? PATIENT_PROFILE.roomAndBed}
            </p>
            <div className="mt-1 inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Allergy: {PATIENT_PROFILE.allergy}</span>
            </div>
          </div>
        </div>

        {/* Primary Desktop Action */}
        <div className="relative z-10">
          <GlassButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleAskDoctor}
            leftIcon={<MessageCirclePlus className="w-4 h-4" aria-hidden="true" />}
          >
            Ask Doctor
          </GlassButton>
        </div>
      </aside>

      {/* Mobile & Tablet Floating Liquid Glass Bottom Dock */}
      <nav
        aria-label="Primary Navigation"
        className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[424px] rounded-full liquid-glass-dock px-2 py-1.5 z-30 overflow-hidden"
      >
        <ul className="relative z-10 grid grid-cols-5 items-center gap-0.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full min-h-[46px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-full active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-[#CBE7FF] via-[#DCEBFF] to-[#E6E0FF] dark:from-dark-primary/30 dark:to-dark-surface-container-highest border border-light-primary/40 dark:border-dark-primary/35 shadow-[0_4px_12px_rgba(24,99,139,0.18),inset_0_1px_0_rgba(255,255,255,0.96)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex">
                    <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
                  </span>
                  <span className="relative z-10 font-label text-[11px] leading-tight whitespace-nowrap shrink-0">
                    {item.label}
                  </span>
                  {((item.id === 'updates' && hasUnreadUpdates) ||
                    (item.id === 'discharge' && hasUnreadDischarge)) &&
                    !isActive && (
                      <span
                        aria-label="Unread updates"
                        className="absolute top-1.5 right-3 z-10 w-2 h-2 rounded-full bg-light-secondary dark:bg-dark-secondary"
                      />
                    )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
