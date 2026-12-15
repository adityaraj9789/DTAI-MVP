export type UserRole =
  | 'patient'
  | 'caregiver'
  | 'doctor'
  | 'nurse'
  | 'staff'
  | 'billing'
  | 'insurance'
  | 'admin'
  | 'super_admin';

export interface AuthSession {
  token: string;
  userId: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  hospitalId: string;
  hospitalName: string;
  allowedAdmissionIds: string[];
  mode: 'demo' | 'live';
}

export type DischargeStage =
  | 'discharge_requested'
  | 'clinical_clearance'
  | 'insurance_verification'
  | 'final_bill_generated'
  | 'payment_clearance'
  | 'hospital_discharge_confirmation'
  | 'discharged';

export type StageEntryStatus = 'completed' | 'in_progress' | 'pending' | 'blocked';

export interface DischargeStageEntry {
  stage: DischargeStage;
  title: string;
  status: StageEntryStatus;
  timestamp: string | null;
  updatedBy: string | null;
  updatedByRole: UserRole | null;
  pendingAction: string | null;
}

export type ChecklistOwnerRole = 'doctor' | 'nurse' | 'billing' | 'insurance';
export type ChecklistItemStatus = 'completed' | 'pending' | 'blocked';

export interface DischargeChecklistItem {
  id: string;
  title: string;
  description: string;
  ownerRole: ChecklistOwnerRole;
  requiredForClinicalClearance: boolean;
  requiredForDischarge: boolean;
  status: ChecklistItemStatus;
  blockedReason?: string;
  updatedAt?: string;
  updatedBy?: string;
  updatedByRole?: UserRole;
}

export type DoctorClearanceStatus =
  | 'Awaiting Doctor Review'
  | 'Under Clinical Review'
  | 'Clinically Cleared'
  | 'Not Yet Cleared';

export type NursingClearanceStatus =
  | 'Pending'
  | 'In Progress'
  | 'Cleared'
  | 'Not Ready';

export interface ClinicalClearanceRecord {
  doctorAssessment: string;
  doctorClearanceStatus: DoctorClearanceStatus;
  doctorClearedBy: string | null;
  doctorClearedAt: string | null;
  pendingProceduresOrTests: string[];
  nursingClearanceStatus: NursingClearanceStatus;
  nursingClearedBy: string | null;
  nursingClearedAt: string | null;
  pendingReportsOrDocuments: string[];
  blockedReason?: string;
  parallelBillingPolicyNote: string;
}

export type PolicyStatus = 'Active' | 'Pending Verification' | 'Expired' | 'Suspended';
export type CoverageVerificationStatus =
  | 'Not Verified'
  | 'Verification Pending'
  | 'Verified for admission'
  | 'Partially covered'
  | 'Not covered';

export type ClaimStatus =
  | 'Not Verified'
  | 'Verification Pending'
  | 'Claim Not Submitted'
  | 'Claim Submitted'
  | 'Under Review'
  | 'Additional Documents Required'
  | 'Approved'
  | 'Partially Approved'
  | 'Rejected'
  | 'Settled';

export type CashlessStatus =
  | 'Not initiated'
  | 'Submitted to insurer'
  | 'Under review'
  | 'Approved'
  | 'Partially approved'
  | 'Rejected';

export type BillingClearanceStatus =
  | 'Pending final bill'
  | 'In progress'
  | 'Cleared'
  | 'On hold';

export interface InsuranceRecord {
  company: string;
  policyholderName: string;
  policyNumberMasked: string;
  policyValidity: string;
  policyStatus: PolicyStatus;
  tpaName: string;
  networkHospitalVerified: boolean;
  networkCashlessEligibility: string;
  cashlessEligible: boolean;
  coverageVerificationStatus: CoverageVerificationStatus;
  coverageSummary: string;
  claimStatus: ClaimStatus;
  cashlessStatus: CashlessStatus;
  finalSettlementStatus: 'Pending' | 'Partially settled' | 'Settled' | 'Not applicable';
  requestedAmount: number;
  approvedAmount: number;
  notApprovedAmount: number;
  pendingAmount: number;
  pendingDocuments: string[];
  lastInsurerUpdate: string;
  statusReason?: string;
  liveIntegrationConnected: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface BillLineItemBreakdown {
  roomCharges: number;
  doctorConsultationCharges: number;
  nursingCharges: number;
  medicinesCharges: number;
  diagnosticTestsCharges: number;
  proceduresCharges: number;
  medicalEquipmentCharges: number;
  otherServicesCharges: number;
  taxesAndAdditionalCharges: number;
}

export type BillStatus = 'Not Generated' | 'Provisional' | 'Finalized';

export interface HospitalBillRecord {
  invoiceNumber: string;
  billStatus: BillStatus;
  generatedAt: string | null;
  generatedBy: string | null;
  lineItems: BillLineItemBreakdown;
  grossTotal: number;
  insuranceApprovedDeduction: number;
  depositsPaid: number;
  verifiedAdjustments: number;
  verifiedAdjustmentsNote: string;
  totalPaymentsPaid: number;
  remainingPayable: number;
  allowPartialPayment: boolean;
  minimumPartialPayment: number;
  pendingInsurancePaymentPolicy: string;
  supportedPaymentMethods: PaymentMethod[];
}

export type PaymentMethod =
  | 'UPI'
  | 'Debit/Credit Card'
  | 'Net Banking'
  | 'Hospital Billing Desk';

export type PaymentStatus =
  | 'Unpaid'
  | 'Partial Payment'
  | 'Processing'
  | 'Paid'
  | 'Failed'
  | 'Awaiting Insurance Settlement';

export interface PaymentTransaction {
  id: string;
  idempotencyKey: string;
  amount: number;
  method: PaymentMethod;
  status: 'Processing' | 'Succeeded' | 'Failed';
  initiatedBy: string;
  initiatedByRole: UserRole;
  initiatedAt: string;
  verifiedAt: string | null;
  gatewayReference: string | null;
  failureReason?: string;
  receiptNumber: string | null;
}

export interface PrescribedMedicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface FinalDischargeSummaryRecord {
  readyForDischarge: boolean;
  discharged: boolean;
  admissionDate: string;
  actualDischargeTimestamp: string | null;
  confirmedBy: string | null;
  confirmedByRole: UserRole | null;
  diagnosisSummary: string;
  treatmentSummary: string;
  dischargeInstructions: string;
  prescribedMedicines: PrescribedMedicine[];
  followUpAppointment: string;
}

export type DischargeRequestType =
  | 'Request discharge assessment'
  | 'Check expected discharge date'
  | 'Start discharge formalities'
  | 'Request insurance and billing clearance';

export type DischargeRequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved for Processing'
  | 'More Information Required';

export interface DischargeRequest {
  id: string;
  admissionId: string;
  patientName: string;
  requestedByName: string;
  requestedByRole: 'patient' | 'caregiver';
  requestType: DischargeRequestType;
  message?: string;
  status: DischargeRequestStatus;
  submittedAt: string;
  updatedAt: string;
  staffResponse?: string;
  respondedBy?: string;
  respondedByRole?: UserRole;
}

export interface DischargeDocument {
  id: string;
  title: string;
  category: 'Clinical' | 'Billing' | 'Insurance' | 'Instructions';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByRole: UserRole;
  patientVisible: boolean;
}

export interface InternalStaffNote {
  id: string;
  authorName: string;
  authorRole: UserRole;
  note: string;
  createdAt: string;
}

export interface DischargeNotification {
  id: string;
  type:
    | 'estimate_updated'
    | 'assessment_completed'
    | 'insurance_changed'
    | 'documents_required'
    | 'billing_cleared'
    | 'bill_generated'
    | 'payment_confirmed'
    | 'payment_failed'
    | 'discharge_completed'
    | 'request_received'
    | 'request_responded'
    | 'document_available';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  requiresCaregiverConsent: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  hospitalId: string;
  admissionId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
}

export interface DischargeAdmissionRecord {
  admissionId: string;
  hospitalId: string;
  hospitalName: string;
  patientId: string;
  patientName: string;
  roomAndBed: string;
  careStatus: string;
  attendingDoctor: string;
  caregiverConsentGranted: boolean;
  estimatedDischargeDate: string | null;
  estimatedDischargeTime: string | null;
  estimateExplanation: string;
  estimateUpdatedAt: string | null;
  estimateUpdatedBy: string | null;
  estimateUpdatedByRole: UserRole | null;
  stage: DischargeStage;
  stageTracker: DischargeStageEntry[];
  clinicalClearanceCompleted: boolean;
  clinicalClearanceBy: string | null;
  clinicalClearanceAt: string | null;
  clinicalClearance: ClinicalClearanceRecord;
  billingClearanceStatus: BillingClearanceStatus;
  billingUpdatedBy: string | null;
  billingUpdatedAt: string | null;
  insurance: InsuranceRecord;
  bill: HospitalBillRecord;
  paymentStatus: PaymentStatus;
  payments: PaymentTransaction[];
  summary: FinalDischargeSummaryRecord;
  checklist: DischargeChecklistItem[];
  requests: DischargeRequest[];
  documents: DischargeDocument[];
  notifications: DischargeNotification[];
  internalNotes?: InternalStaffNote[];
  auditLogs?: AuditLogEntry[];
}
