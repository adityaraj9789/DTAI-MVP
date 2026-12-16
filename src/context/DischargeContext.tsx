import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dischargeApi } from '../services/dischargeApi';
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
import { useCare } from './CareContext';

interface DischargeContextValue {
  session: AuthSession | null;
  mode: 'demo' | 'live';
  demoModeEnabled: boolean;
  admissions: DischargeAdmissionRecord[];
  activeAdmission: DischargeAdmissionRecord | null;
  selectedAdmissionId: string;
  setSelectedAdmissionId: (id: string) => void;
  loading: boolean;
  error: string | null;
  isStaff: boolean;
  requestModalOpen: boolean;
  setRequestModalOpen: (open: boolean) => void;
  switchDemoRole: (role: UserRole) => Promise<boolean>;
  resetDemoEnvironment: () => Promise<boolean>;
  refreshAdmissions: () => Promise<void>;
  submitDischargeRequest: (
    requestType: DischargeRequestType,
    message?: string
  ) => Promise<DischargeRequest | null>;
  respondToRequest: (
    requestId: string,
    status: DischargeRequestStatus,
    staffResponse?: string
  ) => Promise<boolean>;
  updateEstimate: (
    estimatedDischargeDate: string | null,
    estimatedDischargeTime: string | null,
    estimateExplanation: string
  ) => Promise<boolean>;
  updateClinicalClearance: (payload: {
    doctorClearanceStatus?: DoctorClearanceStatus;
    doctorAssessment?: string;
    pendingProceduresOrTests?: string[];
    nursingClearanceStatus?: NursingClearanceStatus;
    pendingReportsOrDocuments?: string[];
    blockedReason?: string;
    diagnosisSummary?: string;
    dischargeInstructions?: string;
    followUpAppointment?: string;
  }) => Promise<boolean>;
  updateChecklistItem: (
    itemId: string,
    status: ChecklistItemStatus,
    blockedReason?: string
  ) => Promise<boolean>;
  updateInsurance: (payload: {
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
  }) => Promise<boolean>;
  updateBill: (payload: {
    billStatus?: BillStatus;
    lineItems?: Partial<BillLineItemBreakdown>;
    depositsPaid?: number;
    verifiedAdjustments?: number;
    verifiedAdjustmentsNote?: string;
    allowPartialPayment?: boolean;
  }) => Promise<boolean>;
  updateBilling: (status: BillingClearanceStatus) => Promise<boolean>;
  initiateAndVerifyPayment: (payload: {
    amount: number;
    method: PaymentMethod;
    idempotencyKey: string;
    simulateGatewayOutcome?: 'succeeded' | 'failed';
  }) => Promise<PaymentTransaction | null>;
  confirmDeskPayment: (amount: number) => Promise<PaymentTransaction | null>;
  completeDischarge: () => Promise<boolean>;
  uploadDocument: (payload: {
    title: string;
    category: DischargeDocument['category'];
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    patientVisible: boolean;
  }) => Promise<boolean>;
  addInternalNote: (note: string) => Promise<boolean>;
  updateConsent: (granted: boolean) => Promise<boolean>;
  markNotificationsRead: () => Promise<void>;
}

const DischargeContext = createContext<DischargeContextValue | null>(null);

export function DischargeProvider({ children }: { children: React.ReactNode }) {
  const { showToast, resetDemoData } = useCare();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [mode, setMode] = useState<'demo' | 'live'>('demo');
  const [demoModeEnabled, setDemoModeEnabled] = useState<boolean>(false);
  const [admissions, setAdmissions] = useState<DischargeAdmissionRecord[]>([]);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>('ADM-2026-402B');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState<boolean>(false);

  const loadWithSession = useCallback(async (activeSession: AuthSession) => {
    const res = await dischargeApi.listAdmissions(activeSession.token);
    setMode(res.mode);
    setAdmissions(res.admissions);
    setSelectedAdmissionId((prev) => {
      if (res.admissions.some((a) => a.admissionId === prev)) return prev;
      return res.admissions[0]?.admissionId ?? prev;
    });
  }, []);

  const switchDemoRole = useCallback(
    async (role: UserRole): Promise<boolean> => {
      try {
        setLoading(true);
        setError(null);
        const newSession = await dischargeApi.createDemoSession(role);
        setSession(newSession);
        await loadWithSession(newSession);
        showToast(`Demo panel active: ${newSession.roleLabel}`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to switch demo role';
        setError(msg);
        showToast(msg);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [loadWithSession, showToast]
  );

  const resetDemoEnvironment = useCallback(async (): Promise<boolean> => {
    if (!session) return false;
    try {
      setLoading(true);
      await dischargeApi.resetDemoStore(session.token);
      resetDemoData();
      await loadWithSession(session);
      showToast('Demo data reset to clean baseline');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reset demo data');
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadWithSession, resetDemoData, session, showToast]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        setLoading(true);
        const caps = await dischargeApi.getCapabilities();
        if (cancelled) return;
        setMode(caps.mode);
        setDemoModeEnabled(caps.demoModeEnabled);

        if (caps.demoModeEnabled) {
          const initialSession = await dischargeApi.createDemoSession('patient');
          if (cancelled) return;
          setSession(initialSession);
          await loadWithSession(initialSession);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to connect to SwasthyaLink server');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [loadWithSession]);

  const refreshAdmissions = useCallback(async () => {
    if (!session) return;
    try {
      await loadWithSession(session);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to refresh discharge data');
    }
  }, [loadWithSession, session, showToast]);

  const replaceAdmission = (updated: DischargeAdmissionRecord) => {
    setAdmissions((prev) =>
      prev.map((a) => (a.admissionId === updated.admissionId ? updated : a))
    );
  };

  const activeAdmission =
    admissions.find((a) => a.admissionId === selectedAdmissionId) ?? admissions[0] ?? null;

  const isStaff = Boolean(
    session &&
      (session.role === 'doctor' ||
        session.role === 'nurse' ||
        session.role === 'staff' ||
        session.role === 'billing' ||
        session.role === 'insurance' ||
        session.role === 'admin' ||
        session.role === 'super_admin')
  );

  const submitDischargeRequest = async (
    requestType: DischargeRequestType,
    message?: string
  ): Promise<DischargeRequest | null> => {
    if (!session || !activeAdmission) return null;
    try {
      const res = await dischargeApi.submitRequest(session.token, activeAdmission.admissionId, {
        requestType,
        message,
      });
      replaceAdmission(res.admission);
      showToast(`Request ${res.request.id} submitted`);
      return res.request;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit request');
      return null;
    }
  };

  const respondToRequest = async (
    requestId: string,
    status: DischargeRequestStatus,
    staffResponse?: string
  ): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.respondToRequest(
        session.token,
        activeAdmission.admissionId,
        requestId,
        { status, staffResponse }
      );
      replaceAdmission(res.admission);
      showToast(`Request ${requestId} updated to ${status}`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update request');
      return false;
    }
  };

  const updateEstimate = async (
    estimatedDischargeDate: string | null,
    estimatedDischargeTime: string | null,
    estimateExplanation: string
  ): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateEstimate(session.token, activeAdmission.admissionId, {
        estimatedDischargeDate,
        estimatedDischargeTime,
        estimateExplanation,
      });
      replaceAdmission(res.admission);
      showToast('Expected discharge estimate updated');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update estimate');
      return false;
    }
  };

  const updateClinicalClearance = async (payload: {
    doctorClearanceStatus?: DoctorClearanceStatus;
    doctorAssessment?: string;
    pendingProceduresOrTests?: string[];
    nursingClearanceStatus?: NursingClearanceStatus;
    pendingReportsOrDocuments?: string[];
    blockedReason?: string;
    diagnosisSummary?: string;
    dischargeInstructions?: string;
    followUpAppointment?: string;
  }): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateClinicalClearance(
        session.token,
        activeAdmission.admissionId,
        payload
      );
      replaceAdmission(res.admission);
      showToast('Clinical clearance status updated');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update clinical clearance');
      return false;
    }
  };

  const updateChecklistItem = async (
    itemId: string,
    status: ChecklistItemStatus,
    blockedReason?: string
  ): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateChecklistItem(
        session.token,
        activeAdmission.admissionId,
        itemId,
        { status, blockedReason }
      );
      replaceAdmission(res.admission);
      showToast('Checklist item updated');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action not permitted for your role');
      return false;
    }
  };

  const updateInsurance = async (payload: {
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
  }): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateInsurance(
        session.token,
        activeAdmission.admissionId,
        payload
      );
      replaceAdmission(res.admission);
      showToast('Insurance verification updated');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update insurance');
      return false;
    }
  };

  const updateBill = async (payload: {
    billStatus?: BillStatus;
    lineItems?: Partial<BillLineItemBreakdown>;
    depositsPaid?: number;
    verifiedAdjustments?: number;
    verifiedAdjustmentsNote?: string;
    allowPartialPayment?: boolean;
  }): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateBill(
        session.token,
        activeAdmission.admissionId,
        payload
      );
      replaceAdmission(res.admission);
      showToast('Hospital bill updated');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update hospital bill');
      return false;
    }
  };

  const updateBilling = async (status: BillingClearanceStatus): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateBilling(
        session.token,
        activeAdmission.admissionId,
        status
      );
      replaceAdmission(res.admission);
      showToast(`Billing status updated to ${status}`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update billing');
      return false;
    }
  };

  const initiateAndVerifyPayment = async (payload: {
    amount: number;
    method: PaymentMethod;
    idempotencyKey: string;
    simulateGatewayOutcome?: 'succeeded' | 'failed';
  }): Promise<PaymentTransaction | null> => {
    if (!session || !activeAdmission) return null;
    try {
      const initRes = await dischargeApi.initiatePayment(
        session.token,
        activeAdmission.admissionId,
        {
          amount: payload.amount,
          method: payload.method,
          idempotencyKey: payload.idempotencyKey,
        }
      );
      replaceAdmission(initRes.admission);

      if (initRes.transaction.status !== 'Processing') {
        return initRes.transaction;
      }

      // Brief realistic gateway verification window, resolved strictly on server
      await new Promise((r) => window.setTimeout(r, 750));

      const verRes = await dischargeApi.verifyPayment(
        session.token,
        activeAdmission.admissionId,
        initRes.transaction.id,
        { simulateGatewayOutcome: payload.simulateGatewayOutcome }
      );
      replaceAdmission(verRes.admission);
      showToast(
        verRes.transaction.status === 'Succeeded'
          ? `Payment confirmed (${verRes.transaction.receiptNumber})`
          : 'Payment authorization failed'
      );
      return verRes.transaction;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment processing failed');
      return null;
    }
  };

  const confirmDeskPayment = async (amount: number): Promise<PaymentTransaction | null> => {
    if (!session || !activeAdmission) return null;
    try {
      const res = await dischargeApi.confirmDeskPayment(
        session.token,
        activeAdmission.admissionId,
        amount
      );
      replaceAdmission(res.admission);
      showToast(`Desk payment verified (${res.transaction.receiptNumber})`);
      return res.transaction;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to confirm desk payment');
      return null;
    }
  };

  const completeDischarge = async (): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.completeDischarge(
        session.token,
        activeAdmission.admissionId
      );
      replaceAdmission(res.admission);
      showToast('Patient discharge completed & summary published');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Discharge completion blocked');
      return false;
    }
  };

  const uploadDocument = async (payload: {
    title: string;
    category: DischargeDocument['category'];
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    patientVisible: boolean;
  }): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.uploadDocument(
        session.token,
        activeAdmission.admissionId,
        payload
      );
      replaceAdmission(res.admission);
      showToast(`Document "${res.document.title}" uploaded`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to upload document');
      return false;
    }
  };

  const addInternalNote = async (note: string): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.addInternalNote(
        session.token,
        activeAdmission.admissionId,
        note
      );
      replaceAdmission(res.admission);
      showToast('Internal staff note added');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save internal note');
      return false;
    }
  };

  const updateConsent = async (granted: boolean): Promise<boolean> => {
    if (!session || !activeAdmission) return false;
    try {
      const res = await dischargeApi.updateConsent(
        session.token,
        activeAdmission.admissionId,
        granted
      );
      replaceAdmission(res.admission);
      showToast(granted ? 'Caregiver consent enabled' : 'Caregiver consent restricted');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update consent');
      return false;
    }
  };

  const markNotificationsRead = async () => {
    if (!session || !activeAdmission) return;
    try {
      const res = await dischargeApi.markNotificationsRead(
        session.token,
        activeAdmission.admissionId
      );
      replaceAdmission(res.admission);
    } catch {
      // Ignore silent read sync error
    }
  };

  return (
    <DischargeContext.Provider
      value={{
        session,
        mode,
        demoModeEnabled,
        admissions,
        activeAdmission,
        selectedAdmissionId,
        setSelectedAdmissionId,
        loading,
        error,
        isStaff,
        requestModalOpen,
        setRequestModalOpen,
        switchDemoRole,
        resetDemoEnvironment,
        refreshAdmissions,
        submitDischargeRequest,
        respondToRequest,
        updateEstimate,
        updateClinicalClearance,
        updateChecklistItem,
        updateInsurance,
        updateBill,
        updateBilling,
        initiateAndVerifyPayment,
        confirmDeskPayment,
        completeDischarge,
        uploadDocument,
        addInternalNote,
        updateConsent,
        markNotificationsRead,
      }}
    >
      {children}
    </DischargeContext.Provider>
  );
}

export function useDischarge() {
  const ctx = useContext(DischargeContext);
  if (!ctx) {
    throw new Error('useDischarge must be used inside DischargeProvider');
  }
  return ctx;
}
