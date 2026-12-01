---
phase: 33-driver-welcome-email-service
plan: 01
subsystem: notifications
tags: [email, transactional-email, onboarding, driver-registration, brevo, resend, nodemailer]
requires: []
provides:
  - "Generic sendTransactionalEmail({ to, subject, html, text }) transport engine in otpDeliveryService.js"
  - "XSS-safe multipart Driver Welcome Pack builder and async/bulk dispatchers in emailNotificationService.js"
  - "Non-blocking driver welcome email hook on POST /api/v1/auth/register"
  - "Direct /driver-login route alias in client/src/App.tsx"
affects:
  - server/src/services/otpDeliveryService.js
  - server/src/services/emailNotificationService.js
  - server/src/controllers/authController.js
  - client/src/App.tsx
  - server/tests/email_notification_service.test.js
tech-stack:
  added: []
  patterns:
    - "Brevo REST API -> Resend REST API -> Nodemailer SMTP 587/465 failover transport pipeline"
    - "Non-blocking setImmediate dispatch with try/catch error isolation"
    - "Table-based responsive HTML email with inline CSS and plaintext alternative"
key-files:
  created:
    - server/src/services/emailNotificationService.js
    - server/tests/email_notification_service.test.js
  modified:
    - server/src/services/otpDeliveryService.js
    - server/src/controllers/authController.js
    - client/src/App.tsx
decisions:
  - "Resolved CTA base URL strictly from CLIENT_ORIGIN (first comma-separated origin, trailing slashes stripped, fallback http://localhost:5173) per plan-checker note"
  - "Gated DEV_PREVIEW on process.env credentials and excluded NODE_ENV=test with ALLOW_TEST_EMAIL_SEND=true so test suites can exercise sendTransactionalEmail mocks cleanly"
metrics:
  duration: "~4m 24s"
  completed: "2026-12-01"
status: complete
actuals:
  tasks: 5
  commits: 4
---

# Phase 33 Plan 01: Transactional Email Engine & Driver Registration Hook Summary

**Refactored `otpDeliveryService.js` to export a generic `sendTransactionalEmail` relay primitive, built `emailNotificationService.js` for XSS-safe multipart Driver Welcome Packs with dev/test preview guards, wired non-blocking `setImmediate` dispatch into `POST /api/v1/auth/register`, and added the `/driver-login` SPA route.**

## Accomplishments

- **Task 1 (`896a017`):** Extracted `sendTransactionalEmail({ to, subject, html, text })` in `server/src/services/otpDeliveryService.js` supporting Brevo REST API v3, Resend REST API, and Nodemailer SMTP 587→465 SSL failover, while keeping `sendEmailOtp(toEmail, code, purpose)` backward-compatible for OTP error codes (`EMAIL_OTP_UNCONFIGURED`, `OTP_DELIVERY_FAILED`) and Jest spies.
- **Task 2 (`2f76e6f`):** Created `server/src/services/emailNotificationService.js` with `escapeHtml`, `resolveClientOrigin` (using `CLIENT_ORIGIN` first comma-separated origin, fallback `http://localhost:5173`), `hasExplicitEmailCredentials`, `buildDriverWelcomeEmail` (responsive 600px table HTML + plaintext, Account Summary, `/driver-login` CTA, 3-Step Driver Shift Startup Guide, and `Rasulgarh Logistics Hub` footer), `dispatchDriverWelcomeEmail`, `sendDriverWelcomeEmail`, and chunked `sendBulkDriverWelcomeEmails` (`BATCH_SIZE = 5`, `BATCH_DELAY_MS = 1000`).
- **Task 3 (`8a52f99`):** Hooked `emailNotificationService.sendDriverWelcomeEmail(...)` inside a local `try/catch` in `server/src/controllers/authController.js:register` right before `res.status(201).json(...)` without awaiting delivery.
- **Task 4 (`8a52f99`):** Added `<Route path="/driver-login" element={<LoginPage />} />` in `client/src/App.tsx`.
- **Task 5 (`065fe23`):** Created `server/tests/email_notification_service.test.js` covering template rendering, XSS escaping, `Pending Verification` fallback, `CLIENT_ORIGIN` normalization, `TEST_PREVIEW`/`DEV_PREVIEW` guards, Brevo→Resend fallback, and non-blocking `POST /api/v1/auth/register` integration.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed `ALLOW_TEST_EMAIL_SEND=true` falling through into `DEV_PREVIEW` guard**
- **Found during:** Task 5 verification (`server/tests/email_notification_service.test.js`)
- **Issue:** When `NODE_ENV === 'test'` and `process.env.ALLOW_TEST_EMAIL_SEND === 'true'`, `dispatchDriverWelcomeEmail` bypassed the `TEST_PREVIEW` guard and then matched `env.NODE_ENV !== 'production' && !hasExplicitEmailCredentials()`, returning `DEV_PREVIEW` instead of invoking `otpDeliveryService.sendTransactionalEmail`.
- **Fix:** Added `!(env.NODE_ENV === 'test' && process.env.ALLOW_TEST_EMAIL_SEND === 'true')` to the `DEV_PREVIEW` condition.
- **Files modified:** `server/src/services/emailNotificationService.js`
- **Commit:** `065fe23`

## Verification Results

- `npm --prefix server test -- tests/auth_otp_google.test.js tests/auth.test.js tests/email_notification_service.test.js`: **3 passed suites, 35 passed tests** (13 in `auth_otp_google.test.js`, 13 in `auth.test.js`, 9 in `email_notification_service.test.js`).
- `npm --prefix client run test` (`tsc --noEmit`): **passed (exit code 0)**.

## Self-Check: PASSED

- Created/modified files verified on disk (`server/src/services/otpDeliveryService.js`, `server/src/services/emailNotificationService.js`, `server/src/controllers/authController.js`, `client/src/App.tsx`, `server/tests/email_notification_service.test.js`).
- Commits verified in git history (`896a017`, `2f76e6f`, `8a52f99`, `065fe23`).
