import { useEffect, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Bell,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Code2,
  FileCheck2,
  Footprints,
  Moon,
  RotateCcw,
  Settings,
  ShieldAlert,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { AnimatedProgress } from '../components/ui/AnimatedProgress';
import { FloatingActionButton } from '../components/ui/FloatingActionButton';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassModal } from '../components/ui/GlassModal';
import { InteractiveGlassTile } from '../components/ui/InteractiveGlassTile';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { useDischarge } from '../context/DischargeContext';
import { CARE_ASSETS } from '../data/assets';
import { PATIENT_PROFILE } from '../data/initialCareData';
import { CareTask } from '../types/care';

function getTimeOfDayGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return 'Good morning';
  }
  if (hour >= 12 && hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function PatientOverviewView() {
  const {
    setActiveTab,
    completedCount,
    totalCount,
    progressPercent,
    visits,
    toggleTaskStatus,
    hasUnreadUpdates,
    markUpdatesRead,
    darkMode,
    toggleDarkMode,
    resetDemoData,
    showToast,
  } = useCare();
  const { session, mode, demoModeEnabled, activeAdmission, isStaff, setRequestModalOpen } =
    useDischarge();

  const [caregiverModalOpen, setCaregiverModalOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<CareTask | null>(null);
  const [greeting, setGreeting] = useState(() => getTimeOfDayGreeting());

  useEffect(() => {
    const syncGreeting = () => {
      const nextGreeting = getTimeOfDayGreeting();
      setGreeting((prev) => (prev === nextGreeting ? prev : nextGreeting));
    };
    const intervalId = window.setInterval(syncGreeting, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const handleOpenUpdates = () => {
    markUpdatesRead();
    setActiveTab('updates');
  };

  const activeSelectedVisit = selectedVisit
    ? visits.find((v) => v.id === selectedVisit.id) ?? selectedVisit
    : null;

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Top Floating Glass App Bar */}
      <header className="flex items-center justify-between gap-3 relative z-20">
        <div className="flex items-center gap-2">
          <FloatingActionButton
            icon={<Bell className="w-5 h-5" aria-hidden="true" />}
            label="View care notifications"
            tone="glass"
            badge={hasUnreadUpdates}
            onClick={handleOpenUpdates}
          />
          <span className="lg:hidden">
            <FloatingActionButton
              icon={<Settings className="w-5 h-5" aria-hidden="true" />}
              label="Open Settings"
              tone="glass"
              onClick={() => setActiveTab('settings')}
            />
          </span>
        </div>

        <InteractiveGlassTile
          maxTilt={0}
          maxPull={4}
          onClick={() => setCaregiverModalOpen(true)}
          aria-label="Caregiver profile and preferences"
          className="liquid-glass px-3 py-1.5 min-h-[46px] rounded-full hover:bg-white/85 dark:hover:bg-dark-surface-container-high/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          <div className="flex items-center gap-2.5">
            <div className="text-right pl-1">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {session?.roleLabel ?? 'Caregiver View'}
              </p>
              <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {session?.name ?? PATIENT_PROFILE.caregiverName}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full overflow-hidden bg-sky-card shrink-0 ring-2 ring-white/90 dark:ring-dark-outline-variant">
              <SafeImage
                src={CARE_ASSETS.avatarRahul}
                alt="Rahul Sharma"
                className="w-full h-full object-cover"
                fallbackIcon="person"
                fallbackLabel="RS"
              />
            </div>
          </div>
        </InteractiveGlassTile>
      </header>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left / Primary Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Greeting & Hospital Context */}
          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="liquid-glass-subtle px-3.5 py-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                {activeAdmission?.hospitalName ?? PATIENT_PROFILE.hospitalName} ·{' '}
                {activeAdmission?.careStatus ?? PATIENT_PROFILE.admissionStatus}
              </span>
              {demoModeEnabled && mode === 'demo' && (
                <StatusBubble
                  tone="upcoming"
                  label="DEMO MODE"
                  icon={<Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                />
              )}
            </div>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {greeting}, {activeAdmission?.patientName.split(' ')[0] ?? 'Rahul'}
            </h1>
          </section>

          {/* Prominent Inpatient Care Stage Bubble Card */}
          <GlassCard
            variant="sky-clinical"
            delayIndex={0}
            enableTilt
            ariaLabel="Inpatient Care Status"
            className="p-5 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <StatusBubble
                  tone="verified"
                  label="Active Stay"
                  icon={<BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  className="self-start"
                />
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  Inpatient Care
                </h2>
              </div>

              <InteractiveGlassTile
                maxTilt={1.5}
                maxPull={2.5}
                onClick={() => setActiveTab('campus')}
                className="clinical-card px-3.5 py-2 rounded-xl text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Room &amp; Bed
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {PATIENT_PROFILE.roomAndBed}
                </p>
              </InteractiveGlassTile>
            </div>

            {/* Solid Clinical Doctor Round Row */}
            <div className="liquid-glass-inset rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-card text-on-sky-card shrink-0">
                  <Stethoscope className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Doctor&apos;s Next Round
                  </p>
                  <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">
                    {PATIENT_PROFILE.nextRoundLabel}
                  </p>
                </div>
              </div>
              <GlassButton
                variant="primary-blue"
                size="sm"
                onClick={() => setActiveTab('care-plan')}
              >
                Details
              </GlassButton>
            </div>
          </GlassCard>

          {/* Expected Discharge & Insurance Overview Card */}
          <GlassCard
            variant="clinical"
            delayIndex={1}
            enableTilt
            ariaLabel="Expected Discharge and Insurance Summary"
            className="p-5 flex flex-col gap-3.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-lavender-card text-on-lavender-card shrink-0">
                  <CalendarClock className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Expected Discharge &amp; Insurance
                  </p>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {activeAdmission?.estimatedDischargeDate
                      ? `${activeAdmission.estimatedDischargeDate}${
                          activeAdmission.estimatedDischargeTime
                            ? ` · ${activeAdmission.estimatedDischargeTime}`
                            : ''
                        }`
                      : 'Date pending doctor review'}
                  </h2>
                </div>
              </div>
              <StatusBubble
                tone={activeAdmission?.clinicalClearanceCompleted ? 'completed' : 'upcoming'}
                label={
                  activeAdmission?.insurance.coverageVerificationStatus ??
                  'Awaiting manual verification'
                }
                icon={null}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl liquid-glass-inset p-3.5">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Insurance Claim
                </p>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {activeAdmission?.insurance.claimStatus ?? 'Verification Pending'} ·{' '}
                  {activeAdmission?.insurance.cashlessStatus ?? 'Submitted to insurer'}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bill &amp; Payment Status
                </p>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {activeAdmission
                    ? `${activeAdmission.bill.billStatus} · ₹${activeAdmission.bill.remainingPayable.toLocaleString('en-IN')} payable`
                    : 'In progress'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isStaff && !activeAdmission?.summary.discharged && (
                <GlassButton
                  variant="primary"
                  size="md"
                  onClick={() => setRequestModalOpen(true)}
                  leftIcon={<ClipboardCheck className="w-4 h-4" aria-hidden="true" />}
                >
                  Request Discharge
                </GlassButton>
              )}
              <GlassButton
                variant="secondary"
                size="md"
                onClick={() => setActiveTab('discharge')}
                leftIcon={<FileCheck2 className="w-4 h-4" aria-hidden="true" />}
              >
                Open Discharge Workflow
              </GlassButton>
            </div>
          </GlassCard>

          {/* Your Care Updates (Interactive 3D Tilt Bubble Cards) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Your Care Updates
              </h2>
              <GlassButton variant="subtle" size="sm" onClick={handleOpenUpdates}>
                See all
              </GlassButton>
            </div>

            <div className="grid grid-cols-2 gap-3.5 items-stretch">
              <InteractiveGlassTile
                fullWidth
                maxTilt={2.4}
                maxPull={2}
                onClick={handleOpenUpdates}
                className="clinical-card text-left rounded-3xl p-3.5 flex flex-col gap-2.5 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <SafeImage
                  src={CARE_ASSETS.careUpdateVitals}
                  alt="Morning vitals check illustration"
                  className="w-full h-24 lg:h-32 object-cover rounded-2xl"
                  fallbackIcon="monitor_heart"
                  fallbackLabel="Vitals Normal"
                />
                <div className="flex flex-col gap-0.5 px-0.5">
                  <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Vitals Normal
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Checked 8:15 AM
                  </p>
                </div>
              </InteractiveGlassTile>

              <InteractiveGlassTile
                fullWidth
                maxTilt={2.4}
                maxPull={2}
                onClick={handleOpenUpdates}
                className="clinical-card text-left rounded-3xl p-3.5 flex flex-col gap-2.5 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <SafeImage
                  src={CARE_ASSETS.careUpdateRecovery}
                  alt="Peaceful recovery illustration"
                  className="w-full h-24 lg:h-32 object-cover rounded-2xl"
                  fallbackIcon="local_cafe"
                  fallbackLabel="Rest & Meals"
                />
                <div className="flex flex-col gap-0.5 px-0.5">
                  <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Rest &amp; Meals
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Appetite is good
                  </p>
                </div>
              </InteractiveGlassTile>
            </div>
          </section>
        </div>

        {/* Right / Secondary Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Patient & Daily Care Progress Bubble (Solid High-Contrast Clinical Card, Allergy stationary) */}
          <GlassCard
            variant="clinical"
            delayIndex={1}
            interactive
            ariaLabel="Today's Care Progress"
            className="p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Today&apos;s Care Progress
                </p>
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {completedCount} of {totalCount} completed
                </h3>
                {/* Critical Allergy Warning: Solid High-Contrast, Zero Motion */}
                <StatusBubble
                  tone="allergy"
                  label={`Allergy: ${PATIENT_PROFILE.allergy}`}
                  icon={<ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  className="self-start mt-0.5"
                />
              </div>

              <AnimatedProgress
                percent={progressPercent}
                size="lg"
                label="Today's care progress"
              />
            </div>

            <div className="h-px bg-light-outline-variant/35 dark:bg-dark-outline-variant/45" />

            {/* Upcoming Appointments & Tests */}
            <div className="flex flex-col gap-2.5">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Upcoming Tests &amp; Visits
              </p>

              {visits.map((visit) => {
                const isPeach = visit.tone === 'peach';
                const Icon = visit.category === 'tests' ? Activity : Footprints;
                return (
                  <InteractiveGlassTile
                    key={visit.id}
                    fullWidth
                    maxTilt={1.4}
                    maxPull={1.5}
                    onClick={() => setSelectedVisit(visit)}
                    className="w-full min-h-[56px] text-left rounded-2xl liquid-glass-inset p-3.5 hover:bg-white/90 dark:hover:bg-dark-surface-container-high transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${
                            isPeach
                              ? 'bg-sky-card text-on-sky-card'
                              : 'bg-lavender-card text-on-lavender-card'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {visit.title}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {visit.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <StatusBubble
                          tone={
                            visit.status === 'completed'
                              ? 'completed'
                              : isPeach
                              ? 'peach'
                              : 'upcoming'
                          }
                          label={visit.status === 'completed' ? 'Done' : visit.time}
                          icon={null}
                        />
                        <ChevronRight
                          className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </InteractiveGlassTile>
                );
              })}
            </div>

            {/* Primary Mint Bubble CTA */}
            <GlassButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setActiveTab('care-plan')}
            >
              Open Today&apos;s Care Plan
            </GlassButton>
          </GlassCard>
        </div>
      </div>

      {/* Caregiver Preferences Modal */}
      <GlassModal
        open={caregiverModalOpen}
        onClose={() => setCaregiverModalOpen(false)}
        title={PATIENT_PROFILE.caregiverName}
        subtitle="Caregiver Profile & Display"
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl liquid-glass-inset p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {PATIENT_PROFILE.hospitalName}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {PATIENT_PROFILE.wing} · {PATIENT_PROFILE.roomAndBed}
              </p>
            </div>
            <StatusBubble
              tone="allergy"
              label={`Allergy: ${PATIENT_PROFILE.allergy}`}
            />
          </div>

          <div className="flex flex-col gap-2">
            <GlassButton
              variant="secondary"
              fullWidth
              onClick={() => {
                toggleDarkMode();
                setCaregiverModalOpen(false);
              }}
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

            <GlassButton
              variant="primary-blue"
              fullWidth
              onClick={() => {
                setCaregiverModalOpen(false);
                setActiveTab('settings');
              }}
              leftIcon={<Settings className="w-4 h-4" aria-hidden="true" />}
            >
              Open Settings
            </GlassButton>

            <GlassButton
              variant="subtle"
              fullWidth
              onClick={() => {
                resetDemoData();
                setCaregiverModalOpen(false);
              }}
              leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
            >
              Reset Daily Schedule
            </GlassButton>
          </div>
        </div>
      </GlassModal>

      {/* Clinical Test / Visit Details Modal */}
      <GlassModal
        open={Boolean(activeSelectedVisit)}
        onClose={() => setSelectedVisit(null)}
        title={activeSelectedVisit?.title ?? ''}
        subtitle="Scheduled Test & Therapy"
      >
        {activeSelectedVisit && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Scheduled Time
                </span>
                <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {activeSelectedVisit.time}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Location
                </span>
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {activeSelectedVisit.subtitle}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Current Status
                </span>
                <StatusBubble
                  tone={activeSelectedVisit.status}
                  label={
                    activeSelectedVisit.status === 'completed'
                      ? 'Completed'
                      : activeSelectedVisit.status === 'in-progress'
                      ? 'In Progress'
                      : 'Upcoming'
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <GlassButton
                variant="primary"
                fullWidth
                onClick={() => {
                  toggleTaskStatus(activeSelectedVisit.id);
                  showToast(`${activeSelectedVisit.title} status updated`);
                }}
              >
                Update Status
              </GlassButton>
              <GlassButton
                variant="secondary"
                onClick={() => {
                  setSelectedVisit(null);
                  setActiveTab('care-plan');
                }}
              >
                Care Plan
              </GlassButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
