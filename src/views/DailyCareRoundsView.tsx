import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Circle,
  Clock,
  FlaskConical,
  Heart,
  MessageCircle,
  Pill,
  PlusCircle,
  RefreshCw,
  Utensils,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SafeImage } from '../components/SafeImage';
import { FloatingActionButton } from '../components/ui/FloatingActionButton';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassInput } from '../components/ui/GlassField';
import { GlassSegmentedControl } from '../components/ui/GlassSegmentedControl';
import { InteractiveGlassTile } from '../components/ui/InteractiveGlassTile';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { CARE_ASSETS } from '../data/assets';
import { PATIENT_PROFILE } from '../data/initialCareData';
import { TaskCategory, TaskStatus } from '../types/care';

const STATUS_LABELS: Record<TaskStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In Progress',
  upcoming: 'Upcoming',
};

const FEATURED_ROUND_IDS = new Set([
  'task-morning-med',
  'task-nursing-vitals',
  'task-lunch-meals',
  'visit-chest-xray',
]);

function getCategoryIcon(category: TaskCategory) {
  switch (category) {
    case 'medication':
      return Pill;
    case 'nursing':
      return Heart;
    case 'meals':
      return Utensils;
    case 'tests':
      return FlaskConical;
    default:
      return Clock;
  }
}

export function DailyCareRoundsView() {
  const {
    setActiveTab,
    tasks,
    visits,
    toggleTaskStatus,
    questions,
    addQuestion,
    removeQuestion,
    toggleQuestionAnswered,
    showToast,
  } = useCare();

  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [showAllSix, setShowAllSix] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [questionDraft, setQuestionDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const questionsSectionRef = useRef<HTMLElement>(null);

  const combinedSchedule = [...tasks, ...visits];
  const baseSchedule = showAllSix
    ? combinedSchedule
    : combinedSchedule.filter((item) => FEATURED_ROUND_IDS.has(item.id));

  const visibleSchedule =
    statusFilter === 'all'
      ? baseSchedule
      : baseSchedule.filter((item) => item.status === statusFilter);

  const handleJumpToQuestions = () => {
    questionsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (questions.length < 3) {
      window.setTimeout(() => {
        setFormOpen(true);
        inputRef.current?.focus();
      }, 240);
    }
  };

  const handleSaveQuestion = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (addQuestion(questionDraft)) {
      setQuestionDraft('');
      setFormOpen(false);
    }
  };

  const handleScheduleTap = (id: string, title: string, status: TaskStatus) => {
    toggleTaskStatus(id);
    const nextLabel =
      status === 'upcoming'
        ? 'In Progress'
        : status === 'in-progress'
        ? 'Completed'
        : 'Upcoming';
    showToast(`${title} marked ${nextLabel}`);
  };

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
      {/* Deep Purple / Lavender Hero Header */}
      <section className="relative lg:col-span-5 bg-gradient-to-b from-lavender-hero to-light-tertiary px-5 pt-6 pb-14 lg:pb-10 rounded-t-[28px] lg:rounded-3xl text-on-lavender-hero flex flex-col items-center gap-4 shadow-[0_18px_42px_rgba(68,40,120,0.28)]">
        {/* Floating Glass Top Navigation Row */}
        <header className="w-full flex items-center justify-between">
          <FloatingActionButton
            icon={<ArrowLeft className="w-5 h-5" aria-hidden="true" />}
            label="Back to Overview"
            tone="lavender-glass"
            onClick={() => setActiveTab('home')}
          />
          <span className="px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 font-label text-label-sm text-on-lavender-hero shadow-xs">
            Upcoming
          </span>
        </header>

        {/* Highlighted Solid Bubble Feature Card: Doctor's Round with gentle 3D tilt */}
        <GlassCard
          variant="yellow"
          enableTilt
          className="w-56 p-4 shadow-[0_14px_36px_rgba(16,28,44,0.22)] flex flex-col items-center text-center gap-2.5"
        >
          <span className="font-label text-label-sm uppercase tracking-wide">
            Doctor&apos;s Round
          </span>
          <p className="font-headline text-headline-md tabular-nums">
            {PATIENT_PROFILE.nextRoundWindow}
          </p>
          <SafeImage
            src={CARE_ASSETS.doctorsRoundIllu}
            alt="Stethoscope and medical chart illustration"
            className="w-24 h-24 object-cover rounded-xl mx-auto"
            fallbackIcon="stethoscope"
            fallbackLabel="Doctor Round"
          />
        </GlassCard>

        {/* Hero Title & Doctor Details */}
        <h1 className="font-headline text-headline-lg text-on-lavender-hero text-center text-balance">
          Morning Doctor Visit
        </h1>
        <p className="font-body text-body-md text-on-lavender-hero/90 text-center mt-0.5 max-w-xs text-pretty">
          {PATIENT_PROFILE.doctorName} will review Rahul&apos;s recovery and answer your pinned questions.
        </p>

        {/* Floating Mint Bubble Button on the Sheet Seam */}
        <FloatingActionButton
          icon={<MessageCircle className="w-6 h-6 fill-current" aria-hidden="true" />}
          label="Jump to doctor questions"
          tone="mint"
          size="lg"
          onClick={handleJumpToQuestions}
          className="absolute -bottom-6 left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 lg:mt-2 z-10"
        />
      </section>

      {/* High-Contrast Clinical Sheet Content */}
      <div className="relative lg:col-span-7 -mt-4 lg:mt-0 rounded-t-3xl lg:rounded-3xl clinical-card px-5 pt-10 lg:pt-6 pb-6 flex flex-col gap-6">
        {/* 3 Metadata Columns */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center gap-1.5">
            <StatusBubble tone="upcoming" label="Doctor" icon={null} />
            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {PATIENT_PROFILE.doctorName}
            </p>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <StatusBubble tone="peach" label="Department" icon={null} />
            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {PATIENT_PROFILE.department}
            </p>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <StatusBubble tone="lavender" label="Status" icon={null} />
            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              Upcoming
            </p>
          </div>
        </div>

        {/* Interactive Status Legend / Filter Strip */}
        <div className="flex items-center justify-center">
          <GlassSegmentedControl<TaskStatus | 'all'>
            layoutId="rounds-status-filter"
            ariaLabel="Filter schedule by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { id: 'all', label: 'All' },
              {
                id: 'completed',
                label: 'Completed',
                icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
              },
              {
                id: 'upcoming',
                label: 'Upcoming',
                icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" />,
              },
              {
                id: 'in-progress',
                label: 'In Progress',
                icon: <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />,
              },
            ]}
          />
        </div>

        {/* Today's Schedule Section */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Today&apos;s Schedule
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Tap an item to update its progress
              </p>
            </div>
            <div className="flex items-center gap-2">
              <GlassButton
                variant="subtle"
                size="sm"
                onClick={() => setShowAllSix((prev) => !prev)}
              >
                {showAllSix ? 'Key 4 items' : 'Show all'}
              </GlassButton>
              <StatusBubble
                tone="neutral"
                label={`${visibleSchedule.length} items`}
                icon={null}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {visibleSchedule.length === 0 ? (
              <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container p-5 text-center flex flex-col items-center gap-3">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No schedule items match this status.
                </p>
                <GlassButton
                  variant="primary-blue"
                  size="sm"
                  onClick={() => setStatusFilter('all')}
                >
                  Show all items
                </GlassButton>
              </div>
            ) : (
              visibleSchedule.map((item) => {
                const Icon = getCategoryIcon(item.category);
                const iconTone =
                  item.status === 'completed'
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : item.status === 'in-progress'
                    ? 'bg-yellow-card text-on-yellow-card'
                    : item.category === 'tests'
                    ? 'bg-lavender-card text-on-lavender-card'
                    : 'bg-sky-card text-on-sky-card';

                return (
                  <InteractiveGlassTile
                    key={item.id}
                    fullWidth
                    maxTilt={1.5}
                    maxPull={1.5}
                    onClick={() => handleScheduleTap(item.id, item.title, item.status)}
                    className="w-full min-h-[64px] text-left rounded-2xl liquid-glass-inset p-4 hover:bg-white/95 dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${iconTone}`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {item.title}
                          </p>
                          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                            {item.time} · {item.location ?? item.subtitle}
                          </p>
                        </div>
                      </div>
                      <StatusBubble
                        tone={item.status}
                        label={STATUS_LABELS[item.status]}
                        icon={null}
                      />
                    </div>
                  </InteractiveGlassTile>
                );
              })
            )}
          </div>
        </section>

        {/* Questions for your doctor (Pin up to 3 questions) */}
        <GlassCard
          id="questions-section"
          variant="lavender"
          interactive
          delayIndex={1}
          className="p-5 flex flex-col gap-3.5 bg-lavender-card/75 dark:bg-dark-surface-container-high dark:text-dark-on-surface"
        >
          <div
            ref={questionsSectionRef as React.RefObject<HTMLDivElement>}
            className="flex items-center justify-between gap-2"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Questions for your doctor
            </h2>
            <span className="px-3 py-1 rounded-full bg-white dark:bg-dark-surface-container-lowest text-on-lavender-card dark:text-dark-tertiary font-label text-label-sm tabular-nums shrink-0 shadow-xs">
              {questions.length} of 3 pinned
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Pin up to 3 questions so Rahul and {PATIENT_PROFILE.doctorName} can cover them together.
          </p>

          <ul className="flex flex-col gap-2.5">
            <AnimatePresence initial={false}>
              {questions.length === 0 ? (
                <li className="rounded-xl bg-white/90 dark:bg-dark-surface-container-lowest px-4 py-3 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No questions pinned yet. Tap &ldquo;Add a Question&rdquo; below to prepare for rounds.
                </li>
              ) : (
                questions.map((q) => (
                  <motion.li
                    key={q.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl bg-white dark:bg-dark-surface-container-lowest px-4 py-3 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => toggleQuestionAnswered(q.id)}
                      aria-label={q.answered ? 'Mark question unanswered' : 'Mark question discussed'}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
                    >
                      {q.answered ? (
                        <BadgeCheck
                          className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`font-body text-body-md ${
                          q.answered
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {q.text}
                      </span>
                    </button>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => removeQuestion(q.id)}
                      aria-label="Remove question"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full liquid-glass-subtle text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </motion.button>
                  </motion.li>
                ))
              )}
            </AnimatePresence>
          </ul>

          {formOpen ? (
            <form onSubmit={handleSaveQuestion} className="flex flex-col gap-2.5">
              <GlassInput
                ref={inputRef}
                type="text"
                value={questionDraft}
                onChange={(e) => setQuestionDraft(e.target.value)}
                placeholder="Type a short question for Dr. Meera..."
                maxLength={140}
              />
              <div className="flex items-center gap-2">
                <GlassButton
                  type="submit"
                  variant="primary-blue"
                  disabled={!questionDraft.trim()}
                  className="flex-1"
                >
                  Save Question
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  onClick={() => {
                    setFormOpen(false);
                    setQuestionDraft('');
                  }}
                >
                  Cancel
                </GlassButton>
              </div>
            </form>
          ) : (
            <GlassButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={questions.length >= 3}
              onClick={() => {
                setFormOpen(true);
                window.setTimeout(() => inputRef.current?.focus(), 30);
              }}
              leftIcon={<PlusCircle className="w-5 h-5" aria-hidden="true" />}
            >
              {questions.length >= 3 ? '3 of 3 Questions Pinned' : 'Add a Question'}
            </GlassButton>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
