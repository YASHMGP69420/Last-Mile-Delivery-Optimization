import React from 'react';
import { BaselineEvaluationResult, OptimizationResult, VehicleAssignment } from '../../types/route';
import { Button } from '../common/Button';
import { injectDeviceLocationIntoUrl } from '../../utils/googleMaps';
import {
  Navigation,
  Clock,
  Fuel,
  Zap,
  IndianRupee,
  MapPin,
  Route,
  ExternalLink,
  Send,
  ArrowRight,
  TrendingDown,
  CheckCircle2,
  Package,
  Layers,
  RotateCcw,
  Truck,
  User,
  RefreshCw,
} from 'lucide-react';

export interface CurrentRouteCardProps {
  baseline: BaselineEvaluationResult | null;
  isLoading?: boolean;
  optResult?: OptimizationResult | null;
  onDispatchCurrent?: () => void;
  onDispatchAssignment?: (routeId: string, vehicleId?: string, driverId?: string) => void;
  onRunOptimization?: () => void;
  isOptimizing?: boolean;
  isDispatched?: boolean;
  vehicleAssignments?: VehicleAssignment[];
  onChangeVehicle?: (binIndex: number) => void;
  onChangeDriver?: (binIndex: number) => void;
}

export const CurrentRouteCard: React.FC<CurrentRouteCardProps> = ({
  baseline,
  isLoading = false,
  optResult = null,
  onDispatchCurrent,
  onDispatchAssignment,
  onRunOptimization,
  isOptimizing = false,
  isDispatched = false,
  vehicleAssignments = [],
  onChangeVehicle,
  onChangeDriver,
}) => {
  // When neither baseline nor optResult is present, render the stationary reserved skeleton card
  // rather than returning null. This guarantees zero layout shift (CLS < 0.05 per D-01).
  if (!baseline && !optResult) {
    return (
      <section
        aria-label="Current Route Loading Placeholder"
        className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 min-h-[290px] flex flex-col justify-between animate-pulse motion-reduce:animate-none"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800" />
            <div className="space-y-1.5">
              <div className="h-4 w-48 bg-slate-100 dark:bg-slate-800 rounded" />
              <div className="h-3 w-72 bg-slate-100/60 dark:bg-slate-850 rounded" />
            </div>
          </div>
          <div className="h-6 w-24 bg-slate-100 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 bg-slate-50 dark:bg-slate-950/60 rounded-md p-3 space-y-2 border border-slate-200 dark:border-slate-800/80"
            >
              <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
        <div className="h-9 w-full bg-slate-100/60 dark:bg-slate-850 rounded-md" />
      </section>
    );
  }

  const metrics = baseline?.metrics;
  const isElectric = Boolean(metrics?.isElectric || metrics?.fuelUnit === 'kWh');
  const hasOptimized = Boolean(optResult && optResult.optimized);

  // When optimization result exists, use optResult.baseline.metrics as the true pre-optimization baseline
  const effectiveBaselineMetrics = (hasOptimized && optResult?.baseline?.metrics)
    ? optResult.baseline.metrics
    : metrics;

  // Optimized comparison metrics
  const optMetrics = optResult?.optimized?.metrics;
  const optDist = optMetrics?.totalDistanceKm ?? 0;
  const optDur = optMetrics?.totalDurationMin ?? 0;
  const optServiceTime = optMetrics?.serviceDurationMin ?? 0;
  const optDrivingTime = (optMetrics as any)?.drivingTimeMin != null
    ? (optMetrics as any).drivingTimeMin
    : (optDur > 0 && optServiceTime > 0)
    ? Math.max(optDur - optServiceTime, 0)
    : optDur;
  const optCost = optMetrics?.costInr ?? 0;
  const optFuel = optMetrics?.fuelConsumed ?? 0;

  // Baseline comparison metrics
  const baseDist = effectiveBaselineMetrics?.totalDistanceKm ?? 0;
  const baseDur = effectiveBaselineMetrics?.totalDurationMin ?? 0;
  const baseServiceTime = effectiveBaselineMetrics?.serviceDurationMin ?? 0;
  const baseDrivingTime = (effectiveBaselineMetrics as any)?.drivingTimeMin != null
    ? (effectiveBaselineMetrics as any).drivingTimeMin
    : (baseDur > 0 && baseServiceTime > 0)
    ? Math.max(baseDur - baseServiceTime, 0)
    : baseDur;
  const baseCost = effectiveBaselineMetrics?.costInr ?? 0;
  const baseFuel = effectiveBaselineMetrics?.fuelConsumed ?? 0;
  const fuelUnit = metrics?.fuelUnit || 'L';

  // Savings deltas
  const deltas = optResult?.deltas;
  const distSaved = deltas?.distanceSavedKm ?? Math.max(baseDist - optDist, 0);
  const timeSaved = deltas?.timeSavedMin ?? Math.max(baseDur - optDur, 0);
  const driveTimeSaved = Math.max(baseDrivingTime - optDrivingTime, 0);
  const costSaved = deltas?.costSavedInr ?? Math.max(baseCost - optCost, 0);
  const fuelSaved = (deltas as any)?.fuelSaved ?? Math.max(baseFuel - optFuel, 0);
  const isImproved = deltas?.isImproved ?? (distSaved > 0 || timeSaved > 0 || costSaved > 0);

  const formatHoursMins = (minutes: number) => {
    if (!minutes || minutes <= 0) return '0 min';
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins} min`;
  };

  return (
    <div className="bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
      {/* 1. Header Bar */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300">
            <Navigation className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Current Route — Before Optimization
              </h2>
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded-md border font-medium ${
                  hasOptimized
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                }`}
              >
                {isLoading
                  ? 'Evaluating...'
                  : hasOptimized
                  ? 'Baseline audit'
                  : 'Live baseline'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live evaluation using road-network matrix, fleet vehicle efficiency, and current delivery sequence.
            </p>
          </div>
        </div>

        {/* Google Maps Shortcut for Current Route */}
        {baseline?.googleMapsUrls?.currentRoute && (
          <a
            href={injectDeviceLocationIntoUrl(baseline.googleMapsUrls.currentRoute)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-decoration-none shadow-xs"
            title="Open Current Unoptimized Route in Google Maps"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            <span>Open Current Route in Google Maps</span>
          </a>
        )}
      </div>

      {/* 2. Key Metrics Grid */}
      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 bg-white dark:bg-slate-900/90">
        {/* Total Road Distance */}
        <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
            <span className="font-medium">Total distance</span>
            <Navigation className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
          </div>
          <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {isLoading ? '...' : `${baseDist.toFixed(1)} km`}
          </div>
          <span className="text-xs text-slate-400 block mt-0.5">
            Actual road network
          </span>
        </div>

        {/* Driving & Total Time */}
        <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
            <span className="font-medium">Driving time</span>
            <Clock className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
          </div>
          <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {isLoading ? '...' : `${Math.round(baseDrivingTime)} min`}
          </div>
          <span className="text-xs text-slate-400 block mt-0.5">
            Total Est: {isLoading ? '...' : formatHoursMins(baseDur)}
          </span>
        </div>

        {/* Estimated Arrival */}
        <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
            <span className="font-medium">Estimated arrival</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          </div>
          <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {isLoading ? '...' : metrics?.estimatedArrival || '—'}
          </div>
          <span className="text-xs text-slate-400 block mt-0.5">
            Departing {metrics?.departureTime || '09:00 AM'}
          </span>
        </div>

        {/* Fuel / Energy Consumption & Cost */}
        <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1">
            <span className="font-medium">
              {isElectric ? 'Energy consumption' : 'Fuel consumption'}
            </span>
            {isElectric ? (
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
            ) : (
              <Fuel className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            )}
          </div>
          <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {isLoading ? '...' : `${baseFuel.toFixed(2)} ${fuelUnit}`}
          </div>
          <span className="text-xs text-slate-400 block mt-0.5 font-mono">
            Est. cost: ₹{baseCost.toFixed(2)}
          </span>
        </div>
      </div>

      {/* 3. Starting & Ending Location Strip */}
      {metrics && (
        <div className="px-4 py-2.5 bg-slate-50/60 dark:bg-slate-950/40 border-t border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
            <span>
              <strong>Starting:</strong> {metrics.startingLocation?.name || 'Depot'} ({metrics.startingLocation?.address || 'Origin'})
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium">
              {metrics.stopsCount} deliveries ({metrics.totalPayloadKg} kg)
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span>
              <strong>Ending:</strong> {metrics.endingLocation?.name || 'Depot'} (Return Depot)
            </span>
          </div>
        </div>
      )}

      {/* 4. Before vs After Optimization Comparison Table (Appears after optimization) */}
      {hasOptimized && (
        <div className="p-4 bg-slate-50/40 dark:bg-slate-950/20 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                Performance Comparison: Current Route vs Optimized Route
              </h3>
            </div>
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded-md border font-medium ${
                isImproved
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {isImproved ? 'SAVINGS VERIFIED' : 'CURRENT ROUTE ALREADY OPTIMAL'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800/80 rounded-md overflow-hidden bg-white dark:bg-slate-900/90">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <tr>
                  <th className="py-2.5 px-3">Metric</th>
                  <th className="py-2.5 px-3">Current Route (Baseline)</th>
                  <th className="py-2.5 px-3">Optimized Route</th>
                  <th className="py-2.5 px-3">Difference / Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-xs">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Total Distance</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{baseDist.toFixed(2)} km</td>
                  <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-semibold">{optDist.toFixed(2)} km</td>
                  <td className="py-2.5 px-3">
                    {distSaved > 0.01 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} /> -{distSaved.toFixed(2)} km ({((distSaved / (baseDist || 1)) * 100).toFixed(1)}%)
                      </span>
                    ) : (
                      <span className="text-slate-400">0.00 km (Optimal)</span>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Driving Time</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{Math.round(baseDrivingTime)} min</td>
                  <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-semibold">
                    {Math.round(optDrivingTime)} min
                  </td>
                  <td className="py-2.5 px-3">
                    {driveTimeSaved > 0.1 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} /> -{driveTimeSaved.toFixed(0)} min ({((driveTimeSaved / (baseDrivingTime || 1)) * 100).toFixed(1)}%)
                      </span>
                    ) : (
                      <span className="text-slate-400">0 min (Optimal)</span>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Total Estimated Time</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{formatHoursMins(baseDur)}</td>
                  <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-semibold">{formatHoursMins(optDur)}</td>
                  <td className="py-2.5 px-3">
                    {timeSaved > 0.1 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">-{formatHoursMins(timeSaved)} ({((timeSaved / (baseDur || 1)) * 100).toFixed(1)}%)</span>
                    ) : (
                      <span className="text-slate-400">Identical duration</span>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">
                    {isElectric ? 'Energy Consumption' : 'Fuel Consumption'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                    {baseFuel.toFixed(2)} {fuelUnit}
                  </td>
                  <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-semibold">
                    {optFuel.toFixed(2)} {fuelUnit}
                  </td>
                  <td className="py-2.5 px-3">
                    {fuelSaved > 0.01 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        -{fuelSaved.toFixed(2)} {fuelUnit} ({((fuelSaved / (baseFuel || 1)) * 100).toFixed(1)}%)
                      </span>
                    ) : (
                      <span className="text-slate-400">0.00 {fuelUnit}</span>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">Operating Cost</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">₹{baseCost.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-semibold">₹{optCost.toFixed(2)}</td>
                  <td className="py-2.5 px-3">
                    {costSaved > 0.05 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} /> ₹{costSaved.toFixed(2)} saved ({((costSaved / (baseCost || 1)) * 100).toFixed(1)}%)
                      </span>
                    ) : (
                      <span className="text-slate-400">₹0.00 (Optimal)</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4.5 Vehicle Assignment Display (shown after optimization) */}
      {vehicleAssignments && vehicleAssignments.length > 0 && (
        <div className="p-4 bg-slate-50/40 dark:bg-slate-950/20 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 mb-3">
            <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              Auto-Assigned Fleet
            </h3>
            {vehicleAssignments.length > 1 && (
              <span className="text-xs font-mono px-2 py-0.5 rounded-md border bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 font-medium">
                Split across {vehicleAssignments.length} vehicles
              </span>
            )}
          </div>
          {vehicleAssignments.length > 1 && (
            <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-md px-3 py-2 mb-3">
              Batch split across {vehicleAssignments.length} vehicles for capacity — review each route below before dispatch.
            </div>
          )}
          <div className="space-y-2">
            {vehicleAssignments.map((va, idx) => (
              <div
                key={va.binIndex ?? idx}
                className="p-3 rounded-md bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <Truck className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-xs text-slate-900 dark:text-slate-100">{va.vehiclePlate}</span>
                      <span className="text-xs text-slate-400">{va.makeModel}</span>
                      {va.utilizationPercent != null && (
                        <span className={`text-xs font-mono font-medium px-1.5 py-0.5 rounded-md border ${
                          va.utilizationPercent >= 90
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                            : va.utilizationPercent >= 75
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                        }`}>
                          {va.utilizationPercent}% load
                        </span>
                      )}
                    </div>
                    {va.driverName && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <User className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                        <span className="text-xs text-slate-400 font-mono">
                          {va.driverName}
                          {va.driverLicenseNumber && ` · ${va.driverLicenseNumber}`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid={`dispatch-route-${va.routeId || (va as any).route?._id || (va as any).route?.id}`}
                    onClick={() => {
                      const rId = va.routeId || (va as any).route?._id || (va as any).route?.id;
                      if (onDispatchAssignment && rId) {
                        onDispatchAssignment(rId, va.vehicleId, va.driverId);
                      } else if (onDispatchCurrent) {
                        onDispatchCurrent();
                      }
                    }}
                    className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-emerald-500/10 transition-colors"
                    title="Dispatch this vehicle route"
                  >
                    <Send className="w-3 h-3" strokeWidth={1.5} />
                    Dispatch
                  </button>
                  {onChangeVehicle && (
                    <button
                      type="button"
                      onClick={() => onChangeVehicle(va.binIndex ?? idx)}
                      className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Override vehicle selection"
                    >
                      <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                      Change vehicle
                    </button>
                  )}
                  {onChangeDriver && va.driverId && (
                    <button
                      type="button"
                      onClick={() => onChangeDriver(va.binIndex ?? idx)}
                      className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Override driver assignment"
                    >
                      <User className="w-3 h-3" strokeWidth={1.5} />
                      Change driver
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Bottom Action Bar */}
      <div className="p-3 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          <span>
            {hasOptimized
              ? (isImproved
                ? 'Optimization complete. Ready to dispatch from header or impact bar below.'
                : 'Current route is verified optimal. Ready to dispatch.')
              : 'Ready to evaluate, optimize, or dispatch from the controls above.'}
          </span>
        </div>
      </div>
    </div>
  );
};
