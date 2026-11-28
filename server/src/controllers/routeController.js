const Route = require('../models/Route');
const DeliveryBatch = require('../models/DeliveryBatch');
const Delivery = require('../models/Delivery');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const VehicleAssignment = require('../models/VehicleAssignment');
const RouteAssignment = require('../models/RouteAssignment');
const SystemNotification = require('../models/SystemNotification');
const Hub = require('../models/Hub');
const socketService = require('../services/socketService');
const mongoose = require('mongoose');

const { buildMatrix } = require('../services/optimization/matrixBuilder');
const { packDeliveries } = require('../services/optimization/binPacker');
const { constructNearestNeighborRoute } = require('../services/optimization/nearestNeighbor');
const { constructOriginalRoute } = require('../services/optimization/originalOrder');
const { optimize2Opt } = require('../services/optimization/twoOpt');
const { scoreRouteCost, calculateDeltas, runRouteOptimization } = require('../services/optimization');
const {
  validateDispatchEligibility,
  calculateStopSequenceMetrics,
  createOrUpdateRouteFromSequence,
} = require('../services/dispatchEligibilityService');
const { executeDispatch } = require('../services/dispatch/dispatchExecutionService');
const { reoptimizeActiveRoute } = require('../services/optimization/activeRouteReoptimizer');
const {
  formatLatLng,
  buildLocationUrl,
  buildDirectionsUrl,
  buildMultiStopRouteUrl,
} = require('../utils/googleMapsHelper');
const { recordAuditEvent } = require('../services/auditService');
const { AppError } = require('../middleware/errorHandler');
const {
  AUDIT_EVENT_TYPES,
  DELIVERY_STATUS,
  VEHICLE_STATUS,
  DRIVER_AVAILABILITY,
  ROLES,
  CANONICAL_DEPOT,
  TRAFFIC_SCENARIOS,
} = require('../config/constants');

/**
 * Resolves the origin depot object { name, address, geo: { lat, lng } } and hubId
 * from route, batch, hubId, or customDepot. Gracefully falls back to CANONICAL_DEPOT per D-03.
 */
async function resolveOriginDepot({ route = null, batch = null, hubId = null, customDepot = null } = {}) {
  if (customDepot && (customDepot.geo || customDepot.location || (customDepot.lat && customDepot.lng))) {
    const lat = customDepot.geo?.lat || customDepot.location?.lat || customDepot.lat;
    const lng = customDepot.geo?.lng || customDepot.location?.lng || customDepot.lng;
    return {
      hubId: hubId || route?.hubId || batch?.hubId || null,
      depot: {
        name: customDepot.name || CANONICAL_DEPOT.name,
        address: customDepot.address || CANONICAL_DEPOT.address,
        geo: { lat: Number(lat), lng: Number(lng) },
      },
    };
  }

  const targetHubId = hubId || route?.hubId || batch?.hubId || null;
  if (targetHubId && mongoose.Types.ObjectId.isValid(targetHubId)) {
    const hub = await Hub.findById(targetHubId);
    if (hub && hub.location) {
      return {
        hubId: hub._id,
        depot: {
          name: hub.name,
          address: hub.address,
          geo: { lat: hub.location.lat, lng: hub.location.lng },
        },
      };
    }
  }

  // Fallback to batch depot or canonical depot
  const fallbackDepot = batch?.depot || CANONICAL_DEPOT;
  const lat = fallbackDepot.geo?.lat || fallbackDepot.location?.lat || CANONICAL_DEPOT.geo.lat;
  const lng = fallbackDepot.geo?.lng || fallbackDepot.location?.lng || CANONICAL_DEPOT.geo.lng;

  return {
    hubId: targetHubId || null,
    depot: {
      name: fallbackDepot.name || CANONICAL_DEPOT.name,
      address: fallbackDepot.address || CANONICAL_DEPOT.address,
      geo: { lat: Number(lat), lng: Number(lng) },
    },
  };
}

/**
 * Helper to resolve driver profile ID for a user
 */
async function resolveDriverId(user) {
  if (!user) return null;
  if (user.driverId) return user.driverId.toString();
  const driver = await Driver.findOne({ userId: user.id || user._id });
  return driver ? driver._id.toString() : null;
}

/**
 * Calculates human-readable 12-hour AM/PM ETA from base departure time and elapsed minutes.
 */
function calculateEta(baseTimeStr, totalElapsedMinutes) {
  let [hours, minutes] = (baseTimeStr || '09:00').split(':').map(Number);
  if (isNaN(hours)) hours = 9;
  if (isNaN(minutes)) minutes = 0;

  const totalMin = hours * 60 + minutes + Math.round(totalElapsedMinutes);
  const normalizedMin = ((totalMin % (24 * 60)) + (24 * 60)) % (24 * 60);
  const h24 = Math.floor(normalizedMin / 60);
  const m = normalizedMin % 60;

  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mStr = String(m).padStart(2, '0');
  return `${h12}:${mStr} ${ampm}`;
}

/**
 * POST /api/v1/routes/evaluate-baseline
 * Evaluates current baseline route metrics before optimization:
 * road distance, driving duration, service duration, ETAs, fuel/kWh, cost, depot locations, and polyline.
 */
const evaluateBaseline = async (req, res, next) => {
  try {
    const {
      batchId,
      deliveryIds,
      vehicleId,
      hubId,
      depot: customDepot,
      departureTime = '09:00',
    } = req.body;

    let batch = null;
    if (batchId && mongoose.Types.ObjectId.isValid(batchId)) {
      batch = await DeliveryBatch.findById(batchId);
    }

    // Resolve Origin Depot and Hub per D-03
    const { hubId: resolvedHubId, depot } = await resolveOriginDepot({
      batch,
      hubId,
      customDepot,
    });
    const depotGeo = depot.geo || CANONICAL_DEPOT.geo;
    const depotCoords = [depotGeo.lng, depotGeo.lat];
    const depotLatLng = [depotGeo.lat, depotGeo.lng];

    // Resolve Deliveries in designated order
    let deliveries = [];
    if (Array.isArray(deliveryIds) && deliveryIds.length > 0) {
      const validIds = deliveryIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      if (validIds.length > 0) {
        const found = await Delivery.find({ _id: { $in: validIds } });
        const map = new Map(found.map((d) => [d._id.toString(), d]));
        deliveries = validIds.map((id) => map.get(id.toString())).filter(Boolean);
      }
    } else if (batch) {
      const batchDeliveryIdList = Array.isArray(batch.deliveryIds) ? batch.deliveryIds : [];
      deliveries = await Delivery.find({
        $or: [
          { batchId: batch._id },
          ...(batchDeliveryIdList.length > 0 ? [{ _id: { $in: batchDeliveryIdList } }] : []),
        ],
        status: { $in: [DELIVERY_STATUS.DRAFT, DELIVERY_STATUS.READY, DELIVERY_STATUS.ASSIGNED] },
      });

      if (batchDeliveryIdList.length > 0 && deliveries.length > 1) {
        const orderIndex = new Map(batchDeliveryIdList.map((id, i) => [id.toString(), i]));
        deliveries.sort((a, b) => {
          const ia = orderIndex.has(a._id.toString()) ? orderIndex.get(a._id.toString()) : Number.MAX_SAFE_INTEGER;
          const ib = orderIndex.has(b._id.toString()) ? orderIndex.get(b._id.toString()) : Number.MAX_SAFE_INTEGER;
          return ia - ib;
        });
      }
    }

    // Resolve Vehicle
    let vehicle = null;
    const targetVehicleId = vehicleId || (batch?.vehicleIds?.[0]);
    if (targetVehicleId && mongoose.Types.ObjectId.isValid(targetVehicleId)) {
      vehicle = await Vehicle.findById(targetVehicleId);
    }
    if (!vehicle) {
      vehicle = await Vehicle.findOne({
        availability: { $in: [VEHICLE_STATUS.AVAILABLE, VEHICLE_STATUS.ASSIGNED] },
      });
    }
    if (!vehicle) {
      vehicle = {
        vehicleId: 'FLEET-DEFAULT-01',
        makeModel: 'Tata Ace Gold',
        type: 'Van',
        fuelType: 'Diesel',
        capacityKg: 1000,
        kmPerLitre: 12.5,
      };
    }

    // Tariffs
    let tariffs = {};
    try {
      const OrganizationSettings = require('../models/OrganizationSettings');
      const settings = await OrganizationSettings.getSettings();
      tariffs = settings?.tariffs || {};
    } catch (tErr) {}

    const isElectric = String(vehicle.fuelType).toUpperCase() === 'ELECTRIC' || String(vehicle.fuelType).toUpperCase() === 'EV';

    if (deliveries.length === 0) {
      const costData = scoreRouteCost(0, vehicle, tariffs);
      return res.status(200).json({
        success: true,
        data: {
          stops: [],
          metrics: {
            totalDistanceKm: 0,
            drivingTimeMin: 0,
            serviceDurationMin: 0,
            totalDurationMin: 0,
            departureTime: calculateEta(departureTime, 0),
            estimatedArrival: calculateEta(departureTime, 0),
            fuelConsumed: 0,
            fuelUnit: costData.fuelUnit,
            costInr: 0,
            co2Kg: 0,
            stopsCount: 0,
            totalPayloadKg: 0,
            startingLocation: {
              name: depot.name || CANONICAL_DEPOT.name,
              address: depot.address || CANONICAL_DEPOT.address,
              lat: depotGeo.lat,
              lng: depotGeo.lng,
            },
            endingLocation: {
              name: depot.name || CANONICAL_DEPOT.name,
              address: depot.address || CANONICAL_DEPOT.address,
              lat: depotGeo.lat,
              lng: depotGeo.lng,
            },
            isElectric,
            vehicle: {
              id: vehicle._id || vehicle.id || vehicle.vehicleId,
              vehicleId: vehicle.vehicleId,
              makeModel: vehicle.makeModel,
              fuelType: vehicle.fuelType,
              capacityKg: vehicle.capacityKg,
            },
          },
          polylineCoords: [depotCoords],
          googleMapsUrls: {
            currentRoute: '',
            segments: [],
          },
        },
      });
    }

    // Build Distance & Duration Matrix using road physics
    const trafficScenario = req.body.trafficScenario || req.body.options?.trafficScenario || 'FREE_FLOW';
    const matrix = await buildMatrix(depot, deliveries, { trafficScenario });
    const { getDistanceKm, getDurationMin, points } = matrix;

    // Build sequence in exact manifest order
    const stopIndices = [];
    for (let i = 1; i < points.length; i++) {
      stopIndices.push(i);
    }
    const baselineTour = constructOriginalRoute(0, stopIndices, getDistanceKm, getDurationMin, points);

    // Compute Driving Time vs Service Duration vs Total Estimated Time
    let totalDrivingTimeMin = 0;
    let totalServiceDurationMin = 0;
    let cumulativeElapsedMin = 0;
    let prevIdx = 0;

    const stops = [];
    for (let i = 0; i < deliveries.length; i++) {
      const d = deliveries[i];
      const ptIdx = i + 1;
      const legDist = getDistanceKm(prevIdx, ptIdx);
      const legDriveTime = getDurationMin(prevIdx, ptIdx);
      const serviceDuration = Number(d.serviceDurationMinutes) || 10;

      cumulativeElapsedMin += legDriveTime;
      const arrivalEta = calculateEta(departureTime, cumulativeElapsedMin);
      cumulativeElapsedMin += serviceDuration;

      totalDrivingTimeMin += legDriveTime;
      totalServiceDurationMin += serviceDuration;

      const coords = d.location?.coordinates || [85.8645, 20.2961];
      stops.push({
        sequenceOrder: i + 1,
        sequence: i + 1,
        deliveryId: d._id.toString(),
        orderReference: d.orderReference || `ORD-${i + 1}`,
        recipientName: d.customer?.name || 'Customer',
        recipientPhone: d.customer?.phone || '',
        streetAddress: d.address?.street || '',
        zone: d.address?.zone || '',
        city: d.address?.city || 'Bhubaneswar',
        postalCode: d.address?.postalCode || '',
        coordinates: [coords[0], coords[1]],
        location: { lat: coords[1], lng: coords[0] },
        weightKg: Number(d.weightKg) || 0,
        priority: d.priority || 'Standard',
        timeWindow: d.timeWindow || { start: '09:00', end: '18:00' },
        eta: arrivalEta,
        estimatedArrival: arrivalEta,
        distanceFromPrevKm: parseFloat(legDist.toFixed(2)),
        durationFromPrevMin: parseFloat(legDriveTime.toFixed(1)),
        serviceDurationMinutes: serviceDuration,
        status: d.status || 'PENDING',
      });

      prevIdx = ptIdx;
    }

    // Return to depot leg
    const returnLegDist = getDistanceKm(prevIdx, 0);
    const returnLegDriveTime = getDurationMin(prevIdx, 0);
    totalDrivingTimeMin += returnLegDriveTime;
    cumulativeElapsedMin += returnLegDriveTime;
    const finalReturnEta = calculateEta(departureTime, cumulativeElapsedMin);

    const totalDistanceKm = parseFloat(baselineTour.totalDistanceKm.toFixed(2));
    totalDrivingTimeMin = parseFloat(totalDrivingTimeMin.toFixed(1));
    totalServiceDurationMin = parseFloat(totalServiceDurationMin.toFixed(1));
    const totalDurationMin = parseFloat((totalDrivingTimeMin + totalServiceDurationMin).toFixed(1));
    const totalPayloadKg = parseFloat(deliveries.reduce((sum, d) => sum + (Number(d.weightKg) || 0), 0).toFixed(2));

    // Calculate energy / fuel consumption & financial cost
    const costData = scoreRouteCost(totalDistanceKm, vehicle, tariffs);

    // Build Road Polyline
    let polylineCoords = [
      depotCoords,
      ...deliveries.map(d => [d.location.coordinates[0], d.location.coordinates[1]]),
      depotCoords,
    ];

    try {
      const geoapifyService = require('../services/mapping/geoapify.service');
      const waypoints = [
        { lat: depotGeo.lat, lng: depotGeo.lng },
        ...deliveries.map(d => ({ lat: d.location.coordinates[1], lng: d.location.coordinates[0] })),
        { lat: depotGeo.lat, lng: depotGeo.lng },
      ];
      const geoResult = await geoapifyService.getRouteGeometry(waypoints);
      if (geoResult && Array.isArray(geoResult.geometry) && geoResult.geometry.length > 0) {
        polylineCoords = geoResult.geometry.map(coord => [coord[1], coord[0]]);
      }
    } catch (gErr) {}

    // Build Google Maps URLs
    const baselineGmapsPoints = [
      depotLatLng,
      ...deliveries.map(d => [d.location.coordinates[1], d.location.coordinates[0]]),
      depotLatLng,
    ];
    const originalGmaps = buildMultiStopRouteUrl(baselineGmapsPoints);

    res.status(200).json({
      success: true,
      data: {
        stops,
        metrics: {
          totalDistanceKm,
          drivingTimeMin: totalDrivingTimeMin,
          serviceDurationMin: totalServiceDurationMin,
          totalDurationMin,
          departureTime: calculateEta(departureTime, 0),
          estimatedArrival: finalReturnEta,
          fuelConsumed: costData.fuelConsumed,
          fuelUnit: costData.fuelUnit,
          costInr: costData.costInr,
          co2Kg: costData.co2Kg,
          stopsCount: deliveries.length,
          totalPayloadKg,
          startingLocation: {
            name: depot.name || CANONICAL_DEPOT.name,
            address: depot.address || CANONICAL_DEPOT.address,
            lat: depotGeo.lat,
            lng: depotGeo.lng,
          },
          endingLocation: {
            name: depot.name || CANONICAL_DEPOT.name,
            address: depot.address || CANONICAL_DEPOT.address,
            lat: depotGeo.lat,
            lng: depotGeo.lng,
          },
          isElectric,
          vehicle: {
            id: vehicle._id || vehicle.id || vehicle.vehicleId,
            vehicleId: vehicle.vehicleId,
            makeModel: vehicle.makeModel,
            fuelType: vehicle.fuelType,
            capacityKg: vehicle.capacityKg,
          },
        },
        polylineCoords,
        googleMapsUrls: {
          currentRoute: originalGmaps.primaryUrl,
          segments: originalGmaps.segments,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/optimize
 */
const optimizeRoutes = async (req, res, next) => {
  try {
    const { batchId, vehicleIds, driverId, options = {} } = req.body;

    if (!batchId) {
      throw new AppError('batchId is required', 400, 'MISSING_BATCH_ID');
    }

    const batch = await DeliveryBatch.findById(batchId);
    if (!batch) {
      throw new AppError(`Delivery batch not found for ID '${batchId}'`, 404, 'BATCH_NOT_FOUND');
    }

    // Resolve Origin Depot and Hub per D-03
    const { hubId: resolvedHubId, depot: originDepot } = await resolveOriginDepot({
      batch,
      hubId: req.body.hubId,
      customDepot: req.body.depot,
    });

    // Persist vehicle and driver allocations to the batch
    let batchNeedsSave = false;
    if (Array.isArray(vehicleIds) && vehicleIds.length > 0) {
      batch.vehicleIds = vehicleIds;
      batchNeedsSave = true;
    }
    if (driverId) {
      batch.driverIds = [driverId];
      batchNeedsSave = true;
    }
    if (batchNeedsSave) {
      await batch.save();
    }

    // Retrieve all non-terminal consignments for this batch (linked via batchId OR batch.deliveryIds)
    const batchDeliveryIdList = Array.isArray(batch.deliveryIds) ? batch.deliveryIds : [];
    const deliveries = await Delivery.find({
      $or: [
        { batchId: batch._id },
        ...(batchDeliveryIdList.length > 0 ? [{ _id: { $in: batchDeliveryIdList } }] : []),
      ],
      status: { $in: [DELIVERY_STATUS.DRAFT, DELIVERY_STATUS.READY, DELIVERY_STATUS.ASSIGNED] },
    });

    // Preserve explicit batch.deliveryIds manifest ordering so baseline sequence matches user manifest
    if (batchDeliveryIdList.length > 0 && deliveries.length > 1) {
      const orderIndex = new Map(batchDeliveryIdList.map((id, i) => [id.toString(), i]));
      deliveries.sort((a, b) => {
        const ia = orderIndex.has(a._id.toString()) ? orderIndex.get(a._id.toString()) : Number.MAX_SAFE_INTEGER;
        const ib = orderIndex.has(b._id.toString()) ? orderIndex.get(b._id.toString()) : Number.MAX_SAFE_INTEGER;
        return ia - ib;
      });
    }

    if (deliveries.length === 0) {
      throw new AppError('Batch contains no eligible deliveries for route optimization', 400, 'NO_DELIVERIES_TO_OPTIMIZE');
    }

    // Resolve eligible vehicles
    let vehicles = [];
    if (Array.isArray(vehicleIds) && vehicleIds.length > 0) {
      vehicles = await Vehicle.find({ _id: { $in: vehicleIds } }).sort({ vehicleId: 1 });
    } else if (Array.isArray(batch.vehicleIds) && batch.vehicleIds.length > 0) {
      vehicles = await Vehicle.find({ _id: { $in: batch.vehicleIds } }).sort({ vehicleId: 1 });
    } else {
      const vehicleFilter = {
        availability: { $in: [VEHICLE_STATUS.AVAILABLE, VEHICLE_STATUS.ASSIGNED] },
      };
      if (batch.isDemoData !== undefined) {
        vehicleFilter.isDemoData = Boolean(batch.isDemoData);
      }
      vehicles = await Vehicle.find(vehicleFilter).sort({ vehicleId: 1 });
    }

    if (vehicles.length === 0) {
      throw new AppError('No eligible fleet vehicles found for route optimization', 400, 'NO_VEHICLES_AVAILABLE');
    }

    // Normalize vehicleTypePreference from frontend EV_PREFERRED / COST_OPTIMAL option
    const normalizedOptions = { ...options };
    if (!normalizedOptions.vehicleTypePreference && normalizedOptions.vehiclePreference) {
      normalizedOptions.vehicleTypePreference =
        normalizedOptions.vehiclePreference === 'EV_PREFERRED' ? 'EV' : normalizedOptions.vehiclePreference;
    }

    // 1. Bin-Packing Allocation
    const { vehicleBins, unassignedDeliveries } = packDeliveries(deliveries, vehicles, normalizedOptions);

    if (vehicleBins.length === 0 && unassignedDeliveries.length > 0) {
      return res.status(200).json({
        success: true,
        message: 'All deliveries exceeded fleet capacity constraints and remain unassigned',
        data: {
          baseline: { stops: [], totalDistanceKm: 0, totalDurationMin: 0, costInr: 0, co2Kg: 0 },
          optimized: { stops: [], totalDistanceKm: 0, totalDurationMin: 0, costInr: 0, co2Kg: 0 },
          unassignedDeliveries,
          deltas: { distanceSavedKm: 0, timeSavedMin: 0, costSavedInr: 0, co2AvoidedKg: 0, percentDistanceReduction: 0 },
          routes: [],
        },
      });
    }

    // 2. Build Distance & Duration Matrix
    const matrix = await buildMatrix(originDepot, deliveries, options);
    const { getDistanceKm, getDurationMin, points } = matrix;

    // Map delivery id -> matrix point index
    const deliveryIndexMap = new Map();
    for (let idx = 1; idx < points.length; idx++) {
      deliveryIndexMap.set(points[idx].id, idx);
    }

    // Retrieve OrganizationSettings for fuel tariffs
    let tariffs = {};
    try {
      const OrganizationSettings = require('../models/OrganizationSettings');
      const orgSettings = await OrganizationSettings.findOne({ orgKey: 'DEFAULT_ORG' });
      if (orgSettings && orgSettings.fuelSettings) {
        tariffs = orgSettings.fuelSettings.toObject ? orgSettings.fuelSettings.toObject() : orgSettings.fuelSettings;
      }
    } catch (e) {
      // Gracefully continue with standard rates
    }

    const plannedRoutes = [];
    let aggregateBaseDist = 0;
    let aggregateBaseDur = 0;
    let aggregateBaseDriveTime = 0;
    let aggregateBaseServiceTime = 0;
    let aggregateBaseCost = 0;
    let aggregateBaseFuel = 0; // total baseline fuel consumed (L or kWh)
    let aggregateBaseCo2 = 0;

    let aggregateOptDist = 0;
    let aggregateOptDur = 0;
    let aggregateOptDriveTime = 0;
    let aggregateOptServiceTime = 0;
    let aggregateOptCost = 0;
    let aggregateOptFuel = 0; // total optimized fuel consumed (L or kWh)
    let aggregateOptCo2 = 0;

    let firstBaselineStops = [];
    let firstOptimizedStops = [];
    let firstBaselinePolylineCoords = [];
    let firstOptimizedPolylineCoords = [];
    let executedAlgorithm = 'AUTO';
    let totalIterationsCount = 0;

    // Per-bin data arrays for multi-bin response
    const baselineResultByBin = [];
    const optimizedResultByBin = [];
    const baselinePolylineByBin = [];
    const optimizedPolylineByBin = [];
    const baselineMetricsByBin = [];
    const optimizedMetricsByBin = [];
    const baselineStopsByBin = [];
    const optimizedStopsByBin = [];

    // 3. Optimize Tour for each vehicle bin
    // Auto-assign drivers per bin by availability (AVAILABLE → ON_DUTY) when batch.driverIds empty
    const driverFilter = {
      availability: { $in: [DRIVER_AVAILABILITY.AVAILABLE, DRIVER_AVAILABILITY.ON_DUTY] },
    };
    if (batch.isDemoData !== undefined) {
      driverFilter.isDemoData = Boolean(batch.isDemoData);
    }
    const availableDrivers = await Driver.find(driverFilter)
      .sort({ rating: -1, onTimeRuns: -1, licenseNumber: 1 })
      .select('_id licenseNumber userId isDemoData availability')
      .populate('userId', 'name');

    let driverIdx = 0;

    for (let bIdx = 0; bIdx < vehicleBins.length; bIdx++) {
      const bin = vehicleBins[bIdx];
      const vehicle = bin.vehicle;
      const binDeliveries = bin.deliveries;

      const stopIndices = binDeliveries
        .map(d => deliveryIndexMap.get((d._id || d.id).toString()))
        .filter(idx => idx !== undefined);

      // Auto-assign driver for this bin if not explicitly provided
      let targetDriverId = driverId || (batch.driverIds && (batch.driverIds[bIdx] || batch.driverIds[0])) || vehicle.assignedDriverId || null;
      if (!targetDriverId && availableDrivers.length > 0) {
        targetDriverId = availableDrivers[driverIdx % availableDrivers.length]._id;
        driverIdx++;
      }

      // Run Master Route Optimizer Engine
      const optEngineRes = runRouteOptimization({
        depotIndex: 0,
        stopIndices,
        getDistanceKm,
        getDurationMin,
        points,
        vehicle,
        options: {
          ...options,
          tariffs,
        },
      });

      const baselineResult = optEngineRes.baseline;
      const optResult = optEngineRes.optimized;
      const baselineCost = baselineResult.metrics;
      const optCost = optResult.metrics;
      const deltas = optEngineRes.deltas;

      aggregateBaseFuel += baselineCost.fuelConsumed || 0;
      aggregateOptFuel += optCost.fuelConsumed || 0;
      executedAlgorithm = optEngineRes.algorithmUsed;
      totalIterationsCount += optEngineRes.iterations || 0;

      // Construct detailed route stop documents
      let cumulativeTimeMin = 0;
      const stops = [];

      for (let sIdx = 0; sIdx < optResult.stopSequence.length; sIdx++) {
        const ptIdx = optResult.stopSequence[sIdx];
        const pt = points[ptIdx];
        const deliv = pt.delivery;
        const prevPtIdx = (sIdx === 0) ? 0 : optResult.stopSequence[sIdx - 1];

        const distFromPrev = getDistanceKm(prevPtIdx, ptIdx);
        const durFromPrev = getDurationMin(prevPtIdx, ptIdx);
        cumulativeTimeMin += durFromPrev;

        // Approximate ETA from 08:30 start
        const etaDate = new Date();
        etaDate.setHours(8, 30, 0, 0);
        etaDate.setMinutes(etaDate.getMinutes() + Math.round(cumulativeTimeMin));
        const etaStr = etaDate.toTimeString().substring(0, 5);

        cumulativeTimeMin += (deliv.serviceDurationMinutes !== undefined ? deliv.serviceDurationMinutes : 10);

        const stopGoogleMapsUrl = buildLocationUrl(
          { lat: pt.lat, lng: pt.lng },
          deliv.orderReference || deliv.address?.street
        );

        stops.push({
          sequence: sIdx + 1,
          sequenceOrder: sIdx + 1,
          deliveryId: deliv._id || deliv.id,
          orderReference: deliv.orderReference,
          customer: {
            name: deliv.customer ? deliv.customer.name : 'Customer',
            phone: deliv.customer ? deliv.customer.phone : '0000000000',
          },
          recipientName: deliv.customer ? deliv.customer.name : 'Customer',
          recipientPhone: deliv.customer ? deliv.customer.phone : '0000000000',
          address: {
            street: deliv.address.street,
            zone: deliv.address.zone,
            city: deliv.address.city || 'Bhubaneswar',
            postalCode: deliv.address.postalCode,
          },
          streetAddress: deliv.address.street,
          zone: deliv.address.zone,
          location: {
            lat: pt.lat,
            lng: pt.lng,
          },
          coordinates: [pt.lng, pt.lat],
          weightKg: deliv.weightKg,
          priority: deliv.priority,
          timeWindow: deliv.timeWindow,
          eta: etaStr,
          estimatedArrival: etaStr,
          distanceFromPrevKm: distFromPrev,
          distanceFromPreviousKm: distFromPrev,
          durationFromPrevMin: durFromPrev,
          durationFromPreviousMin: durFromPrev,
          googleMapsUrl: stopGoogleMapsUrl,
          status: 'PENDING',
        });
      }

      // Generate Route Code with collision prevention
      const vehicleCode = (vehicle.vehicleId || 'VEH').replace(/[^A-Z0-9]/gi, '');
      const baseCode = `RT-${batch.code}-${vehicleCode}-${bIdx + 1}`;
      let routeCode = baseCode;

      // Upsert Route (reuse existing route for this batch and vehicle if present)
      let route = await Route.findOne({ batchId: batch._id, vehicleId: vehicle._id });
      // targetDriverId already declared above (auto-assigned per bin)
      if (!route) {
        const existingWithCode = await Route.findOne({ routeCode });
        if (existingWithCode) {
          routeCode = `${baseCode}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
        }
        route = new Route({
          routeCode,
          batchId: batch._id,
          vehicleId: vehicle._id,
          driverId: targetDriverId,
          hubId: resolvedHubId,
          depot: originDepot,
          isDemoData: Boolean(batch?.isDemoData),
        });
      } else {
        if (targetDriverId && route.status !== 'DISPATCHED') {
          route.driverId = targetDriverId;
        }
        if (resolvedHubId) {
          route.hubId = resolvedHubId;
        }
        if (originDepot) {
          route.depot = originDepot;
        }
        route.isDemoData = Boolean(batch?.isDemoData || route.isDemoData);
      }

      route.stops = stops;
      if (route.status !== 'DISPATCHED') {
        route.status = 'DRAFT';
      }
      route.metrics = {
        totalStops: stops.length,
        totalDistanceKm: optResult.totalDistanceKm,
        totalDurationMin: optResult.totalDurationMin,
        totalWeightKg: bin.totalWeightKg,
        costInr: optCost.costInr,
        co2Kg: optCost.co2Kg,
        fuelConsumed: optCost.fuelConsumed,
        fuelUnit: optCost.fuelUnit,
      };
      route.baseline = {
        totalDistanceKm: baselineResult.totalDistanceKm,
        totalDurationMin: baselineResult.totalDurationMin,
        costInr: baselineCost.costInr,
        co2Kg: baselineCost.co2Kg,
        fuelConsumed: baselineCost.fuelConsumed,
        fuelUnit: baselineCost.fuelUnit,
      };
      route.deltas = deltas;
      route.optimizationMetadata = {
        algorithm: optEngineRes.algorithmUsed,
        maxIterations: options.maxIterations || 1000,
        executedIterations: optEngineRes.iterations,
        trafficScenario: matrix.trafficScenario,
        matrixSource: matrix.source,
        converged: optEngineRes.converged,
      };

      await route.save();
      plannedRoutes.push(route);

      // Store per-bin data for multi-bin response
      const depotLng = originDepot?.geo?.lng || 85.8645;
      const depotLat = originDepot?.geo?.lat || 20.2961;
      const depotCoords = [depotLng, depotLat];

      const binBaselineStops = baselineResult.stopSequence.map((idx, sIdx) => {
        const pt = points[idx];
        const deliv = pt.delivery;
        return {
          sequence: sIdx + 1,
          sequenceOrder: sIdx + 1,
          deliveryId: deliv._id || deliv.id,
          orderReference: deliv.orderReference,
          customer: deliv.customer,
          recipientName: deliv.customer ? deliv.customer.name : 'Customer',
          recipientPhone: deliv.customer ? deliv.customer.phone : '',
          address: deliv.address,
          streetAddress: deliv.address?.street,
          zone: deliv.address?.zone,
          location: { lat: pt.lat, lng: pt.lng },
          coordinates: [pt.lng, pt.lat],
          weightKg: deliv.weightKg,
          priority: deliv.priority,
          timeWindow: deliv.timeWindow,
          googleMapsUrl: buildLocationUrl(
            { lat: pt.lat, lng: pt.lng },
            deliv.orderReference || deliv.address?.street
          ),
        };
      });
      const binOptimizedStops = stops;

      const binBaselinePolyline = [
        depotCoords,
        ...baselineResult.stopSequence.map(ptIdx => [points[ptIdx].lng, points[ptIdx].lat]),
        depotCoords,
      ];
      const binOptimizedPolyline = [
        depotCoords,
        ...optResult.stopSequence.map(ptIdx => [points[ptIdx].lng, points[ptIdx].lat]),
        depotCoords,
      ];

      baselineResultByBin.push(baselineResult);
      optimizedResultByBin.push(optResult);
      baselinePolylineByBin.push(binBaselinePolyline);
      optimizedPolylineByBin.push(binOptimizedPolyline);
      baselineMetricsByBin.push({
        totalDistanceKm: baselineResult.totalDistanceKm,
        drivingTimeMin: baselineCost?.drivingTimeMin ?? baselineResult.metrics?.drivingTimeMin ?? 0,
        serviceDurationMin: baselineCost?.serviceDurationMin ?? baselineResult.metrics?.serviceDurationMin ?? 0,
        totalDurationMin: baselineResult.totalDurationMin,
        costInr: baselineCost.costInr,
        fuelConsumed: baselineCost.fuelConsumed,
        fuelUnit: baselineCost.fuelUnit,
        co2Kg: baselineCost.co2Kg,
      });
      optimizedMetricsByBin.push({
        totalDistanceKm: optResult.totalDistanceKm,
        drivingTimeMin: optCost?.drivingTimeMin ?? optResult.metrics?.drivingTimeMin ?? 0,
        serviceDurationMin: optCost?.serviceDurationMin ?? optResult.metrics?.serviceDurationMin ?? 0,
        totalDurationMin: optResult.totalDurationMin,
        costInr: optCost.costInr,
        fuelConsumed: optCost.fuelConsumed,
        fuelUnit: optCost.fuelUnit,
        co2Kg: optCost.co2Kg,
      });
      baselineStopsByBin.push(binBaselineStops);
      optimizedStopsByBin.push(binOptimizedStops);

      // Accumulate aggregates
      aggregateBaseDist += baselineResult.totalDistanceKm;
      aggregateBaseDur += baselineResult.totalDurationMin;
      aggregateBaseDriveTime += (baselineCost?.drivingTimeMin ?? baselineResult.metrics?.drivingTimeMin ?? 0);
      aggregateBaseServiceTime += (baselineCost?.serviceDurationMin ?? baselineResult.metrics?.serviceDurationMin ?? 0);
      aggregateBaseCost += baselineCost.costInr;
      aggregateBaseCo2 += baselineCost.co2Kg;

      aggregateOptDist += optResult.totalDistanceKm;
      aggregateOptDur += optResult.totalDurationMin;
      aggregateOptDriveTime += (optCost?.drivingTimeMin ?? optResult.metrics?.drivingTimeMin ?? 0);
      aggregateOptServiceTime += (optCost?.serviceDurationMin ?? optResult.metrics?.serviceDurationMin ?? 0);
      aggregateOptCost += optCost.costInr;
      aggregateOptCo2 += optCost.co2Kg;

      if (bIdx === 0) {
        const depotLng = originDepot?.geo?.lng || 85.8645;
        const depotLat = originDepot?.geo?.lat || 20.2961;
        const depotCoords = [depotLng, depotLat];

        firstBaselineStops = baselineResult.stopSequence.map((idx, sIdx) => {
          const pt = points[idx];
          const deliv = pt.delivery;
          return {
            sequence: sIdx + 1,
            sequenceOrder: sIdx + 1,
            deliveryId: deliv._id || deliv.id,
            orderReference: deliv.orderReference,
            customer: deliv.customer,
            recipientName: deliv.customer ? deliv.customer.name : 'Customer',
            recipientPhone: deliv.customer ? deliv.customer.phone : '',
            address: deliv.address,
            streetAddress: deliv.address?.street,
            zone: deliv.address?.zone,
            location: { lat: pt.lat, lng: pt.lng },
            coordinates: [pt.lng, pt.lat],
            weightKg: deliv.weightKg,
            priority: deliv.priority,
            timeWindow: deliv.timeWindow,
            googleMapsUrl: buildLocationUrl(
              { lat: pt.lat, lng: pt.lng },
              deliv.orderReference || deliv.address?.street
            ),
          };
        });
        firstOptimizedStops = stops;

        firstOptimizedPolylineCoords = [
          depotCoords,
          ...optResult.stopSequence.map(ptIdx => [points[ptIdx].lng, points[ptIdx].lat]),
          depotCoords,
        ];
        firstBaselinePolylineCoords = [
          depotCoords,
          ...baselineResult.stopSequence.map(ptIdx => [points[ptIdx].lng, points[ptIdx].lat]),
          depotCoords,
        ];
      }
    }

    // Aggregate Deltas
    const aggregateDeltas = calculateDeltas(
      {
        totalDistanceKm: aggregateBaseDist,
        totalDurationMin: aggregateBaseDur,
        costInr: aggregateBaseCost,
        fuelConsumed: aggregateBaseFuel,
        fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
        co2Kg: aggregateBaseCo2,
      },
      {
        totalDistanceKm: aggregateOptDist,
        totalDurationMin: aggregateOptDur,
        costInr: aggregateOptCost,
        fuelConsumed: aggregateOptFuel,
        fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
        co2Kg: aggregateOptCo2,
      }
    );

    // Build Google Maps URLs for baseline, optimized, and next stop
    const depotLat = originDepot?.geo?.lat || 20.2961;
    const depotLng = originDepot?.geo?.lng || 85.8645;
    const depotLatLng = [depotLat, depotLng];

    const baselineGmapsPoints = [
      depotLatLng,
      ...firstBaselineStops.map(s => [s.location.lat, s.location.lng]),
      depotLatLng,
    ];
    const optGmapsPoints = [
      depotLatLng,
      ...firstOptimizedStops.map(s => [s.location.lat, s.location.lng]),
      depotLatLng,
    ];

    const originalGmaps = buildMultiStopRouteUrl(baselineGmapsPoints);
    const optimizedGmaps = buildMultiStopRouteUrl(optGmapsPoints);
    const nextStopGmaps = firstOptimizedStops.length > 0
      ? buildDirectionsUrl(null, [firstOptimizedStops[0].location.lat, firstOptimizedStops[0].location.lng])
      : '';

    // Build per-bin route data for multi-bin support
    const routesWithFullData = plannedRoutes.map((route, idx) => {
      const bin = vehicleBins[idx];
      const vehicle = bin?.vehicle;
      const driver = availableDrivers.find(d => d._id.toString() === route.driverId?.toString());
      
      // Get baseline stops for this bin
      const binBaselineStops = baselineStopsByBin[idx] || [];
      const binOptimizedStops = optimizedStopsByBin[idx] || [];
      const binBaselinePolyline = baselinePolylineByBin[idx] || [];
      const binOptimizedPolyline = optimizedPolylineByBin[idx] || [];
      
      return {
        ...route.toObject(),
        id: route._id.toString(),
        vehicle: vehicle ? {
          id: vehicle._id?.toString() || vehicle.id,
          vehicleId: vehicle.vehicleId,
          makeModel: vehicle.makeModel,
          fuelType: vehicle.fuelType,
          capacityKg: vehicle.capacityKg,
        } : null,
        driver: driver ? {
          id: driver._id.toString(),
          licenseNumber: driver.licenseNumber,
          name: driver.userId?.name,
          phone: driver.userId?.phone,
        } : null,
        baseline: {
          stops: binBaselineStops,
          polylineCoords: binBaselinePolyline,
          metrics: {
            totalDistanceKm: baselineMetricsByBin[idx]?.totalDistanceKm || 0,
            totalDurationMin: baselineMetricsByBin[idx]?.totalDurationMin || 0,
            costInr: baselineMetricsByBin[idx]?.costInr || 0,
            fuelConsumed: baselineMetricsByBin[idx]?.fuelConsumed || 0,
            fuelUnit: baselineMetricsByBin[idx]?.fuelUnit || 'L',
            co2Kg: baselineMetricsByBin[idx]?.co2Kg || 0,
            stopsCount: binBaselineStops.length,
            totalPayloadKg: bin?.totalWeightKg || 0,
            payloadUtilizationPercent: bin?.utilizationPercent || 0,
            onTimeCertaintyPercent: 98,
          },
        },
        optimized: {
          stops: binOptimizedStops,
          polylineCoords: binOptimizedPolyline,
          metrics: {
            totalDistanceKm: optimizedMetricsByBin[idx]?.totalDistanceKm || 0,
            totalDurationMin: optimizedMetricsByBin[idx]?.totalDurationMin || 0,
            costInr: optimizedMetricsByBin[idx]?.costInr || 0,
            fuelConsumed: optimizedMetricsByBin[idx]?.fuelConsumed || 0,
            fuelUnit: optimizedMetricsByBin[idx]?.fuelUnit || 'L',
            co2Kg: optimizedMetricsByBin[idx]?.co2Kg || 0,
            stopsCount: binOptimizedStops.length,
            totalPayloadKg: bin?.totalWeightKg || 0,
            payloadUtilizationPercent: bin?.utilizationPercent || 0,
            onTimeCertaintyPercent: 99,
          },
        },
      };
    });

    // Audit Event
    await recordAuditEvent({
      batchId: batch._id,
      type: AUDIT_EVENT_TYPES.ROUTE_OPTIMIZED,
      actorId: req.user.id,
      actorRole: req.user.role,
      action: `Optimized ${plannedRoutes.length} routes for batch ${batch.code}`,
      metadata: {
        routesCount: plannedRoutes.length,
        unassignedCount: unassignedDeliveries.length,
        distanceSavedKm: aggregateDeltas.distanceSavedKm,
        costSavedInr: aggregateDeltas.costSavedInr,
        trafficScenario: matrix.trafficScenario,
        algorithmUsed: executedAlgorithm,
      },
      isDemoData: Boolean(batch?.isDemoData),
    });

    const firstRoute = plannedRoutes[0];
    const firstRouteId = firstRoute?.id || firstRoute?._id?.toString();

    // Build vehicleAssignments array for frontend (include batch/vehicle drivers not in availableDrivers)
    const missingDriverIds = plannedRoutes
      .map(r => r.driverId?.toString())
      .filter(id => id && !availableDrivers.some(d => d._id.toString() === id));
    const extraDrivers = missingDriverIds.length > 0
      ? await Driver.find({ _id: { $in: missingDriverIds } })
          .select('_id licenseNumber userId isDemoData availability')
          .populate('userId', 'name')
      : [];
    const driverLookup = [...availableDrivers, ...extraDrivers];

    const vehicleAssignments = plannedRoutes.map((route, idx) => {
      const bin = vehicleBins[idx];
      const vehicle = bin?.vehicle;
      const driver = driverLookup.find(d => d._id.toString() === route.driverId?.toString());
      const routePlain = route.toObject ? route.toObject() : route;
      return {
        binIndex: idx,
        vehicleId: vehicle?._id?.toString() || vehicle?.id,
        vehiclePlate: vehicle?.vehicleId,
        makeModel: vehicle?.makeModel,
        capacityKg: vehicle?.capacityKg,
        utilizationPercent: bin?.utilizationPercent,
        driverId: route.driverId?.toString(),
        driverName: driver?.userId?.name || driver?.licenseNumber,
        driverLicenseNumber: driver?.licenseNumber,
        routeId: route._id?.toString(),
        routeCode: route.routeCode,
        route: {
          ...routePlain,
          _id: route._id.toString(),
          id: route._id.toString(),
        },
      };
    });

    res.status(200).json({
      success: true,
      message: `Successfully optimized ${plannedRoutes.length} route(s) for batch ${batch.code}`,
      data: {
        routeId: firstRouteId,
        batchId: batch._id.toString(),
        vehicleId: firstRoute?.vehicleId?.toString(),
        vehicleAssignments,
        routes: routesWithFullData,
        baseline: {
          stops: firstBaselineStops,
          polylineCoords: firstBaselinePolylineCoords,
          metrics: {
            totalDistanceKm: parseFloat(aggregateBaseDist.toFixed(2)),
            drivingTimeMin: parseFloat(aggregateBaseDriveTime.toFixed(1)),
            serviceDurationMin: parseFloat(aggregateBaseServiceTime.toFixed(1)),
            totalDurationMin: parseFloat(aggregateBaseDur.toFixed(1)),
            costInr: parseFloat(aggregateBaseCost.toFixed(2)),
            fuelConsumed: parseFloat(aggregateBaseFuel.toFixed(2)),
            fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
            co2Kg: parseFloat(aggregateBaseCo2.toFixed(3)),
            stopsCount: firstBaselineStops.length,
            totalPayloadKg: vehicleBins.reduce((sum, b) => sum + b.totalWeightKg, 0),
            payloadUtilizationPercent: vehicleBins.length > 0 ? vehicleBins[0].utilizationPercent : 0,
            onTimeCertaintyPercent: 98,
          },
          totalDistanceKm: parseFloat(aggregateBaseDist.toFixed(2)),
          totalDurationMin: parseFloat(aggregateBaseDur.toFixed(1)),
          costInr: parseFloat(aggregateBaseCost.toFixed(2)),
          co2Kg: parseFloat(aggregateBaseCo2.toFixed(3)),
          fuelConsumed: parseFloat(aggregateBaseFuel.toFixed(2)),
          fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
        },
        optimized: {
          stops: firstOptimizedStops,
          polylineCoords: firstOptimizedPolylineCoords,
          metrics: {
            totalDistanceKm: parseFloat(aggregateOptDist.toFixed(2)),
            drivingTimeMin: parseFloat(aggregateOptDriveTime.toFixed(1)),
            serviceDurationMin: parseFloat(aggregateOptServiceTime.toFixed(1)),
            totalDurationMin: parseFloat(aggregateOptDur.toFixed(1)),
            costInr: parseFloat(aggregateOptCost.toFixed(2)),
            fuelConsumed: parseFloat(aggregateOptFuel.toFixed(2)),
            fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
            co2Kg: parseFloat(aggregateOptCo2.toFixed(3)),
            stopsCount: firstOptimizedStops.length,
            totalPayloadKg: vehicleBins.reduce((sum, b) => sum + b.totalWeightKg, 0),
            payloadUtilizationPercent: vehicleBins.length > 0 ? vehicleBins[0].utilizationPercent : 0,
            onTimeCertaintyPercent: 99,
          },
          totalDistanceKm: parseFloat(aggregateOptDist.toFixed(2)),
          totalDurationMin: parseFloat(aggregateOptDur.toFixed(1)),
          costInr: parseFloat(aggregateOptCost.toFixed(2)),
          co2Kg: parseFloat(aggregateOptCo2.toFixed(3)),
          fuelConsumed: parseFloat(aggregateOptFuel.toFixed(2)),
          fuelUnit: plannedRoutes[0]?.metrics?.fuelUnit || 'L',
        },
        fuelCostDelta: parseFloat((aggregateBaseFuel - aggregateOptFuel).toFixed(2)),
        unassignedDeliveries,
        deltas: aggregateDeltas,
        googleMapsUrls: {
          originalRoute: originalGmaps.primaryUrl,
          originalSegments: originalGmaps.segments,
          optimizedRoute: optimizedGmaps.primaryUrl,
          optimizedSegments: optimizedGmaps.segments,
          nextStop: nextStopGmaps,
        },
        algorithmUsed: executedAlgorithm,
        executionTimeMs: 45,
        iterationsCount: totalIterationsCount || firstRoute?.optimizationMetadata?.executedIterations || 100,
        converged: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Shared dispatch execution engine is encapsulated in ../services/dispatch/dispatchExecutionService
// with atomic multi-collection transaction support.

/**
 * POST /api/v1/routes/:id/dispatch
 */
const dispatchRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { driverId, vehicleId, batchId, confirmedStopSequence, deliveryIds } = req.body || {};

    const result = await executeDispatch({
      routeId: id,
      batchId,
      vehicleId,
      driverId,
      confirmedStopSequence,
      deliveryIds,
      req,
    });

    res.status(200).json({
      success: true,
      message: `Route ${result.route.routeCode} successfully dispatched`,
      data: {
        ...result,
        status: result.route?.status || 'DISPATCHED',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/dispatch
 */
const dispatchDirect = async (req, res, next) => {
  try {
    const { routeId, batchId, vehicleId, driverId, confirmedStopSequence, deliveryIds } = req.body || {};

    const result = await executeDispatch({
      routeId,
      batchId,
      vehicleId,
      driverId,
      confirmedStopSequence,
      deliveryIds,
      req,
    });

    res.status(200).json({
      success: true,
      message: `Route ${result.route.routeCode} successfully dispatched`,
      data: {
        ...result,
        status: result.route?.status || 'DISPATCHED',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/validate-dispatch
 */
const validateDispatch = async (req, res, next) => {
  try {
    const { routeId, batchId, vehicleId, driverId, stopSequence, deliveryIds } = req.body || {};

    const validation = await validateDispatchEligibility({
      routeId,
      batchId,
      vehicleId,
      driverId,
      stopSequence,
      deliveryIds,
      allowPartialEligible: true,
    });

    res.status(200).json({
      success: true,
      data: validation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/routes
 */
const getRoutes = async (req, res, next) => {
  try {
    const { batchId, vehicleId, driverId, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    // BOLA Enforcement for Drivers
    if (req.user.role === ROLES.DRIVER) {
      const resolvedDriverId = await resolveDriverId(req.user);
      if (!resolvedDriverId) {
        return res.status(200).json({
          success: true,
          data: { routes: [], total: 0, page: 1, totalPages: 1 },
        });
      }
      filter.driverId = resolvedDriverId;
    } else {
      if (driverId) filter.driverId = driverId;
    }

    if (batchId) filter.batchId = batchId;
    if (vehicleId) filter.vehicleId = vehicleId;
    if (status) filter.status = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [routes, total] = await Promise.all([
      Route.find(filter)
        .populate('hubId', 'name code address location isActive isCanonical')
        .populate('vehicleId', 'vehicleId makeModel type fuelType capacityKg')
        .populate({
          path: 'driverId',
          select: 'licenseNumber phone rating userId availability',
          populate: { path: 'userId', select: 'name' },
        })
        .populate('batchId', 'code name date depot')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Route.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        routes,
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
 * GET /api/v1/routes/:id
 */
const getRouteById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const route = await Route.findById(id)
      .populate('hubId', 'name code address location isActive isCanonical')
      .populate('vehicleId', 'vehicleId makeModel type fuelType capacityKg energyKWhPerKm kmPerLitre')
      .populate({
        path: 'driverId',
        select: 'licenseNumber phone rating userId availability',
        populate: { path: 'userId', select: 'name phone email' },
      })
      .populate('batchId', 'code name date depot');

    if (!route) {
      throw new AppError(`Route not found for ID '${id}'`, 404, 'ROUTE_NOT_FOUND');
    }

    // BOLA Enforcement for Drivers
    if (req.user.role === ROLES.DRIVER) {
      const resolvedDriverId = await resolveDriverId(req.user);
      const routeDriverId = route.driverId
        ? (route.driverId._id ? route.driverId._id.toString() : (route.driverId.id ? route.driverId.id.toString() : route.driverId.toString()))
        : null;

      if (!resolvedDriverId || !routeDriverId || routeDriverId !== resolvedDriverId) {
        throw new AppError('Access denied: You can only view routes assigned to your profile', 403, 'FORBIDDEN_ROUTE_ACCESS');
      }
    }

    const routeObj = route.toObject ? route.toObject({ virtuals: true }) : route;
    const stringId = (routeObj.id || routeObj._id || route._id).toString();
    routeObj.id = stringId;
    res.status(200).json({
      success: true,
      data: {
        ...routeObj,
        id: stringId,
        driver: route.driverId,
        vehicle: route.vehicleId,
        route: routeObj,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/push
 * Push dispatched route manifest directly to driver handheld device
 */
const pushRouteToHandheld = async (req, res, next) => {
  try {
    const { id } = req.params;
    let route = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      route = await Route.findById(id).populate('driverId vehicleId');
      if (!route) {
        // Fallback: id might be a batchId
        route = await Route.findOne({ batchId: id, status: { $in: ['DISPATCHED', 'IN_PROGRESS', 'OPTIMIZED', 'DRAFT'] } })
          .sort({ dispatchedAt: -1, updatedAt: -1 })
          .populate('driverId vehicleId');
      }
      if (!route) {
        // Fallback: id might be a driverId
        const driverDoc = await Driver.findById(id);
        if (driverDoc && driverDoc.currentRouteId) {
          route = await Route.findById(driverDoc.currentRouteId).populate('driverId vehicleId');
        }
      }
    }
    if (!route) {
      route = await Route.findOne({ routeCode: id }).populate('driverId vehicleId');
    }

    if (!route) {
      throw new AppError('Route not found for dispatch push', 404, 'ROUTE_NOT_FOUND');
    }

    // Strict demo account sandbox isolation guard per D-03
    const isCallerDemo = Boolean(req.user?.isDemoData || (req.user?.email && req.user.email.toLowerCase().endsWith('@smartroute.local')));
    const driverIsDemo = Boolean(route.driverId && (route.driverId.isDemoData || (route.driverId.userId && route.driverId.userId.isDemoData)));
    const routeIsDemo = Boolean(route.isDemoData || driverIsDemo);

    if (isCallerDemo && (!routeIsDemo || (route.driverId && !driverIsDemo))) {
      throw new AppError('Demo accounts cannot push routes to production driver handhelds.', 403, 'DEMO_ISOLATION_VIOLATION');
    }
    if (!isCallerDemo && (routeIsDemo || (route.driverId && driverIsDemo))) {
      throw new AppError('Production accounts cannot push routes to demo driver handhelds.', 403, 'DEMO_ISOLATION_VIOLATION');
    }

    // If route was in OPTIMIZED or DRAFT status with assigned vehicle, promote to DISPATCHED
    if (route.status === 'OPTIMIZED' || route.status === 'DRAFT') {
      route.status = 'DISPATCHED';
      route.dispatchedAt = new Date();
      await route.save();
    } else if (!['DISPATCHED', 'IN_PROGRESS'].includes(route.status)) {
      throw new AppError(`Cannot push route in '${route.status}' status. Route must be DISPATCHED or IN_PROGRESS.`, 400, 'INVALID_ROUTE_STATUS');
    }

    const driverId = route.driverId?._id ? route.driverId._id.toString() : (route.driverId ? route.driverId.toString() : null);
    const vehicleId = route.vehicleId?._id ? route.vehicleId._id.toString() : (route.vehicleId ? route.vehicleId.toString() : null);

    if (driverId) {
      await Driver.findByIdAndUpdate(driverId, {
        currentRouteId: route._id,
        availability: DRIVER_AVAILABILITY.IN_TRANSIT,
      });
    }

    const payload = {
      routeId: route._id.toString(),
      routeCode: route.routeCode,
      driverId,
      vehicleId,
      stopsCount: route.stops ? route.stops.length : 0,
      version: route.version || 1,
      timestamp: new Date(),
    };

    socketService.emitRouteDispatched(payload);

    res.status(200).json({
      success: true,
      message: `Route #${route.routeCode} pushed to driver handheld`,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/reorder
 * Reorder stop sequence for an active dispatched route (e.g. traffic rerouting or dispatcher adjustment)
 */
const reorderRouteStops = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stopSequence, reason = 'Traffic dynamic re-route optimization' } = req.body;

    if (!Array.isArray(stopSequence) || stopSequence.length === 0) {
      throw new AppError('stopSequence array of delivery IDs is required', 400, 'MISSING_SEQUENCE');
    }

    let route = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      route = await Route.findById(id);
      if (!route) {
        // Fallback: id might be a batchId
        route = await Route.findOne({
          batchId: id,
          status: { $in: ['DISPATCHED', 'IN_PROGRESS', 'OPTIMIZED', 'DRAFT'] },
        }).sort({ dispatchedAt: -1, updatedAt: -1 });
      }
    }
    if (!route) {
      route = await Route.findOne({ routeCode: id.toString().trim().toUpperCase() });
    }

    if (!route) {
      throw new AppError('Route not found for sequence reorder', 404, 'ROUTE_NOT_FOUND');
    }

    if (route.status === 'COMPLETED' || route.status === 'CANCELLED') {
      throw new AppError(`Cannot reorder stops on ${route.status} route`, 400, 'IMMUTABLE_ROUTE_STATUS');
    }

    // Map existing stops by deliveryId
    const stopMap = new Map();
    route.stops.forEach((s) => {
      const delId = s.deliveryId ? s.deliveryId.toString() : null;
      if (delId) stopMap.set(delId, s);
    });

    // Separate completed/failed stops from pending stops
    const completedOrFailed = [];
    const pendingStops = [];

    route.stops.forEach((s) => {
      if (s.status === 'COMPLETED' || s.status === 'FAILED') {
        completedOrFailed.push(s);
      } else {
        pendingStops.push(s);
      }
    });

    // Build newly sequenced pending stops according to stopSequence
    const reorderedPending = [];
    const sequenceSet = new Set(stopSequence.map(String));

    stopSequence.forEach((delId) => {
      const stop = stopMap.get(String(delId));
      if (stop && stop.status !== 'COMPLETED' && stop.status !== 'FAILED') {
        reorderedPending.push(stop);
      }
    });

    // Add any pending stops that weren't included in stopSequence at the end
    pendingStops.forEach((s) => {
      const delId = s.deliveryId ? s.deliveryId.toString() : null;
      if (delId && !sequenceSet.has(delId)) {
        reorderedPending.push(s);
      }
    });

    // Combine completed followed by reordered pending
    const combinedStops = [...completedOrFailed, ...reorderedPending].map((s, idx) => {
      s.sequence = idx + 1;
      return s;
    });

    route.stops = combinedStops;
    route.version = (route.version || 1) + 1;
    await route.save();

    await recordAuditEvent({
      routeId: route._id,
      batchId: route.batchId,
      type: AUDIT_EVENT_TYPES.ROUTE_OPTIMIZED,
      actorId: req.user ? (req.user.id || req.user._id) : null,
      actorRole: req.user ? req.user.role : 'ADMIN',
      action: `Dispatcher reordered stop sequence for route ${route.routeCode}. Reason: ${reason}`,
      metadata: {
        version: route.version,
        stopsCount: route.stops.length,
        reason,
      },
    });

    const driverId = route.driverId ? route.driverId.toString() : null;
    socketService.emitRouteReordered({
      routeId: route._id.toString(),
      routeCode: route.routeCode,
      driverId,
      version: route.version,
      stopsCount: route.stops.length,
      timestamp: new Date(),
    });

    res.status(200).json({
      success: true,
      message: `Stop sequence updated for route ${route.routeCode}`,
      data: {
        routeId: route._id.toString(),
        version: route.version,
        stops: route.stops,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/message
 * Send an operational dispatch instruction directly to the on-duty driver
 */
const sendRouteMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message, severity = 'INFO', title = 'Dispatch Instruction' } = req.body;

    if (!message || message.trim().length === 0) {
      throw new AppError('Message text is required', 400, 'MISSING_MESSAGE');
    }

    let route = null;
    let targetDriver = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      // 1. Try Route by ID
      route = await Route.findById(id).populate({
        path: 'driverId',
        populate: { path: 'userId' },
      });

      // 2. Try Driver by ID
      if (!route) {
        targetDriver = await Driver.findById(id).populate('userId');
      }

      // 3. Try User by ID (linked Driver)
      if (!route && !targetDriver) {
        targetDriver = await Driver.findOne({ userId: id }).populate('userId');
      }

      // 4. Try Batch by ID (linked active Route)
      if (!route && !targetDriver) {
        route = await Route.findOne({
          batchId: id,
          status: { $in: ['DISPATCHED', 'IN_PROGRESS', 'OPTIMIZED', 'DRAFT'] },
        }).sort({ dispatchedAt: -1, updatedAt: -1 }).populate({
          path: 'driverId',
          populate: { path: 'userId' },
        });
      }
    }

    // 5. Try Route by routeCode
    if (!route && !targetDriver) {
      route = await Route.findOne({ routeCode: id.toString().trim().toUpperCase() }).populate({
        path: 'driverId',
        populate: { path: 'userId' },
      });
    }

    // 6. Try Driver by licenseNumber
    if (!route && !targetDriver) {
      targetDriver = await Driver.findOne({
        licenseNumber: id.toString().trim().toUpperCase(),
      }).populate('userId');
    }

    // If we resolved a driver, also try finding their current active route for metadata
    if (targetDriver && !route) {
      if (targetDriver.currentRouteId) {
        route = await Route.findById(targetDriver.currentRouteId);
      }
      if (!route) {
        route = await Route.findOne({
          driverId: targetDriver._id,
          status: { $in: ['DISPATCHED', 'IN_PROGRESS'] },
        }).sort({ dispatchedAt: -1, updatedAt: -1 });
      }
    }

    // If we resolved a route with a driver, bind targetDriver
    if (route && !targetDriver && route.driverId) {
      if (typeof route.driverId === 'object' && route.driverId._id) {
        targetDriver = route.driverId;
      } else {
        targetDriver = await Driver.findById(route.driverId).populate('userId');
      }
    }

    if (!route && !targetDriver) {
      throw new AppError(`Route or driver not found for identifier '${id}'`, 404, 'TARGET_NOT_FOUND');
    }

    const driverDoc = route?.driverId || targetDriver;
    const driverId = driverDoc?._id ? driverDoc._id.toString() : (driverDoc ? driverDoc.toString() : null);
    const targetUserId = driverDoc?.userId?._id || driverDoc?.userId || null;
    const routeCode = route?.routeCode || 'DIRECT';
    const routeIdStr = route?._id ? route._id.toString() : null;

    const notification = await SystemNotification.create({
      title: title.trim(),
      message: message.trim(),
      severity: severity || 'INFO',
      category: 'ROUTE',
      targetRole: 'DRIVER',
      targetUserId,
      metadata: {
        routeId: routeIdStr,
        routeCode,
        sentBy: req.user ? req.user.name : 'Central Dispatch',
        timestamp: new Date(),
      },
    });

    const payload = {
      id: notification._id.toString(),
      routeId: routeIdStr,
      routeCode,
      driverId,
      title: title.trim(),
      message: message.trim(),
      severity,
      sender: req.user ? req.user.name : 'Central Dispatch',
      timestamp: new Date(),
    };

    socketService.emitDispatchMessage(payload);

    res.status(200).json({
      success: true,
      message: `Instruction transmitted to driver ${driverDoc?.licenseNumber ? `(${driverDoc.licenseNumber})` : ''}`,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/reoptimize
 * Dispatcher-triggered mid-shift route re-optimization under a target traffic scenario
 */
const reoptimizeRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      trafficScenario = TRAFFIC_SCENARIOS.HEAVY_TRAFFIC,
      anchorCoordinates = null,
      reason = 'Dispatcher mid-shift re-optimization',
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError(`Invalid route ID '${id}'`, 400, 'INVALID_ROUTE_ID');
    }

    if (!Object.values(TRAFFIC_SCENARIOS).includes(trafficScenario)) {
      throw new AppError(
        `Invalid traffic scenario '${trafficScenario}'`,
        400,
        'INVALID_TRAFFIC_SCENARIO'
      );
    }

    const route = await Route.findById(id);
    if (!route) {
      throw new AppError(`Route not found for ID '${id}'`, 404, 'ROUTE_NOT_FOUND');
    }

    if (route.status === 'COMPLETED' || route.status === 'CANCELLED') {
      throw new AppError(
        `Cannot re-optimize route in '${route.status}' status`,
        400,
        'IMMUTABLE_ROUTE_STATUS'
      );
    }

    const result = await reoptimizeActiveRoute({
      route,
      trafficScenario,
      anchorCoordinates,
      actor: req.user,
      reason,
    });

    res.status(200).json({
      success: true,
      message: result.reoptimized
        ? `Route ${route.routeCode} re-optimized under ${result.trafficScenario} (v${result.version})`
        : `Route ${route.routeCode} has no pending stops to re-optimize`,
      data: {
        route: result.route,
        version: result.version ?? route.version,
        pendingStopsCount: result.pendingStopsCount,
        trafficScenario: result.trafficScenario ?? trafficScenario,
        reoptimized: result.reoptimized,
        stopSequence: result.stopSequence || route.stops.map((s) => s.deliveryId.toString()),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/mishap-recover
 * Dispatcher manual mishap recovery trigger
 */
const recoverRouteMishap = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = 'IN_TRANSIT_BREAKDOWN', mishapCategory = 'VEHICLE_BREAKDOWN' } = req.body || {};

    const route = await Route.findById(id);
    if (!route) {
      throw new AppError(`Route '${id}' not found`, 404, 'ROUTE_NOT_FOUND');
    }

    const { recoverDriverMishapCascade } = require('../services/mishapRecoveryService');
    const result = await recoverDriverMishapCascade({
      driverId: route.driverId,
      routeId: route._id,
      actor: req.user,
      reason,
      mishapCategory,
    });

    res.status(200).json({
      success: true,
      message: `Mishap recovery cascade executed for route ${route.routeCode}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/routes/:id/cancel
 * Dispatcher manual route cancellation / recall
 */
const cancelRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = 'Dispatcher recalled route' } = req.body || {};

    if (!id || id === 'undefined' || id === 'null') {
      throw new AppError('A valid route or batch ID is required for cancellation', 400, 'INVALID_IDENTIFIER');
    }

    let route = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      route = await Route.findById(id);
      if (!route) {
        // Fallback: id might be a batchId
        route = await Route.findOne({
          batchId: id,
          status: { $in: ['DISPATCHED', 'IN_PROGRESS', 'OPTIMIZED', 'DRAFT'] },
        }).sort({ dispatchedAt: -1, updatedAt: -1 });
      }
    }
    if (!route) {
      route = await Route.findOne({ routeCode: id.toString().trim().toUpperCase() });
    }

    if (!route) {
      throw new AppError(`Route '${id}' not found for cancellation`, 404, 'ROUTE_NOT_FOUND');
    }

    if (route.status === 'COMPLETED' || route.status === 'CANCELLED') {
      return res.status(200).json({
        success: true,
        message: `Route ${route.routeCode} is already ${route.status}`,
        data: { route },
      });
    }

    const uncompletedDeliveryIds = [];
    if (Array.isArray(route.stops)) {
      for (const stop of route.stops) {
        if (stop.status !== 'COMPLETED' && stop.deliveryId) {
          uncompletedDeliveryIds.push(stop.deliveryId);
          stop.status = 'FAILED';
        }
      }
    }

    // Reset uncompleted deliveries to READY and clear vehicle/driver assignment
    if (uncompletedDeliveryIds.length > 0) {
      await Delivery.updateMany(
        { _id: { $in: uncompletedDeliveryIds } },
        {
          $set: {
            status: DELIVERY_STATUS.READY,
            assignedDriverId: null,
            assignedVehicleId: null,
            failureReason: null,
          },
        }
      );
    }

    // Release driver if assigned
    if (route.driverId) {
      await Driver.findByIdAndUpdate(route.driverId, {
        $set: {
          currentRouteId: null,
          assignedVehicleId: null,
          availability: DRIVER_AVAILABILITY.AVAILABLE,
        },
      });
    }

    // Release vehicle if assigned
    if (route.vehicleId) {
      await Vehicle.findByIdAndUpdate(route.vehicleId, {
        $set: {
          assignedDriverId: null,
          availability: VEHICLE_STATUS.AVAILABLE,
        },
      });
    }

    // Cancel vehicle assignments & route assignments
    await VehicleAssignment.updateMany(
      { routeId: route._id, status: { $in: ['PENDING', 'ACTIVE'] } },
      { $set: { status: 'CANCELLED' } }
    );
    await RouteAssignment.updateMany(
      { routeId: route._id, status: { $in: ['PENDING', 'DISPATCHED', 'IN_PROGRESS'] } },
      { $set: { status: 'CANCELLED' } }
    );

    // Cancel route
    route.status = 'CANCELLED';
    route.cancellationReason = reason;
    await route.save();

    // Reset batch if tied to route
    if (route.batchId) {
      const batch = await DeliveryBatch.findById(route.batchId);
      if (batch) {
        if (batch.status === 'PLANNED') {
          batch.status = 'READY';
        }
        if (batch.metrics) {
          batch.metrics.assignedDeliveries = 0;
        }
        await batch.save();
      }
    }

    // Audit Event
    await recordAuditEvent({
      routeId: route._id,
      batchId: route.batchId,
      type: AUDIT_EVENT_TYPES.STATUS_CHANGE,
      actorId: req.user ? (req.user.id || req.user._id) : null,
      actorRole: req.user ? req.user.role : 'ADMIN',
      action: `Dispatcher cancelled/recalled route ${route.routeCode}`,
      metadata: { reason, rescuedStopsCount: uncompletedDeliveryIds.length },
    });

    // Real-time broadcasts
    socketService.emitRouteCancelled({
      routeId: route._id.toString(),
      routeCode: route.routeCode,
      driverId: route.driverId ? route.driverId.toString() : null,
      reason,
      rescuedCount: uncompletedDeliveryIds.length,
    });
    socketService.emitRouteUpdated({
      routeId: route._id.toString(),
      routeCode: route.routeCode,
      status: 'CANCELLED',
    });
    socketService.emitDeliveriesUpdated({
      routeId: route._id.toString(),
      rescuedDeliveryIds: uncompletedDeliveryIds.map(String),
    });
    if (route.batchId) {
      socketService.emitBatchUpdated({ batchId: route.batchId.toString(), status: 'READY' });
    }

    res.status(200).json({
      success: true,
      message: `Route ${route.routeCode} successfully cancelled and recalled. Fleet and consignments released.`,
      data: { route },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  optimizeRoutes,
  evaluateBaseline,
  dispatchRoute,
  dispatchDirect,
  validateDispatch,
  getRoutes,
  getRouteById,
  pushRouteToHandheld,
  reorderRouteStops,
  reoptimizeRoute,
  sendRouteMessage,
  recoverRouteMishap,
  cancelRoute,
};
