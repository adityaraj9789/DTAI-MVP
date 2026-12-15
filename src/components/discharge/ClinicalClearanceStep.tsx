import { Activity, AlertCircle, CheckCircle2, ClipboardList, Clock, Stethoscope } from 'lucide-react';
import type { ClinicalClearanceRecord } from '../../types/discharge';
import { GlassCard } from '../ui/GlassCard';
import { StatusBubble } from '../ui/StatusBubble';

interface ClinicalClearanceStepProps {
  clinical: ClinicalClearanceRecord;
  attendingDoctor: string;
}

export function ClinicalClearanceStep({
  clinical,
  attendingDoctor,
}: ClinicalClearanceStepProps) {
  const doctorTone =
    clinical.doctorClearanceStatus === 'Clinically Cleared'
      ? 'completed'
      : clinical.doctorClearanceStatus === 'Not Yet Cleared'
      ? 'allergy'
      : 'in-progress';

  const nursingTone =
    clinical.nursingClearanceStatus === 'Cleared'
      ? 'completed'
      : clinical.nursingClearanceStatus === 'Not Ready'
      ? 'allergy'
      : 'in-progress';

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={1}
      ariaLabel="Step 2: Clinical Discharge Clearance"
      className="p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-card text-on-sky-card shrink-0">
            <Stethoscope className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Step 2 · Clinical Discharge Clearance
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Doctor &amp; Nursing Readiness Review
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Treating Physician: {attendingDoctor} · Only authorized clinical staff may sign off medical clearance.
            </p>
          </div>
        </div>

        <StatusBubble tone={doctorTone} label={clinical.doctorClearanceStatus} />
      </div>

      {/* Doctor Discharge Assessment */}
      <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            Doctor&apos;s Discharge Assessment
          </span>
          {clinical.doctorClearedBy && (
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary tabular-nums">
              Cleared by {clinical.doctorClearedBy} · {clinical.doctorClearedAt}
            </span>
          )}
        </div>
        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
          {clinical.doctorAssessment}
        </p>
      </div>

      {/* Status Grid: Doctor Clearance, Nursing Clearance, Pending Procedures, Pending Reports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <Activity className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              Pending Procedures or Tests
            </span>
            <StatusBubble tone={doctorTone} label={clinical.doctorClearanceStatus} icon={null} />
          </div>
          {clinical.pendingProceduresOrTests.length === 0 ? (
            <p className="font-body text-body-md text-light-secondary dark:text-dark-secondary flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              All required clinical tests and procedures are complete.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {clinical.pendingProceduresOrTests.map((item) => (
                <li
                  key={item}
                  className="rounded-xl clinical-card px-3 py-2 font-body text-body-md flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              Nursing Clearance &amp; Pending Reports
            </span>
            <StatusBubble tone={nursingTone} label={`Nursing: ${clinical.nursingClearanceStatus}`} icon={null} />
          </div>
          {clinical.nursingClearedBy && (
            <p className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              Cleared by {clinical.nursingClearedBy} ({clinical.nursingClearedAt})
            </p>
          )}
          {clinical.pendingReportsOrDocuments.length === 0 ? (
            <p className="font-body text-body-md text-light-secondary dark:text-dark-secondary flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              No pending clinical reports or handover documents.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {clinical.pendingReportsOrDocuments.map((doc) => (
                <li
                  key={doc}
                  className="rounded-xl clinical-card px-3 py-2 font-body text-body-md flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-on-yellow-card shrink-0" aria-hidden="true" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Explanation when not cleared + Parallel policy note */}
      <div className="rounded-2xl bg-sky-card/75 text-on-sky-card border border-white/75 px-4 py-3 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          {clinical.blockedReason && (
            <p className="font-title text-title-sm">
              Pending Clinical Action: {clinical.blockedReason}
            </p>
          )}
          <p className="font-body text-body-md">
            {clinical.parallelBillingPolicyNote}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
