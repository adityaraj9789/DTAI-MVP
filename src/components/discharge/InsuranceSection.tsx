import { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  FileWarning,
  Info,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { InsuranceRecord } from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassCard } from '../ui/GlassCard';

function getDisplayClaimStatus(status: string): string {
  if (status === 'Not Verified') return 'Verification Pending';
  return status;
}

function getSemanticPillClass(status: string): string {
  const s = status.toLowerCase();
  if (
    s.includes('active') ||
    s.includes('verified') ||
    s === 'approved' ||
    s === 'settled' ||
    s === 'eligible'
  ) {
    return 'bg-light-secondary-container text-light-on-secondary-container';
  }
  if (
    s.includes('rejected') ||
    s.includes('not covered') ||
    s.includes('expired') ||
    s.includes('not verified')
  ) {
    return 'bg-light-error-container text-light-on-error-container';
  }
  if (
    s.includes('awaiting') ||
    s.includes('pending') ||
    s.includes('additional') ||
    s.includes('partially')
  ) {
    return 'bg-yellow-card text-on-yellow-card';
  }
  if (s.includes('submitted') || s.includes('under review')) {
    return 'bg-sky-card text-on-sky-card';
  }
  return 'bg-light-surface-variant text-light-on-surface-variant';
}

function getSemanticIcon(status: string) {
  const s = status.toLowerCase();
  if (
    s.includes('active') ||
    s.includes('verified') ||
    s === 'approved' ||
    s === 'settled' ||
    s === 'eligible'
  ) {
    return <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (
    s.includes('rejected') ||
    s.includes('not covered') ||
    s.includes('expired') ||
    s.includes('not verified')
  ) {
    return <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (s.includes('submitted') || s.includes('under review')) {
    return <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  return <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function InsuranceSection({ insurance }: { insurance: InsuranceRecord }) {
  const [expanded, setExpanded] = useState(false);
  const displayClaimStatus = getDisplayClaimStatus(insurance.claimStatus);

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={1}
      ariaLabel="Insurance Status"
      className="p-5 flex flex-col gap-3.5 h-full"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-card text-on-sky-card shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Insurance Status
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
              {insurance.company}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              TPA: {insurance.tpaName}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm shrink-0 ${getSemanticPillClass(
            displayClaimStatus
          )}`}
        >
          {getSemanticIcon(displayClaimStatus)}
          <span>{displayClaimStatus}</span>
        </span>
      </div>

      {/* Awaiting Hospital Verification Notice (when unintegrated) */}
      {!insurance.liveIntegrationConnected && (
        <div className="rounded-2xl bg-yellow-card/90 text-on-yellow-card px-3.5 py-2.5 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="font-label text-label-sm">
            Awaiting Hospital Verification · Pending amounts are not deducted until approved
          </p>
        </div>
      )}

      {/* Key Insurance Numbers (Approved vs Pending vs Rejected if applicable) */}
      <div
        className={`grid gap-2.5 ${
          insurance.notApprovedAmount > 0 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        <div className="rounded-2xl bg-light-secondary-container/75 dark:bg-dark-secondary-container/45 border border-light-secondary/20 dark:border-dark-secondary/25 p-3">
          <p className="font-label text-[11px] text-light-on-secondary-container dark:text-dark-secondary">
            Approved Amount
          </p>
          <p className="font-headline text-headline-md text-light-on-secondary-container dark:text-dark-on-surface tabular-nums mt-0.5">
            {formatCurrency(insurance.approvedAmount)}
          </p>
        </div>

        <div className="rounded-2xl bg-yellow-card/85 text-on-yellow-card border border-on-yellow-card/15 p-3">
          <p className="font-label text-[11px]">Pending Amount</p>
          <p className="font-headline text-headline-md tabular-nums mt-0.5">
            {formatCurrency(insurance.pendingAmount)}
          </p>
        </div>

        {insurance.notApprovedAmount > 0 && (
          <div className="rounded-2xl bg-light-error-container/80 dark:bg-dark-error-container/45 border border-light-error/20 p-3">
            <p className="font-label text-[11px] text-light-on-error-container dark:text-dark-error">
              Rejected Amount
            </p>
            <p className="font-headline text-headline-md text-light-on-error-container dark:text-dark-on-surface tabular-nums mt-0.5">
              {formatCurrency(insurance.notApprovedAmount)}
            </p>
          </div>
        )}
      </div>

      {/* Pending Docs Indicator (if any) */}
      {insurance.pendingDocuments.length > 0 && (
        <div className="rounded-2xl liquid-glass-inset px-3.5 py-2.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-yellow-card dark:text-dark-primary">
            <FileWarning className="w-4 h-4 shrink-0" aria-hidden="true" />
            Documents needed:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {insurance.pendingDocuments.map((doc) => (
              <span
                key={doc}
                className="px-2.5 py-0.5 rounded-full bg-yellow-card/85 text-on-yellow-card font-label text-[11px]"
              >
                {doc}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Last Updated + Expandable Insurance Details Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 mt-auto border-t border-light-outline-variant/30 dark:border-dark-outline-variant/35">
        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Updated: {insurance.lastInsurerUpdate}
        </span>
        <GlassButton
          variant="subtle"
          size="sm"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          rightIcon={
            expanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )
          }
        >
          {expanded ? 'Hide Insurance Details' : 'View Insurance Details'}
        </GlassButton>
      </div>

      {/* Collapsible Full Policy & TPA Details */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden flex flex-col gap-3"
          >
            <div className="rounded-2xl liquid-glass-inset p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Policyholder
                </p>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {insurance.policyholderName}
                </p>
              </div>
              <div>
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Policy Number
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {insurance.policyNumberMasked}
                </p>
              </div>
              <div>
                <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Valid Until
                </p>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {insurance.policyValidity}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Policy Status', value: insurance.policyStatus },
                {
                  label: 'Cashless Eligibility',
                  value: insurance.cashlessEligible ? insurance.cashlessStatus : 'Not Eligible',
                },
                { label: 'Coverage Check', value: insurance.coverageVerificationStatus },
                { label: 'Final Settlement', value: insurance.finalSettlementStatus },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl liquid-glass-inset p-2.5 flex flex-col gap-1"
                >
                  <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full font-label text-[11px] ${getSemanticPillClass(
                      item.value
                    )}`}
                  >
                    {getSemanticIcon(item.value)}
                    <span>{item.value}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl liquid-glass-inset px-3.5 py-2.5 flex flex-col gap-1">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {insurance.coverageSummary}
              </p>
              {insurance.statusReason && (
                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  <strong>Note:</strong> {insurance.statusReason}
                </p>
              )}
              {insurance.verifiedBy && (
                <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Verified by {insurance.verifiedBy}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}
