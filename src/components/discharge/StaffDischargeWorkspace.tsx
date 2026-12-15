import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CreditCard,
  FileUp,
  Lock,
  MessageSquareReply,
  ShieldCheck,
  Stethoscope,
  StickyNote,
} from 'lucide-react';
import { useDischarge } from '../../context/DischargeContext';
import type {
  BillingClearanceStatus,
  BillLineItemBreakdown,
  BillStatus,
  CashlessStatus,
  ClaimStatus,
  CoverageVerificationStatus,
  DischargeDocument,
  DischargeRequestStatus,
  DoctorClearanceStatus,
  NursingClearanceStatus,
} from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassCard } from '../ui/GlassCard';
import { GlassInput, GlassSelect, GlassTextarea } from '../ui/GlassField';
import { GlassSegmentedControl } from '../ui/GlassSegmentedControl';
import { StatusBubble } from '../ui/StatusBubble';

export function StaffDischargeWorkspace() {
  const {
    session,
    admissions,
    activeAdmission,
    selectedAdmissionId,
    setSelectedAdmissionId,
    updateEstimate,
    updateClinicalClearance,
    respondToRequest,
    updateInsurance,
    updateBill,
    updateBilling,
    confirmDeskPayment,
    completeDischarge,
    uploadDocument,
    addInternalNote,
    updateConsent,
  } = useDischarge();

  // Doctor estimate & clinical state
  const [estDate, setEstDate] = useState(activeAdmission?.estimatedDischargeDate ?? '');
  const [estTime, setEstTime] = useState(activeAdmission?.estimatedDischargeTime ?? '');
  const [estNote, setEstNote] = useState(activeAdmission?.estimateExplanation ?? '');
  const [doctorClearance, setDoctorClearance] = useState<DoctorClearanceStatus>(
    activeAdmission?.clinicalClearance.doctorClearanceStatus ?? 'Under Clinical Review'
  );
  const [doctorAssessment, setDoctorAssessment] = useState(
    activeAdmission?.clinicalClearance.doctorAssessment ?? ''
  );
  const [pendingTestsText, setPendingTestsText] = useState(
    (activeAdmission?.clinicalClearance.pendingProceduresOrTests ?? []).join(', ')
  );
  const [dischargeInstructions, setDischargeInstructions] = useState(
    activeAdmission?.summary.dischargeInstructions ?? ''
  );

  // Nurse state
  const [nursingClearance, setNursingClearance] = useState<NursingClearanceStatus>(
    activeAdmission?.clinicalClearance.nursingClearanceStatus ?? 'Pending'
  );
  const [pendingReportsText, setPendingReportsText] = useState(
    (activeAdmission?.clinicalClearance.pendingReportsOrDocuments ?? []).join(', ')
  );

  // Insurance state
  const [coverageStatus, setCoverageStatus] = useState<CoverageVerificationStatus>(
    activeAdmission?.insurance.coverageVerificationStatus ?? 'Verification Pending'
  );
  const [claimStatus, setClaimStatus] = useState<ClaimStatus>(
    activeAdmission?.insurance.claimStatus ?? 'Claim Submitted'
  );
  const [cashlessStatus, setCashlessStatus] = useState<CashlessStatus>(
    activeAdmission?.insurance.cashlessStatus ?? 'Submitted to insurer'
  );
  const [approvedAmt, setApprovedAmt] = useState(
    String(activeAdmission?.insurance.approvedAmount ?? 0)
  );
  const [notApprovedAmt, setNotApprovedAmt] = useState(
    String(activeAdmission?.insurance.notApprovedAmount ?? 0)
  );
  const [pendingAmt, setPendingAmt] = useState(
    String(activeAdmission?.insurance.pendingAmount ?? 0)
  );
  const [insPendingDocs, setInsPendingDocs] = useState(
    (activeAdmission?.insurance.pendingDocuments ?? []).join(', ')
  );
  const [insReason, setInsReason] = useState(
    activeAdmission?.insurance.statusReason ?? ''
  );

  // Billing itemized state
  const [billStatus, setBillStatus] = useState<BillStatus>(
    activeAdmission?.bill.billStatus ?? 'Provisional'
  );
  const [lineItems, setLineItems] = useState<BillLineItemBreakdown>(
    activeAdmission?.bill.lineItems ?? {
      roomCharges: 0,
      doctorConsultationCharges: 0,
      nursingCharges: 0,
      medicinesCharges: 0,
      diagnosticTestsCharges: 0,
      proceduresCharges: 0,
      medicalEquipmentCharges: 0,
      otherServicesCharges: 0,
      taxesAndAdditionalCharges: 0,
    }
  );
  const [depositsPaid, setDepositsPaid] = useState(
    String(activeAdmission?.bill.depositsPaid ?? 0)
  );
  const [verifiedAdj, setVerifiedAdj] = useState(
    String(activeAdmission?.bill.verifiedAdjustments ?? 0)
  );
  const [billingStatus, setBillingStatus] = useState<BillingClearanceStatus>(
    activeAdmission?.billingClearanceStatus ?? 'In progress'
  );
  const [deskPayAmount, setDeskPayAmount] = useState(
    String(activeAdmission?.bill.remainingPayable ?? 0)
  );

  // Requests / Docs / Notes
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyStatuses, setReplyStatuses] = useState<Record<string, DischargeRequestStatus>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<DischargeDocument['category']>('Clinical');
  const [docFileName, setDocFileName] = useState('discharge-summary.pdf');
  const [docMime, setDocMime] = useState('application/pdf');

  useEffect(() => {
    if (!activeAdmission) return;
    setEstDate(activeAdmission.estimatedDischargeDate ?? '');
    setEstTime(activeAdmission.estimatedDischargeTime ?? '');
    setEstNote(activeAdmission.estimateExplanation ?? '');
    setDoctorClearance(activeAdmission.clinicalClearance.doctorClearanceStatus);
    setDoctorAssessment(activeAdmission.clinicalClearance.doctorAssessment);
    setPendingTestsText(
      activeAdmission.clinicalClearance.pendingProceduresOrTests.join(', ')
    );
    setDischargeInstructions(activeAdmission.summary.dischargeInstructions);
    setNursingClearance(activeAdmission.clinicalClearance.nursingClearanceStatus);
    setPendingReportsText(
      activeAdmission.clinicalClearance.pendingReportsOrDocuments.join(', ')
    );
    setCoverageStatus(activeAdmission.insurance.coverageVerificationStatus);
    setClaimStatus(activeAdmission.insurance.claimStatus);
    setCashlessStatus(activeAdmission.insurance.cashlessStatus);
    setApprovedAmt(String(activeAdmission.insurance.approvedAmount));
    setNotApprovedAmt(String(activeAdmission.insurance.notApprovedAmount));
    setPendingAmt(String(activeAdmission.insurance.pendingAmount));
    setInsPendingDocs(activeAdmission.insurance.pendingDocuments.join(', '));
    setInsReason(activeAdmission.insurance.statusReason ?? '');
    setBillStatus(activeAdmission.bill.billStatus);
    setLineItems(activeAdmission.bill.lineItems);
    setDepositsPaid(String(activeAdmission.bill.depositsPaid));
    setVerifiedAdj(String(activeAdmission.bill.verifiedAdjustments));
    setBillingStatus(activeAdmission.billingClearanceStatus);
    setDeskPayAmount(String(activeAdmission.bill.remainingPayable));
  }, [activeAdmission]);

  if (!session || !activeAdmission) return null;

  const role = session.role;
  const focusRing =
    'ring-2 ring-light-primary/35 dark:ring-dark-primary/40 shadow-[0_12px_28px_rgba(24,99,139,0.12)]';

  const handleSaveDoctorClinical = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateClinicalClearance({
      doctorClearanceStatus: doctorClearance,
      doctorAssessment,
      pendingProceduresOrTests: pendingTestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dischargeInstructions,
    });
  };

  const handleSaveNurseClinical = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateClinicalClearance({
      nursingClearanceStatus: nursingClearance,
      pendingReportsOrDocuments: pendingReportsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  const handleInsuranceSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateInsurance({
      coverageVerificationStatus: coverageStatus,
      claimStatus,
      cashlessStatus,
      approvedAmount: Number(approvedAmt) || 0,
      notApprovedAmount: Number(notApprovedAmt) || 0,
      pendingAmount: Number(pendingAmt) || 0,
      pendingDocuments: insPendingDocs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      statusReason: insReason,
      coverageSummary:
        coverageStatus === 'Verified for admission'
          ? 'Coverage verified by hospital insurance desk for this inpatient stay.'
          : coverageStatus === 'Partially covered'
          ? 'Partially covered under policy sub-limits; exclusions or co-pay apply.'
          : coverageStatus === 'Not covered'
          ? 'Admission excluded under current policy terms; self-pay billing applies.'
          : 'Awaiting Hospital Verification by the insurance desk.',
    });
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateBill({
      billStatus,
      lineItems,
      depositsPaid: Number(depositsPaid) || 0,
      verifiedAdjustments: Number(verifiedAdj) || 0,
    });
  };

  const handleDocUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    const ok = await uploadDocument({
      title: docTitle.trim(),
      category: docCategory,
      fileName: docFileName.trim() || 'document.pdf',
      mimeType: docMime,
      sizeBytes: 245760,
      patientVisible: true,
    });
    if (ok) setDocTitle('');
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteDraft.trim()) return;
    const ok = await addInternalNote(noteDraft.trim());
    if (ok) setNoteDraft('');
  };

  const delayCount = admissions.filter(
    (a) =>
      !a.summary.discharged &&
      (a.insurance.claimStatus === 'Additional Documents Required' ||
        a.billingClearanceStatus === 'On hold' ||
        a.clinicalClearance.pendingProceduresOrTests.length > 0)
  ).length;

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={0}
      ariaLabel="Hospital Staff Discharge Workspace"
      className="p-5 flex flex-col gap-5"
    >
      {/* Header & Multi-Admission Segmented Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
            Role-Gated Staff Workspace · {activeAdmission.hospitalName}
          </p>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Signed in as {session.name} ({session.roleLabel})
          </h2>
        </div>

        {admissions.length > 1 && (
          <GlassSegmentedControl<string>
            layoutId="staff-admission-pill"
            ariaLabel="Switch active hospital admission"
            value={selectedAdmissionId}
            onChange={setSelectedAdmissionId}
            options={admissions.map((adm) => ({
              id: adm.admissionId,
              label: `${adm.patientName} (${adm.roomAndBed})`,
            }))}
          />
        )}
      </div>

      {/* Role RBAC Notice */}
      <div className="rounded-2xl bg-sky-card/80 text-on-sky-card border border-white/75 px-4 py-3 flex items-center gap-2.5">
        <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
        <p className="font-body text-body-md">
          {role === 'doctor' &&
            'Doctor Access: Expected discharge dates, clinical discharge assessment, medical clearance, discharge instructions, and final discharge confirmation.'}
          {role === 'nurse' &&
            'Nurse Access: Ward nursing clearance, pending handover reports, bedside care checklist, and discharge document packs.'}
          {role === 'staff' &&
            'Hospital Staff Access: Coordinate patient/caregiver discharge requests, upload documents, and track handover tasks.'}
          {role === 'insurance' &&
            'Insurance Staff Access: Policy verification, network/cashless check, claim approval/rejection updates, and missing document notices.'}
          {role === 'billing' &&
            'Billing Staff Access: Itemized hospital bill generation, deposits & adjustments, counter payment confirmation, and billing clearance.'}
          {role === 'admin' &&
            'Hospital Admin Access: Monitor all discharge requests, track delays, oversee caregiver consent & audit logs, and confirm final hospital discharge.'}
          {role === 'super_admin' &&
            'Platform Super Admin Access: Cross-hospital discharge oversight, escalation & delay radar, and network-wide audit logs.'}
        </p>
      </div>

      {/* Admin / Super Admin Multi-Case Oversight & Delay Radar */}
      {(role === 'admin' || role === 'super_admin') && (
        <div className={`rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3 ${focusRing}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-title text-title-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-light-primary" aria-hidden="true" />
              {role === 'super_admin'
                ? 'Network Discharge & Delay Monitor'
                : 'Hospital Discharge Monitor & Pending Cases'}
            </h3>
            <StatusBubble
              tone={delayCount > 0 ? 'upcoming' : 'completed'}
              label={`${delayCount} delayed / flagged case(s)`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {admissions.map((adm) => {
              const flagged =
                adm.insurance.claimStatus === 'Additional Documents Required' ||
                adm.billingClearanceStatus === 'On hold' ||
                adm.clinicalClearance.pendingProceduresOrTests.length > 0;
              return (
                <button
                  key={adm.admissionId}
                  type="button"
                  onClick={() => setSelectedAdmissionId(adm.admissionId)}
                  className={`rounded-2xl p-3.5 text-left border transition-all ${
                    adm.admissionId === activeAdmission.admissionId
                      ? 'clinical-card border-light-primary ring-2 ring-light-primary/35'
                      : 'bg-white/65 dark:bg-dark-surface-container/75 border-white/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-mono-sm text-light-primary">
                      {adm.admissionId}
                    </span>
                    {flagged && (
                      <AlertTriangle className="w-4 h-4 text-on-yellow-card" aria-hidden="true" />
                    )}
                  </div>
                  <p className="font-title text-title-sm mt-0.5">{adm.patientName}</p>
                  <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {adm.hospitalName} · {adm.roomAndBed}
                  </p>
                  <p className="font-label text-label-sm mt-1.5 text-light-primary dark:text-dark-primary">
                    Stage: {adm.stage.replace(/_/g, ' ')}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Doctor & Nurse Clinical Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Doctor Clinical Clearance + Estimate */}
        <form
          onSubmit={handleSaveDoctorClinical}
          className={`rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3 ${
            role === 'doctor' ? focusRing : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title text-title-sm flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-light-primary" aria-hidden="true" />
              Doctor Clinical Assessment &amp; Clearance
            </h3>
            {role !== 'doctor' && (
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Doctor only
              </span>
            )}
          </div>

          <GlassSelect
            disabled={role !== 'doctor'}
            value={doctorClearance}
            onChange={(e) => setDoctorClearance(e.target.value as DoctorClearanceStatus)}
          >
            <option value="Awaiting Doctor Review">Awaiting Doctor Review</option>
            <option value="Under Clinical Review">Under Clinical Review</option>
            <option value="Clinically Cleared">Clinically Cleared</option>
            <option value="Not Yet Cleared">Not Yet Cleared</option>
          </GlassSelect>

          <GlassTextarea
            rows={2}
            disabled={role !== 'doctor'}
            value={doctorAssessment}
            onChange={(e) => setDoctorAssessment(e.target.value)}
            placeholder="Doctor discharge assessment..."
          />

          <GlassInput
            type="text"
            disabled={role !== 'doctor'}
            value={pendingTestsText}
            onChange={(e) => setPendingTestsText(e.target.value)}
            placeholder="Pending procedures or tests (comma-separated)..."
          />

          <GlassTextarea
            rows={2}
            disabled={role !== 'doctor'}
            value={dischargeInstructions}
            onChange={(e) => setDischargeInstructions(e.target.value)}
            placeholder="Post-discharge instructions..."
          />

          <GlassButton
            type="submit"
            variant="primary-blue"
            size="sm"
            disabled={role !== 'doctor'}
          >
            Save Clinical Assessment &amp; Clearance
          </GlassButton>
        </form>

        {/* Doctor Estimate + Nurse Clearance */}
        <div className="flex flex-col gap-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateEstimate(estDate || null, estTime || null, estNote);
            }}
            className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-sm">Expected Discharge Estimate</h3>
              {role !== 'doctor' && (
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Doctor only
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <GlassInput
                type="date"
                disabled={role !== 'doctor'}
                value={estDate}
                onChange={(e) => setEstDate(e.target.value)}
              />
              <GlassInput
                type="text"
                disabled={role !== 'doctor'}
                value={estTime}
                onChange={(e) => setEstTime(e.target.value)}
                placeholder="e.g. 2:30 PM"
              />
            </div>
            <GlassInput
              type="text"
              disabled={role !== 'doctor'}
              value={estNote}
              onChange={(e) => setEstNote(e.target.value)}
              placeholder="Explanation for estimate..."
            />
            <GlassButton
              type="submit"
              variant="secondary"
              size="sm"
              disabled={role !== 'doctor'}
            >
              Save Discharge Estimate
            </GlassButton>
          </form>

          <form
            onSubmit={handleSaveNurseClinical}
            className={`rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5 ${
              role === 'nurse' ? focusRing : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-sm">Nursing Clearance &amp; Handover</h3>
              {role !== 'nurse' && (
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Nurse only
                </span>
              )}
            </div>
            <GlassSelect
              disabled={role !== 'nurse'}
              value={nursingClearance}
              onChange={(e) => setNursingClearance(e.target.value as NursingClearanceStatus)}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Cleared">Cleared</option>
              <option value="Not Ready">Not Ready</option>
            </GlassSelect>
            <GlassInput
              type="text"
              disabled={role !== 'nurse'}
              value={pendingReportsText}
              onChange={(e) => setPendingReportsText(e.target.value)}
              placeholder="Pending reports/documents (comma-separated)..."
            />
            <GlassButton
              type="submit"
              variant="primary-blue"
              size="sm"
              disabled={role !== 'nurse'}
            >
              Update Nursing Clearance
            </GlassButton>
          </form>
        </div>
      </div>

      {/* Insurance Staff & Billing Staff Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Insurance Staff */}
        <form
          onSubmit={handleInsuranceSave}
          className={`rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3 ${
            role === 'insurance' ? focusRing : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title text-title-sm">
              Insurance Policy &amp; Claim Verification
            </h3>
            {role !== 'insurance' && (
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Insurance staff only
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <GlassSelect
              disabled={role !== 'insurance'}
              value={coverageStatus}
              onChange={(e) =>
                setCoverageStatus(e.target.value as CoverageVerificationStatus)
              }
            >
              <option value="Not Verified">Not Verified</option>
              <option value="Verification Pending">Verification Pending</option>
              <option value="Verified for admission">Verified for admission</option>
              <option value="Partially covered">Partially covered</option>
              <option value="Not covered">Not covered</option>
            </GlassSelect>
            <GlassSelect
              disabled={role !== 'insurance'}
              value={cashlessStatus}
              onChange={(e) => setCashlessStatus(e.target.value as CashlessStatus)}
            >
              <option value="Not initiated">Not initiated</option>
              <option value="Submitted to insurer">Submitted to insurer</option>
              <option value="Under review">Under review</option>
              <option value="Approved">Approved</option>
              <option value="Partially approved">Partially approved</option>
              <option value="Rejected">Rejected</option>
            </GlassSelect>
            <GlassSelect
              disabled={role !== 'insurance'}
              value={claimStatus}
              onChange={(e) => setClaimStatus(e.target.value as ClaimStatus)}
            >
              <option value="Not Verified">Not Verified</option>
              <option value="Verification Pending">Verification Pending</option>
              <option value="Claim Not Submitted">Claim Not Submitted</option>
              <option value="Claim Submitted">Claim Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Additional Documents Required">Additional Documents Required</option>
              <option value="Approved">Approved</option>
              <option value="Partially Approved">Partially Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Settled">Settled</option>
            </GlassSelect>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="font-label text-[11px] opacity-75">Approved ₹</span>
              <GlassInput
                type="number"
                min={0}
                disabled={role !== 'insurance'}
                value={approvedAmt}
                onChange={(e) => setApprovedAmt(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div>
              <span className="font-label text-[11px] opacity-75">Rejected ₹</span>
              <GlassInput
                type="number"
                min={0}
                disabled={role !== 'insurance'}
                value={notApprovedAmt}
                onChange={(e) => setNotApprovedAmt(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div>
              <span className="font-label text-[11px] opacity-75">Pending ₹</span>
              <GlassInput
                type="number"
                min={0}
                disabled={role !== 'insurance'}
                value={pendingAmt}
                onChange={(e) => setPendingAmt(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          <GlassInput
            type="text"
            disabled={role !== 'insurance'}
            value={insPendingDocs}
            onChange={(e) => setInsPendingDocs(e.target.value)}
            placeholder="Missing / pending documents (comma-separated)..."
          />

          <GlassInput
            type="text"
            disabled={role !== 'insurance'}
            value={insReason}
            onChange={(e) => setInsReason(e.target.value)}
            placeholder="Insurer decision or query note..."
          />

          <GlassButton
            type="submit"
            variant="primary-blue"
            size="sm"
            disabled={role !== 'insurance'}
          >
            Update Insurance Record
          </GlassButton>
        </form>

        {/* Billing Staff Itemized Bill + Desk Payment + Clearance */}
        <div
          className={`rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3 ${
            role === 'billing' ? focusRing : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title text-title-sm flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-light-primary" aria-hidden="true" />
              Final Hospital Bill &amp; Billing Clearance
            </h3>
            {role !== 'billing' && (
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Billing staff only
              </span>
            )}
          </div>

          <form onSubmit={handleSaveBill} className="flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="font-label text-[11px] opacity-75">Bill Status</span>
                <GlassSelect
                  disabled={role !== 'billing'}
                  value={billStatus}
                  onChange={(e) => setBillStatus(e.target.value as BillStatus)}
                >
                  <option value="Not Generated">Not Generated</option>
                  <option value="Provisional">Provisional</option>
                  <option value="Finalized">Finalized</option>
                </GlassSelect>
              </div>
              <div>
                <span className="font-label text-[11px] opacity-75">Deposits Paid ₹</span>
                <GlassInput
                  type="number"
                  min={0}
                  disabled={role !== 'billing'}
                  value={depositsPaid}
                  onChange={(e) => setDepositsPaid(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div>
                <span className="font-label text-[11px] opacity-75">Adjustments ₹</span>
                <GlassInput
                  type="number"
                  disabled={role !== 'billing'}
                  value={verifiedAdj}
                  onChange={(e) => setVerifiedAdj(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="font-label text-[11px] opacity-75">Room ₹</span>
                <GlassInput
                  type="number"
                  min={0}
                  disabled={role !== 'billing'}
                  value={lineItems.roomCharges}
                  onChange={(e) =>
                    setLineItems((p) => ({ ...p, roomCharges: Number(e.target.value) || 0 }))
                  }
                  className="tabular-nums"
                />
              </div>
              <div>
                <span className="font-label text-[11px] opacity-75">Consult ₹</span>
                <GlassInput
                  type="number"
                  min={0}
                  disabled={role !== 'billing'}
                  value={lineItems.doctorConsultationCharges}
                  onChange={(e) =>
                    setLineItems((p) => ({
                      ...p,
                      doctorConsultationCharges: Number(e.target.value) || 0,
                    }))
                  }
                  className="tabular-nums"
                />
              </div>
              <div>
                <span className="font-label text-[11px] opacity-75">Medicines ₹</span>
                <GlassInput
                  type="number"
                  min={0}
                  disabled={role !== 'billing'}
                  value={lineItems.medicinesCharges}
                  onChange={(e) =>
                    setLineItems((p) => ({ ...p, medicinesCharges: Number(e.target.value) || 0 }))
                  }
                  className="tabular-nums"
                />
              </div>
            </div>

            <GlassButton
              type="submit"
              variant="primary-blue"
              size="sm"
              disabled={role !== 'billing'}
            >
              Generate / Update Hospital Bill
            </GlassButton>
          </form>

          {/* Desk Payment + Billing Clearance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/40 dark:border-dark-outline-variant/25">
            <div className="flex items-center gap-1.5">
              <GlassInput
                type="number"
                min={1}
                disabled={role !== 'billing' || activeAdmission.bill.remainingPayable === 0}
                value={deskPayAmount}
                onChange={(e) => setDeskPayAmount(e.target.value)}
                placeholder="Desk ₹"
                className="tabular-nums"
              />
              <GlassButton
                size="sm"
                variant="secondary"
                disabled={role !== 'billing' || activeAdmission.bill.remainingPayable === 0}
                onClick={() => confirmDeskPayment(Number(deskPayAmount) || 0)}
              >
                Desk Pay
              </GlassButton>
            </div>

            <div className="flex items-center gap-1.5">
              <GlassSelect
                disabled={role !== 'billing'}
                value={billingStatus}
                onChange={(e) => setBillingStatus(e.target.value as BillingClearanceStatus)}
                className="flex-1"
              >
                <option value="Pending final bill">Pending final bill</option>
                <option value="In progress">In progress</option>
                <option value="Cleared">Cleared</option>
                <option value="On hold">On hold</option>
              </GlassSelect>
              <GlassButton
                size="sm"
                variant="primary"
                disabled={role !== 'billing'}
                onClick={() => updateBilling(billingStatus)}
              >
                Clear
              </GlassButton>
            </div>
          </div>
        </div>
      </div>

      {/* Document Upload + Patient Requests Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleDocUpload}
          className={`lg:col-span-5 rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2.5 ${
            role === 'staff' || role === 'nurse' ? focusRing : ''
          }`}
        >
          <h3 className="font-title text-title-sm flex items-center gap-1.5">
            <FileUp className="w-4 h-4 text-light-primary" aria-hidden="true" />
            Upload Discharge Document
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <GlassInput
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document title"
            />
            <GlassSelect
              value={docCategory}
              onChange={(e) =>
                setDocCategory(e.target.value as DischargeDocument['category'])
              }
            >
              <option value="Clinical">Clinical</option>
              <option value="Billing">Billing</option>
              <option value="Insurance">Insurance</option>
              <option value="Instructions">Instructions</option>
            </GlassSelect>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <GlassInput
              type="text"
              value={docFileName}
              onChange={(e) => setDocFileName(e.target.value)}
              placeholder="filename.pdf"
              className="font-mono text-mono-sm"
            />
            <GlassSelect value={docMime} onChange={(e) => setDocMime(e.target.value)}>
              <option value="application/pdf">PDF Document</option>
              <option value="image/png">PNG Image</option>
              <option value="image/jpeg">JPEG Image</option>
            </GlassSelect>
          </div>
          <GlassButton type="submit" variant="secondary" size="sm">
            Upload &amp; Notify Patient
          </GlassButton>

          {/* Complete Discharge Shortcut for Doctor / Admin */}
          {(role === 'doctor' || role === 'admin') && !activeAdmission.summary.discharged && (
            <div className="pt-2 border-t border-white/40 dark:border-dark-outline-variant/25">
              <GlassButton
                type="button"
                variant="primary"
                fullWidth
                disabled={!activeAdmission.summary.readyForDischarge}
                onClick={completeDischarge}
                leftIcon={<BadgeCheck className="w-4 h-4" aria-hidden="true" />}
              >
                {activeAdmission.summary.readyForDischarge
                  ? 'Complete Discharge Now'
                  : 'Complete Discharge (Clearances Pending)'}
              </GlassButton>
            </div>
          )}
        </form>

        {/* Requests Queue */}
        <div
          className={`lg:col-span-7 rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3 ${
            role === 'staff' ? focusRing : ''
          }`}
        >
          <h3 className="font-title text-title-sm flex items-center gap-2">
            <MessageSquareReply className="w-4 h-4 text-light-primary" aria-hidden="true" />
            Patient &amp; Caregiver Requests ({activeAdmission.requests.length})
          </h3>
          {activeAdmission.requests.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              No discharge requests for this admission yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3 max-h-72 overflow-y-auto">
              {activeAdmission.requests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl clinical-card p-3.5 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-mono-sm text-light-primary mr-2">
                        {req.id}
                      </span>
                      <span className="font-title text-title-sm">{req.requestType}</span>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        By {req.requestedByName} · {req.submittedAt}
                      </p>
                    </div>
                    <StatusBubble tone="upcoming" label={req.status} />
                  </div>
                  {req.message && (
                    <p className="font-body text-body-md">&ldquo;{req.message}&rdquo;</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <GlassSelect
                      value={replyStatuses[req.id] ?? 'Approved for Processing'}
                      onChange={(e) =>
                        setReplyStatuses((prev) => ({
                          ...prev,
                          [req.id]: e.target.value as DischargeRequestStatus,
                        }))
                      }
                      className="sm:w-52"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Approved for Processing">Approved for Processing</option>
                      <option value="More Information Required">More Information Required</option>
                    </GlassSelect>
                    <GlassInput
                      type="text"
                      value={replyDrafts[req.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Write staff response..."
                      className="flex-1 min-w-[180px]"
                    />
                    <GlassButton
                      size="sm"
                      variant="primary-blue"
                      onClick={() => {
                        respondToRequest(
                          req.id,
                          replyStatuses[req.id] ?? 'Approved for Processing',
                          replyDrafts[req.id]
                        );
                        setReplyDrafts((prev) => ({ ...prev, [req.id]: '' }));
                      }}
                    >
                      Update
                    </GlassButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Internal Staff Notes & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleNoteSubmit}
          className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3"
        >
          <h3 className="font-title text-title-sm flex items-center gap-1.5">
            <StickyNote className="w-4 h-4 text-light-primary" aria-hidden="true" />
            Internal Staff Notes (Hidden from Patient/Caregiver)
          </h3>
          <div className="flex gap-2">
            <GlassInput
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Add internal coordination note..."
              className="flex-1"
            />
            <GlassButton type="submit" variant="secondary" size="sm">
              Add Note
            </GlassButton>
          </div>
          <ul className="flex flex-col gap-2 max-h-40 overflow-y-auto">
            {(activeAdmission.internalNotes ?? []).map((n) => (
              <li key={n.id} className="rounded-xl clinical-card px-3 py-2 text-body-md">
                <span className="font-label text-label-sm text-light-primary">
                  {n.authorName} ({n.authorRole}) · {n.createdAt}
                </span>
                <p>{n.note}</p>
              </li>
            ))}
          </ul>
        </form>

        <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title text-title-sm">Audit Trail &amp; Consent Oversight</h3>
            {role === 'admin' && (
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => updateConsent(!activeAdmission.caregiverConsentGranted)}
              >
                Caregiver Consent: {activeAdmission.caregiverConsentGranted ? 'On' : 'Off'}
              </GlassButton>
            )}
          </div>
          <ul className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
            {(activeAdmission.auditLogs ?? []).map((log) => (
              <li
                key={log.id}
                className="rounded-xl clinical-card px-3 py-2 font-body text-body-md flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  <strong>{log.actorName}</strong> ({log.actorRole}): {log.details}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant shrink-0 tabular-nums">
                  {log.timestamp}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </GlassCard>
  );
}
