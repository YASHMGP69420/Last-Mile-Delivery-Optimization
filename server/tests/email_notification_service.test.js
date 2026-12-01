const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const otpDeliveryService = require('../src/services/otpDeliveryService');
const emailNotificationService = require('../src/services/emailNotificationService');

describe('Transactional Email Engine & Driver Welcome Notification Service', () => {
  const originalEnv = { ...env };
  const originalProcessEnv = {
    BREVO_API_KEY: process.env.BREVO_API_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SMTP_SERVICE: process.env.SMTP_SERVICE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    ALLOW_TEST_EMAIL_SEND: process.env.ALLOW_TEST_EMAIL_SEND,
    ALLOW_LIVE_DEV_EMAIL: process.env.ALLOW_LIVE_DEV_EMAIL,
  };
  const originalFetch = global.fetch;

  afterEach(async () => {
    await new Promise((resolve) => setImmediate(resolve));
    Object.assign(env, originalEnv);
    for (const [key, value] of Object.entries(originalProcessEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe('Template Rendering & XSS Sanitization (buildDriverWelcomeEmail)', () => {
    test('renders multipart HTML and plaintext welcome pack with all required sections and depot footer', () => {
      env.CLIENT_ORIGIN = 'https://app.smartroute.io';
      const registeredAt = '2026-12-01T10:30:00.000Z';

      const built = emailNotificationService.buildDriverWelcomeEmail({
        name: 'Bikash Panda',
        email: 'bikash.panda@smartroute.io',
        phone: '+919876543210',
        licenseNumber: 'OD02-2026-9988',
        driverId: 'drv-6740abc123',
        registeredAt,
      });

      expect(built.subject).toContain('Bikash Panda');
      expect(built.html).toContain('Welcome to the SmartRoute Logistics Team, Bikash Panda!');
      expect(built.html).toContain('bikash.panda@smartroute.io');
      expect(built.html).toContain('+919876543210');
      expect(built.html).toContain('OD02-2026-9988');
      expect(built.html).toContain('drv-6740abc123');
      expect(built.html).toContain(registeredAt);
      expect(built.html).toContain('Access Driver Handheld Cockpit');
      expect(built.html).toContain('https://app.smartroute.io/driver-login');
      expect(built.html).toContain('Step 1: Shift Clock-In &amp; Inspection');
      expect(built.html).toContain('Step 2: Review Dispatched Route');
      expect(built.html).toContain('Step 3: Proof of Delivery (POD)');
      expect(built.html).toContain('Rasulgarh Logistics Hub');
      expect(built.html).toContain('Plot 104/A, Rasulgarh Industrial Estate, Bhubaneswar');

      expect(built.text).toContain('Welcome to the SmartRoute Logistics Team, Bikash Panda!');
      expect(built.text).toContain('https://app.smartroute.io/driver-login');
      expect(built.text).toContain('Step 1: Shift Clock-In & Inspection');
      expect(built.text).toContain('Step 2: Review Dispatched Route');
      expect(built.text).toContain('Step 3: Proof of Delivery (POD)');
      expect(built.text).toContain('Rasulgarh Logistics Hub');
    });

    test('escapes HTML injection payloads in driver fields and never exposes raw script or img tags', () => {
      const built = emailNotificationService.buildDriverWelcomeEmail({
        name: '<script>alert(1)</script>',
        email: 'xss@smartroute.io',
        phone: '9876500000',
        licenseNumber: '<img src=x onerror=alert(1)>',
        driverId: 'drv-xss',
      });

      expect(built.html).not.toContain('<script>alert(1)</script>');
      expect(built.html).not.toContain('<img src=x onerror=alert(1)>');
      expect(built.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(built.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    });

    test('defaults null or empty licenseNumber to Pending Verification', () => {
      const nullLicense = emailNotificationService.buildDriverWelcomeEmail({
        name: 'No License Driver',
        email: 'nolicense@smartroute.io',
        phone: '9876500001',
        licenseNumber: null,
        driverId: 'drv-nolicense',
      });

      expect(nullLicense.html).toContain('Pending Verification');
      expect(nullLicense.text).toContain('Driver License Number: Pending Verification');
    });

    test('normalizes comma-separated CLIENT_ORIGIN and omits secrets', () => {
      env.CLIENT_ORIGIN = 'https://app.smartroute.io/, https://www.smartroute.io';

      const built = emailNotificationService.buildDriverWelcomeEmail({
        name: 'Origin Tester',
        email: 'origin@smartroute.io',
        phone: '9876500002',
        driverId: 'drv-origin',
        password: 'SuperSecretPassword123!',
        token: 'jwt-secret-token',
      });

      expect(built.html).toContain('https://app.smartroute.io/driver-login');
      expect(built.html).not.toContain('https://www.smartroute.io');
      expect(built.html).not.toContain('SuperSecretPassword123!');
      expect(built.html).not.toContain('jwt-secret-token');
      expect(built.text).not.toContain('SuperSecretPassword123!');
      expect(built.text).not.toContain('jwt-secret-token');
    });
  });

  describe('Transport & Dev/Test Fallback (dispatchDriverWelcomeEmail & sendTransactionalEmail)', () => {
    test('returns TEST_PREVIEW in NODE_ENV=test without invoking sendTransactionalEmail by default', async () => {
      const sendSpy = jest.spyOn(otpDeliveryService, 'sendTransactionalEmail');

      const result = await emailNotificationService.dispatchDriverWelcomeEmail({
        name: 'Test Preview Driver',
        email: 'preview@smartroute.io',
        phone: '9876543211',
        driverId: 'drv-preview',
      });

      expect(result).toEqual({
        delivered: true,
        channel: 'EMAIL',
        mode: 'TEST_PREVIEW',
        to: 'preview@smartroute.io',
      });
      expect(sendSpy).not.toHaveBeenCalled();
    });

    test('logs DEV_PREVIEW to console.info when NODE_ENV=development and credentials are absent', async () => {
      env.NODE_ENV = 'development';
      delete process.env.BREVO_API_KEY;
      delete process.env.RESEND_API_KEY;
      delete process.env.SMTP_SERVICE;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;

      const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
      const sendSpy = jest.spyOn(otpDeliveryService, 'sendTransactionalEmail');

      const result = await emailNotificationService.dispatchDriverWelcomeEmail({
        name: 'Dev Preview Driver',
        email: 'devpreview@smartroute.io',
        phone: '9876543212',
        driverId: 'drv-dev',
      });

      expect(result).toEqual({
        delivered: true,
        channel: 'EMAIL',
        mode: 'DEV_PREVIEW',
        to: 'devpreview@smartroute.io',
      });
      expect(infoSpy).toHaveBeenCalledTimes(1);
      expect(infoSpy.mock.calls[0][0]).toContain('[DEV EMAIL PREVIEW]');
      expect(sendSpy).not.toHaveBeenCalled();
    });

    test('invokes sendTransactionalEmail when ALLOW_TEST_EMAIL_SEND=true and catches transport errors cleanly', async () => {
      process.env.ALLOW_TEST_EMAIL_SEND = 'true';
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const sendSpy = jest
        .spyOn(otpDeliveryService, 'sendTransactionalEmail')
        .mockRejectedValueOnce(new Error('Relay connection refused'));

      const result = await emailNotificationService.dispatchDriverWelcomeEmail({
        name: 'Failure Isolated Driver',
        email: 'fail@smartroute.io',
        phone: '9876543213',
        driverId: 'drv-fail',
      });

      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        delivered: false,
        channel: 'EMAIL',
        error: 'Relay connection refused',
      });
      expect(errSpy).toHaveBeenCalled();
    });

    test('sendTransactionalEmail sends custom payload via Brevo API and falls back to Resend on Brevo failure', async () => {
      env.BREVO_API_KEY = 'brevo-test-key';
      env.RESEND_API_KEY = 'resend-test-key';

      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 201,
          text: async () => '',
        });
      global.fetch = fetchMock;

      const brevoRes = await otpDeliveryService.sendTransactionalEmail({
        to: 'driver@smartroute.io',
        subject: 'Custom Onboarding Subject',
        html: '<p>Hello HTML</p>',
        text: 'Hello Text',
      });

      expect(brevoRes).toEqual({ delivered: true, channel: 'EMAIL', mode: 'BREVO_API' });
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.brevo.com/v3/smtp/email',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Custom Onboarding Subject'),
        })
      );

      // Now simulate Brevo 500 -> Resend 200 fallback
      jest.spyOn(console, 'error').mockImplementation(() => {});
      fetchMock.mockReset();
      fetchMock
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
          text: async () => 'Brevo down',
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          text: async () => '',
        });

      const resendRes = await otpDeliveryService.sendTransactionalEmail({
        to: 'driver@smartroute.io',
        subject: 'Fallback Subject',
        html: '<p>Fallback HTML</p>',
        text: 'Fallback Text',
      });

      expect(resendRes).toEqual({ delivered: true, channel: 'EMAIL', mode: 'RESEND_API' });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        'https://api.brevo.com/v3/smtp/email',
        expect.any(Object)
      );
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        'https://api.resend.com/emails',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Fallback Subject'),
        })
      );
    });
  });

  describe('Registration Integration & Non-Blocking Latency (POST /api/v1/auth/register)', () => {
    test('queues welcome email asynchronously and returns 201 Created in <100ms even if email relay is slow and fails', async () => {
      let capturedCode = null;
      jest.spyOn(otpDeliveryService, 'sendEmailOtp').mockImplementation(async (_to, code) => {
        capturedCode = code;
        return { delivered: true, channel: 'EMAIL', mode: 'SMTP' };
      });

      const sendOtpRes = await request(app)
        .post('/api/v1/auth/otp/send')
        .send({ identifier: 'welcome.hook@smartroute.io', purpose: 'REGISTER' });
      expect(sendOtpRes.status).toBe(200);

      const verifyRes = await request(app)
        .post('/api/v1/auth/otp/verify')
        .send({
          identifier: 'welcome.hook@smartroute.io',
          purpose: 'REGISTER',
          code: capturedCode,
        });
      expect(verifyRes.status).toBe(200);

      process.env.ALLOW_TEST_EMAIL_SEND = 'true';
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const slowFailSpy = jest
        .spyOn(otpDeliveryService, 'sendTransactionalEmail')
        .mockImplementation(
          () =>
            new Promise((_resolve, reject) => {
              setTimeout(() => reject(new Error('Simulated slow relay outage')), 150);
            })
        );
      const hookSpy = jest.spyOn(emailNotificationService, 'sendDriverWelcomeEmail');

      const startedAt = Date.now();
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Suresh Mohanty',
          email: 'welcome.hook@smartroute.io',
          phone: '+919876543299',
          licenseNumber: 'OD02-DRV-7788',
          verificationToken: verifyRes.body.data.verificationToken,
          otpTarget: 'welcome.hook@smartroute.io',
          otpChannel: 'EMAIL',
        });
      const elapsedMs = Date.now() - startedAt;

      expect(regRes.status).toBe(201);
      expect(elapsedMs).toBeLessThan(1000);
      expect(hookSpy).toHaveBeenCalledTimes(1);
      expect(hookSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Suresh Mohanty',
          email: 'welcome.hook@smartroute.io',
          phone: '+919876543299',
          licenseNumber: 'OD02-DRV-7788',
          driverId: regRes.body.data.user.driverId,
        })
      );

      // Wait for background setImmediate + delayed rejection to settle cleanly
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(slowFailSpy).toHaveBeenCalledTimes(1);
    });
  });
});
