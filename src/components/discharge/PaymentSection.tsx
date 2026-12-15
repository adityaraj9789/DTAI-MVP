import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Landmark,
  Lock,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCare } from '../../context/CareContext';
import { useDischarge } from '../../context/DischargeContext';
import type {
  HospitalBillRecord,
  InsuranceRecord,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
} from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassCard } from '../ui/GlassCard';
import { GlassInput } from '../ui/GlassField';
import { StatusBubble } from '../ui/StatusBubble';

interface PaymentSectionProps {
  admissionId: string;
  hospitalName: string;
  patientName: string;
  bill: HospitalBillRecord;
  insurance: InsuranceRecord;
  paymentStatus: PaymentStatus;
  payments: PaymentTransaction[];
}

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'Debit/Credit Card', label: 'Card', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', icon: Landmark },
  { id: 'Hospital Billing Desk', label: 'Hospital Desk', icon: Building2 },
];

function formatINR(val: number): string {
  return `₹${val.toLocaleString('en-IN')}`;
}

export function PaymentSection({
  admissionId,
  hospitalName,
  patientName,
  bill,
  insurance,
  paymentStatus,
  payments,
}: PaymentSectionProps) {
  const { showToast } = useCare();
  const { mode, demoModeEnabled, isStaff, initiateAndVerifyPayment } = useDischarge();

  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [payAmount, setPayAmount] = useState<string>(String(bill.remainingPayable));
  const [simulateDecline, setSimulateDecline] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<PaymentTransaction | null>(null);
  const [showReceipts, setShowReceipts] = useState(false);

  useEffect(() => {
    setPayAmount(String(bill.remainingPayable));
  }, [bill.remainingPayable]);

  const canInitiatePayment =
    !isStaff && bill.billStatus === 'Finalized' && bill.remainingPayable > 0;

  const insuranceSettlementPending =
    insurance.pendingAmount > 0 &&
    (insurance.claimStatus === 'Claim Submitted' ||
      insurance.claimStatus === 'Under Review' ||
      insurance.claimStatus === 'Verification Pending');

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.round(Number(payAmount) || 0);
    if (numericAmount <= 0 || numericAmount > bill.remainingPayable) {
      showToast('Enter a valid amount up to the remaining balance');
      return;
    }

    setProcessing(true);
    const idempotencyKey = `PAY-${admissionId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const tx = await initiateAndVerifyPayment({
      amount: numericAmount,
      method,
      idempotencyKey,
      simulateGatewayOutcome:
        demoModeEnabled && mode === 'demo' && simulateDecline ? 'failed' : 'succeeded',
    });
    setProcessing(false);
    if (tx) {
      setLastTransaction(tx);
      if (tx.status === 'Succeeded') {
        setPayAmount(String(Math.max(0, bill.remainingPayable - tx.amount)));
      }
    }
  };

  const handleDownloadReceipt = (tx: PaymentTransaction) => {
    const receiptText = [
      `${hospitalName} — VERIFIED PAYMENT RECEIPT`,
      `Receipt Number:  ${tx.receiptNumber ?? 'Pending'}`,
      `Transaction ID:  ${tx.id}`,
      `Gateway Ref:     ${tx.gatewayReference ?? 'N/A'}`,
      `Admission ID:    ${admissionId}`,
      `Patient Name:    ${patientName}`,
      `Invoice Number:  ${bill.invoiceNumber}`,
      `Payment Method:  ${tx.method}`,
      `Amount Paid:     ${formatINR(tx.amount)}`,
      `Verified At:     ${tx.verifiedAt ?? tx.initiatedAt}`,
      `Status:          ${tx.status}`,
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tx.receiptNumber ?? tx.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded receipt ${tx.receiptNumber ?? tx.id}`);
  };

  const statusTone =
    paymentStatus === 'Paid'
      ? 'completed'
      : paymentStatus === 'Failed'
      ? 'allergy'
      : paymentStatus === 'Processing' || paymentStatus === 'Partial Payment'
      ? 'in-progress'
      : 'upcoming';

  const succeededPayments = payments.filter((p) => p.status === 'Succeeded');
  const latestSucceeded = succeededPayments[0] ?? null;

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={2}
      ariaLabel="Payment and Receipt"
      className="p-5 flex flex-col gap-3.5 h-full"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0">
            <CreditCard className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Payment &amp; Settlement
            </p>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatINR(bill.remainingPayable)}
            </h2>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Amount currently payable
            </p>
          </div>
        </div>

        <StatusBubble tone={statusTone} label={paymentStatus} />
      </div>

      {/* Verified Hospital Policy when Insurance Settlement is Pending */}
      {insuranceSettlementPending && (
        <div className="rounded-2xl bg-yellow-card/85 text-on-yellow-card px-3.5 py-2.5 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-body text-[13px] leading-snug">{bill.pendingInsurancePaymentPolicy}</p>
        </div>
      )}

      {/* Latest Gateway Result Banner */}
      {lastTransaction && (
        <div
          className={`rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 ${
            lastTransaction.status === 'Succeeded'
              ? 'bg-light-secondary-container text-light-on-secondary-container'
              : 'bg-light-error-container text-light-on-error-container'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {lastTransaction.status === 'Succeeded' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="font-title text-title-sm">
                {lastTransaction.status === 'Succeeded'
                  ? `Confirmed · ${formatINR(lastTransaction.amount)}`
                  : 'Payment Authorization Failed'}
              </p>
              <p className="font-mono text-[12px] truncate tabular-nums">
                {lastTransaction.receiptNumber ?? lastTransaction.id}
              </p>
              {lastTransaction.failureReason && (
                <p className="font-body text-[13px] mt-0.5">{lastTransaction.failureReason}</p>
              )}
            </div>
          </div>

          {lastTransaction.status === 'Succeeded' && (
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => handleDownloadReceipt(lastTransaction)}
              leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              Download Receipt
            </GlassButton>
          )}
        </div>
      )}

      {/* Payment Action Area */}
      {bill.billStatus !== 'Finalized' ? (
        <div className="rounded-2xl liquid-glass-inset p-3.5 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Online payment unlocks once the hospital finalizes your itemized bill.
          </p>
        </div>
      ) : bill.remainingPayable === 0 ? (
        <div className="rounded-2xl bg-light-secondary-container/80 text-light-on-secondary-container p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-title text-title-sm">Balance Fully Settled</p>
              <p className="font-body text-[13px]">All verified hospital charges are settled.</p>
            </div>
          </div>
          {latestSucceeded && (
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => handleDownloadReceipt(latestSucceeded)}
              leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              Download Receipt
            </GlassButton>
          )}
        </div>
      ) : (
        <form onSubmit={handlePayNow} className="rounded-2xl liquid-glass-inset p-3.5 flex flex-col gap-3">
          {/* Compact Method Selector */}
          <div className="grid grid-cols-4 gap-1.5">
            {PAYMENT_METHODS.map((pm) => {
              const Icon = pm.icon;
              const selected = method === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setMethod(pm.id)}
                  className={`rounded-xl px-2 py-2 border flex flex-col items-center gap-1 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    selected
                      ? 'clinical-card border-light-primary text-light-primary dark:text-dark-primary ring-2 ring-light-primary/35'
                      : 'bg-white/60 dark:bg-dark-surface-container/70 border-light-primary/15 dark:border-dark-outline-variant/30 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-white/85'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-[11px] leading-tight">{pm.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[120px]">
              <label htmlFor="payment-amount-input" className="sr-only">
                Amount to Pay (₹)
              </label>
              <GlassInput
                id="payment-amount-input"
                type="number"
                min={1}
                max={bill.remainingPayable}
                disabled={!bill.allowPartialPayment || !canInitiatePayment}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <GlassButton
              type="submit"
              variant="primary"
              isLoading={processing}
              disabled={!canInitiatePayment}
              className="flex-1"
            >
              {processing ? 'Verifying...' : `Pay Now (${formatINR(Number(payAmount) || 0)})`}
            </GlassButton>
          </div>

          {bill.allowPartialPayment && canInitiatePayment && Number(payAmount) !== bill.remainingPayable && (
            <button
              type="button"
              onClick={() => setPayAmount(String(bill.remainingPayable))}
              className="self-start font-label text-label-sm text-light-primary dark:text-dark-primary underline"
            >
              Pay full remaining balance ({formatINR(bill.remainingPayable)})
            </button>
          )}

          {demoModeEnabled && mode === 'demo' && !isStaff && (
            <label className="inline-flex items-center gap-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={simulateDecline}
                onChange={(e) => setSimulateDecline(e.target.checked)}
                className="rounded border-light-outline-variant"
              />
              <span>Demo: simulate bank decline on next attempt</span>
            </label>
          )}
        </form>
      )}

      {/* Footer: Download Receipt + Collapsible Transaction History */}
      {payments.length > 0 && (
        <div className="flex flex-col gap-2 pt-1 mt-auto border-t border-light-outline-variant/30 dark:border-dark-outline-variant/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {latestSucceeded ? (
              <GlassButton
                size="sm"
                variant="subtle"
                onClick={() => handleDownloadReceipt(latestSucceeded)}
                leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Download Receipt
              </GlassButton>
            ) : (
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {payments.length} payment attempt(s)
              </span>
            )}

            <GlassButton
              size="sm"
              variant="subtle"
              onClick={() => setShowReceipts((p) => !p)}
              aria-expanded={showReceipts}
              rightIcon={
                showReceipts ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )
              }
            >
              History ({payments.length})
            </GlassButton>
          </div>

          <AnimatePresence initial={false}>
            {showReceipts && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden flex flex-col gap-1.5"
              >
                {payments.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-xl liquid-glass-inset px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-sm tabular-nums">
                        {formatINR(tx.amount)} · {tx.method}
                      </p>
                      <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums">
                        {tx.receiptNumber ?? tx.id} · {tx.verifiedAt ?? tx.initiatedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBubble
                        tone={
                          tx.status === 'Succeeded'
                            ? 'completed'
                            : tx.status === 'Failed'
                            ? 'allergy'
                            : 'in-progress'
                        }
                        label={tx.status}
                      />
                      {tx.status === 'Succeeded' && (
                        <GlassButton
                          size="sm"
                          variant="subtle"
                          onClick={() => handleDownloadReceipt(tx)}
                          leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                        >
                          Receipt
                        </GlassButton>
                      )}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </GlassCard>
  );
}
