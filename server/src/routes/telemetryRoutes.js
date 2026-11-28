const express = require('express');
const router = express.Router();
const telemetryController = require('../controllers/telemetryController');
const { authenticate, authorize } = require('../middleware/auth');
const { telemetryRateLimiter } = require('../middleware/rateLimiter');
const { ROLES } = require('../config/constants');

// Guard all telemetry routes
router.use(authenticate);

// Ingestion: Drivers, Managers, Admins can post telemetry
router.post(
  '/',
  telemetryRateLimiter,
  authorize(ROLES.DRIVER, ROLES.FLEET_MANAGER, ROLES.ADMIN),
  telemetryController.ingestTelemetry
);

// Real-time fleet snapshot: Management roles
router.get(
  '/live',
  authorize(ROLES.ADMIN, ROLES.FLEET_MANAGER),
  telemetryController.getLiveFleet
);

// Breadcrumb history
router.get(
  '/history/:vehicleId',
  authorize(ROLES.ADMIN, ROLES.FLEET_MANAGER),
  telemetryController.getVehicleHistory
);

// Telemetry Alerts
router.get(
  '/alerts',
  authorize(ROLES.ADMIN, ROLES.FLEET_MANAGER),
  telemetryController.getAlerts
);

// Alert Acknowledgment
router.post(
  '/alerts/:id/ack',
  authorize(ROLES.ADMIN, ROLES.FLEET_MANAGER),
  telemetryController.acknowledgeAlert
);

module.exports = router;
