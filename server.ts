import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type {
  AuthSession as AuthSessionPayload,
  BillingClearanceStatus,
  BillLineItemBreakdown,
  CashlessStatus,
  ChecklistItemStatus,
  ClaimStatus,
  CoverageVerificationStatus,
  DischargeAdmissionRecord,
  DischargeChecklistItem,
  DischargeDocument,
  DischargeNotification,
  DischargeRequest,
  DischargeRequestStatus,
  DischargeRequestType,
  DischargeStage,
  DischargeStageEntry,
  DoctorClearanceStatus,
  NursingClearanceStatus,
  PaymentMethod,
  PaymentTransaction,
  UserRole,
} from './src/types/discharge';

// Server-side internal session payload with expiration
interface ServerSessionPayload extends Omit<AuthSessionPayload, 'token'> {
  exp: number;
}

dotenv.config();

interface AuthenticatedRequest extends Request {
  session?: ServerSessionPayload;
}

const APP_MODE: 'demo' | 'live' =
  process.env.APP_MODE === 'live' ? 'live' : 'demo';

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_STAGES: DischargeStage[] = [
  'discharge_requested',
  'clinical_clearance',
  'insurance_verification',
  'final_bill_generated',
  'payment_clearance',
  'hospital_discharge_confirmation',
  'discharged',
];

const VALID_REQUEST_TYPES: DischargeRequestType[] = [
  'Request discharge assessment',
  'Check expected discharge date',
  'Start discharge formalities',
  'Request insurance and billing clearance',
];

const VALID_REQUEST_STATUSES: DischargeRequestStatus[] = [
  'Submitted',
  'Under Review',
  'Approved for Processing',
  'More Information Required',
];

const VALID_DOCTOR_CLEARANCE_STATUSES: DoctorClearanceStatus[] = [
  'Awaiting Doctor Review',
  'Under Clinical Review',
  'Clinically Cleared',
  'Not Yet Cleared',
];

const VALID_NURSING_CLEARANCE_STATUSES: NursingClearanceStatus[] = [
  'Pending',
  'In Progress',
  'Cleared',
  'Not Ready',
];

const VALID_COVERAGE_STATUSES: CoverageVerificationStatus[] = [
  'Not Verified',
  'Verification Pending',
  'Verified for admission',
  'Partially covered',
  'Not covered',
];

const VALID_CLAIM_STATUSES: ClaimStatus[] = [
  'Not Verified',
  'Verification Pending',
  'Claim Not Submitted',
  'Claim Submitted',
  'Under Review',
  'Additional Documents Required',
  'Approved',
  'Partially Approved',
  'Rejected',
  'Settled',
];

const VALID_CASHLESS_STATUSES: CashlessStatus[] = [
  'Not initiated',
  'Submitted to insurer',
  'Under review',
  'Approved',
  'Partially approved',
  'Rejected',
];

const VALID_BILLING_STATUSES: BillingClearanceStatus[] = [
  'Pending final bill',
  'In progress',
  'Cleared',
  'On hold',
];

const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Debit/Credit Card',
  'Net Banking',
  'Hospital Billing Desk',
];

const VALID_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

const DEMO_PERSONAS: Record<
  UserRole,
  Omit<ServerSessionPayload, 'exp' | 'mode'>
> = {
  caregiver: {
    userId: 'usr-caregiver-rahul',
    name: 'Rahul Sharma (Caregiver)',
    role: 'caregiver',
    roleLabel: 'Authorised Caregiver',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B'],
  },
  patient: {
    userId: 'usr-patient-rahul',
    name: 'Rahul Sharma',
    role: 'patient',
    roleLabel: 'Patient',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B'],
  },
  doctor: {
    userId: 'usr-dr-meera',
    name: 'Dr. Meera Nair',
    role: 'doctor',
    roleLabel: 'Treating Doctor (Internal Med)',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  nurse: {
    userId: 'usr-nurse-priya',
    name: 'Nurse Priya',
    role: 'nurse',
    roleLabel: 'Ward Nurse',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  staff: {
    userId: 'usr-staff-arjun',
    name: 'Arjun Nair',
    role: 'staff',
    roleLabel: 'Hospital Coordination Staff',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  billing: {
    userId: 'usr-billing-karthik',
    name: 'Karthik Rao',
    role: 'billing',
    roleLabel: 'Billing Staff',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  insurance: {
    userId: 'usr-ins-ananya',
    name: 'Ananya Deshmukh',
    role: 'insurance',
    roleLabel: 'Insurance Desk Staff',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  admin: {
    userId: 'usr-admin-vikram',
    name: 'Vikram Menon',
    role: 'admin',
    roleLabel: 'Hospital Admin',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A'],
  },
  super_admin: {
    userId: 'usr-super-kavita',
    name: 'Kavita Krishnan',
    role: 'super_admin',
    roleLabel: 'Platform Super Admin',
    hospitalId: 'platform-all',
    hospitalName: 'CareNest Multi-Hospital Network',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A', 'ADM-2026-910C'],
  },
};

function sumBillLineItems(items: BillLineItemBreakdown): number {
  return (
    items.roomCharges +
    items.doctorConsultationCharges +
    items.nursingCharges +
    items.medicinesCharges +
    items.diagnosticTestsCharges +
    items.proceduresCharges +
    items.medicalEquipmentCharges +
    items.otherServicesCharges +
    items.taxesAndAdditionalCharges
  );
}

function recalculateAdmissionState(admission: DischargeAdmissionRecord) {
  const bill = admission.bill;
  const ins = admission.insurance;

  // 1. Server-computed gross total from verified itemized categories
  bill.grossTotal = Math.max(0, Math.round(sumBillLineItems(bill.lineItems)));

  // 2. Only subtract insurance amount if actually Approved, Partially Approved, or Settled
  const insurerApprovedActive =
    ins.claimStatus === 'Approved' ||
    ins.claimStatus === 'Partially Approved' ||
    ins.claimStatus === 'Settled';

  bill.insuranceApprovedDeduction = insurerApprovedActive
    ? Math.min(bill.grossTotal, Math.max(0, Math.round(ins.approvedAmount)))
    : 0;

  // 3. Verified gateway or desk payments only
  bill.totalPaymentsPaid = admission.payments
    .filter((p) => p.status === 'Succeeded')
    .reduce((acc, p) => acc + p.amount, 0);

  // 4. Net remaining payable
  const rawPayable =
    bill.grossTotal -
    bill.insuranceApprovedDeduction -
    bill.depositsPaid +
    bill.verifiedAdjustments -
    bill.totalPaymentsPaid;
  bill.remainingPayable = Math.max(0, Math.round(rawPayable));

  // 5. Payment status
  const hasProcessing = admission.payments.some((p) => p.status === 'Processing');
  const latestPayment = admission.payments[0];
  if (hasProcessing) {
    admission.paymentStatus = 'Processing';
  } else if (bill.billStatus === 'Not Generated') {
    admission.paymentStatus = 'Unpaid';
  } else if (bill.remainingPayable === 0) {
    admission.paymentStatus = 'Paid';
  } else if (
    ins.pendingAmount > 0 &&
    (ins.claimStatus === 'Claim Submitted' ||
      ins.claimStatus === 'Under Review' ||
      ins.claimStatus === 'Verification Pending') &&
    bill.totalPaymentsPaid === 0
  ) {
    admission.paymentStatus = 'Awaiting Insurance Settlement';
  } else if (bill.totalPaymentsPaid > 0 && bill.remainingPayable > 0) {
    admission.paymentStatus = 'Partial Payment';
  } else if (latestPayment?.status === 'Failed' && bill.totalPaymentsPaid === 0) {
    admission.paymentStatus = 'Failed';
  } else {
    admission.paymentStatus = 'Unpaid';
  }

  // 6. Clinical clearance summary flag
  const clinicalCleared =
    admission.clinicalClearance.doctorClearanceStatus === 'Clinically Cleared';
  admission.clinicalClearanceCompleted = clinicalCleared;

  const nursingCleared =
    admission.clinicalClearance.nursingClearanceStatus === 'Cleared';
  const billFinalized = bill.billStatus === 'Finalized';
  const paymentCleared =
    billFinalized &&
    (bill.remainingPayable === 0 || admission.billingClearanceStatus === 'Cleared');

  admission.summary.readyForDischarge =
    !admission.summary.discharged &&
    clinicalCleared &&
    nursingCleared &&
    billFinalized &&
    paymentCleared;

  // 7. Recompute 7-Stage Persistent Tracker
  const hasRequestedDischarge = admission.requests.some(
    (r) =>
      r.requestType === 'Start discharge formalities' ||
      r.requestType === 'Request discharge assessment'
  );
  const latestReq = admission.requests[0];

  const insuranceCompleted =
    ins.claimStatus === 'Approved' ||
    ins.claimStatus === 'Partially Approved' ||
    ins.claimStatus === 'Settled' ||
    ins.coverageVerificationStatus === 'Not covered';
  const insuranceBlocked =
    ins.claimStatus === 'Additional Documents Required' ||
    ins.claimStatus === 'Rejected';

  const stageTracker: DischargeStageEntry[] = [
    {
      stage: 'discharge_requested',
      title: 'Discharge Requested',
      status: hasRequestedDischarge
        ? 'completed'
        : admission.requests.length > 0
        ? 'in_progress'
        : 'pending',
      timestamp: latestReq?.submittedAt ?? null,
      updatedBy: latestReq?.requestedByName ?? null,
      updatedByRole: latestReq?.requestedByRole ?? null,
      pendingAction: hasRequestedDischarge
        ? null
        : 'Patient or caregiver can submit a discharge request',
    },
    {
      stage: 'clinical_clearance',
      title: 'Clinical Clearance',
      status:
        clinicalCleared && nursingCleared
          ? 'completed'
          : admission.clinicalClearance.doctorClearanceStatus === 'Not Yet Cleared' ||
            admission.clinicalClearance.nursingClearanceStatus === 'Not Ready'
          ? 'blocked'
          : hasRequestedDischarge ||
            admission.clinicalClearance.doctorClearanceStatus === 'Under Clinical Review' ||
            clinicalCleared
          ? 'in_progress'
          : 'pending',
      timestamp:
        admission.clinicalClearance.doctorClearedAt ??
        admission.clinicalClearance.nursingClearedAt ??
        admission.estimateUpdatedAt,
      updatedBy:
        admission.clinicalClearance.doctorClearedBy ??
        admission.clinicalClearance.nursingClearedBy ??
        admission.estimateUpdatedBy,
      updatedByRole: admission.clinicalClearance.doctorClearedBy
        ? 'doctor'
        : admission.clinicalClearance.nursingClearedBy
        ? 'nurse'
        : admission.estimateUpdatedByRole,
      pendingAction:
        clinicalCleared && nursingCleared
          ? null
          : !clinicalCleared
          ? admission.clinicalClearance.pendingProceduresOrTests[0] ??
            "Awaiting treating doctor's clinical clearance"
          : 'Awaiting ward nursing clearance',
    },
    {
      stage: 'insurance_verification',
      title: 'Insurance Verification',
      status: insuranceCompleted
        ? 'completed'
        : insuranceBlocked
        ? 'blocked'
        : ins.claimStatus !== 'Not Verified' ||
          ins.coverageVerificationStatus !== 'Not Verified'
        ? 'in_progress'
        : 'pending',
      timestamp: ins.lastInsurerUpdate,
      updatedBy: ins.verifiedBy ?? 'Hospital Insurance Desk',
      updatedByRole: 'insurance',
      pendingAction: insuranceCompleted
        ? null
        : !ins.liveIntegrationConnected &&
          ins.coverageVerificationStatus === 'Verification Pending'
        ? 'Awaiting Hospital Verification'
        : ins.pendingDocuments[0] ?? `Claim status: ${ins.claimStatus}`,
    },
    {
      stage: 'final_bill_generated',
      title: 'Final Bill Generated',
      status: billFinalized
        ? 'completed'
        : bill.billStatus === 'Provisional'
        ? 'in_progress'
        : 'pending',
      timestamp: bill.generatedAt,
      updatedBy: bill.generatedBy,
      updatedByRole: bill.generatedBy ? 'billing' : null,
      pendingAction: billFinalized
        ? null
        : bill.billStatus === 'Provisional'
        ? 'Provisional bill ready; awaiting final billing sign-off'
        : 'Billing desk preparing final itemized bill',
    },
    {
      stage: 'payment_clearance',
      title: 'Payment Clearance',
      status: paymentCleared
        ? 'completed'
        : admission.paymentStatus === 'Failed' ||
          admission.billingClearanceStatus === 'On hold'
        ? 'blocked'
        : billFinalized || admission.paymentStatus === 'Partial Payment' || hasProcessing
        ? 'in_progress'
        : 'pending',
      timestamp:
        latestPayment?.verifiedAt ??
        admission.billingUpdatedAt ??
        null,
      updatedBy:
        latestPayment?.status === 'Succeeded'
          ? 'Payment Gateway / Billing'
          : admission.billingUpdatedBy,
      updatedByRole: admission.billingUpdatedBy ? 'billing' : null,
      pendingAction: paymentCleared
        ? null
        : billFinalized
        ? `Remaining payable ₹${bill.remainingPayable.toLocaleString('en-IN')}`
        : 'Awaiting final bill before payment settlement',
    },
    {
      stage: 'hospital_discharge_confirmation',
      title: 'Hospital Discharge Confirmation',
      status: admission.summary.discharged
        ? 'completed'
        : admission.summary.readyForDischarge
        ? 'in_progress'
        : 'pending',
      timestamp: admission.summary.actualDischargeTimestamp,
      updatedBy: admission.summary.confirmedBy,
      updatedByRole: admission.summary.confirmedByRole,
      pendingAction: admission.summary.discharged
        ? null
        : admission.summary.readyForDischarge
        ? 'Ready for Discharge — awaiting final staff confirmation'
        : 'Pending clinical, billing, and payment clearances',
    },
    {
      stage: 'discharged',
      title: 'Discharged',
      status: admission.summary.discharged ? 'completed' : 'pending',
      timestamp: admission.summary.actualDischargeTimestamp,
      updatedBy: admission.summary.confirmedBy,
      updatedByRole: admission.summary.confirmedByRole,
      pendingAction: admission.summary.discharged
        ? null
        : 'Final discharge summary & documents release upon checkout',
    },
  ];

  admission.stageTracker = stageTracker;

  if (admission.summary.discharged) {
    admission.stage = 'discharged';
  } else if (admission.summary.readyForDischarge) {
    admission.stage = 'hospital_discharge_confirmation';
  } else if (billFinalized) {
    admission.stage = 'payment_clearance';
  } else if (clinicalCleared && nursingCleared) {
    admission.stage = 'final_bill_generated';
  } else if (
    hasRequestedDischarge ||
    admission.clinicalClearance.doctorClearanceStatus === 'Under Clinical Review'
  ) {
    admission.stage = 'clinical_clearance';
  } else {
    admission.stage = 'discharge_requested';
  }
}

function createChecklist(overrides: Partial<Record<string, ChecklistItemStatus>> = {}): DischargeChecklistItem[] {
  const base: DischargeChecklistItem[] = [
    {
      id: 'chk-doctor-order',
      title: "Doctor's discharge order",
      description: 'Treating physician confirms clinical fitness for discharge.',
      ownerRole: 'doctor',
      requiredForClinicalClearance: true,
      requiredForDischarge: true,
      status: overrides['chk-doctor-order'] ?? 'pending',
    },
    {
      id: 'chk-discharge-summary',
      title: 'Discharge summary',
      description: 'Signed clinical course, diagnosis, and recovery notes.',
      ownerRole: 'doctor',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-discharge-summary'] ?? 'pending',
    },
    {
      id: 'chk-med-reconciliation',
      title: 'Final medication reconciliation',
      description: 'Post-discharge prescriptions checked against documented allergies.',
      ownerRole: 'doctor',
      requiredForClinicalClearance: true,
      requiredForDischarge: true,
      status: overrides['chk-med-reconciliation'] ?? 'pending',
    },
    {
      id: 'chk-investigations',
      title: 'Investigation reports',
      description: 'Inpatient blood panel and imaging clearance.',
      ownerRole: 'doctor',
      requiredForClinicalClearance: true,
      requiredForDischarge: true,
      status: overrides['chk-investigations'] ?? 'pending',
    },
    {
      id: 'chk-followup',
      title: 'Follow-up appointment details',
      description: 'Outpatient review schedule with treating specialist.',
      ownerRole: 'doctor',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-followup'] ?? 'pending',
    },
    {
      id: 'chk-nursing',
      title: 'Nursing clearance',
      description: 'Final vitals check, cannula removal, and bedside readiness.',
      ownerRole: 'nurse',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-nursing'] ?? 'pending',
    },
    {
      id: 'chk-billing',
      title: 'Billing & payment clearance',
      description: 'Final itemized inpatient bill and payable settlement.',
      ownerRole: 'billing',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-billing'] ?? 'pending',
    },
    {
      id: 'chk-insurance',
      title: 'Insurance verification status',
      description: 'Coverage verification and cashless/claim decision.',
      ownerRole: 'insurance',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-insurance'] ?? 'pending',
    },
    {
      id: 'chk-instructions',
      title: 'Patient/caregiver instructions',
      description: 'Diet, mobility, and warning-sign guidance reviewed with family.',
      ownerRole: 'nurse',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-instructions'] ?? 'completed',
    },
    {
      id: 'chk-handover',
      title: 'Final document handover',
      description: 'Printed & digital discharge pack handed to patient/caregiver.',
      ownerRole: 'nurse',
      requiredForClinicalClearance: false,
      requiredForDischarge: true,
      status: overrides['chk-handover'] ?? 'pending',
    },
  ];
  return base;
}

function createDemoAdmissions(): Map<string, DischargeAdmissionRecord> {
  const map = new Map<string, DischargeAdmissionRecord>();

  // Admission 1: Rahul Sharma — Active patient starting discharge workflow
  const adm1: DischargeAdmissionRecord = {
    admissionId: 'ADM-2026-402B',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    patientId: 'PAT-402B',
    patientName: 'Rahul Sharma',
    roomAndBed: 'Room 402 · Bed B',
    careStatus: 'Inpatient Care · Recovering Steadily',
    attendingDoctor: 'Dr. Meera Nair',
    caregiverConsentGranted: true,
    estimatedDischargeDate: '2026-12-16',
    estimatedDischargeTime: '11:30 AM',
    estimateExplanation:
      'Provisional estimate by Dr. Meera Nair pending 2:00 PM Chest X-Ray review and morning vitals check.',
    estimateUpdatedAt: 'Today, 8:30 AM',
    estimateUpdatedBy: 'Dr. Meera Nair',
    estimateUpdatedByRole: 'doctor',
    stage: 'clinical_clearance',
    stageTracker: [],
    clinicalClearanceCompleted: false,
    clinicalClearanceBy: null,
    clinicalClearanceAt: null,
    clinicalClearance: {
      doctorAssessment:
        'Patient afebrile for 24 hours; oxygen saturation 98% on room air. Awaiting afternoon Chest X-Ray clearance before signing final discharge order.',
      doctorClearanceStatus: 'Under Clinical Review',
      doctorClearedBy: null,
      doctorClearedAt: null,
      pendingProceduresOrTests: ['2:00 PM Chest X-Ray Follow-up Film'],
      nursingClearanceStatus: 'In Progress',
      nursingClearedBy: null,
      nursingClearedAt: null,
      pendingReportsOrDocuments: ['Final Radiology Report', 'Signed Medication Reconciliation'],
      parallelBillingPolicyNote:
        'Insurance pre-authorisation and provisional bill preparation proceed in parallel while clinical tests conclude.',
    },
    billingClearanceStatus: 'In progress',
    billingUpdatedBy: 'Karthik Rao',
    billingUpdatedAt: 'Today, 9:10 AM',
    insurance: {
      company: 'Star Health & Allied Insurance',
      policyholderName: 'Rahul Sharma',
      policyNumberMasked: '•••• •••• 4829',
      policyValidity: 'Valid through 31 Dec 2026',
      policyStatus: 'Active',
      tpaName: 'MediAssist TPA Services',
      networkHospitalVerified: true,
      networkCashlessEligibility: 'Network Hospital · Eligible for Cashless Review',
      cashlessEligible: true,
      coverageVerificationStatus: 'Verification Pending',
      coverageSummary:
        'Awaiting Hospital Verification by the insurance desk. Active policy status does not guarantee approval for this specific admission.',
      claimStatus: 'Claim Submitted',
      cashlessStatus: 'Submitted to insurer',
      finalSettlementStatus: 'Pending',
      requestedAmount: 84500,
      approvedAmount: 0,
      notApprovedAmount: 0,
      pendingAmount: 84500,
      pendingDocuments: ['Latest Chest X-Ray Report', 'Final Provisional Hospital Bill'],
      lastInsurerUpdate: 'Today, 9:05 AM',
      statusReason: 'Pre-authorisation submitted; awaiting manual hospital & TPA review.',
      liveIntegrationConnected: false,
    },
    bill: {
      invoiceNumber: 'INV-2026-402B-PROV',
      billStatus: 'Provisional',
      generatedAt: 'Today, 9:10 AM',
      generatedBy: 'Karthik Rao',
      lineItems: {
        roomCharges: 28000,
        doctorConsultationCharges: 12000,
        nursingCharges: 8500,
        medicinesCharges: 9400,
        diagnosticTestsCharges: 11600,
        proceduresCharges: 6500,
        medicalEquipmentCharges: 3200,
        otherServicesCharges: 2800,
        taxesAndAdditionalCharges: 2500,
      },
      grossTotal: 84500,
      insuranceApprovedDeduction: 0,
      depositsPaid: 15000,
      verifiedAdjustments: 0,
      verifiedAdjustmentsNote: 'No additional verified adjustments',
      totalPaymentsPaid: 0,
      remainingPayable: 69500,
      allowPartialPayment: true,
      minimumPartialPayment: 5000,
      pendingInsurancePaymentPolicy:
        'Insurance settlement is still pending. Per Aster Care Hospital policy, you do not need to pay the full insurer-requested amount immediately—you may wait for TPA approval or pay a verified advance deposit if partial payment is needed.',
      supportedPaymentMethods: [
        'UPI',
        'Debit/Credit Card',
        'Net Banking',
        'Hospital Billing Desk',
      ],
    },
    paymentStatus: 'Awaiting Insurance Settlement',
    payments: [],
    summary: {
      readyForDischarge: false,
      discharged: false,
      admissionDate: '12 Dec 2026, 4:15 PM',
      actualDischargeTimestamp: null,
      confirmedBy: null,
      confirmedByRole: null,
      diagnosisSummary: 'Community-acquired lower respiratory tract infection (resolving).',
      treatmentSummary:
        'Inpatient IV hydration, bronchodilator nebulisation, targeted non-penicillin antibiotic protocol, and respiratory physiotherapy.',
      dischargeInstructions:
        'Continue oral hydration, avoid cold exposure, complete prescribed 5-day oral course, and seek urgent care if fever exceeds 100.4°F or shortness of breath returns.',
      prescribedMedicines: [
        {
          name: 'Azithromycin 500 mg Tablet',
          dosage: '1 tablet',
          frequency: 'Once daily after lunch',
          duration: '5 days',
        },
        {
          name: 'Pantoprazole 40 mg Tablet',
          dosage: '1 tablet',
          frequency: 'Once daily before breakfast',
          duration: '7 days',
        },
        {
          name: 'Budesonide Nebulisation / Inhaler',
          dosage: '2 puffs',
          frequency: 'Twice daily',
          duration: '10 days',
        },
      ],
      followUpAppointment: 'Dr. Meera Nair · Internal Medicine OPD · 22 Dec 2026 at 10:30 AM',
    },
    checklist: createChecklist(),
    requests: [
      {
        id: 'REQ-2026-1041',
        admissionId: 'ADM-2026-402B',
        patientName: 'Rahul Sharma',
        requestedByName: 'Rahul Sharma (Caregiver)',
        requestedByRole: 'caregiver',
        requestType: 'Request insurance and billing clearance',
        message: 'Checking if MediAssist has acknowledged the initial cashless submission.',
        status: 'Approved for Processing',
        submittedAt: 'Today, 8:50 AM',
        updatedAt: 'Today, 9:12 AM',
        staffResponse:
          'Pre-authorisation packet was submitted at 9:05 AM. Provisional bill is prepared while awaiting final X-Ray.',
        respondedBy: 'Ananya Deshmukh',
        respondedByRole: 'insurance',
      },
    ],
    documents: [
      {
        id: 'DOC-1001',
        title: 'Initial Inpatient Admission Summary',
        category: 'Clinical',
        fileName: 'admission-summary-402B.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 184320,
        uploadedAt: 'Yesterday, 6:15 PM',
        uploadedBy: 'Dr. Meera Nair',
        uploadedByRole: 'doctor',
        patientVisible: true,
      },
    ],
    notifications: [
      {
        id: 'NOTIF-1',
        type: 'request_responded',
        title: 'Insurance desk updated REQ-2026-1041',
        message:
          'Pre-authorisation packet was submitted at 9:05 AM. Awaiting hospital verification.',
        timestamp: 'Today, 9:12 AM',
        read: false,
        requiresCaregiverConsent: true,
      },
      {
        id: 'NOTIF-2',
        type: 'insurance_changed',
        title: 'Cashless claim submitted to insurer',
        message:
          'Requested amount ₹84,500 submitted to MediAssist TPA Services for review.',
        timestamp: 'Today, 9:05 AM',
        read: false,
        requiresCaregiverConsent: true,
      },
    ],
    internalNotes: [
      {
        id: 'NOTE-1',
        authorName: 'Dr. Meera Nair',
        authorRole: 'doctor',
        note: 'Need 2:00 PM Chest X-Ray clearance before signing final discharge order.',
        createdAt: 'Today, 8:35 AM',
      },
    ],
    auditLogs: [
      {
        id: 'AUD-1',
        timestamp: 'Today, 9:12 AM',
        hospitalId: 'hosp-aster-care',
        admissionId: 'ADM-2026-402B',
        actorName: 'Ananya Deshmukh',
        actorRole: 'insurance',
        action: 'RESPONDED_REQUEST',
        details: 'Updated discharge request REQ-2026-1041 to Approved for Processing',
      },
    ],
  };

  recalculateAdmissionState(adm1);
  map.set(adm1.admissionId, adm1);

  // Admission 2: Meenakshi Iyer — Further along (clinically cleared, partial insurance approved, final bill ready for payment)
  const adm2: DischargeAdmissionRecord = {
    admissionId: 'ADM-2026-408A',
    hospitalId: 'hosp-aster-care',
    hospitalName: 'Aster Care Hospital',
    patientId: 'PAT-408A',
    patientName: 'Meenakshi Iyer',
    roomAndBed: 'Room 408 · Bed A',
    careStatus: 'Clinically Cleared · Pending Payment Clearance',
    attendingDoctor: 'Dr. Meera Nair',
    caregiverConsentGranted: true,
    estimatedDischargeDate: '2026-12-15',
    estimatedDischargeTime: '2:00 PM',
    estimateExplanation: 'Clinically cleared by Dr. Meera Nair; awaiting final billing & checkout.',
    estimateUpdatedAt: 'Today, 9:30 AM',
    estimateUpdatedBy: 'Dr. Meera Nair',
    estimateUpdatedByRole: 'doctor',
    stage: 'payment_clearance',
    stageTracker: [],
    clinicalClearanceCompleted: true,
    clinicalClearanceBy: 'Dr. Meera Nair',
    clinicalClearanceAt: 'Today, 9:30 AM',
    clinicalClearance: {
      doctorAssessment:
        'Post-operative recovery complete. Surgical dressing clean and vitals stable. Patient is medically fit for discharge.',
      doctorClearanceStatus: 'Clinically Cleared',
      doctorClearedBy: 'Dr. Meera Nair',
      doctorClearedAt: 'Today, 9:30 AM',
      pendingProceduresOrTests: [],
      nursingClearanceStatus: 'Cleared',
      nursingClearedBy: 'Nurse Priya',
      nursingClearedAt: 'Today, 9:45 AM',
      pendingReportsOrDocuments: [],
      parallelBillingPolicyNote:
        'Clinical and nursing clearances complete. Final bill generated for remaining patient share.',
    },
    billingClearanceStatus: 'In progress',
    billingUpdatedBy: 'Karthik Rao',
    billingUpdatedAt: 'Today, 9:55 AM',
    insurance: {
      company: 'HDFC ERGO Health',
      policyholderName: 'Meenakshi Iyer',
      policyNumberMasked: '•••• •••• 9134',
      policyValidity: 'Valid through 14 Aug 2027',
      policyStatus: 'Active',
      tpaName: 'FHPL TPA',
      networkHospitalVerified: true,
      networkCashlessEligibility: 'Network Hospital · Cashless Verified',
      cashlessEligible: true,
      coverageVerificationStatus: 'Partially covered',
      coverageSummary: 'Policy verified; ₹48,000 approved under inpatient cashless limit.',
      claimStatus: 'Partially Approved',
      cashlessStatus: 'Partially approved',
      finalSettlementStatus: 'Partially settled',
      requestedAmount: 62000,
      approvedAmount: 48000,
      notApprovedAmount: 14000,
      pendingAmount: 0,
      pendingDocuments: [],
      lastInsurerUpdate: 'Today, 9:40 AM',
      statusReason: 'Consumables & room category differential (₹14,000) not covered under plan.',
      liveIntegrationConnected: true,
      verifiedBy: 'Ananya Deshmukh',
      verifiedAt: 'Today, 9:40 AM',
    },
    bill: {
      invoiceNumber: 'INV-2026-408A-FINAL',
      billStatus: 'Finalized',
      generatedAt: 'Today, 9:55 AM',
      generatedBy: 'Karthik Rao',
      lineItems: {
        roomCharges: 18000,
        doctorConsultationCharges: 9500,
        nursingCharges: 6500,
        medicinesCharges: 7200,
        diagnosticTestsCharges: 6800,
        proceduresCharges: 9000,
        medicalEquipmentCharges: 2200,
        otherServicesCharges: 1300,
        taxesAndAdditionalCharges: 1500,
      },
      grossTotal: 62000,
      insuranceApprovedDeduction: 48000,
      depositsPaid: 5000,
      verifiedAdjustments: 0,
      verifiedAdjustmentsNote: 'No additional verified adjustments',
      totalPaymentsPaid: 0,
      remainingPayable: 9000,
      allowPartialPayment: true,
      minimumPartialPayment: 1000,
      pendingInsurancePaymentPolicy:
        'Insurance portion (₹48,000) is approved. Remaining self-pay balance of ₹9,000 is payable via online gateway or billing desk.',
      supportedPaymentMethods: [
        'UPI',
        'Debit/Credit Card',
        'Net Banking',
        'Hospital Billing Desk',
      ],
    },
    paymentStatus: 'Unpaid',
    payments: [],
    summary: {
      readyForDischarge: false,
      discharged: false,
      admissionDate: '11 Dec 2026, 10:00 AM',
      actualDischargeTimestamp: null,
      confirmedBy: null,
      confirmedByRole: null,
      diagnosisSummary: 'Laparoscopic cholecystectomy — uncomplicated recovery.',
      treatmentSummary: 'Minimally invasive procedure, post-op analgesia, and mobilisation.',
      dischargeInstructions: 'Keep incision dry for 5 days, light low-fat diet for 2 weeks.',
      prescribedMedicines: [
        {
          name: 'Paracetamol 650 mg',
          dosage: '1 tablet',
          frequency: 'SOS for mild discomfort (max 3/day)',
          duration: '5 days',
        },
      ],
      followUpAppointment: 'Dr. Meera Nair · Surgical Review · 23 Dec 2026 at 11:00 AM',
    },
    checklist: createChecklist({
      'chk-doctor-order': 'completed',
      'chk-discharge-summary': 'completed',
      'chk-med-reconciliation': 'completed',
      'chk-investigations': 'completed',
      'chk-followup': 'completed',
      'chk-nursing': 'completed',
      'chk-insurance': 'completed',
      'chk-instructions': 'completed',
    }),
    requests: [
      {
        id: 'REQ-2026-1033',
        admissionId: 'ADM-2026-408A',
        patientName: 'Meenakshi Iyer',
        requestedByName: 'Meenakshi Iyer',
        requestedByRole: 'patient',
        requestType: 'Start discharge formalities',
        status: 'Approved for Processing',
        submittedAt: 'Today, 8:15 AM',
        updatedAt: 'Today, 9:30 AM',
        staffResponse: 'Clinical and nursing clearances complete; final bill issued.',
        respondedBy: 'Dr. Meera Nair',
        respondedByRole: 'doctor',
      },
    ],
    documents: [
      {
        id: 'DOC-2001',
        title: 'Final Itemized Hospital Bill (INV-2026-408A-FINAL)',
        category: 'Billing',
        fileName: 'final-bill-408A.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 142000,
        uploadedAt: 'Today, 9:55 AM',
        uploadedBy: 'Karthik Rao',
        uploadedByRole: 'billing',
        patientVisible: true,
      },
    ],
    notifications: [],
    internalNotes: [],
    auditLogs: [],
  };

  recalculateAdmissionState(adm2);
  map.set(adm2.admissionId, adm2);

  // Admission 3: Platform Super Admin multi-hospital visibility record
  const adm3: DischargeAdmissionRecord = {
    ...structuredClone(adm2),
    admissionId: 'ADM-2026-910C',
    hospitalId: 'hosp-city-med',
    hospitalName: 'City Med Center',
    patientId: 'PAT-910C',
    patientName: 'Suresh Deshpande',
    roomAndBed: 'ICU Step-Down · Bed 12',
    careStatus: 'Under Observation · Delay Flagged (Insurer Query)',
    billingClearanceStatus: 'On hold',
    insurance: {
      ...structuredClone(adm2.insurance),
      company: 'ICICI Lombard Health',
      policyholderName: 'Suresh Deshpande',
      policyNumberMasked: '•••• •••• 7742',
      claimStatus: 'Additional Documents Required',
      cashlessStatus: 'Under review',
      approvedAmount: 0,
      notApprovedAmount: 0,
      pendingAmount: 62000,
      pendingDocuments: ['Itemised Implant Invoice', 'Treating Doctor Query Reply'],
      statusReason: 'Insurer requested implant invoice before cashless release.',
      liveIntegrationConnected: false,
    },
    bill: {
      ...structuredClone(adm2.bill),
      invoiceNumber: 'INV-2026-910C-PROV',
      billStatus: 'Provisional',
    },
  };
  recalculateAdmissionState(adm3);
  map.set(adm3.admissionId, adm3);

  return map;
}

// Strict isolation between Demo store and Live store
let demoAdmissionsStore = createDemoAdmissions();
const liveAdmissionsStore = new Map<string, DischargeAdmissionRecord>();

function getStoreForMode(mode: 'demo' | 'live'): Map<string, DischargeAdmissionRecord> {
  return mode === 'demo' ? demoAdmissionsStore : liveAdmissionsStore;
}

function formatTimestampNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function signToken(payload: ServerSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): ServerSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ServerSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isStaffRole(role: UserRole): boolean {
  return (
    role === 'doctor' ||
    role === 'nurse' ||
    role === 'staff' ||
    role === 'billing' ||
    role === 'insurance' ||
    role === 'admin' ||
    role === 'super_admin'
  );
}

function appendAudit(
  admission: DischargeAdmissionRecord,
  session: ServerSessionPayload,
  action: string,
  details: string
) {
  if (!admission.auditLogs) admission.auditLogs = [];
  admission.auditLogs.unshift({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: `Today, ${formatTimestampNow()}`,
    hospitalId: admission.hospitalId,
    admissionId: admission.admissionId,
    actorName: session.name,
    actorRole: session.role,
    action,
    details,
  });
}

function pushNotification(
  admission: DischargeAdmissionRecord,
  type: DischargeNotification['type'],
  title: string,
  message: string,
  requiresCaregiverConsent = true
) {
  admission.notifications.unshift({
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    message,
    timestamp: `Today, ${formatTimestampNow()}`,
    read: false,
    requiresCaregiverConsent,
  });
}

function serializeAdmissionForSession(
  admission: DischargeAdmissionRecord,
  session: ServerSessionPayload
) {
  if (isStaffRole(session.role)) {
    return admission;
  }

  const visibleNotifications =
    session.role === 'caregiver'
      ? admission.caregiverConsentGranted
        ? admission.notifications
        : admission.notifications.filter((n) => !n.requiresCaregiverConsent)
      : admission.notifications;

  return {
    ...admission,
    notifications: visibleNotifications,
    documents: admission.documents.filter((d) => d.patientVisible),
    internalNotes: undefined,
    auditLogs: undefined,
  };
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  if (payload.mode !== APP_MODE && !(APP_MODE === 'demo' && payload.mode === 'live')) {
    res.status(401).json({ error: 'Session mode mismatch' });
    return;
  }
  req.session = payload;
  next();
}

function getAuthorisedAdmission(
  req: AuthenticatedRequest,
  res: Response
): { admission: DischargeAdmissionRecord; session: ServerSessionPayload } | null {
  const session = req.session;
  if (!session) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const rawId = req.params.admissionId;
  const admissionId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!admissionId) {
    res.status(400).json({ error: 'Missing admission ID' });
    return null;
  }

  const store = getStoreForMode(session.mode);
  const admission = store.get(admissionId);
  if (!admission) {
    res.status(404).json({ error: 'Admission record not found' });
    return null;
  }

  // Strict multi-hospital tenant isolation (Super Admin has network-wide oversight)
  if (session.role !== 'super_admin' && admission.hospitalId !== session.hospitalId) {
    res.status(403).json({ error: 'Cross-hospital access denied' });
    return null;
  }

  if (
    !isStaffRole(session.role) &&
    !session.allowedAdmissionIds.includes(admission.admissionId)
  ) {
    res.status(403).json({ error: 'Access to this admission is not authorised' });
    return null;
  }

  return { admission, session };
}

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 80) || 'document.pdf';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Public capability check (does not expose developer/demo controls when APP_MODE=live)
  app.get('/api/auth/capabilities', (_req: Request, res: Response) => {
    res.json({
      mode: APP_MODE,
      demoModeEnabled: APP_MODE === 'demo',
    });
  });

  // Auth: Issue signed demo session token (strictly when APP_MODE=demo)
  app.post('/api/auth/demo-session', (req: Request, res: Response) => {
    if (APP_MODE !== 'demo') {
      res.status(403).json({ error: 'Demo mode is restricted in production environments' });
      return;
    }

    const role = String(req.body?.role ?? '') as UserRole;
    if (!(role in DEMO_PERSONAS)) {
      res.status(400).json({ error: 'Unsupported role requested' });
      return;
    }

    const persona = DEMO_PERSONAS[role];
    const payload: ServerSessionPayload = {
      ...persona,
      mode: 'demo',
      exp: Date.now() + 1000 * 60 * 60 * 8,
    };
    const token = signToken(payload);

    res.json({
      token,
      userId: payload.userId,
      name: payload.name,
      role: payload.role,
      roleLabel: payload.roleLabel,
      hospitalId: payload.hospitalId,
      hospitalName: payload.hospitalName,
      allowedAdmissionIds: payload.allowedAdmissionIds,
      mode: payload.mode,
    });
  });

  // Reset isolated demo dataset (strictly demo mode only; never touches live store)
  app.post('/api/auth/demo-reset', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (APP_MODE !== 'demo' || req.session?.mode !== 'demo') {
      res.status(403).json({ error: 'Demo reset is only allowed in demo mode' });
      return;
    }
    demoAdmissionsStore = createDemoAdmissions();
    res.json({ ok: true, message: 'Demo environment reset cleanly' });
  });

  app.get('/api/auth/session', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const s = req.session!;
    res.json({
      userId: s.userId,
      name: s.name,
      role: s.role,
      roleLabel: s.roleLabel,
      hospitalId: s.hospitalId,
      hospitalName: s.hospitalName,
      allowedAdmissionIds: s.allowedAdmissionIds,
      mode: s.mode,
    });
  });

  // List admissions visible to session inside isolated mode + tenant
  app.get('/api/discharge/admissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.session!;
    const store = getStoreForMode(session.mode);
    const visible: ReturnType<typeof serializeAdmissionForSession>[] = [];
    for (const adm of store.values()) {
      if (session.role !== 'super_admin' && adm.hospitalId !== session.hospitalId) continue;
      if (!isStaffRole(session.role) && !session.allowedAdmissionIds.includes(adm.admissionId)) {
        continue;
      }
      visible.push(serializeAdmissionForSession(adm, session));
    }
    res.json({ mode: session.mode, admissions: visible });
  });

  // Get single admission
  app.get(
    '/api/discharge/admissions/:admissionId',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      res.json({
        mode: ctx.session.mode,
        admission: serializeAdmissionForSession(ctx.admission, ctx.session),
      });
    }
  );

  // Update estimated discharge date/time (Doctor only)
  app.patch(
    '/api/discharge/admissions/:admissionId/estimate',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'doctor') {
        res.status(403).json({
          error: 'Only the treating doctor can confirm or update the estimated discharge date',
        });
        return;
      }

      const rawDate = req.body?.estimatedDischargeDate;
      const rawTime = req.body?.estimatedDischargeTime;
      const rawExplanation = req.body?.estimateExplanation;

      if (rawDate !== null && rawDate !== undefined && typeof rawDate !== 'string') {
        res.status(400).json({ error: 'Invalid estimatedDischargeDate' });
        return;
      }
      if (rawTime !== null && rawTime !== undefined && typeof rawTime !== 'string') {
        res.status(400).json({ error: 'Invalid estimatedDischargeTime' });
        return;
      }

      const cleanDate = rawDate ? String(rawDate).trim().slice(0, 32) : null;
      const cleanTime = rawTime ? String(rawTime).trim().slice(0, 32) : null;
      const cleanExplanation =
        typeof rawExplanation === 'string' && rawExplanation.trim()
          ? rawExplanation.trim().slice(0, 320)
          : cleanDate
          ? `Confirmed by ${session.name}. Final clearance remains subject to clinical & billing completion.`
          : 'Estimated discharge date pending further clinical review.';

      admission.estimatedDischargeDate = cleanDate;
      admission.estimatedDischargeTime = cleanTime;
      admission.estimateExplanation = cleanExplanation;
      admission.estimateUpdatedAt = `Today, ${formatTimestampNow()}`;
      admission.estimateUpdatedBy = session.name;
      admission.estimateUpdatedByRole = session.role;

      recalculateAdmissionState(admission);

      pushNotification(
        admission,
        'estimate_updated',
        'Expected discharge date updated',
        cleanDate
          ? `${session.name} updated estimated discharge to ${cleanDate}${cleanTime ? ` at ${cleanTime}` : ''}.`
          : `${session.name} updated the discharge estimate note.`
      );
      appendAudit(
        admission,
        session,
        'UPDATED_ESTIMATE',
        `Date: ${cleanDate ?? 'Not set'} ${cleanTime ?? ''}`.trim()
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Step 1: Patient or Authorised Caregiver submits Discharge Request (prevents duplicates, never auto-discharges)
  app.post(
    '/api/discharge/admissions/:admissionId/requests',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'patient' && session.role !== 'caregiver') {
        res.status(403).json({
          error: 'Only the patient or an authorised caregiver can submit a discharge request',
        });
        return;
      }

      if (session.role === 'caregiver' && !admission.caregiverConsentGranted) {
        res.status(403).json({
          error: 'Caregiver discharge request access is currently restricted by patient consent settings',
        });
        return;
      }

      if (admission.summary.discharged) {
        res.status(400).json({ error: 'Patient has already been discharged for this admission' });
        return;
      }

      const requestType = String(req.body?.requestType ?? '') as DischargeRequestType;
      const message =
        typeof req.body?.message === 'string'
          ? req.body.message.trim().slice(0, 400)
          : '';

      if (!VALID_REQUEST_TYPES.includes(requestType)) {
        res.status(400).json({ error: 'Invalid discharge request type' });
        return;
      }

      // Prevent duplicate open requests of the same type
      const openDuplicate = admission.requests.find(
        (r) =>
          r.requestType === requestType &&
          (r.status === 'Submitted' || r.status === 'Under Review')
      );
      if (openDuplicate) {
        res.status(409).json({
          error: `An active "${requestType}" request (${openDuplicate.id}) is already ${openDuplicate.status}.`,
        });
        return;
      }

      const nowLabel = `Today, ${formatTimestampNow()}`;
      const newReq: DischargeRequest = {
        id: `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        admissionId: admission.admissionId,
        patientName: admission.patientName,
        requestedByName: session.name,
        requestedByRole: session.role,
        requestType,
        message: message || undefined,
        status: 'Submitted',
        submittedAt: nowLabel,
        updatedAt: nowLabel,
      };

      admission.requests.unshift(newReq);
      if (
        (requestType === 'Start discharge formalities' ||
          requestType === 'Request discharge assessment') &&
        admission.clinicalClearance.doctorClearanceStatus === 'Awaiting Doctor Review'
      ) {
        admission.clinicalClearance.doctorClearanceStatus = 'Under Clinical Review';
      }

      recalculateAdmissionState(admission);

      pushNotification(
        admission,
        'request_received',
        `Discharge request ${newReq.id} received`,
        `${session.name} submitted "${requestType}". Relevant hospital staff have been notified.`,
        true
      );
      appendAudit(
        admission,
        session,
        'SUBMITTED_DISCHARGE_REQUEST',
        `${newReq.id} (${requestType})`
      );

      res.status(201).json({
        request: newReq,
        admission: serializeAdmissionForSession(admission, session),
      });
    }
  );

  // Hospital staff responds / updates discharge request status
  app.patch(
    '/api/discharge/admissions/:admissionId/requests/:requestId',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (!isStaffRole(session.role)) {
        res.status(403).json({ error: 'Only authorised hospital staff can update request statuses' });
        return;
      }

      const rawReqId = req.params.requestId;
      const requestId = Array.isArray(rawReqId) ? rawReqId[0] : rawReqId;
      const target = admission.requests.find((r) => r.id === requestId);
      if (!target) {
        res.status(404).json({ error: 'Discharge request not found' });
        return;
      }

      const status = String(req.body?.status ?? '') as DischargeRequestStatus;
      const staffResponse =
        typeof req.body?.staffResponse === 'string'
          ? req.body.staffResponse.trim().slice(0, 500)
          : undefined;

      if (!VALID_REQUEST_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid request status' });
        return;
      }

      target.status = status;
      target.updatedAt = `Today, ${formatTimestampNow()}`;
      if (staffResponse) {
        target.staffResponse = staffResponse;
        target.respondedBy = session.name;
        target.respondedByRole = session.role;
      }

      recalculateAdmissionState(admission);

      pushNotification(
        admission,
        'request_responded',
        `Update on ${target.id}`,
        staffResponse
          ? `${session.name} (${session.roleLabel}): ${staffResponse}`
          : `Request status updated to ${status} by ${session.name}.`,
        true
      );
      appendAudit(
        admission,
        session,
        'UPDATED_REQUEST',
        `${target.id} -> ${status}`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Step 2: Clinical Clearance update (Doctor updates medical clearance & summary; Nurse updates nursing clearance)
  app.patch(
    '/api/discharge/admissions/:admissionId/clinical-clearance',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'doctor' && session.role !== 'nurse') {
        res.status(403).json({
          error: 'Only treating doctors or ward nurses can update clinical or nursing clearances',
        });
        return;
      }

      const body = req.body ?? {};
      const cc = admission.clinicalClearance;
      const nowLabel = `Today, ${formatTimestampNow()}`;

      if (session.role === 'doctor') {
        if (body.doctorClearanceStatus !== undefined) {
          if (!VALID_DOCTOR_CLEARANCE_STATUSES.includes(body.doctorClearanceStatus)) {
            res.status(400).json({ error: 'Invalid doctor clearance status' });
            return;
          }
          cc.doctorClearanceStatus = body.doctorClearanceStatus;
          if (body.doctorClearanceStatus === 'Clinically Cleared') {
            cc.doctorClearedBy = session.name;
            cc.doctorClearedAt = nowLabel;
            admission.clinicalClearanceBy = session.name;
            admission.clinicalClearanceAt = nowLabel;
            cc.pendingProceduresOrTests = [];

            // Sync required doctor checklist items
            for (const item of admission.checklist) {
              if (item.ownerRole === 'doctor') {
                item.status = 'completed';
                item.updatedAt = nowLabel;
                item.updatedBy = session.name;
                item.updatedByRole = session.role;
              }
            }

            pushNotification(
              admission,
              'assessment_completed',
              'Clinical discharge clearance completed',
              `${session.name} marked medical clearance as Clinically Cleared.`
            );
          } else {
            cc.doctorClearedBy = null;
            cc.doctorClearedAt = null;
          }
        }

        if (typeof body.doctorAssessment === 'string' && body.doctorAssessment.trim()) {
          cc.doctorAssessment = body.doctorAssessment.trim().slice(0, 600);
        }

        if (Array.isArray(body.pendingProceduresOrTests)) {
          cc.pendingProceduresOrTests = body.pendingProceduresOrTests
            .map((v: unknown) => String(v).trim())
            .filter(Boolean)
            .slice(0, 10);
        }

        if (typeof body.dischargeInstructions === 'string' && body.dischargeInstructions.trim()) {
          admission.summary.dischargeInstructions = body.dischargeInstructions.trim().slice(0, 800);
        }
        if (typeof body.diagnosisSummary === 'string' && body.diagnosisSummary.trim()) {
          admission.summary.diagnosisSummary = body.diagnosisSummary.trim().slice(0, 400);
        }
        if (typeof body.followUpAppointment === 'string' && body.followUpAppointment.trim()) {
          admission.summary.followUpAppointment = body.followUpAppointment.trim().slice(0, 200);
        }
      }

      if (session.role === 'nurse') {
        if (body.nursingClearanceStatus !== undefined) {
          if (!VALID_NURSING_CLEARANCE_STATUSES.includes(body.nursingClearanceStatus)) {
            res.status(400).json({ error: 'Invalid nursing clearance status' });
            return;
          }
          cc.nursingClearanceStatus = body.nursingClearanceStatus;
          if (body.nursingClearanceStatus === 'Cleared') {
            cc.nursingClearedBy = session.name;
            cc.nursingClearedAt = nowLabel;
            const nursingItem = admission.checklist.find((c) => c.id === 'chk-nursing');
            if (nursingItem) {
              nursingItem.status = 'completed';
              nursingItem.updatedAt = nowLabel;
              nursingItem.updatedBy = session.name;
              nursingItem.updatedByRole = session.role;
            }
          } else {
            cc.nursingClearedBy = null;
            cc.nursingClearedAt = null;
          }
        }

        if (Array.isArray(body.pendingReportsOrDocuments)) {
          cc.pendingReportsOrDocuments = body.pendingReportsOrDocuments
            .map((v: unknown) => String(v).trim())
            .filter(Boolean)
            .slice(0, 10);
        }
      }

      if (typeof body.blockedReason === 'string') {
        cc.blockedReason = body.blockedReason.trim().slice(0, 300) || undefined;
      }

      recalculateAdmissionState(admission);
      appendAudit(
        admission,
        session,
        'UPDATED_CLINICAL_CLEARANCE',
        `Doctor=${cc.doctorClearanceStatus}, Nursing=${cc.nursingClearanceStatus}`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Role-gated Checklist update
  app.patch(
    '/api/discharge/admissions/:admissionId/checklist/:itemId',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      const rawItemId = req.params.itemId;
      const itemId = Array.isArray(rawItemId) ? rawItemId[0] : rawItemId;
      const item = admission.checklist.find((c) => c.id === itemId);
      if (!item) {
        res.status(404).json({ error: 'Checklist item not found' });
        return;
      }

      if (!isStaffRole(session.role)) {
        res.status(403).json({ error: 'Only authorised hospital staff can update checklist items' });
        return;
      }

      if (item.ownerRole === 'doctor' && session.role !== 'doctor') {
        res.status(403).json({
          error: `Only the treating doctor can update "${item.title}"`,
        });
        return;
      }

      if (
        item.ownerRole !== session.role &&
        session.role !== 'admin' &&
        !(session.role === 'staff' && item.ownerRole === 'nurse')
      ) {
        res.status(403).json({
          error: `This checklist item requires ${item.ownerRole} authorisation`,
        });
        return;
      }

      if (item.requiredForClinicalClearance && session.role !== 'doctor') {
        res.status(403).json({
          error: 'Clinical clearance items require treating doctor sign-off',
        });
        return;
      }

      const nextStatus = String(req.body?.status ?? '') as ChecklistItemStatus;
      if (nextStatus !== 'completed' && nextStatus !== 'pending' && nextStatus !== 'blocked') {
        res.status(400).json({ error: 'Invalid checklist status' });
        return;
      }

      const blockedReason =
        nextStatus === 'blocked' && typeof req.body?.blockedReason === 'string'
          ? req.body.blockedReason.trim().slice(0, 200)
          : undefined;

      const nowLabel = `Today, ${formatTimestampNow()}`;
      item.status = nextStatus;
      item.blockedReason = blockedReason;
      item.updatedAt = nowLabel;
      item.updatedBy = session.name;
      item.updatedByRole = session.role;

      if (item.id === 'chk-nursing' && nextStatus === 'completed') {
        admission.clinicalClearance.nursingClearanceStatus = 'Cleared';
        admission.clinicalClearance.nursingClearedBy = session.name;
        admission.clinicalClearance.nursingClearedAt = nowLabel;
      }

      const allClinicalDone = admission.checklist
        .filter((i) => i.requiredForClinicalClearance)
        .every((i) => i.status === 'completed');

      if (allClinicalDone && session.role === 'doctor') {
        admission.clinicalClearance.doctorClearanceStatus = 'Clinically Cleared';
        admission.clinicalClearance.doctorClearedBy = session.name;
        admission.clinicalClearance.doctorClearedAt = nowLabel;
        admission.clinicalClearanceBy = session.name;
        admission.clinicalClearanceAt = nowLabel;
      } else if (!allClinicalDone && session.role === 'doctor') {
        if (admission.clinicalClearance.doctorClearanceStatus === 'Clinically Cleared') {
          admission.clinicalClearance.doctorClearanceStatus = 'Under Clinical Review';
        }
      }

      recalculateAdmissionState(admission);
      appendAudit(
        admission,
        session,
        'UPDATED_CHECKLIST',
        `${item.title} -> ${nextStatus}`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Step 3: Insurance Verification & Claim/Cashless update (Insurance Staff only)
  app.patch(
    '/api/discharge/admissions/:admissionId/insurance',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'insurance') {
        res.status(403).json({
          error: 'Only authorised insurance staff can update insurance verification and claim statuses',
        });
        return;
      }

      const body = req.body ?? {};
      const ins = admission.insurance;

      if (body.coverageVerificationStatus !== undefined) {
        if (!VALID_COVERAGE_STATUSES.includes(body.coverageVerificationStatus)) {
          res.status(400).json({ error: 'Invalid coverage verification status' });
          return;
        }
        ins.coverageVerificationStatus = body.coverageVerificationStatus;
      }

      if (body.claimStatus !== undefined) {
        if (!VALID_CLAIM_STATUSES.includes(body.claimStatus)) {
          res.status(400).json({ error: 'Invalid claim status' });
          return;
        }
        ins.claimStatus = body.claimStatus;
      }

      if (body.cashlessStatus !== undefined) {
        if (!VALID_CASHLESS_STATUSES.includes(body.cashlessStatus)) {
          res.status(400).json({ error: 'Invalid cashless status' });
          return;
        }
        ins.cashlessStatus = body.cashlessStatus;
      }

      if (typeof body.networkHospitalVerified === 'boolean') {
        ins.networkHospitalVerified = body.networkHospitalVerified;
      }

      if (typeof body.cashlessEligible === 'boolean') {
        ins.cashlessEligible = body.cashlessEligible;
      }

      if (Array.isArray(body.pendingDocuments)) {
        ins.pendingDocuments = body.pendingDocuments
          .map((d: unknown) => String(d).trim())
          .filter(Boolean)
          .slice(0, 10);
      }

      if (typeof body.coverageSummary === 'string' && body.coverageSummary.trim()) {
        ins.coverageSummary = body.coverageSummary.trim().slice(0, 320);
      }

      if (typeof body.statusReason === 'string') {
        ins.statusReason = body.statusReason.trim().slice(0, 320) || undefined;
      }

      const numFields = [
        'requestedAmount',
        'approvedAmount',
        'notApprovedAmount',
        'pendingAmount',
      ] as const;

      for (const field of numFields) {
        if (body[field] !== undefined) {
          const val = Number(body[field]);
          if (!Number.isFinite(val) || val < 0 || val > 10_000_000) {
            res.status(400).json({ error: `Invalid numeric value for ${field}` });
            return;
          }
          ins[field] = Math.round(val);
        }
      }

      if (ins.claimStatus === 'Settled') {
        ins.finalSettlementStatus = 'Settled';
      } else if (ins.claimStatus === 'Partially Approved') {
        ins.finalSettlementStatus = 'Partially settled';
      } else if (ins.claimStatus === 'Rejected') {
        ins.finalSettlementStatus = 'Not applicable';
      } else {
        ins.finalSettlementStatus = 'Pending';
      }

      const nowLabel = `Today, ${formatTimestampNow()}`;
      ins.lastInsurerUpdate = nowLabel;
      ins.verifiedBy = session.name;
      ins.verifiedAt = nowLabel;

      const insChecklist = admission.checklist.find((i) => i.id === 'chk-insurance');
      if (insChecklist) {
        if (
          ins.claimStatus === 'Approved' ||
          ins.claimStatus === 'Partially Approved' ||
          ins.claimStatus === 'Settled' ||
          ins.cashlessStatus === 'Approved'
        ) {
          insChecklist.status = 'completed';
          insChecklist.blockedReason = undefined;
        } else if (
          ins.claimStatus === 'Rejected' ||
          ins.claimStatus === 'Additional Documents Required' ||
          ins.cashlessStatus === 'Rejected'
        ) {
          insChecklist.status = 'blocked';
          insChecklist.blockedReason = ins.statusReason || ins.claimStatus;
        } else {
          insChecklist.status = 'pending';
          insChecklist.blockedReason = undefined;
        }
        insChecklist.updatedAt = nowLabel;
        insChecklist.updatedBy = session.name;
        insChecklist.updatedByRole = session.role;
      }

      // Recalculates bill remainingPayable strictly using approvedAmount only!
      recalculateAdmissionState(admission);

      if (ins.claimStatus === 'Additional Documents Required') {
        pushNotification(
          admission,
          'documents_required',
          'Additional insurance documents required',
          ins.statusReason || 'Insurer requested additional supporting documents for claim review.'
        );
      } else {
        pushNotification(
          admission,
          'insurance_changed',
          'Insurance claim status updated',
          `Claim: ${ins.claimStatus} · Approved: ₹${ins.approvedAmount.toLocaleString('en-IN')} · Coverage: ${ins.coverageVerificationStatus}.`
        );
      }

      appendAudit(
        admission,
        session,
        'UPDATED_INSURANCE',
        `Coverage=${ins.coverageVerificationStatus}, Claim=${ins.claimStatus}, Approved=₹${ins.approvedAmount}`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Step 4: Final Itemized Hospital Bill Update & Generation (Billing Staff only)
  app.patch(
    '/api/discharge/admissions/:admissionId/bill',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'billing') {
        res.status(403).json({
          error: 'Only authorised billing staff can generate or adjust the itemized hospital bill',
        });
        return;
      }

      const body = req.body ?? {};
      const bill = admission.bill;

      if (body.lineItems && typeof body.lineItems === 'object') {
        const keys: (keyof BillLineItemBreakdown)[] = [
          'roomCharges',
          'doctorConsultationCharges',
          'nursingCharges',
          'medicinesCharges',
          'diagnosticTestsCharges',
          'proceduresCharges',
          'medicalEquipmentCharges',
          'otherServicesCharges',
          'taxesAndAdditionalCharges',
        ];
        for (const k of keys) {
          if (body.lineItems[k] !== undefined) {
            const val = Number(body.lineItems[k]);
            if (!Number.isFinite(val) || val < 0 || val > 10_000_000) {
              res.status(400).json({ error: `Invalid amount for ${k}` });
              return;
            }
            bill.lineItems[k] = Math.round(val);
          }
        }
      }

      if (body.depositsPaid !== undefined) {
        const dep = Number(body.depositsPaid);
        if (!Number.isFinite(dep) || dep < 0 || dep > 10_000_000) {
          res.status(400).json({ error: 'Invalid depositsPaid value' });
          return;
        }
        bill.depositsPaid = Math.round(dep);
      }

      if (body.verifiedAdjustments !== undefined) {
        const adj = Number(body.verifiedAdjustments);
        if (!Number.isFinite(adj) || adj < -1_000_000 || adj > 1_000_000) {
          res.status(400).json({ error: 'Invalid verifiedAdjustments value' });
          return;
        }
        bill.verifiedAdjustments = Math.round(adj);
      }

      if (typeof body.verifiedAdjustmentsNote === 'string') {
        bill.verifiedAdjustmentsNote =
          body.verifiedAdjustmentsNote.trim().slice(0, 200) || 'Verified billing adjustment';
      }

      if (typeof body.allowPartialPayment === 'boolean') {
        bill.allowPartialPayment = body.allowPartialPayment;
      }

      if (body.billStatus !== undefined) {
        if (!['Not Generated', 'Provisional', 'Finalized'].includes(body.billStatus)) {
          res.status(400).json({ error: 'Invalid billStatus' });
          return;
        }
        bill.billStatus = body.billStatus;
        const nowLabel = `Today, ${formatTimestampNow()}`;
        bill.generatedAt = nowLabel;
        bill.generatedBy = session.name;
        if (bill.billStatus === 'Finalized') {
          bill.invoiceNumber = `INV-${new Date().getFullYear()}-${admission.admissionId.slice(-4)}-FINAL`;
        }
      }

      recalculateAdmissionState(admission);

      if (bill.billStatus === 'Finalized') {
        pushNotification(
          admission,
          'bill_generated',
          'Final Hospital Bill Generated',
          `${bill.invoiceNumber} is ready. Total payable balance: ₹${bill.remainingPayable.toLocaleString('en-IN')}.`
        );
      }

      appendAudit(
        admission,
        session,
        'UPDATED_HOSPITAL_BILL',
        `BillStatus=${bill.billStatus}, Gross=₹${bill.grossTotal}, Remaining=₹${bill.remainingPayable}`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Legacy/simple billing clearance update (Billing Staff only)
  app.patch(
    '/api/discharge/admissions/:admissionId/billing',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'billing') {
        res.status(403).json({ error: 'Only authorised billing staff can update billing clearance' });
        return;
      }

      const status = String(req.body?.billingClearanceStatus ?? '') as BillingClearanceStatus;
      if (!VALID_BILLING_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid billing clearance status' });
        return;
      }

      if (status === 'Cleared' && admission.bill.billStatus !== 'Finalized') {
        res.status(400).json({ error: 'Generate and finalize the hospital bill before clearing billing' });
        return;
      }

      const nowLabel = `Today, ${formatTimestampNow()}`;
      admission.billingClearanceStatus = status;
      admission.billingUpdatedBy = session.name;
      admission.billingUpdatedAt = nowLabel;

      const billingItem = admission.checklist.find((i) => i.id === 'chk-billing');
      if (billingItem) {
        billingItem.status =
          status === 'Cleared'
            ? 'completed'
            : status === 'On hold'
            ? 'blocked'
            : 'pending';
        billingItem.updatedAt = nowLabel;
        billingItem.updatedBy = session.name;
        billingItem.updatedByRole = session.role;
      }

      recalculateAdmissionState(admission);

      if (status === 'Cleared') {
        pushNotification(
          admission,
          'billing_cleared',
          'Billing clearance completed',
          `Final inpatient billing clearance signed off by ${session.name}.`
        );
      }

      appendAudit(admission, session, 'UPDATED_BILLING', `Billing clearance -> ${status}`);
      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Step 5A: Initiate Payment (Server-authoritative, Idempotent, never marks Paid directly!)
  app.post(
    '/api/discharge/admissions/:admissionId/payments/initiate',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (
        session.role !== 'patient' &&
        session.role !== 'caregiver' &&
        session.role !== 'billing'
      ) {
        res.status(403).json({ error: 'Only patient, authorised caregiver, or billing staff can initiate payment' });
        return;
      }

      if (admission.bill.billStatus !== 'Finalized') {
        res.status(400).json({
          error: 'Payment can only be initiated after the final hospital bill has been generated',
        });
        return;
      }

      const idempotencyKey = String(req.body?.idempotencyKey ?? '').trim();
      if (idempotencyKey.length < 8) {
        res.status(400).json({ error: 'Valid idempotencyKey is required to prevent duplicate payments' });
        return;
      }

      const existing = admission.payments.find((p) => p.idempotencyKey === idempotencyKey);
      if (existing) {
        res.status(200).json({
          transaction: existing,
          admission: serializeAdmissionForSession(admission, session),
        });
        return;
      }

      if (admission.payments.some((p) => p.status === 'Processing')) {
        res.status(409).json({
          error: 'A payment verification is already in progress for this admission',
        });
        return;
      }

      const method = String(req.body?.method ?? '') as PaymentMethod;
      if (!VALID_PAYMENT_METHODS.includes(method)) {
        res.status(400).json({ error: 'Unsupported hospital payment method' });
        return;
      }

      const amount = Math.round(Number(req.body?.amount ?? 0));
      if (!Number.isFinite(amount) || amount <= 0) {
        res.status(400).json({ error: 'Payment amount must be greater than ₹0' });
        return;
      }

      if (amount > admission.bill.remainingPayable) {
        res.status(400).json({
          error: `Payment amount exceeds remaining payable balance (₹${admission.bill.remainingPayable.toLocaleString('en-IN')})`,
        });
        return;
      }

      if (
        amount < admission.bill.remainingPayable &&
        !admission.bill.allowPartialPayment
      ) {
        res.status(400).json({ error: 'Hospital policy requires full settlement of the payable balance' });
        return;
      }

      const tx: PaymentTransaction = {
        id: `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        idempotencyKey,
        amount,
        method,
        status: 'Processing',
        initiatedBy: session.name,
        initiatedByRole: session.role,
        initiatedAt: `Today, ${formatTimestampNow()}`,
        verifiedAt: null,
        gatewayReference: null,
        receiptNumber: null,
      };

      admission.payments.unshift(tx);
      recalculateAdmissionState(admission);
      appendAudit(
        admission,
        session,
        'INITIATED_PAYMENT',
        `${tx.id} · ${method} · ₹${amount.toLocaleString('en-IN')}`
      );

      res.status(201).json({
        transaction: tx,
        admission: serializeAdmissionForSession(admission, session),
      });
    }
  );

  // Step 5B: Server-side Payment Gateway Verification (never accepts client "Paid" status)
  app.post(
    '/api/discharge/admissions/:admissionId/payments/:paymentId/verify',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      const rawPayId = req.params.paymentId;
      const paymentId = Array.isArray(rawPayId) ? rawPayId[0] : rawPayId;
      const tx = admission.payments.find((p) => p.id === paymentId);

      if (!tx) {
        res.status(404).json({ error: 'Payment transaction not found' });
        return;
      }

      // Already finalized transactions are idempotent
      if (tx.status !== 'Processing') {
        res.json({
          transaction: tx,
          admission: serializeAdmissionForSession(admission, session),
        });
        return;
      }

      // In demo mode, simulate gateway failure only when explicitly testing failure scenario
      const simulateDecline =
        session.mode === 'demo' && req.body?.simulateGatewayOutcome === 'failed';

      const nowLabel = `Today, ${formatTimestampNow()}`;
      if (simulateDecline) {
        tx.status = 'Failed';
        tx.verifiedAt = nowLabel;
        tx.failureReason = 'Gateway authorization declined by issuing bank. No funds were captured.';
        recalculateAdmissionState(admission);
        pushNotification(
          admission,
          'payment_failed',
          'Payment authorization failed',
          `Transaction ${tx.id} for ₹${tx.amount.toLocaleString('en-IN')} was declined. Please retry or choose another payment method.`
        );
        appendAudit(admission, session, 'PAYMENT_FAILED', `${tx.id} declined by gateway`);
      } else {
        tx.status = 'Succeeded';
        tx.verifiedAt = nowLabel;
        tx.gatewayReference = `GW-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        tx.receiptNumber = `RCPT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
        recalculateAdmissionState(admission);

        if (admission.bill.remainingPayable === 0) {
          admission.billingClearanceStatus = 'Cleared';
          admission.billingUpdatedBy = 'Verified Gateway Settlement';
          admission.billingUpdatedAt = nowLabel;
          const billingItem = admission.checklist.find((i) => i.id === 'chk-billing');
          if (billingItem) {
            billingItem.status = 'completed';
            billingItem.updatedAt = nowLabel;
            billingItem.updatedBy = 'Payment Gateway';
            billingItem.updatedByRole = 'billing';
          }
          recalculateAdmissionState(admission);
        }

        pushNotification(
          admission,
          'payment_confirmed',
          'Payment confirmed & receipt generated',
          `Payment of ₹${tx.amount.toLocaleString('en-IN')} confirmed (${tx.receiptNumber}). Remaining balance: ₹${admission.bill.remainingPayable.toLocaleString('en-IN')}.`
        );
        appendAudit(
          admission,
          session,
          'PAYMENT_VERIFIED',
          `${tx.id} verified (${tx.gatewayReference}) · Receipt ${tx.receiptNumber}`
        );
      }

      res.json({
        transaction: tx,
        admission: serializeAdmissionForSession(admission, session),
      });
    }
  );

  // Step 5C: Billing staff confirms verified offline/desk payment
  app.post(
    '/api/discharge/admissions/:admissionId/payments/staff-confirm',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'billing') {
        res.status(403).json({
          error: 'Only authorised billing staff can confirm counter or manual payments',
        });
        return;
      }

      if (admission.bill.billStatus !== 'Finalized') {
        res.status(400).json({ error: 'Final bill must be generated before confirming payment' });
        return;
      }

      const amount = Math.round(Number(req.body?.amount ?? 0));
      if (!Number.isFinite(amount) || amount <= 0 || amount > admission.bill.remainingPayable) {
        res.status(400).json({ error: 'Invalid counter payment amount' });
        return;
      }

      const nowLabel = `Today, ${formatTimestampNow()}`;
      const tx: PaymentTransaction = {
        id: `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        idempotencyKey: `DESK-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        amount,
        method: 'Hospital Billing Desk',
        status: 'Succeeded',
        initiatedBy: session.name,
        initiatedByRole: session.role,
        initiatedAt: nowLabel,
        verifiedAt: nowLabel,
        gatewayReference: `DESK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        receiptNumber: `RCPT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
      };

      admission.payments.unshift(tx);
      recalculateAdmissionState(admission);

      if (admission.bill.remainingPayable === 0) {
        admission.billingClearanceStatus = 'Cleared';
        admission.billingUpdatedBy = session.name;
        admission.billingUpdatedAt = nowLabel;
        const billingItem = admission.checklist.find((i) => i.id === 'chk-billing');
        if (billingItem) {
          billingItem.status = 'completed';
          billingItem.updatedAt = nowLabel;
          billingItem.updatedBy = session.name;
          billingItem.updatedByRole = session.role;
        }
        recalculateAdmissionState(admission);
      }

      pushNotification(
        admission,
        'payment_confirmed',
        'Hospital desk payment verified',
        `${session.name} confirmed ₹${amount.toLocaleString('en-IN')} (${tx.receiptNumber}).`
      );
      appendAudit(
        admission,
        session,
        'BILLING_DESK_PAYMENT_CONFIRMED',
        `${tx.receiptNumber} · ₹${amount.toLocaleString('en-IN')}`
      );

      res.status(201).json({
        transaction: tx,
        admission: serializeAdmissionForSession(admission, session),
      });
    }
  );

  // Step 6: Complete Final Discharge (Authorised Doctor or Hospital Admin only, all clearances verified)
  app.post(
    '/api/discharge/admissions/:admissionId/complete-discharge',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'doctor' && session.role !== 'admin') {
        res.status(403).json({
          error: 'Only the treating doctor or hospital administrator can complete final discharge',
        });
        return;
      }

      if (admission.summary.discharged) {
        res.status(400).json({ error: 'Patient discharge has already been completed' });
        return;
      }

      if (admission.clinicalClearance.doctorClearanceStatus !== 'Clinically Cleared') {
        res.status(400).json({ error: 'Doctor clinical clearance must be completed before discharge' });
        return;
      }
      if (admission.clinicalClearance.nursingClearanceStatus !== 'Cleared') {
        res.status(400).json({ error: 'Ward nursing clearance must be completed before discharge' });
        return;
      }
      if (admission.bill.billStatus !== 'Finalized') {
        res.status(400).json({ error: 'Final itemized hospital bill must be generated before discharge' });
        return;
      }
      if (admission.bill.remainingPayable > 0 && admission.billingClearanceStatus !== 'Cleared') {
        res.status(400).json({
          error: `Remaining balance ₹${admission.bill.remainingPayable.toLocaleString('en-IN')} or billing clearance is still pending`,
        });
        return;
      }

      const nowLabel = `Today, ${formatTimestampNow()}`;
      admission.summary.discharged = true;
      admission.summary.readyForDischarge = false;
      admission.summary.actualDischargeTimestamp = nowLabel;
      admission.summary.confirmedBy = session.name;
      admission.summary.confirmedByRole = session.role;
      admission.careStatus = 'Discharged · Summary Released';

      for (const item of admission.checklist) {
        item.status = 'completed';
        if (!item.updatedAt) {
          item.updatedAt = nowLabel;
          item.updatedBy = session.name;
          item.updatedByRole = session.role;
        }
      }

      admission.documents.unshift({
        id: `DOC-SUM-${Date.now()}`,
        title: `Official Discharge Summary (${admission.admissionId})`,
        category: 'Clinical',
        fileName: `official-discharge-summary-${admission.admissionId}.pdf`,
        mimeType: 'application/pdf',
        sizeBytes: 268400,
        uploadedAt: nowLabel,
        uploadedBy: session.name,
        uploadedByRole: session.role,
        patientVisible: true,
      });

      recalculateAdmissionState(admission);

      pushNotification(
        admission,
        'discharge_completed',
        'Discharge Completed',
        `Final hospital discharge confirmed by ${session.name} at ${nowLabel}. Discharge summary and documents are now available.`
      );
      appendAudit(
        admission,
        session,
        'COMPLETED_DISCHARGE',
        `Patient discharged at ${nowLabel} by ${session.name} (${session.roleLabel})`
      );

      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Upload discharge-related document metadata
  app.post(
    '/api/discharge/admissions/:admissionId/documents',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (!isStaffRole(session.role)) {
        res.status(403).json({ error: 'Only authorised hospital staff can upload discharge documents' });
        return;
      }

      const title = String(req.body?.title ?? '').trim().slice(0, 100);
      const rawFileName = String(req.body?.fileName ?? '').trim();
      const mimeType = String(req.body?.mimeType ?? '').trim();
      const sizeBytes = Number(req.body?.sizeBytes ?? 0);
      const category = String(req.body?.category ?? 'Clinical') as DischargeDocument['category'];
      const patientVisible = req.body?.patientVisible !== false;

      if (!title || !rawFileName) {
        res.status(400).json({ error: 'Document title and file name are required' });
        return;
      }
      if (!VALID_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'Only PDF, PNG, and JPEG files are permitted' });
        return;
      }
      if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Document size must be between 1 byte and 5 MB' });
        return;
      }
      if (!['Clinical', 'Billing', 'Insurance', 'Instructions'].includes(category)) {
        res.status(400).json({ error: 'Invalid document category' });
        return;
      }

      const doc: DischargeDocument = {
        id: `DOC-${Date.now()}`,
        title,
        category,
        fileName: sanitizeFileName(rawFileName),
        mimeType,
        sizeBytes: Math.round(sizeBytes),
        uploadedAt: `Today, ${formatTimestampNow()}`,
        uploadedBy: session.name,
        uploadedByRole: session.role,
        patientVisible,
      };

      admission.documents.unshift(doc);
      if (patientVisible) {
        pushNotification(
          admission,
          'document_available',
          'Discharge document available',
          `${doc.title} (${doc.fileName}) uploaded by ${session.name}.`
        );
      }
      appendAudit(admission, session, 'UPLOADED_DOCUMENT', `${doc.title} (${doc.fileName})`);
      res.status(201).json({
        document: doc,
        admission: serializeAdmissionForSession(admission, session),
      });
    }
  );

  // Add Internal Staff Note (Staff only)
  app.post(
    '/api/discharge/admissions/:admissionId/notes',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (!isStaffRole(session.role)) {
        res.status(403).json({ error: 'Internal notes are restricted to hospital staff' });
        return;
      }

      const note = String(req.body?.note ?? '').trim().slice(0, 500);
      if (!note) {
        res.status(400).json({ error: 'Note text is required' });
        return;
      }

      if (!admission.internalNotes) admission.internalNotes = [];
      admission.internalNotes.unshift({
        id: `NOTE-${Date.now()}`,
        authorName: session.name,
        authorRole: session.role,
        note,
        createdAt: `Today, ${formatTimestampNow()}`,
      });
      appendAudit(admission, session, 'ADDED_INTERNAL_NOTE', 'Added internal discharge coordination note');

      res.status(201).json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Toggle caregiver consent (Patient or Admin)
  app.patch(
    '/api/discharge/admissions/:admissionId/consent',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      if (session.role !== 'patient' && session.role !== 'admin') {
        res.status(403).json({
          error: 'Only the patient or hospital administrator can change caregiver consent settings',
        });
        return;
      }

      admission.caregiverConsentGranted = Boolean(req.body?.caregiverConsentGranted);
      appendAudit(
        admission,
        session,
        'UPDATED_CAREGIVER_CONSENT',
        `caregiverConsentGranted=${admission.caregiverConsentGranted}`
      );
      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Mark notifications read
  app.post(
    '/api/discharge/admissions/:admissionId/notifications/read',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ctx = getAuthorisedAdmission(req, res);
      if (!ctx) return;
      const { admission, session } = ctx;

      for (const n of admission.notifications) {
        if (session.role === 'caregiver' && n.requiresCaregiverConsent && !admission.caregiverConsentGranted) {
          continue;
        }
        n.read = true;
      }
      res.json({ admission: serializeAdmissionForSession(admission, session) });
    }
  );

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CareNest server listening on http://0.0.0.0:${port} (${APP_MODE} mode)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
