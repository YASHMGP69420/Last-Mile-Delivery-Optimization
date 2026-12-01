const nodemailer = require('nodemailer');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

let cachedSignature = null;
let cachedTransporter = null;

// Check if we're in test mode with mock SMS
function isTestMockSms() {
  return env.NODE_ENV === 'test' && 
         env.SMS_WEBHOOK_URL && 
         env.SMS_WEBHOOK_URL.includes('mock');
}

function isSmtpConfigured() {
  return Boolean((env.SMTP_SERVICE || env.SMTP_HOST) && env.SMTP_USER && env.SMTP_PASS);
}

function getSmsProvider() {
  // Explicit provider configurations take precedence
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) {
    return 'TWILIO';
  }
  if (env.FAST2SMS_API_KEY) {
    return 'FAST2SMS';
  }
  // Test mock only if no explicit provider is configured
  if (isTestMockSms()) {
    return 'MOCK';
  }
  if (env.SMS_WEBHOOK_URL) {
    return 'SMS_WEBHOOK';
  }
  return null;
}

function isSmsConfigured() {
  return Boolean(getSmsProvider());
}

function isEmailConfigured() {
  return Boolean(env.BREVO_API_KEY || env.RESEND_API_KEY || isSmtpConfigured());
}

function getOtpProviderStatus() {
  const emailConfigured = isEmailConfigured();
  const smsProvider = getSmsProvider();
  let emailProvider = null;
  if (env.BREVO_API_KEY) emailProvider = 'BREVO_API';
  else if (env.RESEND_API_KEY) emailProvider = 'RESEND_API';
  else if (isSmtpConfigured()) emailProvider = env.SMTP_SERVICE || env.SMTP_HOST;

  return {
    emailConfigured,
    smsConfigured: Boolean(smsProvider),
    emailProvider,
    smsProvider,
  };
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;

  const signature = JSON.stringify([
    env.SMTP_SERVICE,
    env.SMTP_HOST,
    env.SMTP_PORT,
    env.SMTP_SECURE,
    env.SMTP_USER,
    env.SMTP_PASS,
  ]);

  if (!cachedTransporter || cachedSignature !== signature) {
    cachedSignature = signature;
    const transportConfig = env.SMTP_SERVICE
      ? {
          service: env.SMTP_SERVICE,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          },
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 20000,
          tls: {
            rejectUnauthorized: false,
          },
        }
      : {
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_SECURE,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          },
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 20000,
          tls: {
            rejectUnauthorized: false,
          },
        };
    cachedTransporter = nodemailer.createTransport(transportConfig);
  }
  return cachedTransporter;
}

/**
 * Sends transactional email via Brevo REST API v3 (Port 443 HTTPS).
 * Immune to cloud outbound SMTP port restrictions (e.g. Render Free Tier).
 */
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

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Brevo API HTTP ${response.status}: ${errText || response.statusText}`);
  }

  return { delivered: true, channel: 'EMAIL', mode: 'BREVO_API' };
}

/**
 * Sends transactional email via Resend REST API (Port 443 HTTPS).
 * Immune to cloud outbound SMTP port restrictions (e.g. Render Free Tier).
 */
async function sendViaResendApi({ to, subject, htmlContent, textContent }) {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return null;

  const endpoint = 'https://api.resend.com/emails';
  const from = env.RESEND_FROM || env.SMTP_FROM || 'SmartRoute <onboarding@resend.dev>';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html: htmlContent,
      text: textContent,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Resend API HTTP ${response.status}: ${errText || response.statusText}`);
  }

  return { delivered: true, channel: 'EMAIL', mode: 'RESEND_API' };
}

/**
 * Generic transactional email transport engine (Brevo HTTPS API -> Resend HTTPS API ->
 * Nodemailer SMTP 587 STARTTLS -> Port 465 SSL failover).
 */
async function sendTransactionalEmail({ to, subject, html, text }) {
  // 1. Prioritize HTTPS REST APIs (Port 443) which are never blocked by cloud firewalls
  if (env.BREVO_API_KEY) {
    try {
      const res = await sendViaBrevoApi({
        to,
        subject,
        htmlContent: html,
        textContent: text,
      });
      if (res) return res;
    } catch (apiErr) {
      console.error('[BREVO API ERROR]', apiErr.message);
    }
  }

  if (env.RESEND_API_KEY) {
    try {
      const res = await sendViaResendApi({
        to,
        subject,
        htmlContent: html,
        textContent: text,
      });
      if (res) return res;
    } catch (apiErr) {
      console.error('[RESEND API ERROR]', apiErr.message);
    }
  }

  // 2. Fallback to standard SMTP (Nodemailer on port 587/465)
  const transporter = getTransporter();
  if (!transporter) {
    throw new AppError(
      'Email delivery is not configured on the server. Configure BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials in server environment.',
      503,
      'EMAIL_DELIVERY_UNCONFIGURED'
    );
  }

  const mailOptions = {
    from: env.SMTP_FROM || env.SMTP_USER,
    to,
    subject,
    text,
    html,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { delivered: true, channel: 'EMAIL', mode: 'SMTP' };
  } catch (primaryErr) {
    // If delivery on primary host/port failed and host is configured, attempt port 465 SSL fallback
    if (env.SMTP_HOST && (env.SMTP_PORT === 587 || !env.SMTP_PORT)) {
      try {
        console.warn(`[SMTP] Port 587 attempt failed (${primaryErr.message}). Retrying via port 465 SSL...`);
        const sslTransporter = nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: 465,
          secure: true,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 10000,
          tls: { rejectUnauthorized: false },
        });
        await sslTransporter.sendMail(mailOptions);
        return { delivered: true, channel: 'EMAIL', mode: 'SMTP_SSL' };
      } catch (sslErr) {
        console.error(`[SMTP SSL] Fallback failed:`, sslErr.message);
      }
    }

    const isTimeout =
      primaryErr.code === 'ETIMEDOUT' ||
      primaryErr.message?.includes('timeout') ||
      primaryErr.code === 'ECONNREFUSED' ||
      primaryErr.code === 'EHOSTUNREACH';

    console.error(`[SMTP ERROR] Failed to deliver email to ${to}:`, primaryErr.message);
    throw new AppError(
      isTimeout
        ? `Outbound SMTP connection timed out. On cloud hosts like Render free tier, raw SMTP ports 25, 465, and 587 are blocked. Set BREVO_API_KEY or RESEND_API_KEY in Render environment to send via HTTPS (Port 443).`
        : `Failed to send email via SMTP: ${primaryErr.message || 'transport error'}`,
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  }
}

/**
 * Sends a 6-digit OTP code via configured email provider (Brevo HTTPS API,
 * Resend HTTPS API, or SMTP provider). Automatically attempts SSL fallback on port 465 if
 * port 587 encounters cloud firewall/timeout restrictions.
 */
async function sendEmailOtp(toEmail, code, purpose) {
  const actionLabel =
    purpose === 'REGISTER' ? 'verify your SmartRoute driver account' : 'sign in to SmartRoute';

  const subject = `SmartRoute Verification Code: ${code}`;
  const textContent = `Use verification code ${code} to ${actionLabel}. This code expires in ${env.OTP_TTL_MINUTES} minutes.`;
  const htmlContent = `
      <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="margin-bottom: 20px; text-align: center;">
          <h2 style="margin: 0; color: #059669; font-size: 20px; font-weight: 700; letter-spacing: -0.5px;">SmartRoute Logistics</h2>
          <p style="margin: 4px 0 0; color: #64748b; font-size: 13px;">Commercial Fleet & Driver Network</p>
        </div>
        <p style="margin: 0 0 16px; color: #334155; font-size: 14px; line-height: 1.5;">
          Use the 6-digit verification code below to ${actionLabel}:
        </p>
        <div style="font-family: 'SF Mono', Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; padding: 18px 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; text-align: center; color: #0f172a; margin: 16px 0;">
          ${code}
        </div>
        <p style="margin: 16px 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
          This verification code is valid for <strong>${env.OTP_TTL_MINUTES} minutes</strong>. If you did not request this verification, please safely ignore this email.
        </p>
        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9; text-align: center;">
          <p style="margin: 0; color: #94a3b8; font-size: 11px;">SmartRoute Urban Logistics Hub • Automated Dispatch Verification</p>
        </div>
      </div>
    `;

  try {
    return await sendTransactionalEmail({
      to: toEmail,
      subject,
      html: htmlContent,
      text: textContent,
    });
  } catch (err) {
    if (err instanceof AppError) {
      if (err.code === 'EMAIL_DELIVERY_UNCONFIGURED') {
        throw new AppError(
          'Email OTP delivery is not configured on the server. Configure BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials in server environment.',
          503,
          'EMAIL_OTP_UNCONFIGURED'
        );
      }
      if (err.code === 'EMAIL_DELIVERY_FAILED') {
        const message = err.message.startsWith('Failed to send email via SMTP:')
          ? err.message.replace('Failed to send email via SMTP:', 'Failed to send verification email via SMTP:')
          : err.message;
        throw new AppError(message, 502, 'OTP_DELIVERY_FAILED');
      }
    }
    throw err;
  }
}

/**
 * Sends a 6-digit OTP code via configured SMS provider (Twilio REST API,
 * Fast2SMS, or SMS_WEBHOOK_URL). Throws 503 if unconfigured.
 */
async function sendSmsOtp(toPhone, code, purpose) {
  const provider = getSmsProvider();
  if (!provider) {
    if (env.NODE_ENV !== 'production' && env.NODE_ENV !== 'test') {
      console.warn(`[DEV OTP] SMS unconfigured. Verification code for ${toPhone}: ${code}`);
      return { delivered: true, channel: 'PHONE', mode: 'DEV_MOCK' };
    }
    throw new AppError(
      'SMS OTP delivery is not configured on the server. Configure Twilio, Fast2SMS, or SMS_WEBHOOK_URL in server/.env, or verify via Email OTP.',
      503,
      'SMS_OTP_UNCONFIGURED'
    );
  }

  const actionLabel = purpose === 'REGISTER' ? 'account registration' : 'sign in';
  const message = `SmartRoute OTP for ${actionLabel}: ${code}. Valid for ${env.OTP_TTL_MINUTES} min.`;

  try {
    if (provider === 'MOCK') {
      // Test mode: simulate successful SMS delivery without actually sending
      console.log(`[MOCK SMS] To: ${toPhone}, Code: ${code}, Purpose: ${purpose}`);
      return { delivered: true, channel: 'PHONE', mode: 'MOCK' };
    }

    if (provider === 'TWILIO') {
      const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        env.TWILIO_ACCOUNT_SID
      )}/Messages.json`;
      const basicAuth = Buffer.from(
        `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`,
        'utf8'
      ).toString('base64');
      const formBody = new URLSearchParams({
        To: toPhone,
        From: env.TWILIO_FROM_NUMBER,
        Body: message,
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`Twilio API ${response.status}: ${errText || response.statusText}`);
      }
      return { delivered: true, channel: 'PHONE', mode: 'TWILIO' };
    }

    if (provider === 'FAST2SMS') {
      const digits = String(toPhone).replace(/\D/g, '');
      const localNumber = digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits;
      const route = env.FAST2SMS_ROUTE || 'otp';
      const payload =
        route === 'otp'
          ? { route: 'otp', variables_values: code, numbers: localNumber }
          : { route, message, numbers: localNumber };

      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: env.FAST2SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`Fast2SMS API ${response.status}: ${errText || response.statusText}`);
      }
      return { delivered: true, channel: 'PHONE', mode: 'FAST2SMS' };
    }

    const headers = { 'Content-Type': 'application/json' };
    if (env.SMS_WEBHOOK_SECRET) {
      headers['X-Webhook-Secret'] = env.SMS_WEBHOOK_SECRET;
    }
    const response = await fetch(env.SMS_WEBHOOK_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ to: toPhone, code, purpose, message }),
    });
    if (!response.ok) {
      throw new Error(`SMS webhook failed with status ${response.status}`);
    }
    return { delivered: true, channel: 'PHONE', mode: 'SMS_WEBHOOK' };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      `Failed to deliver SMS verification code: ${err.message || 'gateway error'}`,
      502,
      'OTP_DELIVERY_FAILED'
    );
  }
}

module.exports = {
  sendTransactionalEmail,
  sendEmailOtp,
  sendSmsOtp,
  isSmtpConfigured,
  isSmsConfigured,
  getSmsProvider,
  getOtpProviderStatus,
};
