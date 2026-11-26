import React from 'react';
import {
  Truck,
  BatteryCharging,
  Fuel,
  Clock,
  CheckCircle2,
  Package,
  StopCircle,
} from 'lucide-react';

export interface DriverVehicleStatusProps {
  vehicle?: {
    registrationNumber?: string;
    model?: string;
    type?: string;
    fuelType?: 'ELECTRIC' | 'DIESEL' | 'PETROL' | string;
    capacityKg?: number;
    currentPayloadKg?: number;
    batteryLevelPercent?: number | null;
    fuelLevelPercent?: number | null;
    fuelRemainingLitres?: number | null;
  };
  shift?: {
    status?: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | string;
    startTime?: string;
    elapsedMinutes?: number;
    startOdometerKm?: number | null;
    startFuelOrCharge?: number | null;
    fuelUnit?: 'L' | '%' | string;
  };
  metrics?: {
    totalStops?: number;
    completedStops?: number;
    remainingStops?: number;
    distanceDrivenKm?: number;
  };
  onEndShift?: () => void;
  isShiftActionLoading?: boolean;
}

export const DriverVehicleStatusCard: React.FC<DriverVehicleStatusProps> = ({
  vehicle,
  shift,
  metrics,
  onEndShift,
  isShiftActionLoading = false,
}) => {
  const hasVehicle = Boolean(vehicle && (vehicle.registrationNumber || vehicle.model));
  const isEV = String(vehicle?.fuelType || '').toUpperCase() === 'ELECTRIC';
  const shiftFuelReading = shift?.startFuelOrCharge ?? null;
  const fuelLitres = !isEV ? vehicle?.fuelRemainingLitres ?? shiftFuelReading : null;
  const energyLevel = isEV
    ? (shiftFuelReading ?? vehicle?.batteryLevelPercent ?? null)
    : (vehicle?.fuelLevelPercent ?? null);
  const currentPayload = vehicle?.currentPayloadKg ?? 0;
  const maxCapacity = vehicle?.capacityKg ?? 0;

  const totalStops = metrics?.totalStops ?? 0;
  const completedStops = metrics?.completedStops ?? 0;
  const progressPercent = totalStops > 0 ? Math.round((completedStops / totalStops) * 100) : 0;

  return (
    <div className="bg-surface-lowest dark:bg-obsidian-900 rounded-xl p-4 shadow-xs border border-outline-variant/60 dark:border-obsidian-750 space-y-3.5 transition-colors">
      {/* 1. Header Row: Vehicle Registration & Shift Status */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant/40 dark:border-obsidian-750">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-surface-low dark:bg-obsidian-850 text-on-surface-variant border border-outline-variant/60 dark:border-obsidian-750 flex items-center justify-center">
            <Truck className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-on-surface">
                {vehicle?.registrationNumber || (hasVehicle ? 'Assigned Vehicle' : 'No Vehicle Assigned')}
              </span>
              {vehicle?.type && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-surface-low dark:bg-obsidian-850 border border-outline-variant/60 dark:border-obsidian-750 text-on-surface-variant font-mono">
                  {vehicle.type}
                </span>
              )}
            </div>
            <span className="text-xs text-on-surface-variant block">
              {vehicle?.model || (hasVehicle ? 'Fleet Unit' : 'Contact dispatch for vehicle assignment')}
            </span>
          </div>
        </div>

        {/* Shift Controls: Handover / Clock Out */}
        <div className="flex items-center gap-1.5">
          {onEndShift && (
            <button
              onClick={onEndShift}
              disabled={isShiftActionLoading}
              title="End Shift & Vehicle Handover"
              aria-label="End Shift and Vehicle Handover"
              className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-md text-xs font-medium bg-surface-low dark:bg-obsidian-850 hover:bg-red-50 dark:hover:bg-red-500/15 text-on-surface-variant hover:text-red-600 dark:hover:text-red-400 border border-outline-variant/40 dark:border-obsidian-750 hover:border-red-500/30 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <StopCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span className="hidden sm:inline">End shift</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Fleet Metrics: Energy Gauge & Payload Capacity (only when vehicle is assigned) */}
      {hasVehicle && (
        <div className="grid grid-cols-2 gap-2.5">
          {/* Fuel / Battery Gauge */}
          <div className="p-3 rounded-md bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-on-surface-variant flex items-center gap-1 whitespace-nowrap">
                {isEV ? (
                  <BatteryCharging className="w-3.5 h-3.5 text-emerald-500 shrink-0" strokeWidth={1.5} />
                ) : (
                  <Fuel className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={1.5} />
                )}
                {isEV ? 'Battery' : 'Fuel'}
              </span>
              <span className="font-mono tabular-nums font-semibold text-on-surface whitespace-nowrap">
                {isEV
                  ? energyLevel != null
                    ? `${energyLevel}%`
                    : '—'
                  : fuelLitres != null
                    ? `${fuelLitres} L`
                    : energyLevel != null
                      ? `${energyLevel}%`
                      : '—'}
              </span>
            </div>
            {energyLevel != null ? (
              <div className="w-full bg-surface-lowest dark:bg-obsidian-950 rounded-full h-1.5 overflow-hidden border border-outline-variant/40 dark:border-obsidian-750">
                <div
                  className={`h-full w-full rounded-full origin-left transition-transform duration-500 ${
                    isEV ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ transform: `scaleX(${Math.min(1, Math.max(0, energyLevel / 100))})` }}
                />
              </div>
            ) : shift?.startOdometerKm != null ? (
              <div className="text-xs font-mono tabular-nums text-on-surface-variant truncate">
                Start odo: {shift.startOdometerKm} km
              </div>
            ) : null}
          </div>

          {/* Cargo Capacity Utilization */}
          <div className="p-3 rounded-md bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-on-surface-variant flex items-center gap-1 whitespace-nowrap">
                <Package className="w-3.5 h-3.5 text-on-surface-variant shrink-0" strokeWidth={1.5} />
                Payload
              </span>
              <span className="font-mono tabular-nums font-semibold text-on-surface text-xs whitespace-nowrap">
                {maxCapacity > 0 ? `${currentPayload}/${maxCapacity} kg` : '—'}
              </span>
            </div>
            {maxCapacity > 0 && (
              <div className="w-full bg-surface-lowest dark:bg-obsidian-950 rounded-full h-1.5 overflow-hidden border border-outline-variant/40 dark:border-obsidian-750">
                <div
                  className="h-full w-full rounded-full bg-emerald-600 origin-left transition-transform duration-500"
                  style={{
                    transform: `scaleX(${Math.min(1, currentPayload / maxCapacity)})`,
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Shift Progress Strip */}
      <div className="pt-0.5 flex items-center justify-between text-xs text-on-surface-variant">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          <span>Shift progress:</span>
          <span className="font-mono tabular-nums font-semibold text-on-surface">{progressPercent}%</span>
        </div>
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{completedStops} done</span>
          <span>•</span>
          <span className="text-on-surface font-semibold">
            {metrics?.remainingStops ?? totalStops - completedStops} left
          </span>
        </div>
      </div>
    </div>
  );
};
