import React, { useState, useEffect, useRef } from 'react';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { AdminApi, DeliveriesApi, clearInFlightCache } from '../../api/client';
import { Delivery } from '../../types';
import { mountRealtimeSocket } from '../../utils/socketClient';
import { useRealtimeCatchup } from '../../hooks/useRealtimeCatchup';
import { Button } from '../../components/common/Button';
import {
  Download,
  TrendingUp,
  Package,
  CheckCircle2,
  Navigation,
  Clock,
  Fuel,
  Leaf,
  Layers,
  MapPin,
  RefreshCw,
  Gauge,
  Route as RouteIcon,
  Truck,
  IndianRupee,
  Activity,
} from 'lucide-react';

interface AnalyticsSummaryData {
  totalDeliveries: number;
  completedDeliveries: number;
  activeDeliveries: number;
  failedDeliveries: number;
  unassignedDeliveries: number;
  hasResolvedDeliveries: boolean;
  deliveryCompletionRatePct: number;
  onTimeDeliveryRatePct: number;
  averageDeliveryTimeMin: number | null;
  avgPlannedStopDurationMin: number | null;
  totalOperatingCostInr: number;
  fuelCostPerDeliveryInr: number;
  routeEfficiencyScorePct: number;
  costEfficiencyPct: number;
  vehicleUtilizationRatePct: number;
  cargoLoadPct: number;
  activeCargoKg: number;
  activeCapacityKg: number;
  totalWeightKg: number;
  totalCo2AvoidedKg: number;
  totalDistanceSavedKm: number;
  fuelSavedInr: number;
  fuelSavedLitres: number;
  energySavedKwh: number;
  plannedVsActual: {
    plannedBaselineDistanceKm: number;
    plannedOptimizedDistanceKm: number;
    plannedFuelLitres: number;
    plannedEnergyKwh: number;
    plannedBaselineFuelLitres: number;
    plannedCostInr: number;
    actualDistanceKm: number;
    actualFuelLitres: number;
    actualAvgBatteryUsedPct: number;
    completedShiftsCount: number;
    executedRoutesCount: number;
    distanceVarianceKm: number;
  };
  zoneBreakdown: Array<{ zone: string; count: number; pct: number }>;
  propulsionBreakdown: { electric: number; diesel: number; petrol: number };
  counts: {
    totalVehicles: number;
    availableVehicles: number;
    maintenanceVehicles: number;
    nonRetiredVehicles: number;
    activeVehicles: number;
    nonDraftRoutesCount: number;
  };
}

export const AnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsSummaryData | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const debounceTimerRef = useRef<any>(null);

  const fetchData = async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const [analyticsRes, delivRes] = await Promise.all([
        AdminApi.getAnalytics().catch(() => null),
        DeliveriesApi.list({ limit: 100 }).catch(() => ({ data: { deliveries: [] } })),
      ]);

      if (analyticsRes?.data) {
        setAnalytics(analyticsRes.data);
      }
      setDeliveries(delivRes.data?.deliveries || []);
    } catch (e) {
      console.error('Failed to load operations analytics:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Automatic multi-device catchup across tab switch, screen wake, or socket reconnects
  useRealtimeCatchup(() => {
    clearInFlightCache();
    fetchData({ silent: true });
  });

  useEffect(() => {
    fetchData();

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    return mountRealtimeSocket(token, (socket) => {
      setIsLiveConnected(true);

      const triggerLiveUpdate = () => {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          clearInFlightCache();
          fetchData({ silent: true });
        }, 300);
      };

      socket.on('connect', () => setIsLiveConnected(true));
      socket.on('disconnect', () => setIsLiveConnected(false));

      socket.on('delivery:updated', triggerLiveUpdate);
      socket.on('deliveries:updated', triggerLiveUpdate);
      socket.on('delivery:created', triggerLiveUpdate);
      socket.on('delivery:deleted', triggerLiveUpdate);
      socket.on('route:progress', triggerLiveUpdate);
      socket.on('route:dispatched', triggerLiveUpdate);
      socket.on('route:reordered', triggerLiveUpdate);
      socket.on('route:updated', triggerLiveUpdate);
      socket.on('route:cancelled', triggerLiveUpdate);
      socket.on('deliveries:reassigned', triggerLiveUpdate);
      socket.on('batch:created', triggerLiveUpdate);
      socket.on('batch:updated', triggerLiveUpdate);
      socket.on('batch:deleted', triggerLiveUpdate);
      socket.on('fleet:vehicle_updated', triggerLiveUpdate);
      socket.on('vehicle:updated', triggerLiveUpdate);
      socket.on('driver:updated', triggerLiveUpdate);
      socket.on('demo:seeded', triggerLiveUpdate);
      socket.on('demo:deleted', triggerLiveUpdate);
      socket.on('system:purged', triggerLiveUpdate);

      return () => {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        socket.off('delivery:updated', triggerLiveUpdate);
        socket.off('deliveries:updated', triggerLiveUpdate);
        socket.off('delivery:created', triggerLiveUpdate);
        socket.off('delivery:deleted', triggerLiveUpdate);
        socket.off('route:progress', triggerLiveUpdate);
        socket.off('route:dispatched', triggerLiveUpdate);
        socket.off('route:reordered', triggerLiveUpdate);
        socket.off('route:updated', triggerLiveUpdate);
        socket.off('route:cancelled', triggerLiveUpdate);
        socket.off('deliveries:reassigned', triggerLiveUpdate);
        socket.off('batch:created', triggerLiveUpdate);
        socket.off('batch:updated', triggerLiveUpdate);
        socket.off('batch:deleted', triggerLiveUpdate);
        socket.off('fleet:vehicle_updated', triggerLiveUpdate);
        socket.off('vehicle:updated', triggerLiveUpdate);
        socket.off('driver:updated', triggerLiveUpdate);
        socket.off('demo:seeded', triggerLiveUpdate);
        socket.off('demo:deleted', triggerLiveUpdate);
        socket.off('system:purged', triggerLiveUpdate);
      };
    });
  }, []);

  // Authoritative backend analytics with honest zero fallbacks
  const totalDeliveries = analytics?.totalDeliveries ?? deliveries.length;
  const completedDeliveries =
    analytics?.completedDeliveries ??
    deliveries.filter((d) => d.status === 'COMPLETED').length;
  const inTransitDeliveries =
    analytics?.activeDeliveries ??
    deliveries.filter((d) => d.status === 'OUT_FOR_DELIVERY' || d.status === 'ASSIGNED').length;
  const failedDeliveries =
    analytics?.failedDeliveries ??
    deliveries.filter((d) => d.status === 'FAILED').length;

  const hasResolvedDeliveries =
    analytics?.hasResolvedDeliveries ?? completedDeliveries + failedDeliveries > 0;
  const clearanceRate =
    analytics?.deliveryCompletionRatePct ??
    (totalDeliveries > 0 ? Number(((completedDeliveries / totalDeliveries) * 100).toFixed(1)) : 0);
  const onTimeRatePct = analytics?.onTimeDeliveryRatePct ?? 0;

  const totalOperatingCostInr = analytics?.totalOperatingCostInr ?? 0;
  const totalCo2AvoidedKg = analytics?.totalCo2AvoidedKg ?? 0;
  const totalWeightKg =
    analytics?.totalWeightKg ??
    deliveries.reduce((sum, d) => sum + (d.weightKg || 0), 0);

  // 4 PRD KPIs (D-06)
  const averageDeliveryTimeMin = analytics?.averageDeliveryTimeMin ?? null;
  const avgPlannedStopDurationMin = analytics?.avgPlannedStopDurationMin ?? null;
  const fuelCostPerDeliveryInr = analytics?.fuelCostPerDeliveryInr ?? 0;
  const routeEfficiencyScorePct = analytics?.routeEfficiencyScorePct ?? 0;
  const costEfficiencyPct = analytics?.costEfficiencyPct ?? 0;
  const vehicleUtilizationRatePct = analytics?.vehicleUtilizationRatePct ?? 0;
  const cargoLoadPct = analytics?.cargoLoadPct ?? 0;

  const nonDraftRoutesCount = analytics?.counts?.nonDraftRoutesCount ?? 0;
  const activeVehiclesCount = analytics?.counts?.activeVehicles ?? 0;
  const nonRetiredVehiclesCount = analytics?.counts?.nonRetiredVehicles ?? 0;

  // Planned vs Actual (D-07)
  const pva = analytics?.plannedVsActual ?? {
    plannedBaselineDistanceKm: 0,
    plannedOptimizedDistanceKm: 0,
    plannedFuelLitres: 0,
    plannedEnergyKwh: 0,
    plannedBaselineFuelLitres: 0,
    plannedCostInr: 0,
    actualDistanceKm: 0,
    actualFuelLitres: 0,
    actualAvgBatteryUsedPct: 0,
    completedShiftsCount: 0,
    executedRoutesCount: 0,
    distanceVarianceKm: 0,
  };

  const zoneBreakdown =
    analytics?.zoneBreakdown && analytics.zoneBreakdown.length > 0
      ? analytics.zoneBreakdown
      : Object.entries(
          deliveries.reduce((acc: Record<string, number>, d) => {
            const zone = d.address?.zone || 'Other';
            acc[zone] = (acc[zone] || 0) + 1;
            return acc;
          }, {})
        ).map(([zone, count]) => ({
          zone,
          count,
          pct: totalDeliveries > 0 ? Number(((count / totalDeliveries) * 100).toFixed(1)) : 0,
        }));

  const evVehicles = analytics?.propulsionBreakdown?.electric ?? 0;
  const dieselVehicles = analytics?.propulsionBreakdown?.diesel ?? 0;
  const petrolVehicles = analytics?.propulsionBreakdown?.petrol ?? 0;

  const handleExportCsv = () => {
    const headers = 'OrderReference,Customer,Phone,Zone,WeightKg,Priority,Status\n';
    const rows = deliveries
      .map(
        (d) =>
          `"${d.orderReference}","${d.customer?.name || ''}","${d.customer?.phone || ''}","${
            d.address?.zone || ''
          }",${d.weightKg || 0},"${d.priority}","${d.status}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SmartRoute_Analytics_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const varianceSign = pva.distanceVarianceKm > 0 ? '+' : '';
  const hasShiftTelemetry = pva.completedShiftsCount > 0;
  const plannedDistanceSavedKm = Number(
    Math.max(0, pva.plannedBaselineDistanceKm - pva.plannedOptimizedDistanceKm).toFixed(2)
  );

  return (
    <div className="flex flex-col h-full space-y-4 pb-8">
      {/* Header */}
      <AdminHeader
        title="Operations Analytics & KPI Reporting"
        subtitle="Last-Mile Fleet Performance & Delivery Analytics"
        actions={
          <div className="flex items-center gap-2">
            <div
              data-testid="live-sync-indicator"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-surface-low dark:bg-obsidian-850 text-on-surface border border-outline-variant/60 dark:border-obsidian-750"
              title="Real-time KPI and analytics synchronization active"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span>{isRefreshing ? 'Updating...' : 'Live stream'}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                clearInFlightCache();
                fetchData();
              }}
              data-testid="refresh-analytics"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading || isRefreshing ? 'animate-spin' : ''}`} strokeWidth={1.5} />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleExportCsv}
              data-testid="export-analytics"
              leftIcon={<Download className="w-3.5 h-3.5" strokeWidth={1.5} />}
            >
              Export CSV log
            </Button>
          </div>
        }
      />

      {/* Core Operational KPI Strip (6 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        {/* Card 1: Total Deliveries */}
        <div data-testid="kpi-totalRoutes" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">Total consignments</span>
            <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
            {totalDeliveries}
          </div>
          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
            <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" strokeWidth={1.5} />
            <span>Active manifest</span>
          </div>
        </div>

        {/* Card 2: Completed */}
        <div data-testid="kpi-completedRoutes" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">Completed (POD)</span>
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {completedDeliveries}
          </div>
          <div className="text-[10px] sm:text-[11px] text-on-surface-variant dark:text-zinc-400 truncate">
            <span className="font-mono tabular-nums font-medium text-on-surface dark:text-zinc-200">{clearanceRate.toFixed(1)}%</span> rate
          </div>
        </div>

        {/* Card 3: In Transit */}
        <div data-testid="kpi-activeRoutes" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">Active transit</span>
            <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
            {inTransitDeliveries}
          </div>
          <div className="text-[10px] sm:text-[11px] text-on-surface-variant dark:text-zinc-400 truncate">
            En-route
          </div>
        </div>

        {/* Card 4: SLA On-Time % (Honest 0 / — fallback when no resolved deliveries) */}
        <div data-testid="kpi-onTimeRate" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">On-time SLA</span>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
            {hasResolvedDeliveries ? `${onTimeRatePct.toFixed(1)}%` : '—'}
          </div>
          <div className="text-[10px] sm:text-[11px] text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums truncate">
            {hasResolvedDeliveries ? `${completedDeliveries}/${completedDeliveries + failedDeliveries}` : 'Awaiting PODs'}
          </div>
        </div>

        {/* Card 5: Operating / Fuel Expenditure (non-draft routes) */}
        <div data-testid="kpi-operatingCost" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">Est. operating cost</span>
            <Fuel className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-on-surface-variant shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
            ₹{totalOperatingCostInr.toFixed(0)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-on-surface-variant dark:text-zinc-400 truncate">
            {nonDraftRoutesCount} non-draft route(s)
          </div>
        </div>

        {/* Card 6: CO2 Avoided */}
        <div data-testid="kpi-co2Saved" className="p-3 sm:p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between text-on-surface-variant dark:text-zinc-400">
            <span className="text-[11px] sm:text-xs font-medium truncate">CO₂ saved</span>
            <Leaf className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.5} />
          </div>
          <div data-testid="kpi-value" className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {totalCo2AvoidedKg.toFixed(1)} kg
          </div>
          <div className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
            Emissions abatement
          </div>
        </div>
      </div>

      {/* PRD Efficiency & Utilization KPIs (D-06) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850">
            <Gauge className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
            <span className="text-xs font-medium text-on-surface dark:text-zinc-200">
              PRD fleet efficiency KPIs
            </span>
          </div>
          <span className="text-[11px] font-mono text-on-surface-variant dark:text-zinc-400">
            Excludes draft & cancelled routes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Average Delivery Time */}
          <div className="p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
                Average delivery time
              </span>
              <Clock className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {averageDeliveryTimeMin !== null ? `${averageDeliveryTimeMin} min` : '—'}
            </div>
            <div className="text-[11px] text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums">
              {avgPlannedStopDurationMin !== null
                ? `Planned avg ${avgPlannedStopDurationMin} min/stop`
                : 'Awaiting completed PODs'}
            </div>
          </div>

          {/* Fuel Cost per Delivery */}
          <div data-testid="kpi-fuelEfficiency" className="p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
                Fuel cost per delivery
              </span>
              <IndianRupee className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
            </div>
            <div data-testid="kpi-value" className="text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              ₹{fuelCostPerDeliveryInr.toFixed(0)}
            </div>
            <div className="text-[11px] text-on-surface-variant dark:text-zinc-400">
              {completedDeliveries > 0 ? 'per completed POD' : 'per consignment'}
            </div>
          </div>

          {/* Route Efficiency Score */}
          <div data-testid="kpi-routeEfficiency" className="p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
                Route efficiency score
              </span>
              <RouteIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
            </div>
            <div data-testid="kpi-value" className="text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {routeEfficiencyScorePct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums">
              Distance reduction • {costEfficiencyPct.toFixed(1)}% cost gain
            </div>
          </div>

          {/* Vehicle Utilization Rate */}
          <div data-testid="kpi-avgUtilization" className="p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
                Vehicle utilization rate
              </span>
              <Truck className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
            </div>
            <div data-testid="kpi-value" className="text-2xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {vehicleUtilizationRatePct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums">
              {activeVehiclesCount}/{nonRetiredVehiclesCount} active • {cargoLoadPct.toFixed(1)}% cargo load
            </div>
          </div>
        </div>
      </div>

      {/* Planned vs Actual Performance Section (D-07) */}
      <div data-testid="charts-container" className="p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850">
              <Activity className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
              <span className="text-xs font-medium text-on-surface dark:text-zinc-200">
                Planned vs. actual performance
              </span>
            </div>
            <span className="text-xs text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums">
              Executed routes ({pva.executedRoutesCount}) vs. completed shifts ({pva.completedShiftsCount})
            </span>
          </div>

          {!hasShiftTelemetry && (
            <span className="px-2.5 py-1 rounded-md border border-amber-500/20 bg-amber-500/10 text-[11px] font-mono text-amber-700 dark:text-amber-300">
              Awaiting completed shift telemetry
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Planned Baseline vs Optimized Distance */}
          <div data-testid="chart-planned-vs-actual-distance" className="p-3.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1">
            <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
              Planned distance (opt / base)
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {pva.plannedOptimizedDistanceKm.toFixed(1)} km
            </div>
            <div className="text-[11px] font-mono tabular-nums text-on-surface-variant dark:text-zinc-400">
              Baseline: {pva.plannedBaselineDistanceKm.toFixed(1)} km ({plannedDistanceSavedKm} km saved)
            </div>
          </div>

          {/* Actual Odometer Distance */}
          <div data-testid="chart-actual-distance" className="p-3.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1">
            <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
              Actual shift distance
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {pva.actualDistanceKm.toFixed(1)} km
            </div>
            <div className="text-[11px] font-mono tabular-nums text-on-surface-variant dark:text-zinc-400">
              {hasShiftTelemetry
                ? `Variance vs planned: ${varianceSign}${pva.distanceVarianceKm.toFixed(1)} km`
                : '0 shifts logged'}
            </div>
          </div>

          {/* Planned Fuel / EV Energy */}
          <div data-testid="chart-planned-energy" className="p-3.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1">
            <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
              Planned energy & cost
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {pva.plannedFuelLitres.toFixed(1)} L{pva.plannedEnergyKwh > 0 ? ` / ${pva.plannedEnergyKwh.toFixed(1)} kWh` : ''}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-on-surface-variant dark:text-zinc-400">
              Est. cost: ₹{pva.plannedCostInr.toFixed(0)} (Base {pva.plannedBaselineFuelLitres.toFixed(1)} L)
            </div>
          </div>

          {/* Actual Fuel & Battery Telemetry */}
          <div data-testid="chart-fuel-efficiency" className="p-3.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1">
            <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-400">
              Actual fuel / battery used
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white">
              {pva.actualFuelLitres.toFixed(1)} L{pva.actualAvgBatteryUsedPct > 0 ? ` • ${pva.actualAvgBatteryUsedPct.toFixed(1)}% EV` : ''}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-on-surface-variant dark:text-zinc-400">
              {hasShiftTelemetry
                ? `Across ${pva.completedShiftsCount} completed shift(s)`
                : 'Awaiting driver shift clock-out'}
            </div>
          </div>
        </div>
      </div>

      {/* Analytical Detail Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Zone Distribution Breakdown (7 cols) */}
        <div className="lg:col-span-7 p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
              <h3 className="text-sm font-semibold text-on-surface dark:text-white">Consignment density by urban zone</h3>
            </div>
            <span className="text-xs text-on-surface-variant dark:text-zinc-400 font-mono tabular-nums">
              Total cargo: {totalWeightKg.toFixed(1)} kg
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {zoneBreakdown.length === 0 ? (
              <div className="py-6 text-center text-xs text-on-surface-variant dark:text-zinc-400 font-mono">
                No zone consignment records found.
              </div>
            ) : (
              zoneBreakdown.map(({ zone, count, pct }) => (
                <div key={zone} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-on-surface dark:text-zinc-200">{zone}</span>
                    <span className="font-mono tabular-nums text-on-surface-variant dark:text-zinc-400">
                      {count} stops ({Math.round(pct)}%)
                    </span>
                  </div>
                  <div className="w-full bg-surface-low dark:bg-obsidian-950 rounded-full h-1.5 overflow-hidden border border-outline-variant/40 dark:border-obsidian-750">
                    <div
                      className="bg-emerald-600 h-1.5 w-full rounded-full origin-left transition-transform duration-300"
                      style={{ transform: `scaleX(${Math.min(1, pct / 100)})` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Fleet Propulsion & Asset Utilization (5 cols) */}
        <div className="lg:col-span-5 p-4 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-3.5">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
            <h3 className="text-sm font-semibold text-on-surface dark:text-white">Fleet propulsion breakdown</h3>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center pt-1">
            <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 block">Electric</span>
              <span className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white block mt-0.5">{evVehicles}</span>
              <span className="text-[11px] text-on-surface-variant dark:text-zinc-400 block">Zero emission</span>
            </div>
            <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-300 block">Diesel</span>
              <span className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white block mt-0.5">{dieselVehicles}</span>
              <span className="text-[11px] text-on-surface-variant dark:text-zinc-400 block">Heavy cargo</span>
            </div>
            <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
              <span className="text-xs font-medium text-on-surface-variant dark:text-zinc-300 block">Petrol / bikes</span>
              <span className="text-xl font-semibold font-mono tabular-nums text-on-surface dark:text-white block mt-0.5">{petrolVehicles}</span>
              <span className="text-[11px] text-on-surface-variant dark:text-zinc-400 block">Express</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 text-xs text-on-surface-variant dark:text-zinc-400 space-y-1">
            <div className="font-medium text-on-surface dark:text-zinc-200">Dispatch routing policy</div>
            <p className="text-[11px] leading-relaxed">
              Vehicles are matched to zone density and cargo weight thresholds. Electric vehicles are prioritized for dense urban clusters to lower operating costs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
