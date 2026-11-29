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
    <div ref={stripRef} className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
      {/* 1. Consignment Volume */}
      <Link
        to="/admin/deliveries"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
            Consignments today
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
            <Package className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-2 sm:my-3">
          <div className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
            {totalDeliveries}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
            <span className="text-amber-600 dark:text-amber-400 font-medium">{unassigned} ready</span>
            <span>•</span>
            <span>{completed} done</span>
          </div>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span className="truncate">Manifest</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 2. Dispatch Batches & Routes */}
      <Link
        to="/admin/batches"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
            Active dispatches
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
            <Layers className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-2 sm:my-3">
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
              {activeRoutes}
            </span>
            <span className="text-[10px] sm:text-xs font-normal text-slate-500 dark:text-slate-400">routes</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{activeBatches} batches</span>
            <span>•</span>
            <span>Central hub</span>
          </div>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span className="truncate">Batches</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 3. Fleet & Driver Readiness */}
      <Link
        to="/admin/fleets"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
            Fleet capacity
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
            <Truck className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-2 sm:my-3">
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tracking-tight tabular-nums">
              {availableVehicles}
            </span>
            <span className="text-xs sm:text-base font-normal text-slate-400 dark:text-slate-500 font-mono">/ {totalVehicles}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{activeDrivers} drivers</span>
            <span>•</span>
            <span>Ready</span>
          </div>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span className="truncate">Fleet</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>

      {/* 4. Optimization, Distance & Fuel Savings */}
      <Link
        to="/admin/optimizer"
        className="gsap-stagger card-hover-lift panel-card rounded-xl p-4 flex flex-col justify-between border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 group transition-colors duration-150"
      >
        <div className="flex items-start justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
            Fuel & distance saved
          </span>
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
            <TrendingUp className="w-4 h-4" strokeWidth={1.5} />
          </div>
        </div>

        <div className="my-2 sm:my-3">
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono tracking-tight tabular-nums truncate">
              {distanceSaved} km
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
            <span className="font-mono text-emerald-600 dark:text-emerald-400">₹{fuelSaved.toLocaleString('en-IN')}</span>
            <span>•</span>
            <span>{onTimeRate}% SLA</span>
          </div>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
          <span className="truncate">Optimizer</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 transform group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
        </div>
      </Link>
    </div>
  );
};
