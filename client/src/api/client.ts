import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import {
  ApiResponse,
  Delivery,
  DeliveryBatch,
  Vehicle,
  Driver,
  CsvValidationSummary,
  Fleet,
  Hub,
  CreateHubPayload,
  UpdateHubPayload,
  ClusterPreviewResult,
} from '../types';
import { getFriendlyErrorMessage } from '../utils/errorUtils';

const normalizedViteApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = normalizedViteApiUrl || '/api/v1';

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// ==========================================
// IN-FLIGHT QUERY DEDUPLICATION & CACHING (D-03)
// ==========================================
export const inFlightRequests = new Map<string, Promise<any>>();
export const cachedResponses = new Map<string, { expires: number; data: any }>();
export const CACHE_TTL_MS = 3000;
export const MAX_CACHE_ENTRIES = 100;

export function clearInFlightCache(): void {
  inFlightRequests.clear();
  cachedResponses.clear();
}

function serializeParams(params: any): string {
  if (!params) return '';
  if (typeof URLSearchParams !== 'undefined' && params instanceof URLSearchParams) {
    return params.toString();
  }
  if (typeof params !== 'object') return String(params);
  try {
    const keys = Object.keys(params).sort();
    const sortedObj: Record<string, any> = {};
    for (const k of keys) {
      sortedObj[k] = params[k];
    }
    return JSON.stringify(sortedObj);
  } catch {
    return String(params);
  }
}

// Default native Axios adapter
const defaultNativeAdapter = axios.getAdapter(axios.defaults.adapter);
let underlyingAdapter = defaultNativeAdapter;

export function setUnderlyingAdapter(adapter: any): void {
  underlyingAdapter = adapter ? axios.getAdapter(adapter) : defaultNativeAdapter;
}

// Wrap apiClient defaults.adapter to collapse concurrent identical GET requests
apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toLowerCase();

  // State-mutating operations immediately wipe cached entries & in-flight map
  if (method !== 'get') {
    clearInFlightCache();
    return underlyingAdapter(config);
  }

  const url = config.url || '';
  const paramsKey = serializeParams(config.params);
  const cacheKey = `${method}:${url}:${paramsKey}`;

  // Check for Cache-Control bypass headers
  const headers = config.headers;
  const cacheControl =
    (headers && typeof (headers as any).get === 'function' ? (headers as any).get('Cache-Control') : undefined) ||
    headers?.['Cache-Control'] ||
    headers?.['cache-control'];
  const isNoCache = cacheControl === 'no-cache' || cacheControl === 'no-store';

  // Return cached data if non-expired and cache bypass is not requested
  const cached = cachedResponses.get(cacheKey);
  const now = Date.now();
  if (cached) {
    if (!isNoCache && cached.expires > now) {
      return Promise.resolve({
        ...cached.data,
        config,
      });
    }
    // Evict expired entry
    cachedResponses.delete(cacheKey);
  }

  // If identical request is already in-flight, return the existing Promise
  const existingPromise = inFlightRequests.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  // Otherwise, execute adapter call, cache result, and clean up in-flight registry
  const requestPromise = (async () => {
    try {
      const response = await underlyingAdapter(config);
      if (cachedResponses.size >= MAX_CACHE_ENTRIES) {
        const nowMs = Date.now();
        for (const [k, v] of cachedResponses.entries()) {
          if (v.expires <= nowMs) {
            cachedResponses.delete(k);
          }
        }
        if (cachedResponses.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = cachedResponses.keys().next().value;
          if (oldestKey) cachedResponses.delete(oldestKey);
        }
      }
      cachedResponses.set(cacheKey, {
        expires: Date.now() + CACHE_TTL_MS,
        data: response,
      });
      return response;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  return requestPromise;
};

// Request interceptor attaching Bearer token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Single-flight refresh token promise to coalesce concurrent 401 TOKEN_EXPIRED retries
let refreshPromise: Promise<string | null> | null = null;

function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  clearInFlightCache();
  window.dispatchEvent(new Event('smartroute:session-expired'));
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    if (!storedRefreshToken) {
      return null;
    }

    try {
      const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refreshToken: storedRefreshToken,
      });
      const { token: newToken, refreshToken: newRefreshToken } = res.data?.data || {};
      if (!newToken) {
        return null;
      }

      localStorage.setItem('token', newToken);
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }
      window.dispatchEvent(new CustomEvent('smartroute:token-refreshed', { detail: { token: newToken } }));
      return newToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Response interceptor handling session expiration, auto-refresh, and semantic error formatting
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response && error.response.status === 401) {
      const code = error.response.data?.error?.code;
      const reqUrl = originalRequest?.url || '';
      const isAuthEndpoint =
        reqUrl.includes('/auth/refresh') ||
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/auth/demo-login') ||
        reqUrl.includes('/auth/register') ||
        reqUrl.includes('/auth/google');

      if (code === 'TOKEN_EXPIRED' && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
        originalRequest._retry = true;
        const newToken = await refreshAccessToken();
        if (newToken) {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          return apiClient(originalRequest);
        }

        clearAuthStorage();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      } else if (code === 'TOKEN_REVOKED' || code === 'TOKEN_EXPIRED') {
        clearAuthStorage();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }

    // Attach human-friendly non-technical explanation to the error
    const friendly = getFriendlyErrorMessage(error);
    error.friendlyMessage = friendly;
    // Also rewrite error.message so standard catch blocks (err.message) display semantic text
    if (friendly) {
      error.message = friendly;
    }

    return Promise.reject(error);
  }
);

// API Service Endpoints
export const DeliveriesApi = {
  list: async (params?: Record<string, any>): Promise<ApiResponse<{ deliveries: Delivery[]; total: number; page: number; totalPages: number }>> => {
    const res = await apiClient.get('/deliveries', { params });
    return res.data;
  },
  getById: async (id: string): Promise<ApiResponse<{ delivery: Delivery; timeline: any[] }>> => {
    const res = await apiClient.get(`/deliveries/${id}`);
    return res.data;
  },
  create: async (data: Partial<Delivery>): Promise<ApiResponse<Delivery>> => {
    const res = await apiClient.post('/deliveries', data);
    return res.data;
  },
  update: async (id: string, data: Partial<Delivery>): Promise<ApiResponse<Delivery>> => {
    const res = await apiClient.put(`/deliveries/${id}`, data);
    return res.data;
  },
  updateStatus: async (id: string, data: { status: string; failureReason?: string; failureNotes?: string; pod?: any }): Promise<ApiResponse<Delivery>> => {
    const res = await apiClient.patch(`/deliveries/${id}/status`, data);
    return res.data;
  },
  assign: async (id: string, data: { vehicleId: string; driverId: string }): Promise<ApiResponse<Delivery>> => {
    const res = await apiClient.patch(`/deliveries/${id}/assign`, data);
    return res.data;
  },
  importCsv: async (csvContent: string, options: { dryRun: boolean; batchId?: string | null; skipDuplicates?: boolean }): Promise<ApiResponse<CsvValidationSummary>> => {
    const res = await apiClient.post('/deliveries/import-csv', {
      csvContent,
      dryRun: options.dryRun,
      batchId: options.batchId,
      skipDuplicates: options.skipDuplicates ?? true,
    });
    return res.data;
  },
  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    const res = await apiClient.delete(`/deliveries/${id}`);
    return res.data;
  },
  sendPodOtp: async (id: string): Promise<ApiResponse<{ target: string; channel: string; expiresInSeconds: number }>> => {
    const res = await apiClient.post(`/deliveries/${id}/send-pod-otp`);
    return res.data;
  },
  verifyPodOtp: async (id: string, otp: string): Promise<ApiResponse<Delivery>> => {
    const res = await apiClient.post(`/deliveries/${id}/verify-pod-otp`, { otp });
    return res.data;
  },
};

export const BatchesApi = {
  list: async (params?: Record<string, any>): Promise<ApiResponse<{ batches: DeliveryBatch[]; total: number; page: number; totalPages: number }>> => {
    const res = await apiClient.get('/batches', { params });
    return res.data;
  },
  getById: async (id: string): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.get(`/batches/${id}`);
    return res.data;
  },
  create: async (data: Partial<DeliveryBatch>): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.post('/batches', data);
    return res.data;
  },
  update: async (id: string, data: Partial<DeliveryBatch>): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.put(`/batches/${id}`, data);
    return res.data;
  },
  duplicate: async (id: string): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.post(`/batches/${id}/duplicate`);
    return res.data;
  },
  addDeliveries: async (id: string, deliveryIds: string[]): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.post(`/batches/${id}/deliveries`, { deliveryIds });
    return res.data;
  },
  removeDelivery: async (id: string, deliveryId: string): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.delete(`/batches/${id}/deliveries/${deliveryId}`);
    return res.data;
  },
  assignFleet: async (id: string, data: { vehicleIds?: string[]; driverIds?: string[] }): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.post(`/batches/${id}/assign`, data);
    return res.data;
  },
  exportCsvUrl: (id: string): string => {
    return `${API_BASE_URL}/batches/${id}/export`;
  },
  exportCsv: async (id: string): Promise<Blob> => {
    const res = await apiClient.get(`/batches/${id}/export`, { responseType: 'blob' });
    return res.data;
  },
  updateStatus: async (id: string, status: string): Promise<ApiResponse<{ batch: DeliveryBatch }>> => {
    const res = await apiClient.patch(`/batches/${id}/status`, { status });
    return res.data;
  },
  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    const res = await apiClient.delete(`/batches/${id}`);
    return res.data;
  },
};

export const TelemetryApi = {
  ingest: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/telemetry', data);
    return res.data;
  },
  getLive: async (): Promise<ApiResponse<{ fleet: any[] }>> => {
    const res = await apiClient.get('/telemetry/live');
    return res.data;
  },
  getHistory: async (vehicleId: string, params?: Record<string, any>): Promise<ApiResponse<{ history: any[] }>> => {
    const res = await apiClient.get(`/telemetry/history/${vehicleId}`, { params });
    return res.data;
  },
  getAlerts: async (params?: Record<string, any>): Promise<ApiResponse<{ alerts: any[] }>> => {
    const res = await apiClient.get('/telemetry/alerts', { params });
    return res.data;
  },
  acknowledgeAlert: async (id: string): Promise<ApiResponse<{ alert: any }>> => {
    const res = await apiClient.post(`/telemetry/alerts/${id}/ack`);
    return res.data;
  },
};

export const FleetApi = {
  // Vehicle management
  getVehicles: async (params?: Record<string, any>): Promise<ApiResponse<{ vehicles: Vehicle[]; total: number }>> => {
    const res = await apiClient.get('/vehicles', { params });
    return res.data;
  },
  createVehicle: async (data: Partial<Vehicle>): Promise<ApiResponse<{ vehicle: Vehicle }>> => {
    const res = await apiClient.post('/vehicles', data);
    return res.data;
  },
  updateVehicle: async (id: string, data: Partial<Vehicle>): Promise<ApiResponse<{ vehicle: Vehicle }>> => {
    const res = await apiClient.put(`/vehicles/${id}`, data);
    return res.data;
  },
  deleteVehicle: async (id: string, options?: { permanent?: boolean }): Promise<ApiResponse<{ vehicle?: Vehicle; message?: string }>> => {
    const res = await apiClient.delete(`/vehicles/${id}`, { params: { permanent: options?.permanent } });
    return res.data;
  },
  logMaintenance: async (
    id: string,
    data: { serviceDate: string; type: string; cost: number; nextServiceDate?: string; notes?: string }
  ): Promise<ApiResponse<any>> => {
    const res = await apiClient.post(`/vehicles/${id}/maintenance`, data);
    return res.data;
  },
  importVehicleCsv: async (csvContent: string, options: { dryRun: boolean }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/vehicles/import-csv', { csvContent, dryRun: options.dryRun });
    return res.data;
  },
  // Driver management
  getDrivers: async (params?: Record<string, any>): Promise<ApiResponse<{ drivers: Driver[]; total: number }>> => {
    const res = await apiClient.get('/drivers', { params });
    return res.data;
  },
  createDriver: async (data: { name: string; email: string; phone: string; licenseNumber: string; password?: string }): Promise<ApiResponse<{ driver: Driver }>> => {
    const res = await apiClient.post('/drivers', data);
    return res.data;
  },
  updateDriver: async (
    id: string,
    data: { name?: string; email?: string; phone?: string; licenseNumber?: string; availability?: string; rating?: number }
  ): Promise<ApiResponse<{ driver: Driver }>> => {
    const res = await apiClient.put(`/drivers/${id}`, data);
    return res.data;
  },
  deleteDriver: async (id: string, options?: { forceReassign?: boolean }): Promise<ApiResponse<{ message: string }>> => {
    const res = await apiClient.delete(`/drivers/${id}`, { params: { forceReassign: options?.forceReassign } });
    return res.data;
  },
  importDriverCsv: async (
    csvContent: string,
    options: { dryRun: boolean; sendWelcomeEmail?: boolean }
  ): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/drivers/import-csv', {
      csvContent,
      dryRun: options.dryRun,
      sendWelcomeEmail: Boolean(options.sendWelcomeEmail),
    });
    return res.data;
  },
  // Assign / unassign vehicle to driver
  assignVehicle: async (driverId: string, vehicleId: string): Promise<ApiResponse<{ driver: Driver; vehicle: Vehicle }>> => {
    const res = await apiClient.put(`/drivers/${driverId}/assign`, { vehicleId });
    return res.data;
  },
  unassignVehicle: async (driverId: string): Promise<ApiResponse<{ driver: Driver; vehicle: Vehicle }>> => {
    const res = await apiClient.put(`/drivers/${driverId}/unassign`);
    return res.data;
  },
};

// ==========================================
// ADMIN CONTROL CENTER API
// ==========================================
export const AdminApi = {
  getOverview: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/admin/overview');
    return res.data;
  },
  getAnalytics: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/admin/analytics');
    return res.data;
  },
  // Audit Logs
  getAuditLogs: async (params?: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/admin/audit-logs', { params });
    return res.data;
  },
  // Notifications & Operational Alerts
  getNotifications: async (params?: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/admin/notifications', { params });
    return res.data;
  },
  createNotification: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/admin/notifications', data);
    return res.data;
  },
  markNotificationRead: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.patch(`/admin/notifications/${id}/read`);
    return res.data;
  },
  // Driver Incident Oversight & Resolution
  getIncidents: async (params?: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/admin/incidents', { params });
    return res.data;
  },
  resolveIncident: async (
    id: string,
    data: { status: 'OPEN' | 'UNDER_INVESTIGATION' | 'RESOLVED' | 'DISMISSED'; resolutionNotes?: string }
  ): Promise<ApiResponse<any>> => {
    const res = await apiClient.patch(`/admin/incidents/${id}`, data);
    return res.data;
  },
  // Hard reset & operational database purge (Development / Testing)
  purgeAllOperationalData: async (confirmPurge: boolean = true): Promise<ApiResponse<any>> => {
    const res = await apiClient.delete('/admin/dev-purge', { data: { confirmPurge } });
    return res.data;
  },
  // Developer Danger Zone: Bulk import sample CSV datasets (Development / Testing)
  bulkImportSampleCsvs: async (): Promise<ApiResponse<{
    vehiclesCount: number;
    driversCount: number;
    deliveriesCount: number;
    totalImported: number;
    vehiclesSkipped?: number;
    driversSkipped?: number;
    deliveriesSkipped?: number;
    totalSkipped?: number;
    details?: any;
  }>> => {
    const res = await apiClient.post('/admin/dev-import-sample-csvs', {});
    return res.data;
  },
};

// ==========================================
// REMOVABLE DEMO DATASET CONTROLS (ADMIN ONLY)
// ==========================================
export interface DemoDriverCredential {
  id: string;
  name: string;
  email: string;
  password: string | null;
  licenseNumber: string | null;
  vehicleId: string | null;
}

export interface DemoDataStatus {
  hasDemoData: boolean;
  counts: {
    users: number;
    drivers: number;
    vehicles: number;
    deliveries: number;
    batches: number;
    routes: number;
    total: number;
  };
  driverCredentials: DemoDriverCredential[];
}

export const DemoDataApi = {
  getStatus: async (): Promise<ApiResponse<DemoDataStatus>> => {
    const res = await apiClient.get('/admin/demo-data/status');
    return res.data;
  },
  importDemoData: async (): Promise<ApiResponse<DemoDataStatus>> => {
    const res = await apiClient.post('/admin/demo-data/import');
    return res.data;
  },
  deleteDemoData: async (): Promise<ApiResponse<{ deletedCount: number; status: DemoDataStatus }>> => {
    const res = await apiClient.delete('/admin/demo-data');
    return res.data;
  },
};

// ==========================================
// DRIVER HUD / COCKPIT API
// ==========================================
export const DriverHudApi = {
  getDashboard: async (params?: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/dashboard', { params });
    return res.data;
  },
  startShift: async (data?: {
    odometerKm?: number;
    remainingFuelOrCharge?: number;
    requireTelemetry?: boolean;
  }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/shifts/start', data || {});
    return res.data;
  },
  endShift: async (data: {
    handoverNotes?: string;
    odometerKm?: number;
    remainingFuelOrCharge?: number;
    requireTelemetry?: boolean;
  }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/shifts/end', data);
    return res.data;
  },
  submitVehicleCheck: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/vehicle-check', data);
    return res.data;
  },
  getActiveRoute: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/route');
    return res.data;
  },
  claimRoute: async (routeId?: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/route/claim', { routeId });
    return res.data;
  },
  updateLocation: async (data: {
    coordinates: [number, number];
    accuracyMeters?: number;
    speedKmh?: number;
    headingDegrees?: number;
    altitudeMeters?: number;
    batteryPercent?: number;
  }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/location', data);
    return res.data;
  },
  getDeliveries: async (params?: { status?: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/deliveries', { params });
    return res.data;
  },
  getDeliveryById: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.get(`/driver-hud/deliveries/${id}`);
    return res.data;
  },
  markDeliveryArrived: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.post(`/driver-hud/deliveries/${id}/arrived`);
    return res.data;
  },
  completeDelivery: async (id: string, data: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.post(`/driver-hud/deliveries/${id}/complete`, data);
    return res.data;
  },
  failDelivery: async (id: string, data: { failureReason: string; failureNotes?: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post(`/driver-hud/deliveries/${id}/fail`, data);
    return res.data;
  },
  reportIncident: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const res = await apiClient.post('/driver-hud/incidents', data);
    return res.data;
  },
  getIncidents: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/incidents');
    return res.data;
  },
  getProfile: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/profile');
    return res.data;
  },
  updateProfile: async (data: {
    licenseNumber?: string;
    phone?: string;
    name?: string;
  }): Promise<ApiResponse<any>> => {
    const res = await apiClient.patch('/driver-hud/profile', data);
    return res.data;
  },
  updatePassword: async (data: {
    currentPassword?: string;
    newPassword: string;
    otpCode?: string;
    verificationToken?: string;
    channel?: 'EMAIL' | 'PHONE';
  }): Promise<ApiResponse<{ hasPassword: boolean }>> => {
    const res = await apiClient.put('/auth/password', data);
    return res.data;
  },
  getNotifications: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get('/driver-hud/notifications');
    return res.data;
  },
  markNotificationRead: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.patch(`/driver-hud/notifications/${id}/read`);
    return res.data;
  },
};

// ==========================================
// HUBS & LOGISTICS DEPOTS API
// ==========================================
export const HubsApi = {
  getHubs: async (params?: { isActive?: boolean }): Promise<ApiResponse<{ hubs: Hub[]; total: number }>> => {
    const res = await apiClient.get('/hubs', { params });
    return res.data;
  },
  getHubById: async (id: string): Promise<ApiResponse<{ hub: Hub }>> => {
    const res = await apiClient.get(`/hubs/${id}`);
    return res.data;
  },
  createHub: async (data: CreateHubPayload): Promise<ApiResponse<{ hub: Hub }>> => {
    const res = await apiClient.post('/hubs', data);
    return res.data;
  },
  updateHub: async (id: string, data: UpdateHubPayload): Promise<ApiResponse<{ hub: Hub }>> => {
    const res = await apiClient.put(`/hubs/${id}`, data);
    return res.data;
  },
  deleteHub: async (id: string): Promise<ApiResponse<{ hubId: string }>> => {
    const res = await apiClient.delete(`/hubs/${id}`);
    return res.data;
  },
  toggleHubActive: async (id: string): Promise<ApiResponse<{ hub: Hub }>> => {
    const res = await apiClient.patch(`/hubs/${id}/toggle-active`);
    return res.data;
  },
  previewClusters: async (deliveryIds: string[]): Promise<ApiResponse<ClusterPreviewResult>> => {
    const res = await apiClient.post('/batches/cluster-preview', { deliveryIds });
    return res.data;
  },
};

export * from './routeApi';