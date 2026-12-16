import type {
  AuthSession,
  BillLineItemBreakdown,
  ChecklistItemStatus,
  DischargeAdmissionRecord,
  DischargeChecklistItem,
  DischargeDocument,
  DischargeNotification,
  DischargeRequest,
  DischargeStageEntry,
  PaymentMethod,
  PaymentTransaction,
  UserRole,
} from '../types/discharge';

export type PersonaSpec = Omit<AuthSession, 'token' | 'mode'>;

export const DEMO_PERSONAS: Record<UserRole, PersonaSpec> = {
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
    hospitalName: 'SwasthyaLink Multi-Hospital Network',
    allowedAdmissionIds: ['ADM-2026-402B', 'ADM-2026-408A', 'ADM-2026-910C'],
  },
};

export function sumBillLineItems(items: BillLineItemBreakdown): number {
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

export function recalculateAdmissionState(admission: DischargeAdmissionRecord) {
  const bill = admission.bill;
  const ins = admission.insurance;

  // 1. Computed gross total from verified itemized categories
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

export function createChecklist(
  overrides: Partial<Record<string, ChecklistItemStatus>> = {}
): DischargeChecklistItem[] {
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

export function createDemoAdmissions(): Map<string, DischargeAdmissionRecord> {
  const map = new Map<string, DischargeAdmissionRecord>();

  // Admission 1: Rahul Sharma — Active patient with rich sample data across every section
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
      pendingProceduresOrTests: [
        '2:00 PM Chest X-Ray Follow-up Film',
        'Evening Pulse Oximetry Trend Check',
      ],
      nursingClearanceStatus: 'In Progress',
      nursingClearedBy: null,
      nursingClearedAt: null,
      pendingReportsOrDocuments: [
        'Final Radiology Report',
        'Signed Medication Reconciliation',
      ],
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
      depositsPaid: 10000,
      verifiedAdjustments: 0,
      verifiedAdjustmentsNote: 'No additional verified adjustments',
      totalPaymentsPaid: 5000,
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
    payments: [
      {
        id: 'TXN-2026-8410',
        idempotencyKey: 'SEED-ADV-402B-001',
        amount: 5000,
        method: 'UPI',
        status: 'Succeeded',
        initiatedBy: 'Rahul Sharma (Caregiver)',
        initiatedByRole: 'caregiver',
        initiatedAt: 'Yesterday, 5:20 PM',
        verifiedAt: 'Yesterday, 5:21 PM',
        gatewayReference: 'GW-8F4C21A9',
        receiptNumber: 'RCPT-2026-41902',
      },
    ],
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
    checklist: createChecklist({
      'chk-med-reconciliation': 'completed',
      'chk-followup': 'completed',
      'chk-instructions': 'completed',
    }),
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
      {
        id: 'REQ-2026-1038',
        admissionId: 'ADM-2026-402B',
        patientName: 'Rahul Sharma',
        requestedByName: 'Rahul Sharma',
        requestedByRole: 'patient',
        requestType: 'Check expected discharge date',
        message: 'Family arranging pickup transport — is tomorrow morning realistic?',
        status: 'Approved for Processing',
        submittedAt: 'Today, 8:10 AM',
        updatedAt: 'Today, 8:32 AM',
        staffResponse:
          'Tentatively scheduled for tomorrow (16 Dec) at 11:30 AM pending afternoon Chest X-Ray review.',
        respondedBy: 'Dr. Meera Nair',
        respondedByRole: 'doctor',
      },
      {
        id: 'REQ-2026-1032',
        admissionId: 'ADM-2026-402B',
        patientName: 'Rahul Sharma',
        requestedByName: 'Rahul Sharma (Caregiver)',
        requestedByRole: 'caregiver',
        requestType: 'Request discharge assessment',
        message: 'Morning fever has subsided; requesting pre-discharge review.',
        status: 'Under Review',
        submittedAt: 'Yesterday, 7:45 PM',
        updatedAt: 'Today, 7:55 AM',
        staffResponse: 'Morning clinical round completed; final film ordered for 2:00 PM.',
        respondedBy: 'Nurse Priya',
        respondedByRole: 'nurse',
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
      {
        id: 'DOC-1002',
        title: 'Provisional Itemized Hospital Bill',
        category: 'Billing',
        fileName: 'provisional-bill-402B.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 156400,
        uploadedAt: 'Today, 9:10 AM',
        uploadedBy: 'Karthik Rao',
        uploadedByRole: 'billing',
        patientVisible: true,
      },
      {
        id: 'DOC-1003',
        title: 'MediAssist Cashless Pre-Auth Packet',
        category: 'Insurance',
        fileName: 'mediassist-preauth-402B.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 228100,
        uploadedAt: 'Today, 9:05 AM',
        uploadedBy: 'Ananya Deshmukh',
        uploadedByRole: 'insurance',
        patientVisible: true,
      },
      {
        id: 'DOC-1004',
        title: 'Respiratory Recovery & Home Care Guide',
        category: 'Instructions',
        fileName: 'respiratory-home-care.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 112640,
        uploadedAt: 'Today, 8:20 AM',
        uploadedBy: 'Nurse Priya',
        uploadedByRole: 'nurse',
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
      {
        id: 'NOTIF-3',
        type: 'estimate_updated',
        title: 'Expected discharge date updated',
        message:
          'Dr. Meera Nair updated provisional discharge estimate to 2026-12-16 at 11:30 AM.',
        timestamp: 'Today, 8:30 AM',
        read: true,
        requiresCaregiverConsent: true,
      },
      {
        id: 'NOTIF-4',
        type: 'payment_confirmed',
        title: 'Advance UPI deposit confirmed',
        message:
          'Verified payment of ₹5,000 (RCPT-2026-41902) credited to your inpatient account.',
        timestamp: 'Yesterday, 5:21 PM',
        read: true,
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
      {
        id: 'NOTE-2',
        authorName: 'Ananya Deshmukh',
        authorRole: 'insurance',
        note: 'MediAssist portal ticket #MA-99214 open; attach afternoon X-ray film once signed.',
        createdAt: 'Today, 9:14 AM',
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
      {
        id: 'AUD-2',
        timestamp: 'Today, 9:10 AM',
        hospitalId: 'hosp-aster-care',
        admissionId: 'ADM-2026-402B',
        actorName: 'Karthik Rao',
        actorRole: 'billing',
        action: 'UPDATED_HOSPITAL_BILL',
        details: 'Issued provisional itemized bill INV-2026-402B-PROV (₹84,500 gross)',
      },
    ],
  };

  recalculateAdmissionState(adm1);
  map.set(adm1.admissionId, adm1);

  // Admission 2: Meenakshi Iyer — Clinically cleared, partial insurance approved, final bill ready for payment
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
      depositsPaid: 3000,
      verifiedAdjustments: 0,
      verifiedAdjustmentsNote: 'No additional verified adjustments',
      totalPaymentsPaid: 2000,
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
    paymentStatus: 'Partial Payment',
    payments: [
      {
        id: 'TXN-2026-7201',
        idempotencyKey: 'SEED-PARTIAL-408A-001',
        amount: 2000,
        method: 'Debit/Credit Card',
        status: 'Succeeded',
        initiatedBy: 'Meenakshi Iyer',
        initiatedByRole: 'patient',
        initiatedAt: 'Today, 9:58 AM',
        verifiedAt: 'Today, 9:59 AM',
        gatewayReference: 'GW-4D91B3C2',
        receiptNumber: 'RCPT-2026-50814',
      },
    ],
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
      {
        id: 'DOC-2002',
        title: 'HDFC ERGO Cashless Approval Letter',
        category: 'Insurance',
        fileName: 'hdfc-ergo-approval-408A.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 196500,
        uploadedAt: 'Today, 9:40 AM',
        uploadedBy: 'Ananya Deshmukh',
        uploadedByRole: 'insurance',
        patientVisible: true,
      },
    ],
    notifications: [
      {
        id: 'NOTIF-201',
        type: 'bill_generated',
        title: 'Final Hospital Bill Generated',
        message: 'INV-2026-408A-FINAL is ready. Remaining payable balance: ₹9,000.',
        timestamp: 'Today, 9:55 AM',
        read: false,
        requiresCaregiverConsent: true,
      },
      {
        id: 'NOTIF-202',
        type: 'assessment_completed',
        title: 'Clinical & Nursing Clearance Completed',
        message: 'Dr. Meera Nair and Nurse Priya have signed off medical and ward clearances.',
        timestamp: 'Today, 9:45 AM',
        read: true,
        requiresCaregiverConsent: true,
      },
    ],
    internalNotes: [
      {
        id: 'NOTE-201',
        authorName: 'Karthik Rao',
        authorRole: 'billing',
        note: 'Remaining patient share ₹9,000; ready for immediate online or desk settlement.',
        createdAt: 'Today, 10:00 AM',
      },
    ],
    auditLogs: [
      {
        id: 'AUD-201',
        timestamp: 'Today, 9:55 AM',
        hospitalId: 'hosp-aster-care',
        admissionId: 'ADM-2026-408A',
        actorName: 'Karthik Rao',
        actorRole: 'billing',
        action: 'UPDATED_HOSPITAL_BILL',
        details: 'Finalized INV-2026-408A-FINAL (Gross ₹62,000, Insurer ₹48,000)',
      },
    ],
  };

  recalculateAdmissionState(adm2);
  map.set(adm2.admissionId, adm2);

  // Admission 3: Platform Super Admin multi-hospital visibility record (Insurer Query / Delay Flagged)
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
      coverageVerificationStatus: 'Verification Pending',
      claimStatus: 'Additional Documents Required',
      cashlessStatus: 'Under review',
      finalSettlementStatus: 'Pending',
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
      depositsPaid: 10000,
      totalPaymentsPaid: 0,
    },
    payments: [],
    requests: [
      {
        id: 'REQ-2026-0988',
        admissionId: 'ADM-2026-910C',
        patientName: 'Suresh Deshpande',
        requestedByName: 'Suresh Deshpande',
        requestedByRole: 'patient',
        requestType: 'Request insurance and billing clearance',
        message: 'Awaiting ICICI Lombard reply on the implant invoice query.',
        status: 'More Information Required',
        submittedAt: 'Today, 7:30 AM',
        updatedAt: 'Today, 9:20 AM',
        staffResponse: 'Implant sticker and invoice being uploaded to TPA portal.',
        respondedBy: 'Ananya Deshmukh',
        respondedByRole: 'insurance',
      },
    ],
    notifications: [
      {
        id: 'NOTIF-301',
        type: 'documents_required',
        title: 'Additional insurance documents required',
        message: 'ICICI Lombard requested Itemised Implant Invoice and Doctor Query Reply.',
        timestamp: 'Today, 9:20 AM',
        read: false,
        requiresCaregiverConsent: true,
      },
    ],
  };
  recalculateAdmissionState(adm3);
  map.set(adm3.admissionId, adm3);

  return map;
}

export function isStaffRole(role: UserRole): boolean {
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

export function formatTimestampNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function serializeAdmissionForSession(
  admission: DischargeAdmissionRecord,
  session: Pick<AuthSession, 'role'>
): DischargeAdmissionRecord {
  if (isStaffRole(session.role)) {
    return structuredClone(admission);
  }

  const visibleNotifications =
    session.role === 'caregiver'
      ? admission.caregiverConsentGranted
        ? admission.notifications
        : admission.notifications.filter((n) => !n.requiresCaregiverConsent)
      : admission.notifications;

  return {
    ...structuredClone(admission),
    notifications: structuredClone(visibleNotifications),
    documents: structuredClone(admission.documents.filter((d) => d.patientVisible)),
    internalNotes: undefined,
    auditLogs: undefined,
  };
}

export function generateReceiptNumber(): string {
  return `RCPT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
}

export function generateGatewayReference(): string {
  return `GW-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
}

export function createNewPaymentTransaction(
  amount: number,
  method: PaymentMethod,
  idempotencyKey: string,
  initiatedBy: string,
  initiatedByRole: UserRole
): PaymentTransaction {
  return {
    id: `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    idempotencyKey,
    amount,
    method,
    status: 'Processing',
    initiatedBy,
    initiatedByRole,
    initiatedAt: `Today, ${formatTimestampNow()}`,
    verifiedAt: null,
    gatewayReference: null,
    receiptNumber: null,
  };
}
