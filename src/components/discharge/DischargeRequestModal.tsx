import React, { useState } from 'react';
import { CheckCircle2, ClipboardCheck, ShieldAlert } from 'lucide-react';
import { useDischarge } from '../../context/DischargeContext';
import type { DischargeRequest, DischargeRequestType } from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassSelect, GlassTextarea } from '../ui/GlassField';
import { GlassModal } from '../ui/GlassModal';
import { StatusBubble } from '../ui/StatusBubble';

const REQUEST_TYPES: DischargeRequestType[] = [
  'Request discharge assessment',
  'Check expected discharge date',
  'Start discharge formalities',
  'Request insurance and billing clearance',
];

export function DischargeRequestModal() {
  const {
    session,
    activeAdmission,
    requestModalOpen,
    setRequestModalOpen,
    submitDischargeRequest,
  } = useDischarge();

  const [requestType, setRequestType] = useState<DischargeRequestType>(
    'Start discharge formalities'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<DischargeRequest | null>(null);

  const handleClose = () => {
    setRequestModalOpen(false);
    setSubmittedRecord(null);
    setMessage('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const created = await submitDischargeRequest(requestType, message);
    setSubmitting(false);
    if (created) {
      setSubmittedRecord(created);
      setMessage('');
    }
  };

  const isCaregiverRestricted =
    session?.role === 'caregiver' && activeAdmission && !activeAdmission.caregiverConsentGranted;

  return (
    <GlassModal
      open={requestModalOpen}
      onClose={handleClose}
      title="Request Discharge"
      subtitle={
        activeAdmission
          ? `${activeAdmission.hospitalName} · ${activeAdmission.admissionId}`
          : 'Inpatient Discharge Coordination'
      }
    >
      {!activeAdmission ? (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Admission details are loading. Please try again in a moment.
        </p>
      ) : isCaregiverRestricted ? (
        <div className="rounded-2xl bg-light-error-container text-light-on-error-container p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-title text-title-sm">Caregiver Consent Restricted</p>
            <p className="font-body text-body-md">
              Patient consent is currently disabled for caregiver discharge requests. Please ask the patient or hospital administrator to enable caregiver access.
            </p>
          </div>
        </div>
      ) : submittedRecord ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-light-secondary-container text-light-on-secondary-container p-4 flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-title text-title-md">Request Submitted</p>
              <p className="font-body text-body-md">
                Relevant hospital clinical, insurance, and billing staff have been notified. Submitting a request initiates review and never automatically marks you as discharged.
              </p>
            </div>
          </div>

          <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Discharge Request ID
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {submittedRecord.id}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Submitted
              </span>
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {submittedRecord.submittedAt}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Request Status
              </span>
              <StatusBubble tone="upcoming" label={submittedRecord.status} />
            </div>
          </div>

          <GlassButton variant="primary" fullWidth onClick={handleClose}>
            Done
          </GlassButton>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Patient, Admission, Ward/Bed, Care Status & Expected Date */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl liquid-glass-inset p-3.5">
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Patient Name
              </p>
              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {activeAdmission.patientName}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Admission Number
              </p>
              <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {activeAdmission.admissionId}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ward &amp; Bed
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {activeAdmission.roomAndBed}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Expected Discharge
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {activeAdmission.estimatedDischargeDate
                  ? `${activeAdmission.estimatedDischargeDate}${
                      activeAdmission.estimatedDischargeTime
                        ? ` · ${activeAdmission.estimatedDischargeTime}`
                        : ''
                    }`
                  : 'Pending doctor review'}
              </p>
            </div>
            <div className="col-span-2 pt-1 border-t border-white/40 dark:border-dark-outline-variant/25">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Current Care Status
              </p>
              <p className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                {activeAdmission.careStatus}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="discharge-request-type"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              What would you like to request?
            </label>
            <GlassSelect
              id="discharge-request-type"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as DischargeRequestType)}
            >
              {REQUEST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </GlassSelect>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="discharge-request-message"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Optional Message
            </label>
            <GlassTextarea
              id="discharge-request-message"
              rows={3}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add any helpful context for your doctor, nursing team, insurance desk, or billing..."
            />
          </div>

          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Submitting notifies hospital staff for review and never automatically marks the patient as discharged.
          </p>

          <div className="flex items-center gap-2">
            <GlassButton
              type="submit"
              variant="primary"
              isLoading={submitting}
              className="flex-1"
              leftIcon={<ClipboardCheck className="w-4 h-4" aria-hidden="true" />}
            >
              Submit Request
            </GlassButton>
            <GlassButton variant="secondary" onClick={handleClose}>
              Cancel
            </GlassButton>
          </div>
        </form>
      )}
    </GlassModal>
  );
}
