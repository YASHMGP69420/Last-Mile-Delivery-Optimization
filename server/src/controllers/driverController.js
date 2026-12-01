const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { recordAuditEvent } = require('../services/auditService');
const { assertNoActiveDriverOrVehicleOperations } = require('../services/resourceGuardService');
const { recoverDriverMishapCascade } = require('../services/mishapRecoveryService');
const { emitDriverUpdated, emitDriverDeleted } = require('../services/socketService');
const savingsAnalyticsService = require('../services/savingsAnalyticsService');
const { ROLES, AUDIT_EVENT_TYPES, VEHICLE_STATUS, DRIVER_AVAILABILITY } = require('../config/constants');

const PHONE_FORMAT_REGEX = /^\+?[0-9\s\-()]{10,20}$/;

const validateAndNormalizePhone = (rawPhone) => {
  const normalized = typeof rawPhone === 'string' ? rawPhone.trim() : String(rawPhone ?? '').trim();
  const digits = normalized.replace(/\D/g, '');
  if (!PHONE_FORMAT_REGEX.test(normalized) || digits.length < 10 || digits.length > 15) {
    throw new AppError('Phone must be a valid 10–15 digit phone number', 400, 'INVALID_PHONE');
  }
  return normalized;
};

/**
 * GET /api/v1/drivers
 */
const getDrivers = async (req, res, next) => {
  try {
    const { availability, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (availability) {
      filter.availability = availability;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [drivers, total] = await Promise.all([
      Driver.find(filter)
        .populate('userId', 'name email phone role')
        .populate('assignedVehicleId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Driver.countDocuments(filter),
    ]);

    const metricsMap = await savingsAnalyticsService.getDriverPerformanceMetricsMap(
      drivers.map((d) => d._id)
    );

    const enrichedDrivers = drivers.map((d) => {
      const json = d.toJSON();
      json.stats = metricsMap.get(d._id.toString()) || {
        deliveriesCompleted: 0,
        deliveriesFailed: 0,
        kmSaved: 0,
        fuelSavedLitres: 0,
        energySavedKwh: 0,
        costSavedInr: 0,
        actualDistanceKm: 0,
        actualFuelUsedLitres: 0,
        actualChargeUsedPct: 0,
        shiftsCompleted: 0,
      };
      return json;
    });

    res.status(200).json({
      success: true,
      data: {
        drivers: enrichedDrivers,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/drivers
 */
const bcrypt = require('bcryptjs');

const createDriver = async (req, res, next) => {
  try {
    const { userId, name, email, password, licenseNumber, phone } = req.body;
    const normalizedLicense = String(licenseNumber ?? '').trim().toUpperCase();
    const trimmedPhoneInput = String(phone ?? '').trim();

    if (!normalizedLicense || !trimmedPhoneInput) {
      throw new AppError('licenseNumber and phone are required', 400, 'MISSING_FIELDS');
    }

    const normalizedPhone = validateAndNormalizePhone(trimmedPhoneInput);
    const normalizedEmail = email !== undefined && email !== null ? String(email).trim().toLowerCase() : '';
    const normalizedName = name !== undefined && name !== null ? String(name).trim() : '';

    let user = null;
    if (userId) {
      user = await User.findById(userId);
      if (!user) {
        throw new AppError('Associated User not found', 404, 'USER_NOT_FOUND');
      }
    } else if (normalizedEmail) {
      user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        if (!normalizedName) {
          throw new AppError('Name is required when creating a new driver user account', 400, 'MISSING_FIELDS');
        }
        const pwd = password || 'driver123';
        const passwordHash = await bcrypt.hash(pwd, 10);
        user = new User({
          name: normalizedName,
          email: normalizedEmail,
          phone: normalizedPhone,
          role: ROLES.DRIVER,
          passwordHash,
        });
        await user.save();
      }
    } else {
      throw new AppError('Either userId or email is required to associate a driver profile', 400, 'MISSING_FIELDS');
    }

    const existing = await Driver.findOne({ licenseNumber: normalizedLicense });
    if (existing) {
      throw new AppError(`License number '${normalizedLicense}' already registered`, 409, 'DUPLICATE_KEY_CONFLICT');
    }

    const driver = new Driver({
      userId: user._id,
      licenseNumber: normalizedLicense,
      phone: normalizedPhone,
    });
    await driver.save();

    await recordAuditEvent({
      type: AUDIT_EVENT_TYPES.STATUS_CHANGE,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `Onboarded driver ${driver.licenseNumber} (${user.name})`,
      metadata: { driverId: driver._id, userId: user._id },
    });

    const populatedDriver = await Driver.findById(driver._id).populate('userId', 'name email phone role');

    res.status(201).json({
      success: true,
      message: 'Driver profile created',
      data: {
        driver: populatedDriver,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/drivers/:id
 */
const getDriverById = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id)
      .populate('userId', 'name email phone role')
      .populate('assignedVehicleId');

    if (!driver) {
      throw new AppError('Driver not found', 404, 'NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: {
        driver,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/drivers/:id
 */
const updateDriver = async (req, res, next) => {
  try {
    const { name, email, phone, licenseNumber, availability, rating } = req.body;
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      throw new AppError('Driver not found', 404, 'NOT_FOUND');
    }

    if (licenseNumber !== undefined) {
      const normalizedLicense = String(licenseNumber ?? '').trim().toUpperCase();
      if (!normalizedLicense) {
        throw new AppError('License number cannot be empty', 400, 'INVALID_LICENSE');
      }
      const existing = await Driver.findOne({
        licenseNumber: normalizedLicense,
        _id: { $ne: driver._id },
      });
      if (existing) {
        throw new AppError(`License number '${normalizedLicense}' already registered`, 409, 'DUPLICATE_KEY_CONFLICT');
      }
      driver.licenseNumber = normalizedLicense;
    }

    if (phone !== undefined) {
      driver.phone = validateAndNormalizePhone(phone);
    }

    if (availability !== undefined) {
      driver.availability = availability;
    }

    if (rating !== undefined) {
      const parsedRating = Number(rating);
      if (Number.isFinite(parsedRating)) {
        driver.rating = parsedRating;
      }
    }

    let user = null;
    if (driver.userId) {
      user = await User.findById(driver.userId);
      if (user) {
        if (name !== undefined) {
          const trimmedName = String(name ?? '').trim();
          if (trimmedName) {
            user.name = trimmedName;
          }
        }
        if (email !== undefined) {
          const normalizedEmail = String(email ?? '').trim().toLowerCase();
          if (normalizedEmail && normalizedEmail !== user.email) {
            const existingEmailUser = await User.findOne({
              email: normalizedEmail,
              _id: { $ne: user._id },
            });
            if (existingEmailUser) {
              throw new AppError(`Email '${normalizedEmail}' already in use`, 409, 'DUPLICATE_KEY_CONFLICT');
            }
            user.email = normalizedEmail;
          }
        }
        if (phone !== undefined) {
          user.phone = driver.phone;
        }
        await user.save();
      }
    }

    await driver.save();

    await recordAuditEvent({
      type: AUDIT_EVENT_TYPES.STATUS_CHANGE,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `Updated driver ${driver.licenseNumber}`,
      metadata: { driverId: driver._id, updates: req.body },
    });

    const populatedDriver = await Driver.findById(driver._id)
      .populate('userId', 'name email phone role')
      .populate('assignedVehicleId');

    emitDriverUpdated({ driver: populatedDriver });

    res.status(200).json({
      success: true,
      message: 'Driver updated successfully',
      data: {
        driver: populatedDriver,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/drivers/:id
 */
const deleteDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      throw new AppError('Driver not found', 404, 'NOT_FOUND');
    }

    const forceReassign = req.query.forceReassign === 'true' || req.body?.forceReassign === true;

    try {
      await assertNoActiveDriverOrVehicleOperations({
        driverIds: [driver._id],
        actionLabel: 'delete driver',
      });
    } catch (conflictErr) {
      if (conflictErr.code === 'ACTIVE_OPERATION_CONFLICT' && forceReassign) {
        await recoverDriverMishapCascade({
          driverId: driver._id,
          actor: req.user,
          reason: 'DRIVER_ACCOUNT_DELETED',
        });
      } else {
        throw conflictErr;
      }
    }

    // If driver is paired to a vehicle, unpair cleanly
    if (driver.assignedVehicleId) {
      await Vehicle.findByIdAndUpdate(driver.assignedVehicleId, { assignedDriverId: null });
    }
    await Vehicle.updateMany({ assignedDriverId: driver._id }, { $set: { assignedDriverId: null } });

    // Remove Driver record and associated User record
    await Driver.findByIdAndDelete(driver._id);
    if (driver.userId) {
      await User.findByIdAndDelete(driver.userId);
    }

    await recordAuditEvent({
      type: AUDIT_EVENT_TYPES.STATUS_CHANGE,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `Deleted driver ${driver.licenseNumber}`,
      metadata: { driverId: driver._id, userId: driver.userId },
    });

    emitDriverDeleted({ driverId: driver._id, licenseNumber: driver.licenseNumber });

    res.status(200).json({
      success: true,
      message: 'Driver deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/drivers/:id/assign
 * 1:1 Vehicle-Driver Mutual Exclusivity
 */
const assignVehicle = async (req, res, next) => {
  let driver = null;
  try {
    const { vehicleId } = req.body;
    if (!vehicleId) {
      throw new AppError('Target vehicleId is required for assignment', 400, 'MISSING_VEHICLE_ID');
    }

    driver = await Driver.findById(req.params.id);
    if (!driver) {
      throw new AppError('Driver not found', 404, 'DRIVER_NOT_FOUND');
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
    }

    if (vehicle.availability === VEHICLE_STATUS.RETIRED || vehicle.availability === VEHICLE_STATUS.MAINTENANCE) {
      throw new AppError(`Vehicle is currently in ${vehicle.availability} status and cannot be assigned`, 400, 'VEHICLE_UNAVAILABLE');
    }

    if (vehicle.availability === VEHICLE_STATUS.IN_TRANSIT) {
      throw new AppError('Vehicle is currently in active transit and cannot be assigned', 409, 'VEHICLE_IN_ACTIVE_TRANSIT');
    }

    if (driver.availability === DRIVER_AVAILABILITY.IN_TRANSIT) {
      throw new AppError('Driver is currently in active transit on a route', 409, 'DRIVER_IN_ACTIVE_TRANSIT');
    }

    // If target vehicle is currently assigned to another driver, check if that driver is in transit
    const previousDriverIdOnVehicle = vehicle.assignedDriverId;
    if (previousDriverIdOnVehicle && previousDriverIdOnVehicle.toString() !== driver._id.toString()) {
      const formerDriver = await Driver.findById(previousDriverIdOnVehicle);
      if (formerDriver && formerDriver.availability === DRIVER_AVAILABILITY.IN_TRANSIT) {
        throw new AppError('Vehicle is currently in active transit with another driver', 409, 'VEHICLE_IN_ACTIVE_TRANSIT');
      }
    }

    // D-12: Block re-pairing while an IN_PROGRESS shift or DISPATCHED/IN_PROGRESS route is running
    // across any involved entity (target driver, driver's prior vehicle, target vehicle, target vehicle's former driver)
    await assertNoActiveDriverOrVehicleOperations({
      driverIds: [driver._id, previousDriverIdOnVehicle],
      vehicleIds: [vehicle._id, driver.assignedVehicleId],
      actionLabel: 'reassign driver or vehicle',
    });

    // If driver already had any assigned vehicle(s), release them first
    // so that the partial unique index on Vehicle.assignedDriverId allows assignment to the new vehicle
    await Vehicle.updateMany(
      { _id: { $ne: vehicle._id }, assignedDriverId: driver._id },
      { $set: { assignedDriverId: null, availability: VEHICLE_STATUS.AVAILABLE } }
    );

    let previousVehicleIdOfDriver = null;
    if (driver.assignedVehicleId && driver.assignedVehicleId.toString() !== vehicle._id.toString()) {
      previousVehicleIdOfDriver = driver.assignedVehicleId;
      await Vehicle.findByIdAndUpdate(previousVehicleIdOfDriver, {
        assignedDriverId: null,
        availability: VEHICLE_STATUS.AVAILABLE,
      });
    }

    // Atomic compare-and-swap update on Vehicle:
    // Guarantees vehicle is acquired only if its assignedDriverId has not changed concurrently
    let updatedVehicle = null;
    try {
      updatedVehicle = await Vehicle.findOneAndUpdate(
        {
          _id: vehicle._id,
          availability: { $nin: [VEHICLE_STATUS.RETIRED, VEHICLE_STATUS.MAINTENANCE, VEHICLE_STATUS.IN_TRANSIT] },
          assignedDriverId: previousDriverIdOnVehicle,
        },
        {
          assignedDriverId: driver._id,
          availability: VEHICLE_STATUS.ASSIGNED,
        },
        { new: true }
      );

      if (!updatedVehicle) {
        if (previousVehicleIdOfDriver) {
          await Vehicle.findByIdAndUpdate(previousVehicleIdOfDriver, {
            assignedDriverId: driver._id,
            availability: VEHICLE_STATUS.ASSIGNED,
          });
        }
        throw new AppError('Vehicle is no longer available or was concurrently assigned', 409, 'CONCURRENCY_CONFLICT');
      }
    } catch (err) {
      if (previousVehicleIdOfDriver) {
        await Vehicle.findByIdAndUpdate(previousVehicleIdOfDriver, {
          assignedDriverId: driver._id,
          availability: VEHICLE_STATUS.ASSIGNED,
        });
      }
      throw err;
    }

    // If target vehicle was assigned to a former driver, release that former driver
    if (previousDriverIdOnVehicle && previousDriverIdOnVehicle.toString() !== driver._id.toString()) {
      await Driver.findByIdAndUpdate(previousDriverIdOnVehicle, {
        assignedVehicleId: null,
      });
    }

    // Atomically pair driver
    driver.assignedVehicleId = vehicle._id;
    driver.availability = DRIVER_AVAILABILITY.AVAILABLE;
    await driver.save();

    await recordAuditEvent({
      type: AUDIT_EVENT_TYPES.ASSIGNMENT_CHANGE,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `Assigned vehicle ${vehicle.vehicleId} to driver ${driver.licenseNumber}`,
      metadata: { driverId: driver._id, vehicleId: vehicle._id },
    });

    res.status(200).json({
      success: true,
      message: 'Vehicle assigned to driver successfully',
      data: {
        driver,
        vehicle: updatedVehicle,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('Vehicle or driver is already concurrently assigned', 409, 'CONCURRENCY_CONFLICT'));
    }
    next(error);
  }
};

/**
 * PUT /api/v1/drivers/:id/unassign
 */
const unassignVehicle = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      throw new AppError('Driver not found', 404, 'DRIVER_NOT_FOUND');
    }

    if (driver.availability === DRIVER_AVAILABILITY.IN_TRANSIT) {
      throw new AppError('Driver is currently in active transit and cannot be unassigned', 409, 'DRIVER_IN_ACTIVE_TRANSIT');
    }

    await assertNoActiveDriverOrVehicleOperations({
      driverIds: [driver._id],
      vehicleIds: driver.assignedVehicleId ? [driver.assignedVehicleId] : [],
      actionLabel: 'unassign vehicle from driver',
    });

    let vehicle = null;
    if (driver.assignedVehicleId) {
      vehicle = await Vehicle.findByIdAndUpdate(
        driver.assignedVehicleId,
        { assignedDriverId: null, availability: VEHICLE_STATUS.AVAILABLE },
        { new: true }
      );
      driver.assignedVehicleId = null;
      await driver.save();

      await recordAuditEvent({
        type: AUDIT_EVENT_TYPES.ASSIGNMENT_CHANGE,
        actorId: req.user.id,
        actorRole: req.user.role,
        action: `Unassigned vehicle from driver ${driver.licenseNumber}`,
        metadata: { driverId: driver._id },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Vehicle unassigned from driver successfully',
      data: {
        driver,
        vehicle,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/drivers/import-csv
 */
const importCsv = async (req, res, next) => {
  try {
    const isJsonBody = typeof req.body === 'object' && req.body !== null;
    const csvContent = typeof req.body === 'string' ? req.body : req.body?.csvContent;
    const dryRun =
      isJsonBody && req.body.dryRun !== undefined
        ? Boolean(req.body.dryRun)
        : req.query?.dryRun === 'false'
          ? false
          : true;
    const sendWelcomeEmail =
      isJsonBody && req.body.sendWelcomeEmail !== undefined
        ? Boolean(req.body.sendWelcomeEmail)
        : req.query?.sendWelcomeEmail === 'true';

    const { processDriverCsv } = require('../services/csvDriverImportService');
    const result = await processDriverCsv(csvContent, {
      dryRun,
      actor: req.user,
      sendWelcomeEmail,
    });
    res.status(200).json({
      success: true,
      message: dryRun ? 'Dry‑run driver CSV completed' : 'Drivers imported successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDrivers,
  createDriver,
  getDriverById,
  updateDriver,
  deleteDriver,
  assignVehicle,
  unassignVehicle,
  importCsv,
};
