import { useState } from 'react';
import {
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Pill,
  ShieldCheck,
} from 'lucide-react';
import { useCare } from '../../context/CareContext';
import { useDischarge } from '../../context/DischargeContext';
import type { DischargeAdmissionRecord, DischargeDocument } from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassCard } from '../ui/GlassCard';
import { StatusBubble } from '../ui/StatusBubble';

interface FinalDischargeSummarySectionProps {
  admission: DischargeAdmissionRecord;
  onPreviewDocument: (doc: DischargeDocument) => void;
}

function formatINR(val: number): string {
  return `₹${val.toLocaleString('en-IN')}`;
}

export function FinalDischargeSummarySection({
  admission,
  onPreviewDocument,
}: FinalDischargeSummarySectionProps) {
  const { showToast } = useCare();
  const { session, completeDischarge } = useDischarge();
  const [completing, setCompleting] = useState(false);

  const canPerformCompleteDischarge =
    session?.role === 'doctor' || session?.role === 'admin';

  const handleCompleteDischarge = async () => {
    setCompleting(true);
    await completeDischarge();
    setCompleting(false);
  };

  const handleDownloadSummary = () => {
    const lines = [
      `${admission.hospitalName} — OFFICIAL DISCHARGE SUMMARY`,
      `Patient:          ${admission.patientName} (${admission.patientId})`,
      `Admission ID:     ${admission.admissionId} (${admission.roomAndBed})`,
      `Treating Doctor:  ${admission.attendingDoctor}`,
      `Admission Date:   ${admission.summary.admissionDate}`,
      `Discharge Date:   ${admission.summary.actualDischargeTimestamp ?? 'Pending Final Confirmation'}`,
      '------------------------------------------------------------',
      `Diagnosis:        ${admission.summary.diagnosisSummary}`,
      `Treatment Course: ${admission.summary.treatmentSummary}`,
      '------------------------------------------------------------',
      `Final Hospital Bill:     ${formatINR(admission.bill.grossTotal)}`,
      `Insurance Contribution:  ${formatINR(admission.bill.insuranceApprovedDeduction)}`,
      `Total Paid (Deposits+Tx):${formatINR(admission.bill.depositsPaid + admission.bill.totalPaymentsPaid)}`,
      `Outstanding Balance:     ${formatINR(admission.bill.remainingPayable)}`,
      '------------------------------------------------------------',
      'Prescribed Medicines:',
      ...admission.summary.prescribedMedicines.map(
        (m) => `  - ${m.name} (${m.dosage}, ${m.frequency}, ${m.duration})`
      ),
      '',
      `Discharge Instructions: ${admission.summary.dischargeInstructions}`,
      `Follow-up Appointment:  ${admission.summary.followUpAppointment}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Discharge-Summary-${admission.admissionId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded Discharge-Summary-${admission.admissionId}.txt`);
  };

  const { summary, bill, insurance } = admission;
  const totalPaid = bill.depositsPaid + bill.totalPaymentsPaid;

  return (
    <GlassCard
      variant={summary.discharged ? 'mint' : summary.readyForDischarge ? 'sky-clinical' : 'clinical'}
      interactive
      delayIndex={2}
      ariaLabel="Step 6: Final Discharge Confirmation and Summary"
      className="p-5 flex flex-col gap-5"
    >
      {/* Header Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/90 dark:bg-dark-surface-container-lowest text-light-secondary dark:text-dark-secondary shadow-xs shrink-0">
            {summary.discharged ? (
              <BadgeCheck className="w-6 h-6" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-light-primary" aria-hidden="true" />
            )}
          </span>
          <div>
            <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Step 6 · Final Discharge Confirmation
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {summary.discharged
                ? 'Discharged — Final Summary Released'
                : summary.readyForDischarge
                ? 'Ready for Discharge'
                : 'Awaiting Required Clearances Before Discharge'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {summary.discharged
                ? `Discharge completed at ${summary.actualDischargeTimestamp} by ${summary.confirmedBy}.`
                : summary.readyForDischarge
                ? 'Clinical, nursing, final bill, and payment clearances are all complete. Authorised hospital staff can confirm checkout.'
                : 'Complete Doctor clinical clearance, Nursing clearance, Final Hospital Bill, and Payment clearance to unlock final discharge confirmation.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBubble
            tone={summary.discharged ? 'completed' : summary.readyForDischarge ? 'verified' : 'upcoming'}
            label={
              summary.discharged
                ? 'Discharged'
                : summary.readyForDischarge
                ? 'Ready for Discharge'
                : 'Pending Clearances'
            }
          />
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleDownloadSummary}
            leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
          >
            Download Summary
          </GlassButton>
        </div>
      </div>

      {/* Patient, Admission & Dates Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl liquid-glass-inset p-3.5">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Patient &amp; ID
          </p>
          <p className="font-title text-title-sm">{admission.patientName}</p>
          <p className="font-mono text-mono-sm opacity-80">{admission.patientId}</p>
        </div>
        <div className="rounded-2xl liquid-glass-inset p-3.5">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Admission Details
          </p>
          <p className="font-mono text-mono-sm">{admission.admissionId}</p>
          <p className="font-body text-body-md">{admission.roomAndBed}</p>
        </div>
        <div className="rounded-2xl liquid-glass-inset p-3.5">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Admission &amp; Discharge Dates
          </p>
          <p className="font-body text-body-md tabular-nums">Admitted: {summary.admissionDate}</p>
          <p className="font-body text-body-md tabular-nums">
            Discharged: {summary.actualDischargeTimestamp ?? 'Pending confirmation'}
          </p>
        </div>
        <div className="rounded-2xl liquid-glass-inset p-3.5">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Treating Doctor
          </p>
          <p className="font-title text-title-sm">{admission.attendingDoctor}</p>
          <p className="font-body text-body-md">{admission.hospitalName}</p>
        </div>
      </div>

      {/* Clinical Diagnosis, Treatment & Financial Totals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="rounded-2xl clinical-card p-4 flex flex-col gap-2">
            <h3 className="font-title text-title-sm">Diagnosis &amp; Treatment Summary</h3>
            <p className="font-body text-body-md">
              <strong>Diagnosis:</strong> {summary.diagnosisSummary}
            </p>
            <p className="font-body text-body-md">
              <strong>Treatment Summary:</strong> {summary.treatmentSummary}
            </p>
            <p className="font-body text-body-md">
              <strong>Discharge Instructions:</strong> {summary.dischargeInstructions}
            </p>
          </div>

          <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5">
            <h3 className="font-title text-title-sm flex items-center gap-2">
              <Pill className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              Prescribed Medicines &amp; Follow-Up
            </h3>
            <ul className="flex flex-col gap-2">
              {summary.prescribedMedicines.map((med) => (
                <li
                  key={med.name}
                  className="rounded-xl clinical-card px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="font-title text-title-sm">{med.name}</span>
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {med.dosage} · {med.frequency} · {med.duration}
                  </span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl bg-sky-card/70 text-on-sky-card px-3.5 py-2.5 flex items-center gap-2 mt-1">
              <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-md">
                Follow-up: {summary.followUpAppointment}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Financial Settlement Summary & Complete Discharge CTA */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="rounded-2xl clinical-card p-4 flex flex-col gap-2">
            <h3 className="font-title text-title-sm">Financial &amp; Settlement Recap</h3>
            <div className="flex justify-between text-body-md">
              <span>Final Hospital Bill</span>
              <span className="font-mono tabular-nums">{formatINR(bill.grossTotal)}</span>
            </div>
            <div className="flex justify-between text-body-md text-light-secondary dark:text-dark-secondary">
              <span>Insurance Contribution</span>
              <span className="font-mono tabular-nums">
                {formatINR(insurance.approvedAmount)}
              </span>
            </div>
            <div className="flex justify-between text-body-md text-light-secondary dark:text-dark-secondary">
              <span>Total Paid (Deposits + Payments)</span>
              <span className="font-mono tabular-nums">{formatINR(totalPaid)}</span>
            </div>
            <div className="flex justify-between text-title-sm pt-1 border-t border-light-outline-variant/35">
              <span>Outstanding Balance</span>
              <span className="font-mono tabular-nums">{formatINR(bill.remainingPayable)}</span>
            </div>
          </div>

          {/* Clearance Prerequisites Checklist */}
          <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Discharge Prerequisites
            </p>
            {[
              {
                label: 'Doctor Clinical Clearance',
                ok: admission.clinicalClearance.doctorClearanceStatus === 'Clinically Cleared',
              },
              {
                label: 'Ward Nursing Clearance',
                ok: admission.clinicalClearance.nursingClearanceStatus === 'Cleared',
              },
              {
                label: 'Final Hospital Bill Generated',
                ok: bill.billStatus === 'Finalized',
              },
              {
                label: 'Payment / Billing Clearance',
                ok: bill.remainingPayable === 0 || admission.billingClearanceStatus === 'Cleared',
              },
            ].map((req) => (
              <div key={req.label} className="flex items-center justify-between text-body-md">
                <span>{req.label}</span>
                {req.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
                ) : (
                  <Clock className="w-4 h-4 text-on-yellow-card" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          {/* Complete Discharge Action (Staff-Gated) */}
          {!summary.discharged && canPerformCompleteDischarge && (
            <GlassButton
              variant="primary"
              size="lg"
              fullWidth
              isLoading={completing}
              disabled={!summary.readyForDischarge}
              onClick={handleCompleteDischarge}
            >
              Complete Discharge
            </GlassButton>
          )}

          {!summary.discharged && !canPerformCompleteDischarge && (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center px-2">
              Final discharge confirmation is performed by the treating doctor or hospital administrator once all clearances are complete.
            </p>
          )}

          {/* Available Documents */}
          {admission.documents.length > 0 && (
            <div className="rounded-2xl liquid-glass-inset p-3.5 flex flex-col gap-2">
              <p className="font-label text-label-sm flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-light-primary" aria-hidden="true" />
                Reports &amp; Documents ({admission.documents.length})
              </p>
              {admission.documents.slice(0, 3).map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-2 text-body-md">
                  <span className="truncate">{doc.title}</span>
                  <GlassButton
                    size="sm"
                    variant="subtle"
                    onClick={() => onPreviewDocument(doc)}
                  >
                    Open
                  </GlassButton>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
