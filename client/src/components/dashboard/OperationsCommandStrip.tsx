import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Package, Layers, Truck, TrendingUp, ArrowRight } from 'lucide-react';
import { useStaggerEntrance } from '../common/MotionPrimitives';

interface OperationsCommandStripProps {
  metrics: {
    totalDeliveries?: number;
    activeDeliveries?: number;
    completedDeliveries?: number;
    failedDeliveries?: number;
    onTimeDeliveryRate?: number;
    activeDriversCount?: number;
    totalVehicles?: number;
    availableVehicles?: number;
    totalFleetUtilization?: number;
  };
  operational: {
    activeRoutes?: number;
    activeBatches?: number;
    unassignedDeliveries?: number;
    totalDistanceSavedKm?: number;
    fuelSavedInr?: number;
    fuelSavedLitres?: number;
    energySavedKwh?: number;
    actualDistanceDrivenKm?: number;
    actualFuelUsedLitres?: number;
  };
}

export const OperationsCommandStrip: React.FC<OperationsCommandStripProps> = ({
  metrics,
  operational,
}) => {
  const totalDeliveries = metrics.totalDeliveries ?? 0;
  const unassigned = operational.unassignedDeliveries ?? 0;
  const completed = metrics.completedDeliveries ?? 0;
  const activeRoutes = operational.activeRoutes ?? 0;
  const activeBatches = operational.activeBatches ?? 0;
  const availableVehicles = metrics.availableVehicles ?? 0;
  const totalVehicles = metrics.totalVehicles ?? 0;
  const activeDrivers = metrics.activeDriversCount ?? 0;
  const onTimeRate = metrics.onTimeDeliveryRate ?? 0;
  const distanceSaved = operational.totalDistanceSavedKm ?? 0;
  const fuelSaved = operational.fuelSavedInr ?? 0;
  const fuelSavedLitres = operational.fuelSavedLitres ?? 0;
  const energySavedKwh = operational.energySavedKwh ?? 0;
  const actualKm = operational.actualDistanceDrivenKm ?? 0;

  const stripRef = useRef<HTMLDivElement>(null);
  useStaggerEntrance(stripRef, '.gsap-stagger', [totalDeliveries, activeRoutes, availableVehicles]);

  return (
    <div ref={stripRef} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Consignment Volume */}
      <Link
        to="/admin/deliveries"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Consignments today
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
            <Package className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
            {totalDeliveries}
          </div>
          <div className="flex items-center space-x-2 text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            <span className="text-amber-600 dark:text-amber-400 font-medium">{unassigned} unassigned</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-slate-500 dark:text-slate-400">{completed} delivered</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span>Deliveries manifest</span>
          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 2. Dispatch Batches & Routes */}
      <Link
        to="/admin/batches"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active dispatches
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
            <Layers className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
              {activeRoutes}
            </span>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">routes active</span>
          </div>
          <div className="flex items-center space-x-2 text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{activeBatches} batches staged</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-slate-500 dark:text-slate-400">Central hub</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span>Dispatch batches</span>
          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 3. Fleet & Driver Readiness */}
      <Link
        to="/admin/fleets"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Fleet capacity
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
            <Truck className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
              {availableVehicles}
            </span>
            <span className="text-base font-normal text-slate-400 dark:text-slate-500 font-mono">/ {totalVehicles}</span>
          </div>
          <div className="flex items-center space-x-2 text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{activeDrivers} drivers active</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-slate-500 dark:text-slate-400">Ready for dispatch</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span>Fleet assets</span>
          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 4. Optimization, Distance & Fuel Savings */}
      <Link
        to="/admin/optimizer"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Fuel & distance saved
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
            <TrendingUp className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-3">
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono tracking-tight tabular-nums">
              {distanceSaved} km
            </span>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              {onTimeRate}% SLA
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            <span>
              <strong className="text-slate-900 dark:text-slate-100 font-medium font-mono">{fuelSavedLitres} L</strong>
              {energySavedKwh > 0 ? ` + ${energySavedKwh} kWh` : ''} saved
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">₹{fuelSaved.toLocaleString('en-IN')}</span>
            {actualKm > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="font-mono text-xs">{actualKm} km logged</span>
              </>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span>Route optimizer</span>
          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>
    </div>
  );
};
