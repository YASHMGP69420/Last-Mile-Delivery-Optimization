# Phase 33: Driver & User Registration Welcome Email Service — Context

## Objective
Implement an automated, branded, and resilient transactional welcome email notification service for newly registered drivers on SmartRoute. Deliver a comprehensive "Driver Welcome Pack" featuring personalized greetings, account summary details, a direct handheld login CTA, and a 3-step shift startup guide to streamline courier onboarding.

---

## Decisions & User Preferences (Agreed & Locked)

### 1. Trigger Points
- **Primary Trigger (Self-Registration):**
  - Triggers on successful driver self-registration via `POST /api/v1/auth/register`.
  - Once user and driver records are persisted in MongoDB, the welcome email is queued.
- **Bulk CSV Import Integration:**
  - Added an optional toggle/checkbox in the Driver CSV Import modal: `"Send welcome onboarding email to imported drivers"`.
  - When enabled, `POST /api/v1/drivers/import-csv` receives `sendWelcomeEmail: true` and queues welcome emails for valid newly-created driver accounts using background batching to respect provider rate limits.
- **Scope Restriction:**
  - Dedicated strictly to driver onboarding as selected during discussion. (Staff/Admin provisioning emails deferred to future backlog).

### 2. Email Content & Layout ("Complete Driver Welcome Pack")
The email will be structured as a high-clarity, industrial, mobile-friendly transactional notification:
1. **Header & Warm Greeting:**
   - SmartRoute logistics brand wordmark.
   - Warm welcome: `"Welcome to the SmartRoute Logistics Team, {{name}}!"`
2. **Account Summary Card:**
   - Full Name
   - Registered Email Address
   - Contact Phone Number
   - Driver License Number
   - System Driver ID / Registration Timestamp
3. **Primary Action Call-to-Action (CTA):**
   - High-contrast button: `[ Access Driver Handheld Cockpit ]` linking directly to `/driver-login` (derived from `CLIENT_ORIGIN` / `VITE_API_URL` environment configuration).
4. **3-Step Driver Shift Startup Guide:**
   - **Step 1: Shift Clock-In & Inspection** — Start your daily shift in the mobile cockpit and complete the mandatory pre-trip odometer & vehicle checklist.
   - **Step 2: Review Dispatched Route** — Access your optimized multi-stop route with Google Maps turn-by-turn navigation and delivery time windows.
   - **Step 3: Proof of Delivery (POD)** — Complete consignments seamlessly using camera photo proof or customer OTP verification.
5. **Support & Dispatch Desk Footer:**
   - Central Depot Dispatch contact info (Rasulgarh Logistics Depot).
   - Automated notification footer with unsubscribe/privacy notice.
6. **Multipart Rendering:**
   - Responsive HTML with inline styles compatible with modern email clients (Gmail, Apple Mail, Outlook).
   - Plaintext alternative for text-only clients and anti-spam deliverability score optimization.

### 3. Service Architecture & Reliability Guarantees
- **Non-Blocking Asynchronous Queue:**
  - Email dispatch must occur asynchronously in the background (`setImmediate` / asynchronous promise execution).
  - The driver registration API response (`POST /api/v1/auth/register` -> `201 Created`) must remain snappy (<100ms) and must NEVER fail or hang if the third-party email provider experiences latency or temporary downtime.
- **Multi-Provider Relay Integration:**
  - Leverage SmartRoute's existing resilient email transport stack in `otpDeliveryService.js`:
    1. **Brevo REST API (`BREVO_API_KEY`):** Direct HTTPS on port 443 (firewall-proof).
    2. **Resend REST API (`RESEND_API_KEY`):** Direct HTTPS fallback on port 443.
    3. **Nodemailer SMTP:** Dual-port fallback (Port 587 STARTTLS with auto-failover to Port 465 SSL).
    4. **Local Dev / Test Mode:** When credentials are absent in development (`NODE_ENV !== 'production'`), gracefully logs the formatted email preview to stdout without throwing errors.

---

## Downstream Deliverables for Research & Planning

1. **Backend Service (`emailNotificationService.js`):**
   - Dedicated notification service wrapping email template generation and asynchronous dispatch.
   - `sendDriverWelcomeEmail({ name, email, phone, licenseNumber, driverId })`
   - `sendBulkDriverWelcomeEmails(driversList)`
2. **Controller Integration:**
   - Hook into `authController.js:register` to fire `sendDriverWelcomeEmail` after driver account creation.
   - Hook into `csvDriverImportService.js` to process optional welcome emails when `sendWelcomeEmail: true`.
3. **Frontend UI Update:**
   - Add `"Send welcome onboarding email to imported drivers"` checkbox in `DriversPage.tsx` / `DriverCsvImportModal.tsx`.
4. **Automated Test Coverage:**
   - Unit tests for template rendering and error boundary handling.
   - Integration tests verifying that registration completes successfully and calls the email dispatcher.
