/**
 * Socket.IO Singleton Manager
 * Provides centralized real-time event emission across the application
 */
let ioInstance = null;

const setIo = (io) => {
  ioInstance = io;
};

const getIo = () => {
  return ioInstance;
};

/**
 * Disconnects active Socket.IO connections for a given user or token upon logout/revocation.
 */
const disconnectUserSockets = (userId, token) => {
  if (!ioInstance) return;
  try {
    const sockets = ioInstance.sockets?.sockets || ioInstance.of('/').sockets;
    if (sockets) {
      for (const [id, socket] of sockets) {
        if (
          (userId && (socket.user?.id?.toString() === userId.toString() || socket.user?.sub?.toString() === userId.toString())) ||
          (token && socket.token === token)
        ) {
          socket.emit('auth:revoked', { message: 'Session terminated' });
          socket.disconnect(true);
        }
      }
    }
  } catch (err) {
    console.warn(`[SocketRevocation] Failed to disconnect sockets: ${err.message}`);
  }
};

/**
 * Emit route dispatch event to target driver, route, and management rooms
 */
const emitRouteDispatched = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('route:dispatched', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('route:dispatched', payload);
    }
    if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('route:dispatched', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit route:dispatched: ${err.message}`);
  }
};

/**
 * Emit stop sequence reorder event to active driver & management
 */
const emitRouteReordered = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('route:reordered', payload);
    ioInstance.to('management').emit('route:updated', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('route:reordered', payload);
      ioInstance.to(`driver:${payload.driverId}`).emit('route:updated', payload);
    }
    if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('route:reordered', payload);
      ioInstance.to(`route:${payload.routeId}`).emit('route:updated', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit route:reordered: ${err.message}`);
  }
};

/**
 * Emit route cancellation event to target driver & management
 */
const emitRouteCancelled = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('route:cancelled', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('route:cancelled', payload);
    }
    if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('route:cancelled', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit route:cancelled: ${err.message}`);
  }
};

/**
 * Emit stop cancelled event
 */
const emitStopCancelled = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('stop:cancelled', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('stop:cancelled', payload);
    }
    if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('stop:cancelled', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit stop:cancelled: ${err.message}`);
  }
};

/**
 * Emit stop priority escalation event
 */
const emitPriorityEscalated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('stop:priority_escalated', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('stop:priority_escalated', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit stop:priority_escalated: ${err.message}`);
  }
};

/**
 * Emit direct operational message to driver or management room (scoped to avoid leaking to all drivers)
 */
const emitDispatchMessage = (payload = {}) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('dispatch:message', payload);
    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('dispatch:message', payload);
    } else if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('dispatch:message', payload);
    } else if (payload.targetRole === 'ALL' || payload.broadcast === true) {
      ioInstance.emit('dispatch:message', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit dispatch:message: ${err.message}`);
  }
};

/**
 * Emit delivery status change (e.g., driver arrived, completed, or failed stop)
 */
const emitDeliveryUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('delivery:updated', payload);
    ioInstance.to('management').emit('delivery:status_changed', payload);
    ioInstance.to('management').emit('route:updated', payload);
    ioInstance.to('management').emit('driver:stop_progressed', payload);

    if (payload.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('delivery:updated', payload);
      ioInstance.to(`driver:${payload.driverId}`).emit('delivery:status_changed', payload);
      ioInstance.to(`driver:${payload.driverId}`).emit('route:updated', payload);
      ioInstance.to(`driver:${payload.driverId}`).emit('driver:stop_progressed', payload);
    }
    if (payload.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('delivery:updated', payload);
      ioInstance.to(`route:${payload.routeId}`).emit('delivery:status_changed', payload);
      ioInstance.to(`route:${payload.routeId}`).emit('route:updated', payload);
      ioInstance.to(`route:${payload.routeId}`).emit('route:progress', payload);
      ioInstance.to(`route:${payload.routeId}`).emit('driver:stop_progressed', payload);
      ioInstance.to('management').emit('route:progress', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit delivery:updated: ${err.message}`);
  }
};

/**
 * Emit live telemetry GPS ping
 */
const emitTelemetryPing = (pingData) => {
  if (!ioInstance) return;
  ioInstance.to('management').emit('telemetry:ping', pingData);
  ioInstance.to('management').emit('tracking:driverLocation', pingData);
  if (pingData.driverId) {
    ioInstance.to(`driver:${pingData.driverId}`).emit('telemetry:driver:update', pingData);
    ioInstance.to(`driver:${pingData.driverId}`).emit('tracking:driverLocation', pingData);
  }
  if (pingData.routeId) {
    ioInstance.to(`route:${pingData.routeId}`).emit('telemetry:route:update', pingData);
    ioInstance.to(`route:${pingData.routeId}`).emit('tracking:driverLocation', pingData);
  }
};

/**
 * Emit telemetry / safety system alert to management & target driver
 */
const emitTelemetryAlert = (alertData) => {
  if (!ioInstance) return;
  ioInstance.to('management').emit('telemetry:alert', alertData);
  if (alertData?.driverId) {
    ioInstance.to(`driver:${alertData.driverId}`).emit('telemetry:alert', alertData);
  }
};

/**
 * Emit batch delivery reassignment event to management room
 */
const emitDeliveriesReassigned = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('deliveries:reassigned', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit deliveries:reassigned: ${err.message}`);
  }
};

/**
 * Emit driver incident alert to management, target driver, and route rooms
 */
const emitDriverIncident = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('driver:incident', payload);
    if (payload?.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('driver:incident', payload);
    }
    if (payload?.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('driver:incident', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit driver:incident: ${err.message}`);
  }
};

/**
 * Emit batch creation event
 */
const emitBatchCreated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('batch:created', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit batch:created: ${err.message}`);
  }
};

/**
 * Emit batch update event
 */
const emitBatchUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('batch:updated', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit batch:updated: ${err.message}`);
  }
};

/**
 * Emit batch deletion event
 */
const emitBatchDeleted = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('batch:deleted', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit batch:deleted: ${err.message}`);
  }
};

/**
 * Emit single delivery creation event
 */
const emitDeliveryCreated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('delivery:created', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit delivery:created: ${err.message}`);
  }
};

/**
 * Emit single delivery deletion event
 */
const emitDeliveryDeleted = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('delivery:deleted', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit delivery:deleted: ${err.message}`);
  }
};

/**
 * Emit bulk deliveries updated event
 */
const emitDeliveriesUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('deliveries:updated', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit deliveries:updated: ${err.message}`);
  }
};

/**
 * Emit general route updated event
 */
const emitRouteUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('route:updated', payload);
    if (payload?.driverId) {
      ioInstance.to(`driver:${payload.driverId}`).emit('route:updated', payload);
    }
    if (payload?.routeId) {
      ioInstance.to(`route:${payload.routeId}`).emit('route:updated', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit route:updated: ${err.message}`);
  }
};

/**
 * Emit demo data state changes (e.g. demo:seeded, demo:deleted)
 */
const emitDemoDataEvent = (eventName, payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit(eventName, payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit ${eventName}: ${err.message}`);
  }
};

/**
 * Emit vehicle updated event to management room (D-06)
 */
const emitVehicleUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('fleet:vehicle_updated', payload);
    ioInstance.to('management').emit('vehicle:updated', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit fleet:vehicle_updated: ${err.message}`);
  }
};

/**
 * Emit driver updated event to dispatch / management rooms
 */
const emitDriverUpdated = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('driver:updated', payload);
    if (payload?.driver?._id) {
      ioInstance.to(`driver:${payload.driver._id}`).emit('driver:updated', payload);
    }
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit driver:updated: ${err.message}`);
  }
};

/**
 * Emit driver deleted event to dispatch / management rooms
 */
const emitDriverDeleted = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('driver:deleted', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit driver:deleted: ${err.message}`);
  }
};

/**
 * Emit vehicle deleted event to dispatch / management rooms
 */
const emitVehicleDeleted = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('vehicle:deleted', payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit vehicle:deleted: ${err.message}`);
  }
};

/**
 * Emit full system operational database purge event (D-05)
 */
const emitSystemPurged = (payload) => {
  if (!ioInstance) return;
  try {
    ioInstance.to('management').emit('system:purged', payload);
    ioInstance.to('management').emit('demo:deleted', payload);
    emitBatchDeleted(payload);
    emitDeliveriesUpdated(payload);
    emitRouteUpdated(payload);
  } catch (err) {
    console.warn(`[SocketBroadcast] Failed to emit system:purged: ${err.message}`);
  }
};

module.exports = {
  setIo,
  getIo,
  disconnectUserSockets,
  emitRouteDispatched,
  emitRouteReordered,
  emitRouteCancelled,
  emitRouteUpdated,
  emitStopCancelled,
  emitPriorityEscalated,
  emitDispatchMessage,
  emitDeliveryCreated,
  emitDeliveryUpdated,
  emitDeliveryDeleted,
  emitDeliveriesUpdated,
  emitTelemetryPing,
  emitTelemetryAlert,
  emitDeliveriesReassigned,
  emitDriverIncident,
  emitBatchCreated,
  emitBatchUpdated,
  emitBatchDeleted,
  emitDemoDataEvent,
  emitVehicleUpdated,
  emitDriverUpdated,
  emitDriverDeleted,
  emitVehicleDeleted,
  emitSystemPurged,
};
