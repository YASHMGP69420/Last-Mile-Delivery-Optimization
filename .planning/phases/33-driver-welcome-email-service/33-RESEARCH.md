# Phase 33: Driver & User Registration Welcome Email Service - Research

**Researched:** 2026-11-30
**Domain:** Transactional Email Delivery, Multipart HTML Email Templating, Asynchronous Dispatch & Bulk Rate-Limited Batching (Node.js / Express / React)
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
1. **Trigger Points:**
   - **Primary Trigger (Self-Registration):**
     - Triggers on successful driver self-registration via `POST /api/v1/auth/register`.
     - Once user and driver records are persisted in MongoDB, the welcome email is queued.
   - **Bulk CSV Import Integration:**
     - Added an optional toggle/checkbox in the Driver CSV Import modal: `"Send welcome onboarding email to imported drivers"`.
     - When enabled, `POST /api/v1/drivers/import-csv` receives `sendWelcomeEmail: true` and queues welcome emails for valid newly-created driver accounts using background batching to respect provider rate limits.
   - **Scope Restriction:**
     - Dedicated strictly to driver onboarding as selected during discussion. (Staff/Admin provisioning emails deferred to future backlog).

2. **Email Content & Layout ("Complete Driver Welcome Pack"):**
   - **Header & Warm Greeting:**
     - SmartRoute logistics brand wordmark.
     - Warm welcome: `"Welcome to the SmartRoute Logistics Team, {{name}}!"`
   - **Account Summary Card:**
     - Full Name
     - Registered Email Address
     - Contact Phone Number
     - Driver License Number
     - System Driver ID / Registration Timestamp
   - **Primary Action Call-to-Action (CTA):**
     - High-contrast button: `[ Access Driver Handheld Cockpit ]` linking directly to `/driver-login` (derived from `CLIENT_ORIGIN` / `VITE_API_URL` environment configuration).
   - **3-Step Driver Shift Startup Guide:**
     - **Step 1: Shift Clock-In & Inspection** — Start your daily shift in the mobile cockpit and complete the mandatory pre-trip odometer & vehicle checklist.
     - **Step 2: Review Dispatched Route** — Access your optimized multi-stop route with Google Maps turn-by-turn navigation and delivery time windows.
     - **Step 3: Proof of Delivery (POD)** — Complete consignments seamlessly using camera photo proof or customer OTP verification.
   - **Support & Dispatch Desk Footer:**
     - Central Depot Dispatch contact info (Rasulgarh Logistics Depot).
     - Automated notification footer with unsubscribe/privacy notice.
   - **Multipart Rendering:**
     - Responsive HTML with inline styles compatible with modern email clients (Gmail, Apple Mail, Outlook).
     - Plaintext alternative for text-only clients and anti-spam deliverability score optimization.

3. **Service Architecture & Reliability Guarantees:**
   - **Non-Blocking Asynchronous Queue:**
     - Email dispatch must occur asynchronously in the background (`setImmediate` / asynchronous promise execution).
     - The driver registration API response (`POST /api/v1/auth/register` -> `201 Created`) must remain snappy (<100ms) and must NEVER fail or hang if the third-party email provider experiences latency or temporary downtime.
   - **Multi-Provider Relay Integration:**
     - Leverage SmartRoute's existing resilient email transport stack in `otpDeliveryService.js`:
       1. **Brevo REST API (`BREVO_API_KEY`):** Direct HTTPS on port 443 (firewall-proof).
       2. **Resend REST API (`RESEND_API_KEY`):** Direct HTTPS fallback on port 443.
       3. **Nodemailer SMTP:** Dual-port fallback (Port 587 STARTTLS with auto-failover to Port 465 SSL).
       4. **Local Dev / Test Mode:** When credentials are absent in development (`NODE_ENV !== 'production'`), gracefully logs the formatted email preview to stdout without throwing errors.

### the agent's Discretion
- Exact separation/refactoring boundary between `otpDeliveryService.js` transport primitives and the new `emailNotificationService.js`.
- Specific chunk size and inter-chunk delay constants for bulk CSV email batching (recommended: 5 emails per chunk with 1000ms delay).
- Exact HTML table structure, inline CSS palette tokens, and plaintext layout formatting.
- Handling of the `/driver-login` CTA target vs existing `/login` route in `client/src/App.tsx` (see Open Questions).

### Deferred Ideas (OUT OF SCOPE)
- Staff/Admin provisioning welcome emails (`POST /api/v1/auth/users`).
- Persistent job queue infrastructure (BullMQ / Redis) — not required for current scale and no Redis dependency exists in stack.
</user_constraints>

---

## Executive Summary

SmartRoute already contains a multi-provider transactional email stack inside `server/src/services/otpDeliveryService.js` [VERIFIED: server/src/services/otpDeliveryService.js:113-290] supporting Brevo REST API v3 (Port 443 HTTPS), Resend REST API (Port 443 HTTPS), and Nodemailer SMTP (`^10.5.0`) with Port 587 STARTTLS and automatic Port 465 SSL failover. However, `otpDeliveryService.js` is tightly coupled to 6-digit OTP semantics: both `sendViaBrevoApi` and `sendViaResendApi` hardcode `subject: \`SmartRoute Verification Code: ${code}\`` [VERIFIED: server/src/services/otpDeliveryService.js:131,165], and `sendEmailOtp` synchronously throws `AppError` (`503 EMAIL_OTP_UNCONFIGURED` / `502 OTP_DELIVERY_FAILED`) so `otpService.js` can roll back `OtpToken` documents [VERIFIED: server/src/services/otpService.js:120-124].

To keep OTP delivery and transactional onboarding cleanly separated without duplicating transport logic, extract/export a generic `sendTransactionalEmail({ to, subject, html, text })` transport primitive from `otpDeliveryService.js` (leaving `sendEmailOtp` intact as a thin caller so all existing `jest.spyOn(otpDeliveryService, 'sendEmailOtp')` tests continue passing unchanged), and implement a dedicated `server/src/services/emailNotificationService.js` responsible for template generation, HTML escaping, dev/test fallback previewing, non-blocking `setImmediate` dispatch, and rate-limited bulk CSV batching.

Codebase inspection uncovered **three critical codebase constraints** the planner must account for immediately:
1. **Hardcoded SMTP Fallback Credentials in `env.js`:** `server/src/config/env.js` sets fallback values for `SMTP_HOST` (`'smtp-relay.brevo.com'`), `SMTP_USER` (`'c26766001@smtp-brevo.com'`), and `SMTP_PASS` (`defaultSmtpKey`) [VERIFIED: server/src/config/env.js:104-136]. Consequently, `isSmtpConfigured()` always returns `true` unless cleared in tests, meaning a naive check on `isSmtpConfigured()` in `NODE_ENV=test` or local dev would attempt real network SMTP connections to Brevo. `emailNotificationService.js` must treat `NODE_ENV === 'test'` (unless an explicit test flag/override is set) and unconfigured local dev (`!process.env.BREVO_API_KEY && !process.env.RESEND_API_KEY && !process.env.SMTP_USER`) as `DEV_PREVIEW` / `TEST_PREVIEW` mode rather than firing live SMTP sockets.
2. **CTA Route Mismatch (`/driver-login` vs `/login`):** `33-CONTEXT.md` specifies linking `[ Access Driver Handheld Cockpit ]` to `/driver-login`, but `client/src/App.tsx` only defines `<Route path="/login" element={<LoginPage />} />` [VERIFIED: client/src/App.tsx:71] and routes unknown paths through `<RootRedirect />` back to `/login` [VERIFIED: client/src/App.tsx:45,116]. Either add `<Route path="/driver-login" element={<LoginPage />} />` in `App.tsx` (recommended so `/driver-login` works directly) or link to `/login`.
3. **Comma-Separated `CLIENT_ORIGIN` Support:** `server/src/config/cors.js` parses `CLIENT_ORIGIN` as comma-separated origins [VERIFIED: server/src/config/cors.js:19-23]. Joining `env.CLIENT_ORIGIN` directly into a URL string would produce broken CTA links in multi-origin deployments; the URL resolver must extract the first normalized origin (`String(env.CLIENT_ORIGIN || '').split(',')[0].trim().replace(/\/+$/, '')`).

**Primary recommendation:** Export `sendTransactionalEmail` from `server/src/services/otpDeliveryService.js`, create `server/src/services/emailNotificationService.js` with XSS-safe multipart HTML+plaintext templates and `setImmediate` error-bounded dispatch, hook it into `authController.js:register` and `csvDriverImportService.js` (`sendWelcomeEmail` opt-in), add the `"Send welcome onboarding email to imported drivers"` checkbox to `client/src/pages/admin/DriversPage.tsx` (note exact path under `pages/admin/`), and add a `/driver-login` route alias in `client/src/App.tsx`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Multipart HTML & Plaintext Email Rendering | API / Backend (`emailNotificationService.js`) | — | Server owns canonical driver/user fields, `CLIENT_ORIGIN`, and `CANONICAL_DEPOT` metadata; templates must not be constructed client-side. |
| Provider Transport & Failover (Brevo -> Resend -> SMTP 587/465) | API / Backend (`otpDeliveryService.js`) | External Email Relays (HTTPS 443 / SMTP) | Reuses verified `getTransporter()`, Brevo v3, and Resend HTTPS integrations without duplicating credentials or TLS config. |
| Non-Blocking Registration Hook (`POST /api/v1/auth/register`) | API / Backend (`authController.js`) | — | Fires `setImmediate` after `Driver` & `User` persistence so HTTP `201 Created` returns in <100ms regardless of provider latency. |
| Bulk CSV Welcome Email Opt-In & Throttled Batching | API / Backend (`driverController.js`, `csvDriverImportService.js`) | Browser / Client (`DriversPage.tsx`, `client.ts`) | Client collects opt-in checkbox state; server validates rows, persists valid drivers, and chunks background dispatches under provider RPS caps. |
| Driver Login Route Alias (`/driver-login`) | Browser / Client (`App.tsx`) | — | Ensures email CTA link lands cleanly on `LoginPage` without relying on catch-all redirect behavior. |

---

## Standard Stack

### Core (Zero New Packages Required)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `nodemailer` | `^10.5.0` [VERIFIED: server/package.json:32] | SMTP transport (Port 587 STARTTLS + Port 465 SSL failover) | Already installed, cached transporter logic verified in `otpDeliveryService.js:61-107`. |
| Node.js native `fetch` | Node `v24.16.0` [VERIFIED: `node --version` output] | Brevo REST API v3 & Resend REST API HTTPS calls | Zero-dependency Port 443 HTTPS transport already used in `otpDeliveryService.js:121,156`. |
| `papaparse` | `^5.4.1` [VERIFIED: server/package.json:33] | CSV parsing in `csvDriverImportService.js` | Already integrated with `csvSanitizer.js` (CWE-1236 formula neutralization). |

### Supporting (Testing & UI — Already Installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `jest` | `^29.7.0` [VERIFIED: server/package.json:39] | Backend unit & integration runner | Server unit tests (`emailNotificationService`) and mocked transport tests. |
| `supertest` | `^6.3.4` [VERIFIED: server/package.json:42] | HTTP integration assertions | Testing `POST /api/v1/auth/register` and `POST /api/v1/drivers/import-csv`. |
| `vitest` + `@testing-library/react` | `^5.1.0` / `^16.3.3` [VERIFIED: client/package.json:38,54] | Frontend component unit tests | Verifying CSV import modal checkbox state and `FleetApi.importDriverCsv` payload. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Inline template literals in `emailNotificationService.js` | `mjml` / `handlebars` / `react-email` | Adds build complexity and external packages for a single transactional template; pure JS template builder with `escapeHtml` is zero-dependency, fast, and easy to unit-test. |
| `setImmediate` + chunked in-process batching | BullMQ + Redis worker | Stack has no Redis dependency (`package.json`, `render.yaml`); in-process `setImmediate` with `BATCH_SIZE=5` matches Phase 33 scope without infrastructure changes. |
| Exporting `sendTransactionalEmail` from `otpDeliveryService.js` | Duplicating Brevo/Resend/Nodemailer logic in `emailNotificationService.js` | Duplication risks drift on `SMTP_FROM`, `BREVO_API_KEY`, and Port 465 SSL fallback behavior. |

**Installation:**
```bash
# No new npm packages required — all dependencies already present in server/package.json and client/package.json
```

## Package Legitimacy Audit

No external packages are added in Phase 33. All transports (`nodemailer@^10.5.0`), test runners (`jest@^29.7.0`, `supertest@^6.3.4`, `vitest@^5.1.0`), and runtime primitives (Node.js `fetch`) are pre-existing dependencies in `server/package.json` and `client/package.json`.

---

## Technical Architecture

### System Architecture Diagram

```text
  [ Driver Self-Registration ]                 [ Admin Bulk CSV Import Modal ]
  POST /api/v1/auth/register                   client/src/pages/admin/DriversPage.tsx
               |                               (checkbox: sendWelcomeEmail = true/false)
               v                                                |
  authController.js:register                                    v
    1. Validate OTP & fields                   POST /api/v1/drivers/import-csv
    2. Save User + Driver (MongoDB)            driverController.js:importCsv
    3. Queue background email ----------------+                 |
    4. Return 201 Created (<100ms)            |                 v
                                              |  csvDriverImportService.js:processDriverCsv
                                              |    1. Parse & sanitize CSV rows
                                              |    2. If !dryRun: persist valid User+Driver
                                              |    3. Collect createdDrivers[]
                                              |    4. If !dryRun && sendWelcomeEmail:
                                              |       queue batch ----------------------+
                                              |    5. Return 200 OK summary             |
                                              v                                         v
                    +-------------------------------------------------------------------+
                    |  server/src/services/emailNotificationService.js                  |
                    |  - sendDriverWelcomeEmail(driver)  --> setImmediate(try/catch)    |
                    |  - sendBulkDriverWelcomeEmails(list) -> setImmediate(chunks of 5) |
                    |  - buildDriverWelcomeEmail(driver) -> { subject, html, text }     |
                    |  - If dev/test without explicit creds -> log preview & return     |
                    +-------------------------------------------------------------------+
                                              |
                                              v
                    +-------------------------------------------------------------------+
                    |  server/src/services/otpDeliveryService.js                        |
                    |  sendTransactionalEmail({ to, subject, html, text })              |
                    |    1. BREVO_API_KEY?  --> POST api.brevo.com/v3/smtp/email (443)  |
                    |    2. RESEND_API_KEY? --> POST api.resend.com/emails (443)        |
                    |    3. SMTP configured? -> Nodemailer 587 STARTTLS -> 465 SSL      |
                    +-------------------------------------------------------------------+
                                              | (errors caught inside boundary)
                                              v
                                  [ Console Error / Status Log ]
                                  (Never crashes HTTP request or Node process)
```

### Component Responsibilities & Target Files
| File | Role | Change Type |
|------|------|-------------|
| `server/src/services/otpDeliveryService.js` | Refactor `sendViaBrevoApi`, `sendViaResendApi`, and SMTP delivery into reusable `sendTransactionalEmail({ to, subject, html, text })`; keep `sendEmailOtp` delegating to it | Modify |
| `server/src/services/emailNotificationService.js` | Template builder (`buildDriverWelcomeEmail`), HTML escaping, dev/test fallback preview, `sendDriverWelcomeEmail`, `sendBulkDriverWelcomeEmails`, `dispatchDriverWelcomeEmail` | Create |
| `server/src/controllers/authController.js` | Call `emailNotificationService.sendDriverWelcomeEmail(...)` right before/at `res.status(201).json(...)` in `register` | Modify |
| `server/src/controllers/driverController.js` | Extract `sendWelcomeEmail = false` from `req.body` in `importCsv` and pass to `processDriverCsv` | Modify |
| `server/src/services/csvDriverImportService.js` | Accept `sendWelcomeEmail = false` in `options`; collect newly created driver records and trigger `sendBulkDriverWelcomeEmails` when `!dryRun && sendWelcomeEmail` | Modify |
| `client/src/api/client.ts` | Extend `FleetApi.importDriverCsv` options signature to `{ dryRun: boolean; sendWelcomeEmail?: boolean }` | Modify |
| `client/src/pages/admin/DriversPage.tsx` | Add `sendWelcomeEmail` checkbox state & UI in Bulk Import Drivers CSV Modal (`!isDryRun` guard) | Modify |
| `client/src/App.tsx` | Add `<Route path="/driver-login" element={<LoginPage />} />` alias (or align CTA path to `/login`) | Modify (Recommended) |

### Pattern 1: Clean Separation Between OTP Delivery and Transactional Notifications
**What:** `otpDeliveryService.js` exposes `sendTransactionalEmail({ to, subject, html, text })` as the shared transport engine, while `sendEmailOtp(toEmail, code, purpose)` remains unchanged in signature and error contract (`AppError` 503/502). `emailNotificationService.js` consumes `sendTransactionalEmail` inside an error-catching boundary.
**Why:**
1. Preserves `auth_otp_google.test.js` where tests mock `jest.spyOn(otpDeliveryService, 'sendEmailOtp')` [VERIFIED: server/tests/auth_otp_google.test.js:40-41,115,214,328] and expect `EMAIL_OTP_UNCONFIGURED` / `OTP_DELIVERY_FAILED` on OTP failure [VERIFIED: server/tests/auth_otp_google.test.js:278,301].
2. Keeps `otpDeliveryService.js` focused on OTP/transport primitives and `emailNotificationService.js` focused on presentation templates, XSS sanitization, non-blocking queueing, and bulk throttling.
3. Note on `otpDeliveryService.js:118-119`: `sendViaBrevoApi` currently falls back to `'yashasweemishra7@gmail.com'` when `env.SMTP_FROM` lacks `<...>`, and `sendViaResendApi` uses `env.RESEND_FROM || env.SMTP_FROM || 'SmartRoute <onboarding@resend.dev>'` [VERIFIED: server/src/services/otpDeliveryService.js:154]. Using `process.env.RESEND_FROM || env.SMTP_FROM` safely supports `RESEND_FROM` even though `RESEND_FROM` is not currently listed in `env.js:109-156`.

### Pattern 2: Responsive, Email-Client-Safe HTML & Plaintext Multipart Template
**What:** Use a single-column `600px` centered HTML `<table>` layout (`role="presentation"`, `cellpadding="0"`, `cellspacing="0"`, `border="0"`) with 100% inline CSS styles, system sans-serif + monospace font stacks matching `otpDeliveryService.js:190,198`, and a plaintext (`text`) version.
**Key Design Details:**
- **XSS / HTML Injection Protection:** All dynamic driver fields (`name`, `email`, `phone`, `licenseNumber`, `driverId`) MUST pass through an `escapeHtml(str)` helper (`&`, `<`, `>`, `"`, `'`) before HTML interpolation. Drivers can self-register with arbitrary `name` strings (e.g., `<b>Test</b>` or `<script>`), and CSV files can contain arbitrary names.
- **Nullable `licenseNumber` Handling:** `authController.js:531` and `Driver.js:12-18` allow `licenseNumber` to be `null` during self-registration (confirmed by `TC-OTP-2b` in `auth_otp_google.test.js:113-151`). Template MUST format `licenseNumber || 'Pending Verification'` rather than rendering `"null"` or `"undefined"`.
- **CTA URL Resolution:** Normalize `CLIENT_ORIGIN` safely:
  ```js
  function resolveClientBaseUrl() {
    const raw = String(env.CLIENT_ORIGIN || '').split(',')[0].trim().replace(/\/+$/, '');
    return raw || 'http://localhost:5173';
  }
  ```
  Append `/driver-login` (paired with `<Route path="/driver-login" element={<LoginPage />} />` in `client/src/App.tsx`) or `/login`.
- **Depot Branding Consistency:** Use `CANONICAL_DEPOT.name` (`'Rasulgarh Logistics Hub'`) and `CANONICAL_DEPOT.address` (`'Plot 104/A, Rasulgarh Industrial Estate, Bhubaneswar'`) from `server/src/config/constants.js:108-115` [VERIFIED: server/src/config/constants.js:108-115].
- **Outlook / Gmail Compatibility [ASSUMED]:** Avoid CSS Grid/Flexbox (stripped or broken in Outlook Desktop Word rendering engine), avoid `<style>` blocks for critical layout (Gmail strips `<style>` in some contexts / non-head placement), use `bgcolor` attributes alongside `style="background-color: ..."`, and style the CTA `<a>` with explicit `display: inline-block; padding: 14px 28px; background-color: #059669; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700;`.

### Pattern 3: Non-Blocking `setImmediate` Dispatch & Test-Safe Execution
**What:** `sendDriverWelcomeEmail(driverInfo)` schedules dispatch asynchronously with `setImmediate` and returns immediately (`{ queued: true }`), never returning an unawaited rejection.
**Why:**
- Ensures `POST /api/v1/auth/register` (`authController.js:618-626`) responds immediately after MongoDB saves `User` and `Driver`, meeting the `<100ms` overhead guarantee even if Brevo/Resend/SMTP takes 3–15 seconds.
- Separating `dispatchDriverWelcomeEmail(driverInfo)` (async, returns `{ delivered, mode, error }`) from `sendDriverWelcomeEmail(driverInfo)` (schedules `setImmediate(() => dispatchDriverWelcomeEmail(driverInfo).catch(...))`) enables deterministic unit testing of the async execution path via `await dispatchDriverWelcomeEmail(...)` while keeping the controller call non-blocking!

### Pattern 4: Bulk CSV Import Integration & Rate-Limited Chunking
**What:**
- `POST /api/v1/drivers/import-csv` accepts `{ csvContent, dryRun, sendWelcomeEmail }` (`driverController.js:541-555`).
- `processDriverCsv` (`csvDriverImportService.js:118-220`) ONLY queues emails when `!dryRun && Boolean(sendWelcomeEmail) && createdDrivers.length > 0`.
- Skipped duplicate rows (`skippedDuplicates`) and invalid rows (`summary.errors`) are excluded from `createdDrivers` so existing drivers are never re-spammed on idempotent re-imports.
- `devBulkImportService.js:84-88` calls `processDriverCsv(driversContent, { dryRun: false, actor, skipDuplicates: true })` without `sendWelcomeEmail`, so default `sendWelcomeEmail = false` keeps sample/test seeding silent.
- **Provider Rate Limits & Chunking:**
  - Brevo REST API v3 `POST /v3/smtp/email` allows up to 1,000 RPS / 3,600,000 RPH (`[CITED: developers.brevo.com]`).
  - Resend REST API `/emails` enforces a strict **10 requests per second** per-team limit with no burst allowance and returns `429 Too Many Requests` on the 11th request in a 1-second window (`[CITED: resend.com/docs]`).
  - Nodemailer SMTP relays typically throttle concurrent connections per second (`[ASSUMED]`).
  - **Recommended Batching Strategy:** Chunk `createdDrivers` into batches of `5` (`BATCH_SIZE = 5`), dispatch each chunk via `Promise.allSettled(chunk.map(dispatchDriverWelcomeEmail))`, and pause `1000ms` (`BATCH_DELAY_MS = 1000`, skipped or `0ms` in `NODE_ENV === 'test'`) between chunks. This caps outbound rate at <=5 req/sec (50% headroom below Resend's 10 RPS cap) and prevents a single bounced email from halting the rest of the CSV batch.

### Anti-Patterns to Avoid
- **Awaiting email delivery inside `authController.register` or `processDriverCsv`:** Violates the <100ms SLA and couples registration availability to external SMTP/API uptime (SMTP `connectionTimeout` in `otpDeliveryService.js:82` is 15,000ms!).
- **Calling `sendEmailOtp` for welcome emails:** Hardcodes OTP verification subjects and throws `AppError(502/503)`.
- **Unescaped template interpolation (`${driver.name}`):** Allows HTML injection in emails if a user registers with `<img src=x onerror=...>` or phishing links in `name`.
- **Using `isSmtpConfigured()` alone to gate dev fallback:** Because `env.js:132-136` populates default Brevo SMTP host/user/pass, `isSmtpConfigured()` is `true` even with an empty `.env`!
- **Forgetting `dryRun` guard on CSV welcome emails:** Triggering emails during `dryRun: true` would spam drivers before rows are committed.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Multi-provider email relay (Brevo / Resend / SMTP 587->465) | Custom `nodemailer` or `fetch` boilerplate inside `emailNotificationService.js` | Shared `sendTransactionalEmail` refactored from `otpDeliveryService.js` | `otpDeliveryService.js` already handles Brevo v3 headers, Resend Bearer auth, Nodemailer transporter caching, and Port 587->465 SSL fallback. |
| CSV parsing & formula sanitization | Custom regex CSV splitter | Existing `Papa.parse` + `sanitizeCsvRow` in `csvDriverImportService.js` | Already handles quoted fields, header normalization, and CWE-1236 neutralization. |
| Rate-limit middleware on endpoints | Custom IP/user counters | Existing `authRateLimiter` (`authRoutes.js:15`) and `heavyOpsRateLimiter` (`driverRoutes.js:27`) | Endpoints are already protected by `express-rate-limit` v7 tiers in `rateLimiter.js`. |

**Key insight:** The hardest infrastructure problem in Render/cloud deployments—outbound SMTP port blocking vs HTTPS Port 443 failover—is already solved in `otpDeliveryService.js`. Reusing its transport pipeline ensures welcome emails inherit the exact same resilience.

---

## Common Pitfalls & Mitigation

### Pitfall 1: `env.js` Default SMTP Credentials Triggering Live Network Calls in Dev/Test
**What goes wrong:** `server/src/config/env.js:104-137` assigns hardcoded fallback values (`defaultSmtpKey`, `'smtp-relay.brevo.com'`, `'c26766001@smtp-brevo.com'`). Whenever `BREVO_API_KEY` and `RESEND_API_KEY` are empty, `isSmtpConfigured()` evaluates to `true`. During `supertest` runs (`auth_otp_google.test.js`, `fleet.test.js`, `auth.test.js`) or local dev, background `setImmediate` welcome emails would open real TCP sockets to `smtp-relay.brevo.com:587`!
**Why it happens:** `env.js` includes a fallback demo SMTP key for local convenience, and `otpDeliveryService.js:15-17` checks `env.SMTP_USER && env.SMTP_PASS` rather than checking whether real credentials were explicitly supplied.
**How to avoid:**
1. In `emailNotificationService.js`, check `env.NODE_ENV === 'test'` (unless `process.env.ALLOW_TEST_EMAIL_SEND === 'true'` or a test explicitly spies/mocks `sendTransactionalEmail`) -> immediately log/return `{ delivered: true, mode: 'TEST_PREVIEW' }` without opening network sockets.
2. In `NODE_ENV === 'development'`, check if `process.env.BREVO_API_KEY || process.env.RESEND_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS)` are actually set (or add `ALLOW_LIVE_DEV_EMAIL=true` opt-in); otherwise log formatted email preview to stdout (`{ delivered: true, mode: 'DEV_PREVIEW' }`).
3. Keep `env.js` untouched for `otpDeliveryService` backward compatibility so `TC-OTP-6` / `TC-OTP-7` continue working identically.
**Warning signs:** Jest hangs at suite end with `--detectOpenHandles` reporting open `TCPSOCKETWRAP` handles to port 587/465, or `auth_otp_google.test.js` slows down during `register` tests.

### Pitfall 2: Jest `--detectOpenHandles` and `afterEach` Collection Cleanup Race with `setImmediate`
**What goes wrong:** `server/package.json:16` runs Jest with `--runInBand --detectOpenHandles --forceExit`. If `authController.register` triggers `setImmediate` and the test immediately finishes `await request(app).post('/api/v1/auth/register')`, `afterEach` in `tests/setup.js:17-25` deletes DB collections and `afterEach` in test files runs `jest.restoreAllMocks()` *before* the `setImmediate` callback executes! That causes mocks to be restored before the spy records the call, or causes async console logs after test completion.
**Why it happens:** `setImmediate` runs on the next event loop tick, after the HTTP response resolves.
**How to avoid:**
1. Spy on `emailNotificationService.sendDriverWelcomeEmail` (which is called synchronously in `register` and wraps `setImmediate` internally) in controller integration tests, OR flush ticks with `await new Promise((resolve) => setImmediate(resolve))` before assertions/teardown when testing `setImmediate` dispatch.
2. Never hit MongoDB inside the `setImmediate` callback! Pass all required plain-object fields (`{ name, email, phone, licenseNumber, driverId, registeredAt }`) directly to `sendDriverWelcomeEmail(...)` at enqueue time.
**Warning signs:** Intermittent spy call count = 0 in integration tests or Jest "Cannot log after tests are done" warnings.

### Pitfall 3: Broken CTA Link (`/driver-login` Not Defined + Multi-Origin `CLIENT_ORIGIN`)
**What goes wrong:**
1. `client/src/App.tsx:71` defines `/login` (`<Route path="/login" element={<LoginPage />} />`) and does NOT define `/driver-login`. Clicking `[ Access Driver Handheld Cockpit ]` pointing to `/driver-login` hits `<Route path="*">` (`RootRedirect`), which redirects to `/login`—working only by accident if client-side routing loads, or breaking if deep-link checks/tests assert `/driver-login` renders `LoginPage` directly.
2. If `CLIENT_ORIGIN` in production is `"https://smartroute.vercel.app,https://www.smartroute.in"`, naive `${env.CLIENT_ORIGIN}/driver-login` produces `https://smartroute.vercel.app,https://www.smartroute.in/driver-login` (broken link).
**How to avoid:**
1. Parse `CLIENT_ORIGIN` via `.split(',')[0].trim().replace(/\/+$/, '')` (matching `cors.js:19-23`). Also support optional `APP_URL` / `CLIENT_URL` fallback if desired, with `'http://localhost:5173'` dev fallback.
2. Add `<Route path="/driver-login" element={<LoginPage />} />` to `client/src/App.tsx` right alongside `/login`.

### Pitfall 4: `POST /api/v1/drivers/import-csv` Body Parsing with `text/csv` vs `application/json`
**What goes wrong:** `driverRoutes.js:25-31` applies `express.text({ type: ['text/csv', 'application/json'], limit: '10mb' })`, while `app.js:135` applies `express.json({ limit: '10mb' })` globally beforehand. When JSON is sent (`{ csvContent, dryRun, sendWelcomeEmail }`), `req.body` is an object; when raw `text/csv` is sent, `req.body` is a string.
**How to avoid:** Extract safely in `driverController.js:importCsv`:
```js
const isJsonBody = req.body && typeof req.body === 'object';
const csvContent = typeof req.body === 'string' ? req.body : req.body?.csvContent;
const dryRun = isJsonBody && req.body.dryRun !== undefined ? Boolean(req.body.dryRun) : (req.query.dryRun !== 'false');
const sendWelcomeEmail = isJsonBody ? Boolean(req.body.sendWelcomeEmail) : req.query.sendWelcomeEmail === 'true';
```
Wait — note existing `driverController.js:544` has `const { dryRun = true } = req.body || {};` when `req.body` is a string, destructuring `{ dryRun = true }` from a string leaves `dryRun = true`. Preserving `const { dryRun = true, sendWelcomeEmail = false } = typeof req.body === 'object' && req.body !== null ? req.body : {};` is completely backward-compatible!

### Pitfall 5: CSV Sanitizer Quote Prefix on Phone Numbers vs Name/Email Fields
**What goes wrong:** `csvDriverImportService.js:47` strips leading `'` on `phone` (`replace(/^'/, '')`) added by `sanitizeCsvRow` (`csvSanitizer.js:34`), but `name` and `licenseNumber` do not strip `'` if a name starts with `+` or `-`. Passing sanitized `user.name` and `driver.licenseNumber` (already trimmed/saved in MongoDB) to `createdDrivers` avoids discrepancies between DB state and email content.

---

## Code Examples

### 1. Shared Low-Level Email Transport (`server/src/services/otpDeliveryService.js`)
```js
// Refactor existing Brevo / Resend / Nodemailer SMTP 587->465 logic into a reusable helper
async function sendViaBrevoApi({ to, subject, htmlContent, textContent }) {
  const apiKey = env.BREVO_API_KEY;
  if (!apiKey) return null;

  const endpoint = 'https://api.brevo.com/v3/smtp/email';
  const senderEmail = env.SMTP_FROM?.match(/<([^>]+)>/)?.[1] || 'yashasweemishra7@gmail.com';
  const senderName = env.SMTP_FROM?.replace(/<[^>]+>/, '').trim() || 'SmartRoute Operations';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent,
      textContent,
    }),
  });
  // ... error handling identical to otpDeliveryService.js:137-142
}

async function sendTransactionalEmail({ to, subject, html, text }) {
  // 1. Brevo REST API (Port 443)
  // 2. Resend REST API (Port 443)
  // 3. Nodemailer SMTP (Port 587 STARTTLS -> Port 465 SSL fallback)
  // Throws AppError(503, 'EMAIL_DELIVERY_UNCONFIGURED') or AppError(502, 'EMAIL_DELIVERY_FAILED') on hard failure
}
```
*(Source: refactored from [VERIFIED: server/src/services/otpDeliveryService.js:113-290])*

### 2. Welcome Email Service Skeleton (`server/src/services/emailNotificationService.js`)
```js
const env = require('../config/env');
const { CANONICAL_DEPOT } = require('../config/constants');
const otpDeliveryService = require('./otpDeliveryService');

const BATCH_SIZE = 5;
const BATCH_DELAY_MS = 1000;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveClientOrigin() {
  const first = String(env.CLIENT_ORIGIN || '').split(',')[0].trim().replace(/\/+$/, '');
  return first || 'http://localhost:5173';
}

function hasExplicitEmailCredentials() {
  return Boolean(
    env.BREVO_API_KEY ||
      env.RESEND_API_KEY ||
      env.SMTP_SERVICE ||
      (process.env.SMTP_USER && process.env.SMTP_PASS)
  );
}

async function dispatchDriverWelcomeEmail(driverPayload) {
  if (!driverPayload?.email) {
    return { delivered: false, reason: 'MISSING_EMAIL' };
  }

  const { subject, html, text } = buildDriverWelcomeEmail(driverPayload);

  // Guard against env.js hardcoded fallback SMTP credentials during tests/unconfigured dev
  if (env.NODE_ENV === 'test' && process.env.ALLOW_TEST_EMAIL_SEND !== 'true') {
    return { delivered: true, channel: 'EMAIL', mode: 'TEST_PREVIEW', to: driverPayload.email };
  }

  if (env.NODE_ENV !== 'production' && !hasExplicitEmailCredentials()) {
    console.info(`[DEV EMAIL PREVIEW] To: ${driverPayload.email} | Subject: ${subject}\n${text}`);
    return { delivered: true, channel: 'EMAIL', mode: 'DEV_PREVIEW', to: driverPayload.email };
  }

  try {
    return await otpDeliveryService.sendTransactionalEmail({
      to: driverPayload.email,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error(`[EmailNotification] Welcome email failed for ${driverPayload.email}: ${err.message}`);
    return { delivered: false, channel: 'EMAIL', error: err.message };
  }
}

function sendDriverWelcomeEmail(driverPayload) {
  setImmediate(() => {
    dispatchDriverWelcomeEmail(driverPayload).catch((err) => {
      console.error(`[EmailNotification] Unexpected welcome email boundary error: ${err.message}`);
    });
  });
  return { queued: true };
}
```
*(Note: `CANONICAL_DEPOT` verified in [VERIFIED: server/src/config/constants.js:108-115]; `env.CLIENT_ORIGIN` in [VERIFIED: server/src/config/env.js:118-123])*

### 3. Controller & CSV Service Hook Points
- `server/src/controllers/authController.js:616-626`:
  ```js
  emailNotificationService.sendDriverWelcomeEmail({
    name: user.name,
    email: user.email,
    phone: user.phone,
    licenseNumber: driverProfile.licenseNumber,
    driverId: driverProfile._id.toString(),
    registeredAt: user.createdAt || new Date(),
  });
  ```
- `server/src/services/csvDriverImportService.js:119,170-219`:
  Accept `sendWelcomeEmail = false` in `options`, collect each created driver in `createdDrivers.push(...)`, and if `!dryRun && sendWelcomeEmail && createdDrivers.length > 0`, call `emailNotificationService.sendBulkDriverWelcomeEmails(createdDrivers)`. Add `welcomeEmailsQueued: !dryRun && sendWelcomeEmail ? createdDrivers.length : 0` to `summary`.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Raw SMTP port 587 only | HTTPS APIs (Brevo v3 / Resend Port 443) prioritized ahead of SMTP 587->465 SSL | Already implemented in `otpDeliveryService.js` | Prevents Render free-tier / cloud firewall `ETIMEDOUT` failures. |
| Synchronous email sending in auth controller | Non-blocking `setImmediate` background boundary + chunked bulk throttle | Phase 33 | Keeps `POST /api/v1/auth/register` under 100ms and resilient to provider outages. |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Outlook Desktop (Word rendering engine) requires `<table>`-based layout and inline CSS rather than Flexbox/Grid for reliable rendering. | Pattern 2 | Minor visual alignment differences on desktop Outlook if Flexbox were used instead; using `<table>` avoids this safely. |
| A2 | Nodemailer SMTP relays throttle bursts of >5–10 concurrent connections per second; chunking at `BATCH_SIZE = 5` with `1000ms` delay avoids SMTP throttling. | Pattern 4 | If a specific SMTP provider requires even slower throughput (e.g., 1 msg/sec), configurable env/constants or `BATCH_SIZE = 5` with `1000ms` delay may need tuning for >500-row CSVs. |

---

## Open Questions

1. **CTA Link Target: `/driver-login` vs `/login`**
   - **What we know:** `33-CONTEXT.md:32` states: `linking directly to /driver-login (derived from CLIENT_ORIGIN / VITE_API_URL environment configuration)`. In `client/src/App.tsx:71`, the login route is `/login` (`<Route path="/login" element={<LoginPage />} />`), and `/driver-login` does not explicitly exist (only caught by `*` -> `RootRedirect` -> `/login`).
   - **What's unclear:** Whether `/driver-login` should be added as an explicit route alias in `client/src/App.tsx` or whether the CTA should point to `/login`.
   - **Recommendation:** Add `<Route path="/driver-login" element={<LoginPage />} />` in `client/src/App.tsx` (1-line non-breaking alias) AND point the CTA button to `${clientOrigin}/driver-login` so both the locked `33-CONTEXT.md` spec and SPA navigation work directly without relying on catch-all redirect.

2. **Additional Driver Creation Paths (`googleAuth` and Admin `createDriver`)**
   - **What we know:** `33-CONTEXT.md:11-18` explicitly names two trigger points: `POST /api/v1/auth/register` and `POST /api/v1/drivers/import-csv` (when `sendWelcomeEmail: true`), and defers Staff/Admin provisioning (`POST /api/v1/auth/users`). Meanwhile, `authController.js:666-703` (`googleAuth` when `isNewUser && user.role === ROLES.DRIVER`) and `driverController.js:89-162` (`createDriver` single-driver admin modal) also create driver accounts.
   - **What's unclear:** Whether newly created drivers via Google Sign-In should also receive the welcome email.
   - **Recommendation:** Implement strictly the two triggers locked in `33-CONTEXT.md` (`authController.js:register` and `csvDriverImportService.js`), and optionally note `googleAuth` (`isNewUser`) as a non-blocking follow-up if desired.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Backend server & Jest | ✓ [VERIFIED: `node --version`] | `v24.16.0` | — |
| npm | Package scripts & test execution | ✓ [VERIFIED: `npm --version`] | `11.16.0` | — |
| MongoDB (`127.0.0.1:27017`) | Supertest integration tests (`smartroute_test`) | ✓ [VERIFIED: `auth_otp_google.test.js` passed 13/13] | Running locally | — |
| Brevo / Resend Live API Keys | Live email sending | ✗ (not required in dev/test) | — | `DEV_PREVIEW` / `TEST_PREVIEW` stdout logger |

**Missing dependencies with no fallback:** None.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Backend Framework | Jest `29.7.0` + Supertest `6.3.4` [VERIFIED: server/package.json:39,42] |
| Backend Config file | `server/jest.config.js` [VERIFIED: server/jest.config.js:1-13] |
| Backend Quick run command | `npm --prefix server test -- tests/email_notification.test.js` |
| Backend Full suite command | `npm --prefix server test` |
| Frontend Framework | Vitest `5.1.0` + `@testing-library/react` `16.3.3` [VERIFIED: client/package.json:38,54] |
| Frontend Config file | `client/vitest.config.ts` [VERIFIED: client/vitest.config.ts:1-36] |
| Frontend Quick run command | `npm --prefix client run test:unit -- src/pages/admin/__tests__/DriversPageCrud.test.tsx` |
| Frontend Full suite command | `npm --prefix client run test:unit` |

### Phase Requirements → Test Map
| Deliverable / Req ID | Behavior | Test Type | Automated Command | File Exists? |
|----------------------|----------|-----------|-------------------|-------------|
| `WELC-01` (`emailNotificationService.js`) | Multipart HTML + plaintext rendering, XSS escaping, nullable `licenseNumber`, CTA URL normalization, depot footer | unit | `npm --prefix server test -- tests/email_notification.test.js` | ❌ Wave 0 |
| `WELC-02` (`otpDeliveryService.js` + `emailNotificationService.js`) | Brevo API, Resend API, SMTP 587->465 fallback, dev/test preview mode, error boundary never throws | unit | `npm --prefix server test -- tests/email_notification.test.js` | ❌ Wave 0 |
| `WELC-03` (`authController.js:register`) | `POST /api/v1/auth/register` returns `201 Created` in <100ms overhead, invokes `sendDriverWelcomeEmail`, survives email failure | integration (Supertest) | `npm --prefix server test -- tests/email_notification.test.js` | ❌ Wave 0 |
| `WELC-04` (`csvDriverImportService.js` + `driverController.js`) | `POST /api/v1/drivers/import-csv` queues bulk welcome emails ONLY when `dryRun: false` and `sendWelcomeEmail: true`, chunks batches, skips duplicates/errors | integration (Supertest) | `npm --prefix server test -- tests/email_notification.test.js` | ❌ Wave 0 |
| `WELC-05` (`DriversPage.tsx` + `client.ts`) | `"Send welcome onboarding email to imported drivers"` checkbox toggles `sendWelcomeEmail` in `FleetApi.importDriverCsv` | unit (Vitest) | `npm --prefix client run test:unit -- src/pages/admin/__tests__/DriversPageCsvImport.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** Quick run command for modified suite (`tests/email_notification.test.js`, `tests/auth_otp_google.test.js`, `tests/fleet.test.js`, or Vitest spec).
- **Per wave merge:** `npm --prefix server test` and `npm --prefix client run test:unit`.
- **Phase gate:** Full backend + frontend test suites green and `npm --prefix client run test` (`tsc --noEmit`) passing.

### Wave 0 Gaps
- [ ] `server/tests/email_notification.test.js` — covers `WELC-01` through `WELC-04` (template, transport mocks, `/auth/register` integration, `/drivers/import-csv` bulk email gating & chunking).
- [ ] `client/src/pages/admin/__tests__/DriversPageCsvImport.test.tsx` — covers `WELC-05` (checkbox UI & `FleetApi.importDriverCsv` payload).

---

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No (post-OTP auth only) | Existing OTP/JWT verification in `authController.js:register` remains untouched. |
| V3 Session Management | No | Welcome email must NOT contain passwords, JWTs, or OTP codes. |
| V4 Access Control | Yes (`import-csv`) | Existing `authorize(ROLES.ADMIN, ROLES.FLEET_MANAGER)` on `driverRoutes.js:28` enforced. |
| V5 Input Validation | Yes | HTML entity escaping (`escapeHtml`) on all interpolated driver fields (`name`, `email`, `phone`, `licenseNumber`, `driverId`) prevents HTML injection / phishing spoofing inside emails; CWE-1236 `sanitizeCsvRow` stays active on CSV import. |
| V6 Cryptography | No | — |

### Known Threat Patterns for Transactional Email Stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| HTML / Script Injection via Driver `name` in Email Body | Tampering / Spoofing | Escape `& < > " '` via `escapeHtml()` on every interpolated variable in `buildDriverWelcomeEmail`. |
| Credential / Secret Leakage in Email Payload or Logs | Information Disclosure | Never include `password`, `passwordHash`, `JWT`, or API keys in welcome emails or `console.info` logs; only log recipient email + subject in dev preview. |
| Email Bombing / Provider Quota Exhaustion via CSV or Register | Denial of Service | Existing `authRateLimiter` (30/15m on `/auth/register`) and `heavyOpsRateLimiter` (15/15m on `/drivers/import-csv`) plus opt-in `sendWelcomeEmail` default `false` and `BATCH_SIZE=5` chunk throttling. |

---

## Research Recommendations for Planner

1. **Plan 1 — Transport Refactor & Welcome Email Service (`otpDeliveryService.js` + `emailNotificationService.js`):**
   - Refactor `otpDeliveryService.js` to export `sendTransactionalEmail({ to, subject, html, text })` while preserving `sendEmailOtp` behavior and signature for existing tests.
   - Create `server/src/services/emailNotificationService.js` implementing `buildDriverWelcomeEmail`, `dispatchDriverWelcomeEmail`, `sendDriverWelcomeEmail` (`setImmediate` non-blocking), and `sendBulkDriverWelcomeEmails` (`BATCH_SIZE = 5`, `BATCH_DELAY_MS = 1000`, `Promise.allSettled`).
   - Include explicit `TEST_PREVIEW` and `DEV_PREVIEW` guards so `env.js` hardcoded SMTP defaults never open live sockets during `NODE_ENV=test` or unconfigured local dev.
   - Normalize `CLIENT_ORIGIN` by taking the first comma-separated origin and stripping trailing slashes.

2. **Plan 2 — Controller, CSV Import & Frontend UI Integration:**
   - Hook `emailNotificationService.sendDriverWelcomeEmail(...)` into `authController.js:register` right as `201 Created` is sent.
   - Update `driverController.js:importCsv` and `csvDriverImportService.js:processDriverCsv` to accept `sendWelcomeEmail = false`, track `createdDrivers`, and invoke `sendBulkDriverWelcomeEmails(createdDrivers)` only when `!dryRun && sendWelcomeEmail`. Return `welcomeEmailsQueued` in summary.
   - Update `client/src/api/client.ts` (`FleetApi.importDriverCsv`), add the `"Send welcome onboarding email to imported drivers"` checkbox to `client/src/pages/admin/DriversPage.tsx` (disabled/ignored when `isDryRun` is enabled), and add `<Route path="/driver-login" element={<LoginPage />} />` in `client/src/App.tsx`.

3. **Plan 3 — Comprehensive Automated Test Coverage:**
   - Create `server/tests/email_notification.test.js` covering template content/escaping, Brevo/Resend/SMTP mocked transports, error boundary resilience, `POST /api/v1/auth/register` Supertest integration, and `POST /api/v1/drivers/import-csv` bulk batching.
   - Run existing `tests/auth_otp_google.test.js` and `tests/fleet.test.js` to verify zero regressions.
   - Create `client/src/pages/admin/__tests__/DriversPageCsvImport.test.tsx` (Vitest) verifying the CSV import checkbox behavior and TypeScript check (`npm --prefix client run test`).

---

## Sources

### Primary (HIGH confidence)
- In-repo implementation read this session:
  - `server/src/services/otpDeliveryService.js` (lines 1–403)
  - `server/src/controllers/authController.js` (lines 1–799)
  - `server/src/services/csvDriverImportService.js` (lines 1–224)
  - `server/src/controllers/driverController.js` (lines 1–566)
  - `server/src/routes/driverRoutes.js` & `server/src/routes/authRoutes.js`
  - `server/src/config/env.js` (lines 1–241), `server/src/config/constants.js` (lines 1–192), `server/src/config/cors.js` (lines 1–123)
  - `client/src/pages/admin/DriversPage.tsx` (lines 1–1039), `client/src/api/client.ts`, `client/src/App.tsx`
  - `server/tests/auth_otp_google.test.js` (verified passing 13/13 via Jest) & `server/tests/fleet.test.js`
- Brevo API v3 Rate Limits — `[CITED: developers.brevo.com]` (`POST /v3/smtp/email`: 1,000 RPS / 3,600,000 RPH)
- Resend API Rate Limits — `[CITED: resend.com/docs]` (default 10 req/sec per team, `429 Too Many Requests` without burst allowance, `retry-after` / `ratelimit-*` headers)

### Secondary (MEDIUM / LOW confidence)
- Email client HTML `<table>` / inline-CSS compatibility patterns (`[ASSUMED]` based on standard Outlook Word-engine rendering constraints).

---

## Metadata

**Confidence breakdown:**
- Standard stack & existing codebase integration: **HIGH** — all backend/frontend files, env defaults, route definitions, and test suites read and verified directly in this session.
- Architecture & async/bulk patterns: **HIGH** — verified against `otpDeliveryService.js`, `csvDriverImportService.js`, `authController.js`, and Brevo/Resend rate limit docs.
- Email client rendering specifics: **MEDIUM** — standard inline-CSS `<table>` pattern is industry standard, though visual rendering in specific proprietary Outlook versions is not locally testable without an email sandbox.

**Research date:** 2026-11-30
**Valid until:** 2026-12-30 (30 days; stable internal architecture & provider REST APIs)
