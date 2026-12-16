import React, { useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Code2,
  CreditCard,
  Globe,
  HeartHandshake,
  Lock,
  Moon,
  RotateCcw,
  Settings,
  ShieldCheck,
  Stethoscope,
  Sun,
  User,
  UserCog,
} from 'lucide-react';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassModal } from '../components/ui/GlassModal';
import { InteractiveGlassTile } from '../components/ui/InteractiveGlassTile';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { useDischarge } from '../context/DischargeContext';
import type { UserRole } from '../types/discharge';

interface DemoPanelCardSpec {
  id: string;
  title: string;
  role: UserRole;
  secondaryRole?: UserRole;
  secondaryLabel?: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  toneClass: string;
  targetTab: 'home' | 'discharge';
}

const DEMO_PANELS: DemoPanelCardSpec[] = [
  {
    id: 'panel-patient',
    title: 'Patient Panel',
    role: 'patient',
    description:
      'Request discharge, track clinical & insurance clearances, view final bill, and complete payment.',
    icon: User,
    toneClass: 'bg-sky-card text-on-sky-card',
    targetTab: 'discharge',
  },
  {
    id: 'panel-caregiver',
    title: 'Caregiver Panel',
    role: 'caregiver',
    description:
      'Consent-aware family dashboard for care rounds, discharge progress, and payment receipts.',
    icon: HeartHandshake,
    toneClass: 'bg-lavender-card text-on-lavender-card',
    targetTab: 'home',
  },
  {
    id: 'panel-doctor',
    title: 'Doctor Panel',
    role: 'doctor',
    description:
      'Confirm expected discharge date, complete clinical assessment, orders, and final clearance.',
    icon: Stethoscope,
    toneClass: 'bg-light-secondary-container text-light-on-secondary-container',
    targetTab: 'discharge',
  },
  {
    id: 'panel-nurse',
    title: 'Nurse Panel',
    role: 'nurse',
    description:
      'Manage nursing clearance, patient handover instructions, and discharge document packs.',
    icon: Activity,
    toneClass: 'bg-sky-card text-on-sky-card',
    targetTab: 'discharge',
  },
  {
    id: 'panel-staff',
    title: 'Hospital Staff Panel',
    role: 'staff',
    description:
      'Coordinate discharge update requests, bedside checklists, and hospital document uploads.',
    icon: ClipboardCheck,
    toneClass: 'bg-yellow-card text-on-yellow-card',
    targetTab: 'discharge',
  },
  {
    id: 'panel-billing-insurance',
    title: 'Billing & Insurance Panel',
    role: 'billing',
    secondaryRole: 'insurance',
    secondaryLabel: 'Insurance Desk',
    description:
      'Verify policies & claims, generate itemized final bills, confirm payments, and clear accounts.',
    icon: CreditCard,
    toneClass: 'bg-lavender-card text-on-lavender-card',
    targetTab: 'discharge',
  },
  {
    id: 'panel-admin',
    title: 'Hospital Admin Panel',
    role: 'admin',
    description:
      'Monitor hospital discharge requests, delays, caregiver consent, and complete final discharge.',
    icon: Building2,
    toneClass: 'bg-sky-card text-on-sky-card',
    targetTab: 'discharge',
  },
  {
    id: 'panel-super-admin',
    title: 'Platform Super Admin Panel',
    role: 'super_admin',
    description:
      'Multi-hospital network oversight, escalation tracking, and cross-facility audit logs.',
    icon: Globe,
    toneClass: 'bg-light-secondary-container text-light-on-secondary-container',
    targetTab: 'discharge',
  },
];

export function SettingsView() {
  const { darkMode, toggleDarkMode, setActiveTab } = useCare();
  const {
    session,
    mode,
    demoModeEnabled,
    activeAdmission,
    switchDemoRole,
    resetDemoEnvironment,
    updateConsent,
  } = useDischarge();

  const [devExpanded, setDevExpanded] = useState(true);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const handleOpenDemoPanel = async (
    role: UserRole,
    targetTab: 'home' | 'discharge',
    cardId: string
  ) => {
    setSwitchingId(cardId);
    const ok = await switchDemoRole(role);
    setSwitchingId(null);
    if (ok) {
      setActiveTab(targetTab);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    await resetDemoEnvironment();
    setResetting(false);
    setResetConfirmOpen(false);
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            SwasthyaLink Preferences &amp; Access
          </p>
          <h1 className="font-headline text-headline-lg lg:text-display-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-2.5">
            <Settings className="w-7 h-7 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            Settings
          </h1>
        </div>

        {demoModeEnabled && mode === 'demo' && (
          <StatusBubble
            tone="upcoming"
            label="DEMO MODE ACTIVE"
            icon={<Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          />
        )}
      </header>

      {/* General & Clinical Appearance Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <GlassCard
          variant="clinical"
          interactive
          delayIndex={0}
          ariaLabel="Account and Display Preferences"
          className="lg:col-span-5 p-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-card text-on-sky-card shrink-0">
              <UserCog className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Active Session &amp; Display
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Current workspace profile and visual preferences
              </p>
            </div>
          </div>

          <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Signed in as
              </span>
              <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface text-right">
                {session?.name ?? 'Guest'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Role
              </span>
              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                {session?.roleLabel ?? 'Standard Access'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Facility
              </span>
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">
                {session?.hospitalName ?? 'Aster Care Hospital'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Environment
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface uppercase">
                {mode === 'demo' ? 'Isolated Demo Sandbox' : 'Live Clinical Environment'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <GlassButton
              variant="secondary"
              fullWidth
              onClick={toggleDarkMode}
              leftIcon={
                darkMode ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )
              }
            >
              {darkMode ? 'Switch to Light Appearance' : 'Switch to Dark Appearance'}
            </GlassButton>

            {(session?.role === 'patient' || session?.role === 'admin') && activeAdmission && (
              <GlassButton
                variant="subtle"
                fullWidth
                onClick={() => updateConsent(!activeAdmission.caregiverConsentGranted)}
                leftIcon={<ShieldCheck className="w-4 h-4" aria-hidden="true" />}
              >
                Caregiver Access:{' '}
                {activeAdmission.caregiverConsentGranted ? 'Granted (Tap to Restrict)' : 'Restricted (Tap to Allow)'}
              </GlassButton>
            )}
          </div>
        </GlassCard>

        {/* Right: Developer & Demo Settings -> Demo Mode */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {!demoModeEnabled ? (
            <GlassCard
              variant="clinical"
              delayIndex={1}
              ariaLabel="Production Environment Protection"
              className="p-5 flex items-start gap-3"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Developer &amp; Demo Settings Restricted
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Demo role switching is disabled in live clinical environments to protect real hospital and patient records.
                </p>
              </div>
            </GlassCard>
          ) : (
            <GlassCard
              variant="sky-clinical"
              interactive
              delayIndex={1}
              ariaLabel="Developer and Demo Settings"
              className="p-5 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/95 dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-xs shrink-0">
                    <Code2 className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                      Settings → Developer &amp; Demo Settings → Demo Mode
                    </p>
                    <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      Demo Mode Workspace Switcher
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Switch between hospital and patient demonstration panels without logging out. Demo workflow data stays completely isolated from live patient records.
                    </p>
                  </div>
                </div>

                <GlassButton
                  size="sm"
                  variant="subtle"
                  onClick={() => setDevExpanded((p) => !p)}
                >
                  {devExpanded ? 'Collapse' : 'Expand'}
                </GlassButton>
              </div>

              {devExpanded && (
                <>
                  <div className="rounded-2xl liquid-glass-inset px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <BadgeCheck
                        className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        Current Demo Role: {session?.roleLabel ?? 'Patient'}
                      </span>
                    </div>
                    <GlassButton
                      size="sm"
                      variant="danger"
                      onClick={() => setResetConfirmOpen(true)}
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      Reset Demo Data
                    </GlassButton>
                  </div>

                  {/* 8 Compact Liquid Glass Demo Panel Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {DEMO_PANELS.map((panel) => {
                      const Icon = panel.icon;
                      const isActive =
                        session?.role === panel.role ||
                        (panel.secondaryRole && session?.role === panel.secondaryRole);
                      return (
                        <InteractiveGlassTile
                          key={panel.id}
                          fullWidth
                          maxTilt={1.5}
                          maxPull={2}
                          className={`rounded-2xl p-4 text-left flex flex-col justify-between gap-3 transition-all ${
                            isActive
                              ? 'clinical-card ring-2 ring-light-primary/50 dark:ring-dark-primary/50'
                              : 'liquid-glass-inset'
                          }`}
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 ${panel.toneClass}`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              {isActive && (
                                <StatusBubble tone="completed" label="Active" icon={null} />
                              )}
                            </div>
                            <div>
                              <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                                {panel.title}
                              </h3>
                              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                                {panel.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <GlassButton
                              size="sm"
                              variant={isActive ? 'secondary' : 'primary-blue'}
                              isLoading={switchingId === panel.id}
                              onClick={() =>
                                handleOpenDemoPanel(panel.role, panel.targetTab, panel.id)
                              }
                              className="flex-1"
                            >
                              {panel.secondaryRole ? 'Billing Desk' : 'Open Demo Panel'}
                            </GlassButton>
                            {panel.secondaryRole && (
                              <GlassButton
                                size="sm"
                                variant={
                                  session?.role === panel.secondaryRole
                                    ? 'secondary'
                                    : 'primary'
                                }
                                isLoading={switchingId === `${panel.id}-sec`}
                                onClick={() =>
                                  handleOpenDemoPanel(
                                    panel.secondaryRole!,
                                    panel.targetTab,
                                    `${panel.id}-sec`
                                  )
                                }
                              >
                                {panel.secondaryLabel}
                              </GlassButton>
                            )}
                          </div>
                        </InteractiveGlassTile>
                      );
                    })}
                  </div>
                </>
              )}
            </GlassCard>
          )}
        </div>
      </div>

      {/* Reset Demo Data Confirmation Modal */}
      <GlassModal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Demo Data?"
        subtitle="Restores all demo admissions, bills, payments, and schedules"
      >
        <div className="flex flex-col gap-4">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            This clears any test discharge requests, clinical clearances, insurance changes, and demo payment receipts back to the initial demonstration baseline. Live hospital records are never affected.
          </p>
          <div className="flex items-center gap-2.5">
            <GlassButton
              variant="danger"
              fullWidth
              isLoading={resetting}
              onClick={handleConfirmReset}
              leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
            >
              Confirm Reset
            </GlassButton>
            <GlassButton
              variant="secondary"
              onClick={() => setResetConfirmOpen(false)}
            >
              Cancel
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
