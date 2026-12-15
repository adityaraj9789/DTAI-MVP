import React, { useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SafeImage } from '../components/SafeImage';
import { AnimatedProgress } from '../components/ui/AnimatedProgress';
import { FloatingActionButton } from '../components/ui/FloatingActionButton';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassInput, GlassSelect, GlassTextarea } from '../components/ui/GlassField';
import { GlassSegmentedControl } from '../components/ui/GlassSegmentedControl';
import { InteractiveGlassTile } from '../components/ui/InteractiveGlassTile';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { CARE_ASSETS } from '../data/assets';
import { PATIENT_PROFILE } from '../data/initialCareData';
import { HandoverNote, TaskStatus } from '../types/care';

export function CareTasksUpdatesView() {
  const {
    tasks,
    visits,
    toggleTaskStatus,
    completedCount,
    totalCount,
    progressPercent,
    handover,
    updateHandover,
    slippersReminderDone,
    toggleSlippersReminder,
    showToast,
  } = useCare();

  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [editingHandover, setEditingHandover] = useState(false);
  const [shiftDraft, setShiftDraft] = useState<HandoverNote['shift']>(handover.shift);
  const [fromDraft, setFromDraft] = useState(handover.fromStaff);
  const [toDraft, setToDraft] = useState(handover.toStaff);
  const [summaryDraft, setSummaryDraft] = useState(handover.summary);

  const medicationTasks = tasks.filter((t) => t.category === 'medication');
  const medDoneCount = medicationTasks.filter((t) => t.status === 'completed').length;
  const medTotalCount = medicationTasks.length;

  const xrayVisit = visits.find((v) => v.id === 'visit-chest-xray');
  const xrayStatusLabel =
    xrayVisit?.status === 'completed'
      ? 'Completed'
      : xrayVisit?.status === 'in-progress'
      ? 'In Progress'
      : 'Upcoming';

  const filteredTasks =
    statusFilter === 'all' ? tasks : tasks.filter((t) => t.status === statusFilter);

  const handleSaveHandover = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summaryDraft.trim()) return;
    updateHandover({
      shift: shiftDraft,
      fromStaff: fromDraft.trim() || 'Caregiver',
      toStaff: toDraft.trim() || 'Next Shift',
      summary: summaryDraft.trim(),
    });
    setEditingHandover(false);
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Floating Glass Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {PATIENT_PROFILE.patientName} · Room 402
          </p>
          <h1 className="font-headline text-headline-lg lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Today&apos;s Care
          </h1>
        </div>
        <FloatingActionButton
          icon={<SlidersHorizontal className="w-5 h-5" aria-hidden="true" />}
          label="Filter care updates"
          tone="glass"
          onClick={() => setFilterOpen((prev) => !prev)}
          aria-expanded={filterOpen}
          className={
            filterOpen || statusFilter !== 'all'
              ? '!bg-light-primary !text-light-on-primary !border-light-primary'
              : ''
          }
        />
      </header>

      {/* Smooth Liquid Glass Filter Panel */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="region"
            aria-label="Filter tasks by status"
          >
            <GlassSegmentedControl<TaskStatus | 'all'>
              layoutId="updates-filter-pill"
              ariaLabel="Filter care updates by status"
              value={statusFilter}
              onChange={setStatusFilter}
              fullWidth
              options={[
                { id: 'all', label: 'All' },
                { id: 'completed', label: 'Completed' },
                { id: 'in-progress', label: 'In Progress' },
                { id: 'upcoming', label: 'Upcoming' },
              ]}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left / Primary Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Daily Progress Bubble (Solid Clinical Surface) */}
          <GlassCard
            variant="clinical"
            delayIndex={0}
            ariaLabel="Daily care progress"
            className="p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Daily care progress
                </span>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {completedCount} of {totalCount} tasks done
                </p>
                <span className="font-body text-body-md text-light-secondary dark:text-dark-secondary">
                  {completedCount === totalCount
                    ? 'All daily care tasks completed'
                    : 'On schedule for today'}
                </span>
              </div>
              <AnimatedProgress
                percent={progressPercent}
                size="md"
                showHeart
                label="Daily care progress"
              />
            </div>
            <AnimatedProgress
              variant="bar"
              percent={progressPercent}
              label="Daily care completion bar"
            />
          </GlassCard>

          {/* Two Featured Solid Pastel Task Bubbles Side-by-Side with gentle 3D tilt */}
          <section aria-label="Primary care tasks" className="grid grid-cols-2 gap-3.5 items-stretch">
            <GlassCard
              variant="yellow"
              enableTilt
              delayIndex={1}
              className="p-4 flex flex-col justify-between gap-3 h-full"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-label text-label-md">Medication</span>
                <CheckCircle2 className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              </div>
              <p className="font-headline text-headline-md tabular-nums">
                {medDoneCount} / {medTotalCount} Done
              </p>
              <SafeImage
                src={CARE_ASSETS.taskMedicationIllu}
                alt="Medication organizer illustration"
                className="w-full h-24 lg:h-28 object-cover rounded-xl"
                fallbackIcon="medication"
                fallbackLabel="Medication"
              />
              <p className="font-body text-body-md">Next dose at 8:00 PM</p>
            </GlassCard>

            <GlassCard
              variant="lavender"
              enableTilt
              delayIndex={2}
              className="p-4 flex flex-col justify-between gap-3 h-full"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-label text-label-md">Meals</span>
                <Clock className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              </div>
              <p className="font-headline text-headline-md tabular-nums">12:30 PM</p>
              <SafeImage
                src={CARE_ASSETS.taskNutritionIllu}
                alt="Warm meal and fruit illustration"
                className="w-full h-24 lg:h-28 object-cover rounded-xl"
                fallbackIcon="restaurant"
                fallbackLabel="Nutrition"
              />
              <p className="font-body text-body-md">Soft lunch planned</p>
            </GlassCard>
          </section>

          {/* Tests & Nursing Updates Row */}
          <section aria-label="Additional care updates" className="grid grid-cols-2 gap-3.5 items-stretch">
            <InteractiveGlassTile
              fullWidth
              maxTilt={2.2}
              maxPull={2}
              onClick={() => {
                if (xrayVisit) {
                  toggleTaskStatus(xrayVisit.id);
                  showToast('Chest X-Ray status updated');
                }
              }}
              className="rounded-3xl bg-sky-card/95 text-on-sky-card backdrop-blur-md border border-white/80 shadow-[0_14px_32px_rgba(0,52,77,0.09),inset_0_1.5px_0_rgba(255,255,255,0.85)] p-4 flex flex-col gap-1.5 h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-label text-label-md">Tests</span>
                <Activity className="w-[18px] h-[18px]" aria-hidden="true" />
              </div>
              <p className="font-title text-title-sm">Chest X-Ray</p>
              <p className="font-body text-body-md tabular-nums">
                2:00 PM · {xrayStatusLabel}
              </p>
            </InteractiveGlassTile>

            <GlassCard variant="mint" enableTilt delayIndex={3} className="p-4 flex flex-col gap-1.5 h-full">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md">Nursing</span>
                <BadgeCheck className="w-[18px] h-[18px]" aria-hidden="true" />
              </div>
              <p className="font-title text-title-sm">Vitals Checked</p>
              <p className="font-body text-body-md tabular-nums">10:00 AM · Stable</p>
            </GlassCard>
          </section>
        </div>

        {/* Right / Secondary Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Interactive Daily Task Checklist */}
          <GlassCard
            variant="clinical"
            delayIndex={1}
            ariaLabel="Daily care tasks list"
            className="p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Daily Task Checklist
              </h2>
              <StatusBubble
                tone="neutral"
                label={`${filteredTasks.length} shown`}
                icon={null}
              />
            </div>

            <div className="flex flex-col gap-2">
              {filteredTasks.map((task) => {
                const isDone = task.status === 'completed';
                const isInProgress = task.status === 'in-progress';
                return (
                  <InteractiveGlassTile
                    key={task.id}
                    fullWidth
                    maxTilt={1.2}
                    maxPull={1.5}
                    onClick={() => toggleTaskStatus(task.id)}
                    className="w-full min-h-[52px] text-left rounded-2xl liquid-glass-inset px-3.5 py-2.5 hover:bg-white/90 dark:hover:bg-dark-surface-container-high transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isDone ? (
                          <CheckCircle2
                            className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0"
                            aria-hidden="true"
                          />
                        ) : isInProgress ? (
                          <RefreshCw
                            className="w-5 h-5 text-on-yellow-card dark:text-yellow-card shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`font-title text-title-sm truncate ${
                              isDone
                                ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                            {task.time} · {task.subtitle}
                          </p>
                        </div>
                      </div>
                      <StatusBubble
                        tone={task.status}
                        label={isDone ? 'Done' : isInProgress ? 'Active' : 'Next'}
                        icon={null}
                      />
                    </div>
                  </InteractiveGlassTile>
                );
              })}
            </div>
          </GlassCard>

          {/* Next Update Section */}
          <section className="flex flex-col items-center text-center gap-1 pt-1">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Next Update
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-xs">
              {PATIENT_PROFILE.doctorName}&apos;s round summary will be shared here by{' '}
              {PATIENT_PROFILE.nextUpdateTime}.
            </p>
          </section>

          {/* Solid Caregiver Handover Bubble Card */}
          <GlassCard
            variant="clinical"
            interactive
            delayIndex={2}
            ariaLabel="Caregiver handover"
            className="p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowLeftRight
                  className="w-5 h-5 text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                />
                <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  Caregiver Handover
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBubble tone="peach" label={handover.shift} icon={null} />
                <FloatingActionButton
                  icon={<Pencil className="w-4 h-4" aria-hidden="true" />}
                  label="Update handover note"
                  tone="glass"
                  onClick={() => {
                    setShiftDraft(handover.shift);
                    setFromDraft(handover.fromStaff);
                    setToDraft(handover.toStaff);
                    setSummaryDraft(handover.summary);
                    setEditingHandover((prev) => !prev);
                  }}
                />
              </div>
            </div>

            {editingHandover ? (
              <form onSubmit={handleSaveHandover} className="flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <GlassInput
                    type="text"
                    value={fromDraft}
                    onChange={(e) => setFromDraft(e.target.value)}
                    placeholder="From caregiver"
                  />
                  <GlassInput
                    type="text"
                    value={toDraft}
                    onChange={(e) => setToDraft(e.target.value)}
                    placeholder="To caregiver"
                  />
                </div>
                <GlassSelect
                  value={shiftDraft}
                  onChange={(e) => setShiftDraft(e.target.value as HandoverNote['shift'])}
                >
                  <option value="Morning Shift">Morning Shift</option>
                  <option value="Afternoon Shift">Afternoon Shift</option>
                  <option value="Night Shift">Night Shift</option>
                </GlassSelect>
                <GlassTextarea
                  rows={2}
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  placeholder="Write a brief care handover note..."
                />
                <div className="flex items-center gap-2">
                  <GlassButton type="submit" variant="primary-blue" className="flex-1">
                    Save Handover
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    onClick={() => setEditingHandover(false)}
                  >
                    Cancel
                  </GlassButton>
                </div>
              </form>
            ) : (
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                {handover.fromStaff} → {handover.toStaff}: {handover.summary}
              </p>
            )}
          </GlassCard>

          {/* High-Contrast Notification / Gentle Reminder Bubble */}
          <InteractiveGlassTile
            fullWidth
            maxTilt={1.2}
            maxPull={1.5}
            onClick={toggleSlippersReminder}
            aria-pressed={slippersReminderDone}
            className={`w-full text-left rounded-3xl px-4 py-3.5 shadow-[0_14px_32px_rgba(16,28,44,0.08)] border border-white/75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              slippersReminderDone
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'bg-yellow-card text-on-yellow-card'
            }`}
          >
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3">
                {slippersReminderDone ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <BellRing className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                <p className="font-body text-body-md">
                  <strong className="font-semibold">Gentle reminder:</strong> Please keep Rahul&apos;s slippers by the bed for the 4:30 PM walk.
                </p>
              </div>
              <span className="font-label text-label-sm shrink-0 underline">
                {slippersReminderDone ? 'Ready' : 'Mark ready'}
              </span>
            </div>
          </InteractiveGlassTile>
        </div>
      </div>
    </div>
  );
}
