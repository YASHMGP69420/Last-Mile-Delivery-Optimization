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
  const raw = env.CLIENT_ORIGIN || process.env.CLIENT_ORIGIN || '';
  const first = String(raw).split(',')[0].trim().replace(/\/+$/, '');
  return first || 'http://localhost:5173';
}

function hasExplicitEmailCredentials() {
  return Boolean(
    process.env.BREVO_API_KEY ||
      process.env.RESEND_API_KEY ||
      process.env.SMTP_SERVICE ||
      (process.env.SMTP_USER && process.env.SMTP_PASS)
  );
}

function formatRegistrationTimestamp(registeredAt) {
  const candidate = registeredAt ? new Date(registeredAt) : new Date();
  if (Number.isNaN(candidate.getTime())) {
    return new Date().toISOString();
  }
  return candidate.toISOString();
}

function buildDriverWelcomeEmail({ name, email, phone, licenseNumber, driverId, registeredAt } = {}) {
  const safeName = String(name || 'Driver').trim() || 'Driver';
  const safeEmail = String(email || '').trim();
  const safePhone = String(phone || 'Not provided').trim() || 'Not provided';
  const safeLicense = licenseNumber ? String(licenseNumber).trim() : 'Pending Verification';
  const safeDriverId = driverId ? String(driverId).trim() : 'Assigned on activation';
  const formattedDate = formatRegistrationTimestamp(registeredAt);
  const ctaUrl = `${resolveClientOrigin()}/driver-login`;

  const subject = `Welcome to SmartRoute Logistics, ${safeName} — Driver Onboarding Pack`;

  const escName = escapeHtml(safeName);
  const escEmail = escapeHtml(safeEmail);
  const escPhone = escapeHtml(safePhone);
  const escLicense = escapeHtml(safeLicense);
  const escDriverId = escapeHtml(safeDriverId);
  const escDate = escapeHtml(formattedDate);
  const escCtaUrl = escapeHtml(ctaUrl);
  const escDepotName = escapeHtml(CANONICAL_DEPOT.name);
  const escDepotAddress = escapeHtml(CANONICAL_DEPOT.address);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#f1f5f9" style="background-color: #f1f5f9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; width: 100%; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;" bgcolor="#ffffff">
          <!-- Brand Header -->
          <tr>
            <td bgcolor="#064e3b" style="background-color: #064e3b; padding: 28px 32px; text-align: left;">
              <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #6ee7b7;">
                SMARTROUTE LOGISTICS
              </p>
              <h1 style="margin: 8px 0 0; font-size: 22px; line-height: 1.3; font-weight: 700; color: #ffffff;">
                Welcome to the SmartRoute Logistics Team, ${escName}!
              </h1>
              <p style="margin: 8px 0 0; font-size: 14px; line-height: 1.5; color: #d1fae5;">
                Your driver profile is active. Keep this onboarding pack handy for your daily dispatch shifts.
              </p>
            </td>
          </tr>

          <!-- Account Summary Card -->
          <tr>
            <td style="padding: 28px 32px 16px;">
              <h2 style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                Account Summary
              </h2>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#f8fafc" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #64748b; width: 42%;">Full Name</td>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 600; color: #0f172a;">${escName}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">Registered Email</td>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 600; color: #0f172a;">${escEmail}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">Contact Phone</td>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 600; color: #0f172a;">${escPhone}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">Driver License Number</td>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 600; color: #0f172a;">${escLicense}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">Driver ID</td>
                  <td style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-family: 'SF Mono', Monaco, Consolas, 'Courier New', monospace; font-weight: 600; color: #0f172a;">${escDriverId}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 16px; font-size: 13px; color: #64748b;">Registered At</td>
                  <td style="padding: 12px 16px; font-size: 13px; font-family: 'SF Mono', Monaco, Consolas, 'Courier New', monospace; color: #334155;">${escDate}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Primary CTA -->
          <tr>
            <td align="center" style="padding: 12px 32px 24px;">
              <a href="${escCtaUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 14px 28px; background-color: #059669; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 700; letter-spacing: 0.2px;">
                Access Driver Handheld Cockpit
              </a>
              <p style="margin: 10px 0 0; font-size: 12px; color: #64748b;">
                Direct link: <a href="${escCtaUrl}" style="color: #059669; text-decoration: underline;">${escCtaUrl}</a>
              </p>
            </td>
          </tr>

          <!-- 3-Step Driver Shift Startup Guide -->
          <tr>
            <td style="padding: 8px 32px 28px;">
              <h2 style="margin: 0 0 14px; font-size: 15px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                3-Step Driver Shift Startup Guide
              </h2>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;" bgcolor="#ffffff">
                    <p style="margin: 0; font-size: 14px; font-weight: 700; color: #059669;">Step 1: Shift Clock-In &amp; Inspection</p>
                    <p style="margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: #334155;">
                      Start your daily shift in the mobile cockpit and complete the mandatory pre-trip odometer &amp; vehicle checklist.
                    </p>
                  </td>
                </tr>
                <tr><td style="height: 10px;"></td></tr>
                <tr>
                  <td style="padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;" bgcolor="#ffffff">
                    <p style="margin: 0; font-size: 14px; font-weight: 700; color: #059669;">Step 2: Review Dispatched Route</p>
                    <p style="margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: #334155;">
                      Access your optimized multi-stop route with Google Maps turn-by-turn navigation and delivery time windows.
                    </p>
                  </td>
                </tr>
                <tr><td style="height: 10px;"></td></tr>
                <tr>
                  <td style="padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;" bgcolor="#ffffff">
                    <p style="margin: 0; font-size: 14px; font-weight: 700; color: #059669;">Step 3: Proof of Delivery (POD)</p>
                    <p style="margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: #334155;">
                      Complete consignments seamlessly using camera photo proof or customer OTP verification.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Support & Dispatch Desk Footer -->
          <tr>
            <td bgcolor="#f8fafc" style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 13px; font-weight: 700; color: #0f172a;">
                Dispatch Desk — ${escDepotName}
              </p>
              <p style="margin: 4px 0 12px; font-size: 12px; color: #475569;">
                ${escDepotAddress}
              </p>
              <p style="margin: 0; font-size: 11px; line-height: 1.5; color: #94a3b8;">
                This is an automated onboarding notification from SmartRoute Logistics. Please do not reply directly to this message. For privacy or notification preferences, contact your fleet coordinator at ${escDepotName}.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    'SMARTROUTE LOGISTICS',
    `Welcome to the SmartRoute Logistics Team, ${safeName}!`,
    '',
    'ACCOUNT SUMMARY',
    `Full Name: ${safeName}`,
    `Registered Email: ${safeEmail}`,
    `Contact Phone: ${safePhone}`,
    `Driver License Number: ${safeLicense}`,
    `Driver ID: ${safeDriverId}`,
    `Registered At: ${formattedDate}`,
    '',
    'ACCESS DRIVER HANDHELD COCKPIT',
    `Sign in here: ${ctaUrl}`,
    '',
    '3-STEP DRIVER SHIFT STARTUP GUIDE',
    'Step 1: Shift Clock-In & Inspection — Start your daily shift in the mobile cockpit and complete the mandatory pre-trip odometer & vehicle checklist.',
    'Step 2: Review Dispatched Route — Access your optimized multi-stop route with Google Maps turn-by-turn navigation and delivery time windows.',
    'Step 3: Proof of Delivery (POD) — Complete consignments seamlessly using camera photo proof or customer OTP verification.',
    '',
    `DISPATCH DESK — ${CANONICAL_DEPOT.name}`,
    CANONICAL_DEPOT.address,
    '',
    `This is an automated onboarding notification from SmartRoute Logistics. For privacy or notification preferences, contact your fleet coordinator at ${CANONICAL_DEPOT.name}.`,
  ].join('\n');

  return { subject, html, text };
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

  if (
    env.NODE_ENV !== 'production' &&
    !(env.NODE_ENV === 'test' && process.env.ALLOW_TEST_EMAIL_SEND === 'true') &&
    !hasExplicitEmailCredentials() &&
    process.env.ALLOW_LIVE_DEV_EMAIL !== 'true'
  ) {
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

function sendBulkDriverWelcomeEmails(driversList) {
  if (!Array.isArray(driversList) || driversList.length === 0) {
    return { queued: 0 };
  }

  const validDrivers = driversList.filter((driver) => driver && driver.email);
  if (validDrivers.length === 0) {
    return { queued: 0 };
  }

  setImmediate(async () => {
    try {
      const delayMs = env.NODE_ENV === 'test' ? 0 : BATCH_DELAY_MS;
      for (let i = 0; i < validDrivers.length; i += BATCH_SIZE) {
        const chunk = validDrivers.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(chunk.map((driver) => dispatchDriverWelcomeEmail(driver)));
        if (delayMs > 0 && i + BATCH_SIZE < validDrivers.length) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }
    } catch (err) {
      console.error(`[EmailNotification] Bulk welcome email boundary error: ${err.message}`);
    }
  });

  return { queued: validDrivers.length };
}

module.exports = {
  escapeHtml,
  resolveClientOrigin,
  hasExplicitEmailCredentials,
  buildDriverWelcomeEmail,
  dispatchDriverWelcomeEmail,
  sendDriverWelcomeEmail,
  sendBulkDriverWelcomeEmails,
  BATCH_SIZE,
  BATCH_DELAY_MS,
};
