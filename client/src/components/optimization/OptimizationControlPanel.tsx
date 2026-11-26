import React, { useState } from 'react';
import {
  OptimizationConfig,
  StrategyPreset,
  TrafficScenario,
  VehiclePreference,
  RouteStop,
} from '../../types/route';
import { DeliveryBatch } from '../../types';
import { Button } from '../common/Button';
import {
  Sliders,
  Route,
  ChevronDown,
  ChevronUp,
  MapPin,
  Layers,
  Radio,
} from 'lucide-react';

export interface OptimizationControlPanelProps {
  batches?: DeliveryBatch[];
  selectedBatchId?: string;
  onSelectBatch?: (batchId: string) => void;
  batch: DeliveryBatch | null;
  stops: RouteStop[];
  onReorderStops: (startIndex: number, endIndex: number) => void;
  config: OptimizationConfig;
  activePreset: StrategyPreset;
  onApplyPreset: (preset: StrategyPreset) => void;
  onUpdateWeight: (key: keyof OptimizationConfig['weights'], value: number) => void;
  onUpdateScenario: (scenario: TrafficScenario) => void;
  onUpdateMaxIterations: (iterations: number) => void;
  onUpdateVehiclePreference: (pref: VehiclePreference) => void;
  isOptimizing: boolean;
  optimizationProgress: number;
  onRunOptimization: () => void;
  onPushReorderedSequence?: () => void;
  isPushingReorder?: boolean;
  isDispatched?: boolean;
}

export const OptimizationControlPanel: React.FC<OptimizationControlPanelProps> = ({
  batches = [],
  selectedBatchId = '',
  onSelectBatch,
  batch,
  stops,
  onReorderStops,
  config,
  activePreset,
  onApplyPreset,
  onUpdateWeight,
  onUpdateScenario,
  onUpdateMaxIterations,
  onUpdateVehiclePreference,
  isOptimizing,
  optimizationProgress,
  onRunOptimization,
  onPushReorderedSequence,
  isPushingReorder = false,
  isDispatched = false,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Total stop payload calculation
  const totalWeightKg = stops.reduce((acc, s) => acc + (s.weightKg || 0), 0);

  const moveStop = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex >= 0 && targetIndex < stops.length) {
      onReorderStops(index, targetIndex);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Batch Selection & Route Parameters Card */}
      <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-3">
        {/* Dropdown to select a batch */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="optimization-batch-select" className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
              <span>Select dispatch batch</span>
            </label>
            {batch?.status && (
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                {batch.code} • {batch.status}
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="optimization-batch-select"
              data-testid="optimization-batch-select"
              aria-label="Select dispatch batch"
              value={selectedBatchId}
              onChange={(e) => onSelectBatch?.(e.target.value)}
              className="w-full h-9 pl-3 pr-8 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 font-sans text-xs font-medium text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-colors"
            >
              {batches.length > 0 ? (
                <>
                  <option value="" disabled={Boolean(selectedBatchId)}>
                    Select a batch to optimize...
                  </option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name} ({Array.isArray(b.deliveryIds) ? b.deliveryIds.length : 0} stops)
                    </option>
                  ))}
                </>
              ) : (
                <option value="">No dispatch batches available</option>
              )}
            </select>
          </div>
        </div>

        {/* Dynamic Route Info - only when batch is selected */}
        {batch ? (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate block">
                  {batch.depot?.name || 'Rasulgarh Logistics Hub'}
                </span>
                <span className="text-xs text-slate-500 font-mono truncate block">
                  Closed-loop TSP • Origin & return
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800/60 font-mono">
              <div>
                <span className="text-xs text-slate-400 block font-sans">
                  Schedule / shift
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                  {batch.date ? new Date(batch.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Today'}{batch.shift ? ` • ${batch.shift}` : ''}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-sans">
                  Active manifest
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {stops.length} deliveries ({totalWeightKg.toFixed(1)} kg)
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            Please select a batch from the dropdown above to view consignments and optimize route stops.
          </div>
        )}
      </div>

      {/* 2. Optimization Strategy & Sliders Card */}
      <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <Sliders className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block">
                Routing strategy & parameters
              </span>
              <span className="text-xs text-slate-400">
                Bounded 2-Opt local search tuning
              </span>
            </div>
          </div>
        </div>

        {/* Traffic & Vehicle Allocation Controls */}
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center justify-between w-full text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 py-1"
          >
            <span>Routing parameters</span>
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} /> : <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3 pt-2">
              {/* Max 2-Opt Iterations */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Max 2-Opt iterations</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                    {config.maxIterations}
                  </span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="2000"
                  step="100"
                  value={config.maxIterations}
                  onChange={(e) => onUpdateMaxIterations(Number(e.target.value))}
                  className="w-full accent-emerald-600 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              {/* Traffic Multiplier Scenario */}
              <div className="space-y-1">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-medium block">
                  Deterministic traffic scenario
                </label>
                <select
                  value={config.trafficScenario}
                  onChange={(e) => onUpdateScenario(e.target.value as TrafficScenario)}
                  className="w-full h-9 px-3 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="FREE_FLOW">FREE_FLOW (1.0x baseline speed)</option>
                  <option value="MORNING_RUSH">MORNING_RUSH (1.8x peak commute)</option>
                  <option value="EVENING_PEAK">EVENING_PEAK (2.2x corridor rush)</option>
                  <option value="MONSOON_RAIN">MONSOON_RAIN (1.5x rain slowdown)</option>
                  <option value="WEEKEND">WEEKEND (1.1x moderate pace)</option>
                </select>
              </div>

              {/* Vehicle Propulsion Preference */}
              <div className="space-y-1">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-medium block">
                  Propulsion allocation priority
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onUpdateVehiclePreference('EV_PREFERRED')}
                    className={`py-1.5 px-2 rounded-md font-medium text-center border transition-colors ${
                      config.vehiclePreference === 'EV_PREFERRED'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                    }`}
                  >
                    EV preferred
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateVehiclePreference('COST_OPTIMAL')}
                    className={`py-1.5 px-2 rounded-md font-medium text-center border transition-colors ${
                      config.vehiclePreference === 'COST_OPTIMAL'
                        ? 'bg-slate-200 dark:bg-slate-800 border-slate-400 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                    }`}
                  >
                    Cost optimal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Run Optimization CTA */}
        <div className="pt-2">
          <Button
            variant="primary"
            className="w-full py-2.5 text-xs font-semibold flex items-center justify-center gap-2 rounded-md"
            onClick={onRunOptimization}
            data-testid={`optimize-batch-${batch?.id || (batch as any)?._id || 'btn'}`}
            isLoading={isOptimizing}
            leftIcon={<Route className="w-4 h-4" strokeWidth={1.5} />}
          >
            {isOptimizing ? `Optimizing route (${optimizationProgress}%)` : 'Optimize route'}
          </Button>

          {isOptimizing && (
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 w-full origin-left transition-transform duration-200"
                style={{ transform: `scaleX(${Math.min(1, Math.max(0, optimizationProgress / 100))})` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Delivery Manifest Sequence Manager */}
      <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <Layers className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block">
                Delivery manifest sequence
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Ordered waypoints ({stops.length} stops)
              </span>
            </div>
          </div>
          {onPushReorderedSequence && (
            <Button
              size="sm"
              variant="primary"
              className="py-1 px-2.5 text-xs font-semibold rounded-md"
              onClick={onPushReorderedSequence}
              isLoading={isPushingReorder}
              leftIcon={<Radio className="w-3.5 h-3.5" strokeWidth={1.5} />}
            >
              {isDispatched ? 'Sync sequence to driver' : 'Push to driver handheld'}
            </Button>
          )}
        </div>

        {/* Start Depot */}
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium text-[10px] flex items-center justify-center">
              D
            </span>
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Origin: {batch?.depot?.name || 'Central Logistics Hub'}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Departure: {config?.departureTime || '09:00 AM'}
              </span>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-medium">DEPOT</span>
        </div>

        {/* Stops List with up/down controls */}
        {stops.length === 0 ? (
          <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700 dark:text-slate-300">No delivery stops in manifest</p>
            <p className="text-xs">
              {batch
                ? 'This batch currently has no assigned delivery stops.'
                : 'Select a dispatch batch from the dropdown above to load and sequence stops.'}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {stops.map((stop, idx) => (
              <div
                key={stop.deliveryId || idx}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex items-center justify-between text-xs gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium text-[10px] flex items-center justify-center">
                    {stop.sequenceOrder || idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                        {stop.recipientName || stop.orderReference || `Stop #${idx + 1}`}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded shrink-0 border ${
                          stop.priority === 'Urgent'
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300'
                            : stop.priority === 'Cold Chain'
                            ? 'bg-sky-500/10 border-sky-500/20 text-sky-700 dark:text-sky-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {stop.priority || 'Standard'}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 truncate block font-mono">
                      {stop.streetAddress || stop.zone || 'Bhubaneswar'} • {stop.weightKg ?? 0} kg
                    </span>
                  </div>
                </div>

                {/* Resequence Buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStop(idx, 'up')}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-500"
                    title="Move Up"
                  >
                    <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === stops.length - 1}
                    onClick={() => moveStop(idx, 'down')}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-500"
                    title="Move Down"
                  >
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Return Depot */}
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium text-[10px] flex items-center justify-center">
              D
            </span>
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Return: {batch?.depot?.name || 'Central Logistics Hub'}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Closed-loop return
              </span>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-medium">DEPOT</span>
        </div>
      </div>
    </div>
  );
};
