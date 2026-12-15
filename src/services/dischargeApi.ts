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

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const dischargeApi = {
  getCapabilities(): Promise<{ mode: 'demo' | 'live'; demoModeEnabled: boolean }> {
    return apiFetch('/api/auth/capabilities');
  },

  createDemoSession(role: UserRole): Promise<AuthSession> {
    return apiFetch<AuthSession>('/api/auth/demo-session', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  },

  resetDemoStore(token: string): Promise<{ ok: boolean; message: string }> {
    return apiFetch('/api/auth/demo-reset', {
      method: 'POST',
      token,
    });
  },

  listAdmissions(token: string): Promise<{
    mode: 'demo' | 'live';
    admissions: DischargeAdmissionRecord[];
  }> {
    return apiFetch('/api/discharge/admissions', { token });
  },

  getAdmission(
    token: string,
    admissionId: string
  ): Promise<{ mode: 'demo' | 'live'; admission: DischargeAdmissionRecord }> {
    return apiFetch(`/api/discharge/admissions/${encodeURIComponent(admissionId)}`, {
      token,
    });
  },

  updateEstimate(
    token: string,
    admissionId: string,
    payload: {
      estimatedDischargeDate: string | null;
      estimatedDischargeTime: string | null;
      estimateExplanation: string;
    }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/estimate`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  updateClinicalClearance(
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
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/clinical-clearance`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  submitRequest(
    token: string,
    admissionId: string,
    payload: { requestType: DischargeRequestType; message?: string }
  ): Promise<{ request: DischargeRequest; admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/requests`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  respondToRequest(
    token: string,
    admissionId: string,
    requestId: string,
    payload: { status: DischargeRequestStatus; staffResponse?: string }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/requests/${encodeURIComponent(
        requestId
      )}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  updateChecklistItem(
    token: string,
    admissionId: string,
    itemId: string,
    payload: { status: ChecklistItemStatus; blockedReason?: string }
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/checklist/${encodeURIComponent(
        itemId
      )}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  updateInsurance(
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
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/insurance`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  updateBill(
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
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/bill`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  updateBilling(
    token: string,
    admissionId: string,
    billingClearanceStatus: BillingClearanceStatus
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/billing`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ billingClearanceStatus }),
      }
    );
  },

  initiatePayment(
    token: string,
    admissionId: string,
    payload: { amount: number; method: PaymentMethod; idempotencyKey: string }
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/initiate`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  verifyPayment(
    token: string,
    admissionId: string,
    paymentId: string,
    payload: { simulateGatewayOutcome?: 'succeeded' | 'failed' } = {}
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/${encodeURIComponent(
        paymentId
      )}/verify`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  confirmDeskPayment(
    token: string,
    admissionId: string,
    amount: number
  ): Promise<{ transaction: PaymentTransaction; admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/payments/staff-confirm`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ amount }),
      }
    );
  },

  completeDischarge(
    token: string,
    admissionId: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/complete-discharge`,
      {
        method: 'POST',
        token,
      }
    );
  },

  uploadDocument(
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
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/documents`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  addInternalNote(
    token: string,
    admissionId: string,
    note: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/notes`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ note }),
      }
    );
  },

  updateConsent(
    token: string,
    admissionId: string,
    caregiverConsentGranted: boolean
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/consent`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ caregiverConsentGranted }),
      }
    );
  },

  markNotificationsRead(
    token: string,
    admissionId: string
  ): Promise<{ admission: DischargeAdmissionRecord }> {
    return apiFetch(
      `/api/discharge/admissions/${encodeURIComponent(admissionId)}/notifications/read`,
      {
        method: 'POST',
        token,
      }
    );
  },
};
