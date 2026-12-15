import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Code2,
  FileText,
  Lock,
  Settings,
  Wallet,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ClinicalClearanceStep } from '../components/discharge/ClinicalClearanceStep';
import { DischargeProgressTracker } from '../components/discharge/DischargeProgressTracker';
import { FinalBillSection } from '../components/discharge/FinalBillSection';
import { FinalDischargeSummarySection } from '../components/discharge/FinalDischargeSummarySection';
import { InsuranceSection } from '../components/discharge/InsuranceSection';
import { PaymentSection } from '../components/discharge/PaymentSection';
import { StaffDischargeWorkspace } from '../components/discharge/StaffDischargeWorkspace';
import { FloatingActionButton } from '../components/ui/FloatingActionButton';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassModal } from '../components/ui/GlassModal';
import { GlassSkeleton } from '../components/ui/GlassSkeleton';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { useDischarge } from '../context/DischargeContext';
import type { ChecklistItemStatus, DischargeDocument } from '../types/discharge';

function formatINR(val: number): string {
  return `₹${val.toLocaleString('en-IN')}`;
}

export function DischargeManagementView() {
  const { setActiveTab } = useCare();
  const {
    session,
    mode,
    demoModeEnabled,
    activeAdmission,
    loading,
    error,
    isStaff,
    setRequestModalOpen,
    updateChecklistItem,
    updateConsent,
    markNotificationsRead,
  } = useDischarge();

  const [clinicalExpanded, setClinicalExpanded] = useState(false);
  const [requestsExpanded, setRequestsExpanded] = useState(false);
  const [notificationsExpanded, setNotificationsExpanded] = useState(false);
  const [staffExpanded, setStaffExpanded] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DischargeDocument | null>(null);

  if (loading && !activeAdmission) {
    return (
      <div className="flex flex-col gap-5 py-4" aria-label="Loading discharge records">
        <GlassSkeleton className="h-36 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GlassSkeleton className="h-56 w-full" />
          <GlassSkeleton className="h-56 w-full" />
        </div>
        <GlassSkeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error && !activeAdmission) {
    return (
      <GlassCard variant="clinical" className="p-6 flex flex-col gap-3">
        <p className="font-title text-title-md text-light-error">Unable to load discharge records</p>
        <p className="font-body text-body-md text-light-on-surface-variant">{error}</p>
      </GlassCard>
    );
  }

  if (!activeAdmission || !session) return null;

  const { bill, insurance, summary } = activeAdmission;
  const amountAlreadyPaid = bill.depositsPaid + bill.totalPaymentsPaid;
  const unreadNotifCount = activeAdmission.notifications.filter((n) => !n.read).length;
  const latestRequest = activeAdmission.requests[0] ?? null;

  const canModifyChecklistItem = (ownerRole: string, requiredClinical: boolean): boolean => {
    if (!isStaff) return false;
    if (requiredClinical || ownerRole === 'doctor') return session.role === 'doctor';
    if (session.role === 'staff' && ownerRole === 'nurse') return true;
    return session.role === ownerRole || session.role === 'admin';
  };

  const cycleChecklistStatus = (current: ChecklistItemStatus): ChecklistItemStatus => {
    if (current === 'pending') return 'completed';
    if (current === 'completed') return 'blocked';
    return 'pending';
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* Compact Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeAdmission.hospitalName} · {activeAdmission.admissionId} ·{' '}
            {activeAdmission.roomAndBed}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline text-headline-lg lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
              Discharge &amp; Insurance
            </h1>
            {demoModeEnabled && mode === 'demo' && (
              <StatusBubble
                tone="upcoming"
                label="DEMO MODE"
                icon={<Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isStaff && !summary.discharged && (
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => setRequestModalOpen(true)}
              leftIcon={<ClipboardCheck className="w-4 h-4" aria-hidden="true" />}
            >
              Request Discharge
            </GlassButton>
          )}
          <span className="lg:hidden">
            <FloatingActionButton
              icon={<Settings className="w-5 h-5" aria-hidden="true" />}
              label="Open Settings"
              tone="glass"
              onClick={() => setActiveTab('settings')}
            />
          </span>
        </div>
      </header>

      {/* Role-Gated Staff Workspace (Collapsible when signed in as hospital staff) */}
      {isStaff && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Staff Controls ({session.roleLabel})
            </span>
            <GlassButton
              size="sm"
              variant="subtle"
              onClick={() => setStaffExpanded((p) => !p)}
              rightIcon={
                staffExpanded ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )
              }
            >
              {staffExpanded ? 'Collapse Staff Panel' : 'Open Staff Panel'}
            </GlassButton>
          </div>
          {staffExpanded && <StaffDischargeWorkspace />}
        </div>
      )}

      {/* A. TOP PROMINENT LIQUID GLASS MAIN FINANCIAL SUMMARY */}
      <GlassCard
        variant="sky-clinical"
        enableTilt
        delayIndex={0}
        ariaLabel="Discharge Financial Summary"
        className="p-5 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-xs shrink-0">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                Financial Summary · {bill.invoiceNumber}
              </p>
              <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeAdmission.patientName} ·{' '}
                {bill.billStatus === 'Finalized'
                  ? 'Final Bill Confirmed'
                  : bill.billStatus === 'Provisional'
                  ? 'Provisional Bill (Subject to Final Sign-off)'
                  : 'Bill Preparation In Progress'}
              </p>
            </div>
          </div>

          <StatusBubble
            tone={
              bill.remainingPayable === 0
                ? 'completed'
                : bill.billStatus === 'Finalized'
                ? 'verified'
                : 'in-progress'
            }
            label={
              bill.remainingPayable === 0
                ? 'Settled'
                : bill.billStatus === 'Finalized'
                ? 'Ready for Payment'
                : 'Provisional'
            }
          />
        </div>

        {/* 4 Core Financial Figures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3 items-stretch">
          <div className="xl:col-span-2 rounded-2xl liquid-glass-inset p-3.5 flex flex-col justify-between gap-1">
            <span className="font-label text-[11px] tracking-wide uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Hospital Bill
            </span>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatINR(bill.grossTotal)}
            </p>
          </div>

          <div className="xl:col-span-3 rounded-2xl bg-light-secondary-container/75 dark:bg-dark-secondary-container/40 border border-light-secondary/25 dark:border-dark-secondary/25 p-3.5 flex flex-col justify-between gap-1">
            <span className="font-label text-[11px] tracking-wide uppercase text-light-on-secondary-container dark:text-dark-secondary">
              Insurance Approved
            </span>
            <p className="font-headline text-headline-lg text-light-on-secondary-container dark:text-dark-on-surface tabular-nums">
              −{formatINR(bill.insuranceApprovedDeduction)}
            </p>
          </div>

          <div className="xl:col-span-3 rounded-2xl liquid-glass-inset p-3.5 flex flex-col justify-between gap-1">
            <span className="font-label text-[11px] tracking-wide uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Amount Already Paid
            </span>
            <p className="font-headline text-headline-lg text-light-secondary dark:text-dark-secondary tabular-nums">
              −{formatINR(amountAlreadyPaid)}
            </p>
          </div>

          {/* Visually Largest & Most Prominent Figure: REMAINING AMOUNT PAYABLE */}
          <div className="sm:col-span-2 xl:col-span-4 rounded-2xl clinical-card border-2 border-light-primary/45 dark:border-dark-primary/45 px-4 py-3.5 flex flex-col justify-between gap-1 shadow-[0_12px_30px_rgba(24,99,139,0.16)]">
            <span className="font-label text-[11px] tracking-wide uppercase text-light-primary dark:text-dark-primary">
              Remaining Amount Payable
            </span>
            <p className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatINR(bill.remainingPayable)}
            </p>
          </div>
        </div>

        {/* Transparent Calculation Formula + Pending Insurance Warning */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <p className="font-body tabular-nums">
            Remaining Payable = {formatINR(bill.grossTotal)} (Total Bill) −{' '}
            {formatINR(bill.insuranceApprovedDeduction)} (Verified Insurance) −{' '}
            {formatINR(amountAlreadyPaid)} (Paid)
            {bill.verifiedAdjustments !== 0
              ? ` ${bill.verifiedAdjustments >= 0 ? '+' : '−'} ${formatINR(
                  Math.abs(bill.verifiedAdjustments)
                )} (Adjustments)`
              : ''}
          </p>
          {insurance.pendingAmount > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-yellow-card/90 text-on-yellow-card font-label text-[11px] tabular-nums">
              {formatINR(insurance.pendingAmount)} pending review · not deducted until approved
            </span>
          )}
        </div>
      </GlassCard>

      {/* B. BALANCED 2-COLUMN GRID: INSURANCE STATUS (LEFT) + PAYMENT CARD (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        <div className="lg:col-span-6">
          <InsuranceSection insurance={insurance} />
        </div>
        <div className="lg:col-span-6">
          <PaymentSection
            admissionId={activeAdmission.admissionId}
            hospitalName={activeAdmission.hospitalName}
            patientName={activeAdmission.patientName}
            bill={bill}
            insurance={insurance}
            paymentStatus={activeAdmission.paymentStatus}
            payments={activeAdmission.payments}
          />
        </div>
      </div>

      {/* C. EXPANDABLE DETAILED HOSPITAL BILL (Collapsed by default) */}
      <FinalBillSection
        admissionId={activeAdmission.admissionId}
        hospitalName={activeAdmission.hospitalName}
        patientName={activeAdmission.patientName}
        bill={bill}
        insurance={insurance}
      />

      {/* D. COMPACT 6-STAGE DISCHARGE PROGRESS + EXPANDABLE CLINICAL & CHECKLIST DRAWER */}
      <DischargeProgressTracker
        stages={activeAdmission.stageTracker}
        activeStage={activeAdmission.stage}
        estimatedDischargeDate={activeAdmission.estimatedDischargeDate}
        estimatedDischargeTime={activeAdmission.estimatedDischargeTime}
        estimateExplanation={activeAdmission.estimateExplanation}
        estimateUpdatedBy={activeAdmission.estimateUpdatedBy}
        clinicalExpanded={clinicalExpanded}
        onToggleClinicalDetails={() => setClinicalExpanded((p) => !p)}
      />

      <AnimatePresence initial={false}>
        {clinicalExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden flex flex-col gap-4"
          >
            <ClinicalClearanceStep
              clinical={activeAdmission.clinicalClearance}
              attendingDoctor={activeAdmission.attendingDoctor}
            />

            <GlassCard
              variant="clinical"
              interactive
              ariaLabel="Hospital Clearance Checklist"
              className="p-5 flex flex-col gap-3"
            >
              <h2 className="font-headline text-headline-md">Hospital Clearance Checklist</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeAdmission.checklist.map((item) => {
                  const editable = canModifyChecklistItem(
                    item.ownerRole,
                    item.requiredForClinicalClearance
                  );
                  const badgeClass =
                    item.status === 'completed'
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : item.status === 'blocked'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-yellow-card text-on-yellow-card';

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl liquid-glass-inset px-3.5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {item.status === 'completed' ? (
                          <CheckCircle2
                            className="w-4 h-4 text-light-secondary shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : item.status === 'blocked' ? (
                          <XCircle
                            className="w-4 h-4 text-light-error shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className="w-4 h-4 text-on-yellow-card shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-title text-title-sm truncate">{item.title}</p>
                          <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      {editable ? (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            const next = cycleChecklistStatus(item.status);
                            updateChecklistItem(
                              item.id,
                              next,
                              next === 'blocked' ? 'Flagged for follow-up review' : undefined
                            );
                          }}
                          className={`px-3 py-1 min-h-[34px] rounded-full font-label text-[12px] capitalize shrink-0 ${badgeClass}`}
                        >
                          {item.status}
                        </motion.button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[12px] capitalize shrink-0 ${badgeClass}`}
                        >
                          {isStaff && <Lock className="w-3 h-3" aria-hidden="true" />}
                          {item.status}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            <FinalDischargeSummarySection
              admission={activeAdmission}
              onPreviewDocument={setPreviewDoc}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* E. COMPACT DISCHARGE REQUEST & DOCUMENTS/UPDATES ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* Compact Discharge Request Card */}
        <GlassCard
          variant="clinical"
          interactive
          delayIndex={4}
          ariaLabel="Discharge Request Status"
          className="lg:col-span-6 p-5 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-mint-button/35 text-on-mint-button shrink-0">
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-headline text-headline-md">Discharge Request</h2>
                <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {latestRequest
                    ? `${latestRequest.id} · ${latestRequest.requestType}`
                    : 'No request submitted yet'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {latestRequest && (
                <StatusBubble
                  tone={
                    latestRequest.status === 'Approved for Processing'
                      ? 'completed'
                      : latestRequest.status === 'More Information Required'
                      ? 'allergy'
                      : 'upcoming'
                  }
                  label={latestRequest.status}
                />
              )}
              {!isStaff && !summary.discharged && (
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={() => setRequestModalOpen(true)}
                >
                  Request Discharge
                </GlassButton>
              )}
            </div>
          </div>

          {latestRequest?.staffResponse && (
            <div className="rounded-2xl liquid-glass-inset px-3.5 py-2.5 text-[13px] font-body">
              <strong>{latestRequest.respondedBy}:</strong> {latestRequest.staffResponse}
            </div>
          )}

          {activeAdmission.requests.length > 1 && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setRequestsExpanded((p) => !p)}
                className="self-start font-label text-label-sm text-light-primary dark:text-dark-primary flex items-center gap-1"
              >
                {requestsExpanded
                  ? 'Hide previous requests'
                  : `View all ${activeAdmission.requests.length} requests`}
                {requestsExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              {requestsExpanded && (
                <div className="flex flex-col gap-2">
                  {activeAdmission.requests.slice(1).map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl liquid-glass-inset px-3 py-2 flex items-center justify-between gap-2 text-[13px]"
                    >
                      <span className="truncate">
                        <span className="font-mono text-light-primary mr-1.5">{req.id}</span>
                        {req.requestType}
                      </span>
                      <StatusBubble tone="neutral" label={req.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* Compact Documents & Notifications Card */}
        <GlassCard
          variant="clinical"
          interactive
          delayIndex={4}
          ariaLabel="Discharge Documents and Notifications"
          className="lg:col-span-6 p-5 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md flex items-center gap-2">
              <FileText className="w-4 h-4 text-light-primary" aria-hidden="true" />
              Documents &amp; Updates
            </h2>
            <div className="flex items-center gap-2">
              <GlassButton
                size="sm"
                variant="subtle"
                onClick={() => {
                  setNotificationsExpanded((p) => !p);
                  if (unreadNotifCount > 0) markNotificationsRead();
                }}
                leftIcon={<Bell className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Updates {unreadNotifCount > 0 ? `(${unreadNotifCount})` : ''}
              </GlassButton>
              {session.role === 'patient' && (
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => updateConsent(!activeAdmission.caregiverConsentGranted)}
                >
                  Caregiver: {activeAdmission.caregiverConsentGranted ? 'On' : 'Off'}
                </GlassButton>
              )}
            </div>
          </div>

          {session.role === 'caregiver' && !activeAdmission.caregiverConsentGranted && (
            <div className="rounded-2xl bg-yellow-card text-on-yellow-card px-3 py-2 flex items-center gap-2 text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Caregiver updates are paused by patient consent settings.</span>
            </div>
          )}

          {/* Compact Document Pills / Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeAdmission.documents.map((doc) => (
              <div
                key={doc.id}
                className="rounded-2xl liquid-glass-inset px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-sm truncate">{doc.title}</p>
                  <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {doc.category}
                  </p>
                </div>
                <GlassButton size="sm" variant="subtle" onClick={() => setPreviewDoc(doc)}>
                  View
                </GlassButton>
              </div>
            ))}
          </div>

          <AnimatePresence initial={false}>
            {notificationsExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden flex flex-col gap-1.5 pt-2 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/35"
              >
                {activeAdmission.notifications.length === 0 ? (
                  <p className="font-body text-[13px] text-light-on-surface-variant">
                    No notifications yet.
                  </p>
                ) : (
                  activeAdmission.notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl liquid-glass-inset px-3 py-2 flex flex-col gap-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-[13px]">{n.title}</span>
                        <span className="font-label text-[11px] opacity-75 tabular-nums">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>
      </div>

      {/* Document Preview Modal */}
      <GlassModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? ''}
        subtitle={previewDoc ? `${previewDoc.category} · ${previewDoc.fileName}` : undefined}
      >
        {previewDoc && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
              <div className="flex justify-between gap-2">
                <span className="font-label text-label-sm">Uploaded By</span>
                <span className="font-title text-title-sm">
                  {previewDoc.uploadedBy} ({previewDoc.uploadedByRole})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-label text-label-sm">Uploaded At</span>
                <span className="font-body text-body-md tabular-nums">{previewDoc.uploadedAt}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-label text-label-sm">Format &amp; Size</span>
                <span className="font-mono text-mono-sm tabular-nums">
                  {previewDoc.mimeType} · {Math.round(previewDoc.sizeBytes / 1024)} KB
                </span>
              </div>
            </div>
            <GlassButton variant="primary" fullWidth onClick={() => setPreviewDoc(null)}>
              Close Preview
            </GlassButton>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
