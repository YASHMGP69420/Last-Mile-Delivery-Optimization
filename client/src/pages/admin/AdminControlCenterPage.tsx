import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AdminApi, DeliveriesApi, FleetApi, BatchesApi, clearInFlightCache } from '../../api/client';
import { RoutesApi } from '../../api/routeApi';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { OperationsCommandStrip } from '../../components/dashboard/OperationsCommandStrip';
import { ConsignmentPipelineCard } from '../../components/dashboard/ConsignmentPipelineCard';
import { HubTerminalCard } from '../../components/dashboard/HubTerminalCard';
import { RecentActivityStream } from '../../components/dashboard/RecentActivityStream';
import { LiveDriverFleetBoard } from '../../components/dashboard/LiveDriverFleetBoard';
import { DemoDatasetPanel } from '../../components/dashboard/DemoDatasetPanel';
import { DeveloperDangerZoneCard } from '../../components/admin/DeveloperDangerZoneCard';
import { toast } from 'sonner';
import {
  MishapAlertBanner,
  MishapAlertPayload,
} from '../../components/dashboard/MishapAlertBanner';
import { useStaggerEntrance } from '../../components/common/MotionPrimitives';
import { mountRealtimeSocket } from '../../utils/socketClient';
import { useRealtimeCatchup } from '../../hooks/useRealtimeCatchup';
import {
  Route,
  Plus,
  RotateCw,
} from 'lucide-react';
import { clsx } from 'clsx';

export const AdminControlCenterPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [activeDriversList, setActiveDriversList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mishapAlert, setMishapAlert] = useState<MishapAlertPayload | null>(null);
  const [mobileTab, setMobileTab] = useState<'PIPELINE' | 'ACTIVITY'>('PIPELINE');
  const debounceTimerRef = useRef<any>(null);

  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      // Load drivers for the fleet board
      const driversPromise = FleetApi.getDrivers().catch(() => ({ data: { drivers: [] } }));

      if (user?.role === 'ADMIN') {
        const [res, dRes] = await Promise.all([AdminApi.getOverview(), driversPromise]);
        setData(res.data);
        const rawDrivers = dRes.data?.drivers || [];
        setActiveDriversList(
          rawDrivers.slice(0, 4).map((d: any) => ({
            name: typeof d.userId === 'object' && d.userId?.name ? d.userId.name : d.name || `Driver ${d.licenseNumber}`,
            vehicleId: typeof d.assignedVehicleId === 'object' && d.assignedVehicleId?.vehicleId ? d.assignedVehicleId.vehicleId : 'Assigned',
            type: typeof d.assignedVehicleId === 'object' && d.assignedVehicleId?.fuelType ? d.assignedVehicleId.fuelType : undefined,
            status: d.availability === 'IN_TRANSIT' ? 'In Transit' : d.availability === 'ON_DUTY' ? 'On Duty' : 'Available',
          }))
        );
      } else {
        // Fleet Manager: Aggregate operational metrics from authorized logistics endpoints + shared /admin/analytics
        const [analyticsRes, delivRes, vehRes, batchRes, routeRes, dRes] = await Promise.all([
          AdminApi.getAnalytics().catch(() => null),
          DeliveriesApi.list({ limit: 100 }),
          FleetApi.getVehicles(),
          BatchesApi.list(),
          RoutesApi.list({ limit: 50 }).catch(() => ({ data: { routes: [] } })),
          driversPromise,
        ]);

        const analytics = analyticsRes?.data;
        const savings = analytics?.fleetSavings;
        const deliveries = delivRes.data?.deliveries || [];
        const vehicles = vehRes.data?.vehicles || [];
        const batches = batchRes.data?.batches || [];
        const routes = routeRes.data?.routes || [];
        const rawDrivers = dRes.data?.drivers || [];

        setActiveDriversList(
          rawDrivers.slice(0, 4).map((d: any) => ({
            name: typeof d.userId === 'object' && d.userId?.name ? d.userId.name : d.name || `Driver ${d.licenseNumber}`,
            vehicleId: typeof d.assignedVehicleId === 'object' && d.assignedVehicleId?.vehicleId ? d.assignedVehicleId.vehicleId : 'Assigned',
            type: typeof d.assignedVehicleId === 'object' && d.assignedVehicleId?.fuelType ? d.assignedVehicleId.fuelType : undefined,
            status: d.availability === 'IN_TRANSIT' ? 'In Transit' : d.availability === 'ON_DUTY' ? 'On Duty' : 'Available',
          }))
        );

        const totalDeliveries = analytics?.totalDeliveries ?? deliveries.length;
        const completed = analytics?.completedDeliveries ?? deliveries.filter((d: any) => d.status === 'COMPLETED').length;
        const active = analytics?.activeDeliveries ?? deliveries.filter((d: any) => d.status === 'OUT_FOR_DELIVERY' || d.status === 'ASSIGNED').length;
        const unassigned = analytics?.unassignedDeliveries ?? deliveries.filter((d: any) => d.status === 'DRAFT' || d.status === 'READY').length;
        const failed = analytics?.failedDeliveries ?? deliveries.filter((d: any) => d.status === 'FAILED').length;
        const totalVehicles = analytics?.counts?.totalVehicles ?? vehicles.length;
        const availableVehicles = analytics?.counts?.availableVehicles ?? vehicles.filter((v: any) => v.availability === 'AVAILABLE').length;
        const resolved = completed + failed;
        const onTimeRate =
          typeof analytics?.onTimeDeliveryRatePct === 'number'
            ? analytics.onTimeDeliveryRatePct
            : resolved > 0
            ? Number(((completed / resolved) * 100).toFixed(1))
            : 0;
        const totalFleetUtilization =
          typeof analytics?.vehicleUtilizationRatePct === 'number'
            ? analytics.vehicleUtilizationRatePct
            : totalVehicles > 0
            ? Number((((totalVehicles - availableVehicles) / totalVehicles) * 100).toFixed(1))
            : 0;

        // Exclude DRAFT and CANCELLED routes from savings & active dispatch counts
        const activeNonDraftRoutes = routes.filter(
          (r: any) => !['DRAFT', 'CANCELLED'].includes(r.status)
        );
        const activeRoutes = activeNonDraftRoutes.filter((r: any) =>
          ['DISPATCHED', 'IN_PROGRESS'].includes(r.status)
        ).length;
        const executedFallbackRoutes = activeNonDraftRoutes.filter((r: any) =>
          ['DISPATCHED', 'IN_PROGRESS', 'COMPLETED'].includes(r.status)
        );
        const fallbackDistanceSavedKm = Number(
          executedFallbackRoutes
            .reduce((sum: number, r: any) => sum + (r.deltas?.distanceSavedKm || 0), 0)
            .toFixed(1)
        );
        const fallbackFuelSavedInr = Math.round(
          executedFallbackRoutes
            .reduce((sum: number, r: any) => sum + (r.deltas?.costSavedInr || 0), 0)
        );

        setData({
          metrics: {
            totalDeliveries,
            activeDeliveries: active,
            completedDeliveries: completed,
            failedDeliveries: failed,
            totalVehicles,
            availableVehicles,
            maintenanceVehicles:
              analytics?.counts?.maintenanceVehicles ??
              vehicles.filter((v: any) => v.availability === 'MAINTENANCE').length,
            activeDriversCount: rawDrivers.length,
            onTimeDeliveryRate: onTimeRate,
            totalFleetUtilization,
          },
          operational: {
            activeBatches: batches.length,
            activeRoutes,
            unassignedDeliveries: unassigned,
            totalDistanceSavedKm: savings?.totalDistanceSavedKm ?? fallbackDistanceSavedKm,
            fuelSavedInr: savings?.fuelSavedInr ?? fallbackFuelSavedInr,
            fuelSavedLitres: savings?.fuelSavedLitres ?? 0,
            energySavedKwh: savings?.energySavedKwh ?? 0,
            actualDistanceDrivenKm: savings?.actualDistanceDrivenKm ?? 0,
            actualFuelUsedLitres: savings?.actualFuelUsedLitres ?? 0,
            actualAvgBatteryUsedPct: savings?.actualAvgBatteryUsedPct ?? 0,
          },
          recentActivity: deliveries.slice(0, 6).map((d: any, idx: number) => ({
            id: d.id || String(idx),
            orderReference: d.orderReference || `DEL-${idx}`,
            recipientOrAction: d.customer?.name || 'Consignment Dispatch',
            zone: d.address?.zone || 'Central Zone',
            timestamp: 'Today',
            status: d.status === 'FAILED' ? 'Failed' : d.status === 'COMPLETED' ? 'Completed' : 'In Transit',
            weightKg: d.weightKg,
          })),
        });
      }
    } catch (err) {
      console.error('Failed to load admin overview:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Automatic multi-device catchup across screen wake, tab switch, network reconnect or socket reconnection
  useRealtimeCatchup(fetchData);

  useEffect(() => {
    fetchData();

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    return mountRealtimeSocket(token, (socket) => {
      const onLiveEvent = () => {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          clearInFlightCache();
          fetchData();
        }, 300);
      };

      const onMishapEvent = (payload: any) => {
        setMishapAlert({
          routeId: payload?.routeId || payload?.route?._id || payload?.route?.id,
          routeCode: payload?.routeCode || payload?.route?.routeCode,
          driverId: payload?.driverId || payload?.route?.driverId,
          rescuedCount: payload?.rescuedCount ?? payload?.deliveriesCount ?? payload?.affectedDeliveries?.length,
          reason: payload?.reason || 'Driver incident / cascade recovery',
          timestamp: new Date().toISOString(),
        });
        clearInFlightCache();
        fetchData();
      };

      const onSystemPurged = () => {
        setData({
          metrics: {
            totalDeliveries: 0,
            activeDeliveries: 0,
            completedDeliveries: 0,
            failedDeliveries: 0,
            totalVehicles: 0,
            availableVehicles: 0,
            maintenanceVehicles: 0,
            activeDriversCount: 0,
            onTimeDeliveryRate: 100,
            totalFleetUtilization: 0,
          },
          operational: {
            activeBatches: 0,
            activeRoutes: 0,
            unassignedDeliveries: 0,
            totalDistanceSavedKm: 0,
            fuelSavedInr: 0,
            fuelSavedLitres: 0,
            energySavedKwh: 0,
            actualDistanceDrivenKm: 0,
            actualFuelUsedLitres: 0,
            actualAvgBatteryUsedPct: 0,
          },
          recentActivity: [],
        });
        setActiveDriversList([]);
        setMishapAlert(null);
        toast.success('Operational data purged across the system');
      };

      socket.on('delivery:updated', onLiveEvent);
      socket.on('deliveries:updated', onLiveEvent);
      socket.on('delivery:created', onLiveEvent);
      socket.on('delivery:deleted', onLiveEvent);
      socket.on('batch:created', onLiveEvent);
      socket.on('batch:updated', onLiveEvent);
      socket.on('batch:deleted', onLiveEvent);
      socket.on('route:progress', onLiveEvent);
      socket.on('route:dispatched', onLiveEvent);
      socket.on('route:reordered', onLiveEvent);
      socket.on('route:updated', onLiveEvent);
      socket.on('fleet:vehicle_updated', onLiveEvent);
      socket.on('vehicle:updated', onLiveEvent);
      socket.on('driver:updated', onLiveEvent);
      socket.on('telemetry:alert', onLiveEvent);
      socket.on('demo:seeded', onLiveEvent);
      socket.on('demo:deleted', onLiveEvent);
      socket.on('system:purged', onSystemPurged);
      socket.on('route:cancelled', onMishapEvent);
      socket.on('deliveries:reassigned', onMishapEvent);

      return () => {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        socket.off('delivery:updated', onLiveEvent);
        socket.off('deliveries:updated', onLiveEvent);
        socket.off('delivery:created', onLiveEvent);
        socket.off('delivery:deleted', onLiveEvent);
        socket.off('batch:created', onLiveEvent);
        socket.off('batch:updated', onLiveEvent);
        socket.off('batch:deleted', onLiveEvent);
        socket.off('route:progress', onLiveEvent);
        socket.off('route:dispatched', onLiveEvent);
        socket.off('route:reordered', onLiveEvent);
        socket.off('route:updated', onLiveEvent);
        socket.off('fleet:vehicle_updated', onLiveEvent);
        socket.off('vehicle:updated', onLiveEvent);
        socket.off('driver:updated', onLiveEvent);
        socket.off('telemetry:alert', onLiveEvent);
        socket.off('demo:seeded', onLiveEvent);
        socket.off('demo:deleted', onLiveEvent);
        socket.off('system:purged', onSystemPurged);
        socket.off('route:cancelled', onMishapEvent);
        socket.off('deliveries:reassigned', onMishapEvent);
      };
    });
  }, []);

  const dashboardRef = useRef<HTMLDivElement>(null);
  useStaggerEntrance(dashboardRef, '.gsap-dashboard-panel', [isLoading]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RotateCw className="w-6 h-6 text-emerald-600 dark:text-emerald-400 animate-spin" strokeWidth={1.5} />
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const operational = data?.operational || {};
  const recentLogs = data?.recentActivity || [];

  // Map real activity stream items safely (handling both Admin AuditEvent rows and Fleet Manager Delivery rows)
  const formattedActivities = recentLogs.slice(0, 6).map((log: any, idx: number) => {
    if ('recipientOrAction' in log) {
      return {
        id: log.id || String(idx),
        orderReference: log.orderReference || `DEL-${idx + 1}`,
        recipientOrAction: log.recipientOrAction,
        zone: log.zone || 'Central Zone',
        timestamp: log.timestamp || 'Today',
        status: log.status || 'In Transit',
        weightKg: log.weightKg,
      };
    }
    return {
      id: log._id || log.id || String(idx),
      orderReference: log.metadata?.orderReference || log.metadata?.batchCode || log.type || 'EVENT',
      recipientOrAction: log.action || 'Operational Event',
      zone: log.metadata?.zone || 'Central Zone',
      timestamp: log.at ? new Date(log.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent',
      status: log.type === 'ERROR' || log.type === 'EXCEPTION_REPORTED' ? 'Failed' : log.type === 'ROUTE_DISPATCHED' ? 'In Transit' : 'Completed',
      weightKg: log.metadata?.weightKg,
    };
  });

  return (
    <div ref={dashboardRef} className="space-y-6">
      {/* Operations Header */}
      <AdminHeader
        title="Operations Control Center"
        subtitle="Fleet Operations & Dispatch Telemetry"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/admin/batches')}
              className="spring-press flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
              <span>New Batch</span>
            </button>
            <button
              onClick={() => navigate('/admin/optimizer')}
              className="spring-press flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-sm transition-colors"
            >
              <Route className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Optimize Dispatch</span>
            </button>
          </div>
        }
      />

      {/* Live Mishap Alert Banner (D-04, MISHAP-04) */}
      {mishapAlert && (
        <MishapAlertBanner
          alert={mishapAlert}
          onDismiss={() => setMishapAlert(null)}
        />
      )}

      {/* Top 4 Operations KPI Command Strip */}
      <OperationsCommandStrip metrics={metrics} operational={operational} />

      {/* Mobile-only Segment Switcher (cuts phone vertical scroll by 60%) */}
      <div className="lg:hidden flex items-center p-1 rounded-xl bg-slate-100 dark:bg-obsidian-850 border border-slate-200/80 dark:border-obsidian-750">
        <button
          type="button"
          onClick={() => setMobileTab('PIPELINE')}
          className={clsx(
            'flex-1 py-1.5 text-xs font-medium rounded-lg transition-all',
            mobileTab === 'PIPELINE'
              ? 'bg-white dark:bg-obsidian-750 text-primary shadow-xs font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          )}
        >
          Pipeline & Hubs
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('ACTIVITY')}
          className={clsx(
            'flex-1 py-1.5 text-xs font-medium rounded-lg transition-all',
            mobileTab === 'ACTIVITY'
              ? 'bg-white dark:bg-obsidian-750 text-primary shadow-xs font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          )}
        >
          Live Activity & Fleet
        </button>
      </div>

      {/* Main Operations Command Grid: Consignment Funnel (7 cols) + Hub Command Console (5 cols) */}
      <div className={clsx('space-y-4', mobileTab === 'PIPELINE' ? 'block' : 'hidden lg:block')}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 flex flex-col gsap-dashboard-panel">
            <ConsignmentPipelineCard metrics={metrics} operational={operational} />
          </div>

          <div className="lg:col-span-5 flex flex-col gsap-dashboard-panel">
            <HubTerminalCard />
          </div>
        </div>
      </div>

      {/* Secondary Operations Grid: Real Consignments Audit Stream (8 cols) & Driver Fleet Board (4 cols) */}
      <div className={clsx('space-y-4', mobileTab === 'ACTIVITY' ? 'block' : 'hidden lg:block')}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 flex flex-col gsap-dashboard-panel">
            <RecentActivityStream items={formattedActivities.length > 0 ? formattedActivities : undefined} />
          </div>
          <div className="lg:col-span-4 flex flex-col gsap-dashboard-panel">
            <LiveDriverFleetBoard
              activeDriversCount={metrics.activeDriversCount ?? activeDriversList.length}
              totalVehicles={metrics.totalVehicles ?? 0}
              availableVehicles={metrics.availableVehicles ?? 0}
              maintenanceVehicles={metrics.maintenanceVehicles ?? 0}
              drivers={activeDriversList}
            />
          </div>
        </div>
      </div>

      {/* Temporary Removable Admin-Only Demo Dataset Controls */}
      {user?.role === 'ADMIN' && <DemoDatasetPanel onDataChanged={fetchData} />}

      {/* Developer Danger Zone Controls (Admin Only) */}
      {user?.role === 'ADMIN' && <DeveloperDangerZoneCard onPurged={fetchData} />}
    </div>
  );
};

export default AdminControlCenterPage;
