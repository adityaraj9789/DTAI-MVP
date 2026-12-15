import { AlertTriangle, CalendarClock, Check, ChevronRight, Clock } from 'lucide-react';
import type { DischargeStage, DischargeStageEntry, StageEntryStatus } from '../../types/discharge';
import { GlassCard } from '../ui/GlassCard';
import { StatusBubble } from '../ui/StatusBubble';

interface DischargeProgressTrackerProps {
  stages: DischargeStageEntry[];
  activeStage: DischargeStage;
  estimatedDischargeDate: string | null;
  estimatedDischargeTime: string | null;
  estimateExplanation: string;
  estimateUpdatedBy: string | null;
  onToggleClinicalDetails?: () => void;
  clinicalExpanded?: boolean;
}

interface CompactMilestone {
  key: string;
  label: string;
  status: StageEntryStatus;
}

function deriveMilestones(
  stages: DischargeStageEntry[],
  activeStage: DischargeStage
): CompactMilestone[] {
  const find = (stage: DischargeStage) => stages.find((s) => s.stage === stage);

  const confirmStage = find('hospital_discharge_confirmation');
  const dischargedStage = find('discharged');

  const finalStatus: StageEntryStatus =
    dischargedStage?.status === 'completed'
      ? 'completed'
      : confirmStage?.status === 'blocked'
      ? 'blocked'
      : confirmStage?.status === 'in_progress' ||
        activeStage === 'hospital_discharge_confirmation' ||
        activeStage === 'discharged'
      ? 'in_progress'
      : confirmStage?.status ?? 'pending';

  const resolve = (stage: DischargeStage): StageEntryStatus => {
    const entry = find(stage);
    if (!entry) return 'pending';
    if (entry.status === 'pending' && entry.stage === activeStage) return 'in_progress';
    return entry.status;
  };

  return [
    { key: 'request', label: 'Request', status: resolve('discharge_requested') },
    { key: 'clinical', label: 'Clinical Clearance', status: resolve('clinical_clearance') },
    { key: 'insurance', label: 'Insurance', status: resolve('insurance_verification') },
    { key: 'billing', label: 'Billing', status: resolve('final_bill_generated') },
    { key: 'payment', label: 'Payment', status: resolve('payment_clearance') },
    { key: 'discharge', label: 'Discharge', status: finalStatus },
  ];
}

export function DischargeProgressTracker({
  stages,
  activeStage,
  estimatedDischargeDate,
  estimatedDischargeTime,
  estimateExplanation,
  estimateUpdatedBy,
  onToggleClinicalDetails,
  clinicalExpanded = false,
}: DischargeProgressTrackerProps) {
  const milestones = deriveMilestones(stages, activeStage);
  const completedCount = milestones.filter((m) => m.status === 'completed').length;

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={3}
      ariaLabel="Discharge Progress"
      className="p-5 flex flex-col gap-3.5"
    >
      {/* Header: Expected Date + Progress Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-sky-card text-on-sky-card shrink-0">
            <CalendarClock className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Discharge Progress ·{' '}
              {estimatedDischargeDate
                ? `Est. ${estimatedDischargeDate}${
                    estimatedDischargeTime ? ` (${estimatedDischargeTime})` : ''
                  }${estimateUpdatedBy ? ` · ${estimateUpdatedBy}` : ''}`
                : 'Date pending doctor assessment'}
            </p>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
              {estimateExplanation}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBubble
            tone={completedCount === milestones.length ? 'completed' : 'in-progress'}
            label={`${completedCount}/${milestones.length} steps`}
          />
          {onToggleClinicalDetails && (
            <button
              type="button"
              onClick={onToggleClinicalDetails}
              aria-expanded={clinicalExpanded}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-glass-subtle font-label text-label-sm text-light-primary dark:text-dark-primary hover:bg-sky-card/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span>{clinicalExpanded ? 'Hide Clinical Details' : 'Clinical & Checklist'}</span>
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${
                  clinicalExpanded ? 'rotate-90' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* Concise 6-Stage Horizontal Indicator Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {milestones.map((step, idx) => {
          const isDone = step.status === 'completed';
          const isBlocked = step.status === 'blocked';
          const isActive = step.status === 'in_progress';

          const pillStyle = isDone
            ? 'bg-light-secondary-container/80 dark:bg-dark-secondary-container/45 text-light-on-secondary-container dark:text-dark-on-surface border-light-secondary/25 dark:border-dark-secondary/30'
            : isBlocked
            ? 'bg-light-error-container/85 dark:bg-dark-error-container/45 text-light-on-error-container dark:text-dark-on-surface border-light-error/30'
            : isActive
            ? 'bg-gradient-to-r from-[#CBE7FF] to-[#E6E0FF] dark:from-dark-primary/25 dark:to-dark-surface-container-highest text-light-primary dark:text-dark-primary border-light-primary/45 shadow-[0_4px_12px_rgba(24,99,139,0.14)]'
            : 'liquid-glass-inset text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-primary/15 dark:border-dark-outline-variant/25';

          return (
            <div
              key={step.key}
              className={`rounded-2xl px-3 py-2.5 border flex items-center gap-2 ${pillStyle}`}
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-mono text-[11px] shrink-0">
                {isDone ? (
                  <Check
                    className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary"
                    aria-hidden="true"
                  />
                ) : isBlocked ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-light-error" aria-hidden="true" />
                ) : isActive ? (
                  <Clock
                    className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  />
                ) : (
                  idx + 1
                )}
              </span>
              <span className="font-label text-label-sm leading-tight truncate">{step.label}</span>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
