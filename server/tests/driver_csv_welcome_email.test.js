const request = require('supertest');
const app = require('../src/app');
const Driver = require('../src/models/Driver');
const User = require('../src/models/User');
const emailNotificationService = require('../src/services/emailNotificationService');
const otpDeliveryService = require('../src/services/otpDeliveryService');
const { createTestUser } = require('./helpers/testUtils');

describe('Driver CSV Bulk Import Welcome Email Opt-In (POST /api/v1/drivers/import-csv)', () => {
  let adminToken;
  const origAllowTestEmailSend = process.env.ALLOW_TEST_EMAIL_SEND;

  beforeEach(async () => {
    const admin = await createTestUser('ADMIN');
    adminToken = admin.token;
    delete process.env.ALLOW_TEST_EMAIL_SEND;
  });

  afterEach(async () => {
    await new Promise((resolve) => setImmediate(resolve));
    if (origAllowTestEmailSend === undefined) {
      delete process.env.ALLOW_TEST_EMAIL_SEND;
    } else {
      process.env.ALLOW_TEST_EMAIL_SEND = origAllowTestEmailSend;
    }
    jest.restoreAllMocks();
  });

  test('queues bulk welcome emails for newly created drivers when dryRun=false and sendWelcomeEmail=true', async () => {
    const bulkSpy = jest
      .spyOn(emailNotificationService, 'sendBulkDriverWelcomeEmails')
      .mockReturnValue({ queued: 2 });

    const csvContent = [
      'name,email,phone,licenseNumber,password,availability',
      'Ramesh Swain,ramesh.csv1@smartroute.internal,+91 91111 00101,OD-02-DL-2025-101,driver123,AVAILABLE',
      'Bikash Mohanty,bikash.csv2@smartroute.internal,+91 91111 00102,OD-02-DL-2025-102,driver123,AVAILABLE',
    ].join('\n');

    const res = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent, dryRun: false, sendWelcomeEmail: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.created).toBe(2);
    expect(res.body.data.welcomeEmailsQueued).toBe(2);

    expect(bulkSpy).toHaveBeenCalledTimes(1);
    const queuedList = bulkSpy.mock.calls[0][0];
    expect(queuedList).toHaveLength(2);
    expect(queuedList[0]).toEqual(
      expect.objectContaining({
        name: 'Ramesh Swain',
        email: 'ramesh.csv1@smartroute.internal',
        phone: '+91 91111 00101',
        licenseNumber: 'OD-02-DL-2025-101',
        driverId: expect.any(String),
      })
    );
    expect(queuedList[1]).toEqual(
      expect.objectContaining({
        name: 'Bikash Mohanty',
        email: 'bikash.csv2@smartroute.internal',
        phone: '+91 91111 00102',
        licenseNumber: 'OD-02-DL-2025-102',
        driverId: expect.any(String),
      })
    );
  });

  test('dispatches chunked bulk welcome emails for 6 drivers across BATCH_SIZE=5', async () => {
    process.env.ALLOW_TEST_EMAIL_SEND = 'true';
    const sendSpy = jest
      .spyOn(otpDeliveryService, 'sendTransactionalEmail')
      .mockResolvedValue({ delivered: true, channel: 'EMAIL', provider: 'mock' });

    const rows = ['name,email,phone,licenseNumber,password,availability'];
    for (let i = 1; i <= 6; i++) {
      rows.push(
        `Driver Batch ${i},batch.driver${i}@smartroute.internal,+91 91111 0020${i},OD-02-DL-2025-20${i},driver123,AVAILABLE`
      );
    }

    const res = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent: rows.join('\n'), dryRun: false, sendWelcomeEmail: true });

    expect(res.status).toBe(200);
    expect(res.body.data.created).toBe(6);
    expect(res.body.data.welcomeEmailsQueued).toBe(6);

    // Wait for setImmediate + chunked Promise.allSettled loops to finish
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setTimeout(resolve, 25));

    expect(sendSpy).toHaveBeenCalledTimes(6);
    const recipients = sendSpy.mock.calls.map((c) => c[0].to);
    expect(recipients).toEqual([
      'batch.driver1@smartroute.internal',
      'batch.driver2@smartroute.internal',
      'batch.driver3@smartroute.internal',
      'batch.driver4@smartroute.internal',
      'batch.driver5@smartroute.internal',
      'batch.driver6@smartroute.internal',
    ]);
  });

  test('does NOT queue welcome emails when sendWelcomeEmail=false or omitted', async () => {
    const bulkSpy = jest.spyOn(emailNotificationService, 'sendBulkDriverWelcomeEmails');

    const csvExplicitFalse = [
      'name,email,phone,licenseNumber,password',
      'OptOut One,optout1@smartroute.internal,+91 91111 00301,OD-02-DL-2025-301,driver123',
    ].join('\n');

    const resFalse = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent: csvExplicitFalse, dryRun: false, sendWelcomeEmail: false });

    expect(resFalse.status).toBe(200);
    expect(resFalse.body.data.created).toBe(1);
    expect(resFalse.body.data.welcomeEmailsQueued).toBe(0);
    expect(bulkSpy).not.toHaveBeenCalled();

    const csvOmitted = [
      'name,email,phone,licenseNumber,password',
      'OptOut Two,optout2@smartroute.internal,+91 91111 00302,OD-02-DL-2025-302,driver123',
    ].join('\n');

    const resOmitted = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent: csvOmitted, dryRun: false });

    expect(resOmitted.status).toBe(200);
    expect(resOmitted.body.data.created).toBe(1);
    expect(resOmitted.body.data.welcomeEmailsQueued).toBe(0);
    expect(bulkSpy).not.toHaveBeenCalled();

    const driverCount = await Driver.countDocuments({
      licenseNumber: { $in: ['OD-02-DL-2025-301', 'OD-02-DL-2025-302'] },
    });
    expect(driverCount).toBe(2);
  });

  test('does NOT queue welcome emails during dryRun=true even if sendWelcomeEmail=true', async () => {
    const bulkSpy = jest.spyOn(emailNotificationService, 'sendBulkDriverWelcomeEmails');

    const csvContent = [
      'name,email,phone,licenseNumber,password',
      'DryRun Driver,dryrun.driver@smartroute.internal,+91 91111 00401,OD-02-DL-2025-401,driver123',
    ].join('\n');

    const res = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent, dryRun: true, sendWelcomeEmail: true });

    expect(res.status).toBe(200);
    expect(res.body.data.dryRun).toBe(true);
    expect(res.body.data.created).toBe(1);
    expect(res.body.data.welcomeEmailsQueued).toBe(0);
    expect(bulkSpy).not.toHaveBeenCalled();
  });

  test('excludes skipped duplicate drivers and invalid rows from bulk welcome email dispatch', async () => {
    // Seed an existing driver to trigger duplicate collision
    const existingUser = await User.create({
      name: 'Existing Driver',
      email: 'existing.driver@smartroute.internal',
      phone: '+91 91111 00501',
      role: 'DRIVER',
      passwordHash: 'hashed-password',
    });
    await Driver.create({
      userId: existingUser._id,
      licenseNumber: 'OD-02-DL-2025-501',
      phone: '+91 91111 00501',
      availability: 'AVAILABLE',
    });

    const bulkSpy = jest
      .spyOn(emailNotificationService, 'sendBulkDriverWelcomeEmails')
      .mockReturnValue({ queued: 1 });

    const mixedCsv = [
      'name,email,phone,licenseNumber,password',
      'Existing Driver,existing.driver@smartroute.internal,+91 91111 00501,OD-02-DL-2025-501,driver123',
      'Invalid Row,not-an-email,+91 91111 00502,OD-02-DL-2025-502,driver123',
      'Fresh Driver,fresh.driver@smartroute.internal,+91 91111 00503,OD-02-DL-2025-503,driver123',
    ].join('\n');

    const res = await request(app)
      .post('/api/v1/drivers/import-csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ csvContent: mixedCsv, dryRun: false, sendWelcomeEmail: true });

    expect(res.status).toBe(200);
    expect(res.body.data.created).toBe(1);
    expect(res.body.data.skippedCount).toBeGreaterThanOrEqual(1);
    expect(res.body.data.errors.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.welcomeEmailsQueued).toBe(1);

    expect(bulkSpy).toHaveBeenCalledTimes(1);
    const queuedList = bulkSpy.mock.calls[0][0];
    expect(queuedList).toHaveLength(1);
    expect(queuedList[0].email).toBe('fresh.driver@smartroute.internal');
    expect(queuedList[0].licenseNumber).toBe('OD-02-DL-2025-503');
  });
});
