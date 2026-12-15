import {
  createDemoAdmissions,
  createNewPaymentTransaction,
  DEMO_PERSONAS,
  formatTimestampNow,
  generateGatewayReference,
  generateReceiptNumber,
  isStaffRole,
  recalculateAdmissionState,
  serializeAdmissionForSession,
} from '../data/dischargeDemoStore';
import type {
  AuthSession,
  BillingClearanceStatus,
  BillLineItemBreakdown,
  BillStatus,
  CashlessStatus,
  ChecklistItemStatus,
  ClaimStatus,
  CoverageVerificationStatus,
  DischargeAdmissionRecord,
  DischargeDocument,
  DischargeRequest,
  DischargeRequestStatus,
  DischargeRequestType,
  DoctorClearanceStatus,
  NursingClearanceStatus,
  PaymentMethod,
  PaymentTransaction,
  UserRole,
} from '../types/discharge';

// In-memory client fallback used ONLY when /api/* is unavailable (e.g., static Vercel deployment).
// No external database APIs are used.
let useLocalFallback = false;
let localAdmissionsStore: Map<string, DischargeAdmissionRecord> | null = null;
const localSessions = new Map<string, AuthSession>();

function getLocalStore(): Map<string, DischargeAdmissionRecord> {
  if (!localAdmissionsStore) {
    localAdmissionsStore = createDemoAdmissions();
  }
  return localAdmissionsStore;
}

function getLocalSession(token?: string): AuthSession {
  if (token && localSessions.has(token)) {
    return localSessions.get(token)!;
  }
  const persona = DEMO_PERSONAS.patient;
  const fallbackSession: AuthSession = {
    ...persona,
    token: 'local-demo-patient',
    mode: 'demo',
  };
  localSessions.set(fallbackSession.token, fallbackSession);
  return fallbackSession;
}

function getLocalAdmission(admissionId: string, token?: string) {
  const session = getLocalSession(token);
  const adm = getLocalStore().get(admissionId);
  if (!adm) throw new Error('Admission record not found');
  return { adm, session };
}

async function apiFetch<T>(
  url: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API_UNAVAILABLE (${res.status})`);
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const dischargeApi = {
  async getCapabilities(): Promise<{ mode: 'demo' | 'live'; demoModeEnabled: boolean }> {
    if (useLocalFallback) {
      return { mode: 'demo', demoModeEnabled: true };
    }
    try {
      return await apiFetch('/api/auth/capabilities');
    } catch {
      useLocalFallback = true;
      return { mode: 'demo', demoModeEnabled: true };
    }
  },

  async createDemoSession(role: UserRole): Promise<AuthSession> {
    if (!useLocalFallback) {
      try {
        return await apiFetch<AuthSession>('/api/auth/demo-session', {
          method: 'POST',
          body: JSON.stringify({ role }),
        });
      } catch (err) {
        if (!(err instanceof Error && err.message.startsWith('API_UNAVAILABLE'))) {
          throw err;
        }
        useLocalFallback = true;
      }
    }

    const persona = DEMO_PERSONAS[role] ?? DEMO_PERSONAS.patient;
    const token = `local-demo-${role}`;
    const session: AuthSession = { ...persona, token, mode: 'demo' };
    localSessions.set(token, session);
    return session;
  },

  async resetDemoStore(token: string): Promise<{ ok: boolean; message: string }> {
    if (!useLocalFallback) {
      return apiFetch('/api/auth/demo-reset', { method: 'POST', token });
    }
    localAdmissionsStore = createDemoAdmissions();
    return { ok: true, message: 'Demo environment reset cleanly' };
  },

  async listAdmissions(token: string): Promise<{
    mode: 'demo' | 'live';
    admissions: DischargeAdmissionRecord[];
  }> {
    if (!useLocalFallback) {
      return apiFetch('/api/discharge/admissions', { token });
    }
    const session = getLocalSession(token);
    const visible: DischargeAdmissionRecord[] = [];
    for (const adm of getLocalStore().values()) {
      if (session.role !== 'super_admin' && adm.hospitalId !== session.hospitalId) continue;
      if (!isStaffRole(session.role) && !session.allowedAdmissionIds.includes(adm.admissionId)) {
        continue;
      }
      visible.push(serializeAdmissionForSession(adm, session));
    }
    return { mode: 'demo', admissions: visible };
  },

  async getAdmission(
    token: string,
    admissionId: string
  ): Promise<{ mode: 'demo' | 'live'; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(`/api/discharge/admissions/${encodeURIComponent(admissionId)}`, {
        token,
      });
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    return { mode: 'demo', admission: serializeAdmissionForSession(adm, session) };
  },

  async updateEstimate(
    token: string,
    admissionId: string,
    payload: {
      estimatedDischargeDate: string | null;
      estimatedDischargeTime: string | null;
      estimateExplanation: string;
    }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/estimate`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'doctor') {
      throw new Error('Only the treating doctor can confirm or update the estimated discharge date');
    }
    adm.estimatedDischargeDate = payload.estimatedDischargeDate;
    adm.estimatedDischargeTime = payload.estimatedDischargeTime;
    adm.estimateExplanation = payload.estimateExplanation;
    adm.estimateUpdatedAt = `Today, ${formatTimestampNow()}`;
    adm.estimateUpdatedBy = session.name;
    adm.estimateUpdatedByRole = session.role;
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateClinicalClearance(
    token: string,
    admissionId: string,
    payload: {
      doctorClearanceStatus?: DoctorClearanceStatus;
      doctorAssessment?: string;
      pendingProceduresOrTests?: string[];
      nursingClearanceStatus?: NursingClearanceStatus;
      pendingReportsOrDocuments?: string[];
      blockedReason?: string;
      diagnosisSummary?: string;
      dischargeInstructions?: string;
      followUpAppointment?: string;
    }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/clinical-clearance`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    const nowLabel = `Today, ${formatTimestampNow()}`;
    const cc = adm.clinicalClearance;
    if (session.role === 'doctor') {
      if (payload.doctorClearanceStatus) {
        cc.doctorClearanceStatus = payload.doctorClearanceStatus;
        if (payload.doctorClearanceStatus === 'Clinically Cleared') {
          cc.doctorClearedBy = session.name;
          cc.doctorClearedAt = nowLabel;
          cc.pendingProceduresOrTests = [];
          for (const item of adm.checklist) {
            if (item.ownerRole === 'doctor') item.status = 'completed';
          }
        }
      }
      if (payload.doctorAssessment) cc.doctorAssessment = payload.doctorAssessment;
      if (payload.pendingProceduresOrTests) cc.pendingProceduresOrTests = payload.pendingProceduresOrTests;
      if (payload.dischargeInstructions) adm.summary.dischargeInstructions = payload.dischargeInstructions;
      if (payload.diagnosisSummary) adm.summary.diagnosisSummary = payload.diagnosisSummary;
      if (payload.followUpAppointment) adm.summary.followUpAppointment = payload.followUpAppointment;
    } else if (session.role === 'nurse') {
      if (payload.nursingClearanceStatus) {
        cc.nursingClearanceStatus = payload.nursingClearanceStatus;
        if (payload.nursingClearanceStatus === 'Cleared') {
          cc.nursingClearedBy = session.name;
          cc.nursingClearedAt = nowLabel;
          const nItem = adm.checklist.find((c) => c.id === 'chk-nursing');
          if (nItem) nItem.status = 'completed';
        }
      }
      if (payload.pendingReportsOrDocuments) {
        cc.pendingReportsOrDocuments = payload.pendingReportsOrDocuments;
      }
    } else {
      throw new Error('Only treating doctors or ward nurses can update clinical clearances');
    }
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async submitRequest(
    token: string,
    admissionId: string,
    payload: { requestType: DischargeRequestType; message?: string }
  ): Promise<{ request: DischargeRequest; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/requests`,
        { method: 'POST', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'patient' && session.role !== 'caregiver') {
      throw new Error('Only the patient or an authorised caregiver can submit a discharge request');
    }
    const nowLabel = `Today, ${formatTimestampNow()}`;
    const req: DischargeRequest = {
      id: `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      admissionId: adm.admissionId,
      patientName: adm.patientName,
      requestedByName: session.name,
      requestedByRole: session.role,
      requestType: payload.requestType,
      message: payload.message,
      status: 'Submitted',
      submittedAt: nowLabel,
      updatedAt: nowLabel,
    };
    adm.requests.unshift(req);
    recalculateAdmissionState(adm);
    return { request: req, admission: serializeAdmissionForSession(adm, session) };
  },

  async respondToRequest(
    token: string,
    admissionId: string,
    requestId: string,
    payload: { status: DischargeRequestStatus; staffResponse?: string }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/requests/${encodeURIComponent(
          requestId
        )}`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (!isStaffRole(session.role)) throw new Error('Staff access required');
    const target = adm.requests.find((r) => r.id === requestId);
    if (!target) throw new Error('Request not found');
    target.status = payload.status;
    target.updatedAt = `Today, ${formatTimestampNow()}`;
    if (payload.staffResponse) {
      target.staffResponse = payload.staffResponse;
      target.respondedBy = session.name;
      target.respondedByRole = session.role;
    }
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateChecklistItem(
    token: string,
    admissionId: string,
    itemId: string,
    payload: { status: ChecklistItemStatus; blockedReason?: string }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/checklist/${encodeURIComponent(
          itemId
        )}`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (!isStaffRole(session.role)) throw new Error('Staff access required');
    const item = adm.checklist.find((c) => c.id === itemId);
    if (!item) throw new Error('Checklist item not found');
    item.status = payload.status;
    item.blockedReason = payload.blockedReason;
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateInsurance(
    token: string,
    admissionId: string,
    payload: {
      coverageVerificationStatus?: CoverageVerificationStatus;
      claimStatus?: ClaimStatus;
      cashlessStatus?: CashlessStatus;
      networkHospitalVerified?: boolean;
      cashlessEligible?: boolean;
      pendingDocuments?: string[];
      coverageSummary?: string;
      statusReason?: string;
      requestedAmount?: number;
      approvedAmount?: number;
      notApprovedAmount?: number;
      pendingAmount?: number;
    }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/insurance`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'insurance') throw new Error('Insurance staff access required');
    Object.assign(adm.insurance, payload);
    adm.insurance.lastInsurerUpdate = `Today, ${formatTimestampNow()}`;
    adm.insurance.verifiedBy = session.name;
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateBill(
    token: string,
    admissionId: string,
    payload: {
      billStatus?: BillStatus;
      lineItems?: Partial<BillLineItemBreakdown>;
      depositsPaid?: number;
      verifiedAdjustments?: number;
      verifiedAdjustmentsNote?: string;
      allowPartialPayment?: boolean;
    }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/bill`,
        { method: 'PATCH', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'billing') throw new Error('Billing staff access required');
    if (payload.lineItems) Object.assign(adm.bill.lineItems, payload.lineItems);
    if (payload.depositsPaid !== undefined) adm.bill.depositsPaid = payload.depositsPaid;
    if (payload.verifiedAdjustments !== undefined) {
      adm.bill.verifiedAdjustments = payload.verifiedAdjustments;
    }
    if (payload.billStatus) {
      adm.bill.billStatus = payload.billStatus;
      adm.bill.generatedAt = `Today, ${formatTimestampNow()}`;
      adm.bill.generatedBy = session.name;
    }
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateBilling(
    token: string,
    admissionId: string,
    billingClearanceStatus: BillingClearanceStatus
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/billing`,
        { method: 'PATCH', token, body: JSON.stringify({ billingClearanceStatus }) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'billing') throw new Error('Billing staff access required');
    adm.billingClearanceStatus = billingClearanceStatus;
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async initiatePayment(
    token: string,
    admissionId: string,
    payload: { amount: number; method: PaymentMethod; idempotencyKey: string }
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/initiate`,
        { method: 'POST', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    const tx = createNewPaymentTransaction(
      payload.amount,
      payload.method,
      payload.idempotencyKey,
      session.name,
      session.role
    );
    adm.payments.unshift(tx);
    recalculateAdmissionState(adm);
    return { transaction: tx, admission: serializeAdmissionForSession(adm, session) };
  },

  async verifyPayment(
    token: string,
    admissionId: string,
    paymentId: string,
    payload: { simulateGatewayOutcome?: 'succeeded' | 'failed' } = {}
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/${encodeURIComponent(
          paymentId
        )}/verify`,
        { method: 'POST', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    const tx = adm.payments.find((p) => p.id === paymentId);
    if (!tx) throw new Error('Payment transaction not found');
    const nowLabel = `Today, ${formatTimestampNow()}`;
    if (payload.simulateGatewayOutcome === 'failed') {
      tx.status = 'Failed';
      tx.verifiedAt = nowLabel;
      tx.failureReason = 'Gateway authorization declined by issuing bank.';
    } else {
      tx.status = 'Succeeded';
      tx.verifiedAt = nowLabel;
      tx.gatewayReference = generateGatewayReference();
      tx.receiptNumber = generateReceiptNumber();
    }
    recalculateAdmissionState(adm);
    return { transaction: tx, admission: serializeAdmissionForSession(adm, session) };
  },

  async confirmDeskPayment(
    token: string,
    admissionId: string,
    amount: number
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/staff-confirm`,
        { method: 'POST', token, body: JSON.stringify({ amount }) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    const tx = createNewPaymentTransaction(
      amount,
      'Hospital Billing Desk',
      `DESK-${Date.now()}`,
      session.name,
      session.role
    );
    tx.status = 'Succeeded';
    tx.verifiedAt = `Today, ${formatTimestampNow()}`;
    tx.gatewayReference = generateGatewayReference();
    tx.receiptNumber = generateReceiptNumber();
    adm.payments.unshift(tx);
    recalculateAdmissionState(adm);
    return { transaction: tx, admission: serializeAdmissionForSession(adm, session) };
  },

  async completeDischarge(
    token: string,
    admissionId: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/complete-discharge`,
        { method: 'POST', token }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (session.role !== 'doctor' && session.role !== 'admin') {
      throw new Error('Only doctor or hospital admin can complete final discharge');
    }
    adm.summary.discharged = true;
    adm.summary.actualDischargeTimestamp = `Today, ${formatTimestampNow()}`;
    adm.summary.confirmedBy = session.name;
    adm.summary.confirmedByRole = session.role;
    recalculateAdmissionState(adm);
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async uploadDocument(
    token: string,
    admissionId: string,
    payload: {
      title: string;
      category: DischargeDocument['category'];
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      patientVisible: boolean;
    }
  ): Promise<{ document: DischargeDocument; admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/documents`,
        { method: 'POST', token, body: JSON.stringify(payload) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    const doc: DischargeDocument = {
      id: `DOC-${Date.now()}`,
      ...payload,
      uploadedAt: `Today, ${formatTimestampNow()}`,
      uploadedBy: session.name,
      uploadedByRole: session.role,
    };
    adm.documents.unshift(doc);
    return { document: doc, admission: serializeAdmissionForSession(adm, session) };
  },

  async addInternalNote(
    token: string,
    admissionId: string,
    note: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/notes`,
        { method: 'POST', token, body: JSON.stringify({ note }) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    if (!adm.internalNotes) adm.internalNotes = [];
    adm.internalNotes.unshift({
      id: `NOTE-${Date.now()}`,
      authorName: session.name,
      authorRole: session.role,
      note,
      createdAt: `Today, ${formatTimestampNow()}`,
    });
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async updateConsent(
    token: string,
    admissionId: string,
    caregiverConsentGranted: boolean
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/consent`,
        { method: 'PATCH', token, body: JSON.stringify({ caregiverConsentGranted }) }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    adm.caregiverConsentGranted = caregiverConsentGranted;
    return { admission: serializeAdmissionForSession(adm, session) };
  },

  async markNotificationsRead(
    token: string,
    admissionId: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    if (!useLocalFallback) {
      return apiFetch(
        `/api/discharge/admissions/${encodeURIComponent(admissionId)}/notifications/read`,
        { method: 'POST', token }
      );
    }
    const { adm, session } = getLocalAdmission(admissionId, token);
    for (const n of adm.notifications) n.read = true;
    return { admission: serializeAdmissionForSession(adm, session) };
  },
};
