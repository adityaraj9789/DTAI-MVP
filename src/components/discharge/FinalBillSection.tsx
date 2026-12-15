import { useState } from 'react';
import { ChevronDown, ChevronUp, Download, FileSpreadsheet, Info, Receipt } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCare } from '../../context/CareContext';
import type { HospitalBillRecord, InsuranceRecord } from '../../types/discharge';
import { GlassButton } from '../ui/GlassButton';
import { GlassCard } from '../ui/GlassCard';
import { StatusBubble } from '../ui/StatusBubble';

interface FinalBillSectionProps {
  admissionId: string;
  hospitalName: string;
  patientName: string;
  bill: HospitalBillRecord;
  insurance: InsuranceRecord;
}

function formatINR(val: number): string {
  return `₹${val.toLocaleString('en-IN')}`;
}

export function FinalBillSection({
  admissionId,
  hospitalName,
  patientName,
  bill,
  insurance,
}: FinalBillSectionProps) {
  const { showToast } = useCare();
  const [expanded, setExpanded] = useState(false);

  const chargeRows: { label: string; amount: number }[] = [
    { label: 'Room charges', amount: bill.lineItems.roomCharges },
    { label: 'Doctor consultation charges', amount: bill.lineItems.doctorConsultationCharges },
    { label: 'Nursing charges', amount: bill.lineItems.nursingCharges },
    { label: 'Medicines', amount: bill.lineItems.medicinesCharges },
    { label: 'Diagnostic tests', amount: bill.lineItems.diagnosticTestsCharges },
    { label: 'Procedures', amount: bill.lineItems.proceduresCharges },
    { label: 'Medical equipment', amount: bill.lineItems.medicalEquipmentCharges },
    { label: 'Other hospital services', amount: bill.lineItems.otherServicesCharges },
    { label: 'Taxes and adjustments', amount: bill.lineItems.taxesAndAdditionalCharges },
  ];

  const handleDownloadBill = () => {
    const lines = [
      `${hospitalName} — ${bill.billStatus.toUpperCase()} ITEMIZED HOSPITAL BILL`,
      `Invoice Number: ${bill.invoiceNumber}`,
      `Admission ID: ${admissionId}`,
      `Patient Name: ${patientName}`,
      `Generated At: ${bill.generatedAt ?? 'Pending'} (${bill.generatedBy ?? 'Billing Desk'})`,
      '------------------------------------------------------------',
      ...chargeRows.map((r) => `${r.label.padEnd(36, ' ')} ${formatINR(r.amount)}`),
      '------------------------------------------------------------',
      `Total Hospital Bill:                 ${formatINR(bill.grossTotal)}`,
      `Less: Insurance Approved Amount:     -${formatINR(bill.insuranceApprovedDeduction)}`,
      `Less: Deposits Already Paid:         -${formatINR(bill.depositsPaid)}`,
      `Less: Verified Gateway Payments:     -${formatINR(bill.totalPaymentsPaid)}`,
      `Add: Other Verified Adjustments:     +${formatINR(bill.verifiedAdjustments)}`,
      '------------------------------------------------------------',
      `TOTAL REMAINING AMOUNT PAYABLE:      ${formatINR(bill.remainingPayable)}`,
      '',
      `Insurance Breakdown (Informational):`,
      `  Approved: ${formatINR(insurance.approvedAmount)} | Pending Review: ${formatINR(
        insurance.pendingAmount
      )} | Rejected: ${formatINR(insurance.notApprovedAmount)}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${bill.invoiceNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${bill.invoiceNumber}.txt`);
  };

  const billBadgeTone =
    bill.billStatus === 'Finalized'
      ? 'completed'
      : bill.billStatus === 'Provisional'
      ? 'in-progress'
      : 'upcoming';

  return (
    <GlassCard
      variant="clinical"
      interactive
      delayIndex={2}
      ariaLabel="Detailed Hospital Bill"
      className="p-5 flex flex-col gap-3.5"
    >
      {/* Compact Always-Visible Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-lavender-card text-on-lavender-card shrink-0">
            <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Hospital Bill
              </h2>
              <StatusBubble
                tone={billBadgeTone}
                label={
                  bill.billStatus === 'Finalized'
                    ? 'Final Bill'
                    : bill.billStatus === 'Provisional'
                    ? 'Provisional'
                    : 'Not Generated'
                }
              />
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
              {bill.invoiceNumber} · Total {formatINR(bill.grossTotal)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleDownloadBill}
            leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
          >
            {bill.billStatus === 'Finalized' ? 'Download Final Bill' : 'Download Bill'}
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary-blue"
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
            {expanded ? 'Hide Detailed Bill' : 'View Detailed Hospital Bill'}
          </GlassButton>
        </div>
      </div>

      {/* Expandable Itemized Breakdown */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden flex flex-col gap-4"
          >
            <div className="h-px bg-light-outline-variant/35 dark:bg-dark-outline-variant/40" />

            {bill.billStatus !== 'Finalized' && (
              <div className="rounded-2xl bg-yellow-card/85 text-on-yellow-card px-4 py-2.5 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <p className="font-body text-[13px]">
                  Provisional bill shown for transparency. Online payment unlocks once Billing Staff marks this bill as <strong>Finalized</strong>.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Itemized Categories */}
              <div className="lg:col-span-7 rounded-2xl liquid-glass-inset p-4 flex flex-col gap-1.5">
                <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface mb-1">
                  Itemized Charge Categories
                </h3>
                {chargeRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-light-outline-variant/25 dark:border-dark-outline-variant/25 last:border-b-0"
                  >
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {row.label}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatINR(row.amount)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Reconciliation Recap */}
              <div className="lg:col-span-5 rounded-2xl liquid-glass-inset p-4 flex flex-col gap-2">
                <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                  Bill Reconciliation
                </h3>
                <div className="flex justify-between text-body-md">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Hospital Bill
                  </span>
                  <span className="font-mono tabular-nums">{formatINR(bill.grossTotal)}</span>
                </div>
                <div className="flex justify-between text-body-md text-light-secondary dark:text-dark-secondary">
                  <span>Less: Insurance Approved</span>
                  <span className="font-mono tabular-nums">
                    −{formatINR(bill.insuranceApprovedDeduction)}
                  </span>
                </div>
                <div className="flex justify-between text-body-md text-light-secondary dark:text-dark-secondary">
                  <span>Less: Deposits Paid</span>
                  <span className="font-mono tabular-nums">−{formatINR(bill.depositsPaid)}</span>
                </div>
                {bill.totalPaymentsPaid > 0 && (
                  <div className="flex justify-between text-body-md text-light-secondary dark:text-dark-secondary">
                    <span>Less: Verified Payments</span>
                    <span className="font-mono tabular-nums">
                      −{formatINR(bill.totalPaymentsPaid)}
                    </span>
                  </div>
                )}
                {bill.verifiedAdjustments !== 0 && (
                  <div className="flex justify-between text-body-md">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Other verified adjustments
                    </span>
                    <span className="font-mono tabular-nums">
                      {bill.verifiedAdjustments >= 0 ? '+' : ''}
                      {formatINR(bill.verifiedAdjustments)}
                    </span>
                  </div>
                )}
                <div className="h-px bg-light-outline-variant/40 dark:bg-dark-outline-variant/40 my-1" />
                <div className="flex justify-between items-center">
                  <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                    Remaining Payable
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatINR(bill.remainingPayable)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}
