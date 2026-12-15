# CareNest Discharge & Insurance API Specification

All endpoints are served under `/api/*` by `server.ts` and enforce signed `Authorization: Bearer <token>` session authentication, strict multi-hospital tenant isolation (`session.hospitalId === admission.hospitalId`), caregiver consent filtering, input validation, and immutable audit logging.

## Authentication
- `POST /api/auth/demo-session` — Issues a server-signed HMAC-SHA256 Bearer token for an authorised demo persona (`patient`, `caregiver`, `doctor`, `nurse`, `billing`, `insurance`, `admin`) scoped to `hosp-aster-care` when `APP_MODE=demo`.
- `GET /api/auth/session` — Verifies the Bearer token and returns the active session context.

## Discharge Overview & Tracker
- `GET /api/discharge/admissions` — Lists admissions accessible to the authenticated role within `session.hospitalId` (patients/caregivers see only their authorised admission IDs; internal staff notes and audit logs are stripped for non-staff roles).
- `GET /api/discharge/admissions/:admissionId` — Returns the full discharge, insurance, checklist, requests, documents, and consent-filtered notifications for the admission.
- `PATCH /api/discharge/admissions/:admissionId/estimate` — **Doctor or Hospital Admin only** (preferring treating doctor; cannot bypass clinical clearance). Updates `estimatedDischargeDate`, `estimatedDischargeTime`, and `estimateExplanation`.
- `PATCH /api/discharge/admissions/:admissionId/stage` — Updates `stage`. Clinical stages and marking `clinicalClearanceCompleted` require **Doctor** permission; `discharge_completed` is blocked unless clinical clearance, billing clearance, insurance processing, and all required checklist items are completed.

## Discharge Requests
- `POST /api/discharge/admissions/:admissionId/requests` — **Patient or Authorised Caregiver** (`caregiverConsentGranted` required for caregiver). Generates a unique `REQ-...` ID, stores timestamp, notifies hospital staff, and never alters clinical discharge status.
- `PATCH /api/discharge/admissions/:admissionId/requests/:requestId` — **Hospital Staff only**. Updates request status (`Received by hospital`, `Under review`, `Staff responded`, `Resolved`) and attaches staff response, notifying patient/caregiver.

## Discharge Checklist
- `PATCH /api/discharge/admissions/:admissionId/checklist/:itemId` — Role-gated per item `ownerRole`:
  - `doctor`: Doctor's discharge order, Discharge summary, Final medication reconciliation, Investigation reports, Follow-up appointment details.
  - `nurse`: Nursing clearance, Patient/caregiver instructions, Final document handover.
  - `billing`: Billing clearance.
  - `insurance`: Insurance processing status.

## Insurance & Billing
- `PATCH /api/discharge/admissions/:admissionId/insurance` — **Insurance Staff only**. Updates coverage verification, cashless status, claim status, approved/not-approved/pending amounts, and status reason.
- `PATCH /api/discharge/admissions/:admissionId/billing` — **Billing Staff only**. Updates `billingClearanceStatus` and billing checklist sync.

## Documents, Internal Notes, Consent & Notifications
- `POST /api/discharge/admissions/:admissionId/documents` — **Doctor, Nurse, Billing, Insurance, or Admin**. Validates MIME allowlist (`application/pdf`, `image/png`, `image/jpeg`), size <= 5MB, and sanitized filenames.
- `POST /api/discharge/admissions/:admissionId/notes` — **Hospital Staff only**. Appends internal staff-only notes.
- `PATCH /api/discharge/admissions/:admissionId/consent` — **Patient or Hospital Admin**. Toggles `caregiverConsentGranted` for caregiver notifications & requests.
- `POST /api/discharge/admissions/:admissionId/notifications/read` — Marks visible notifications read.
