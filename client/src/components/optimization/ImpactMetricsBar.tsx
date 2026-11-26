import React from 'react';
import { RouteDeltas, RouteMetrics } from '../../types/route';
import { Button } from '../common/Button';
import {
  Navigation,
  Clock,
  IndianRupee,
  Leaf,
  CheckCircle2,
  Send,
  TrendingDown,
} from 'lucide-react';

export interface ImpactMetricsBarProps {
  deltas?: RouteDeltas;
  baselineMetrics?: RouteMetrics;
  optimizedMetrics?: RouteMetrics;
  unassignedCount?: number;
  isDispatched?: boolean;
  onTriggerDispatch?: () => void;
}

export const ImpactMetricsBar: React.FC<ImpactMetricsBarProps> = ({
  deltas,
  baselineMetrics,
  optimizedMetrics,
  unassignedCount = 0,
  isDispatched = false,
  onTriggerDispatch,
}) => {
  const hasOptimized = Boolean(optimizedMetrics && deltas);

  const distanceBaseline = baselineMetrics?.totalDistanceKm ?? 0;
  const distanceOpt = optimizedMetrics?.totalDistanceKm ?? 0;
  const distanceSaved = deltas?.distanceSavedKm ?? Math.max(distanceBaseline - distanceOpt, 0);
  const distancePct = deltas?.percentDistanceReduction ?? (distanceBaseline > 0 ? (distanceSaved / distanceBaseline) * 100 : 0);

  const durationBaseline = baselineMetrics?.totalDurationMin ?? 0;
  const durationOpt = optimizedMetrics?.totalDurationMin ?? 0;
  const durationSaved = deltas?.timeSavedMin ?? Math.max(durationBaseline - durationOpt, 0);
  const durationPct = deltas?.percentTimeReduction ?? (durationBaseline > 0 ? (durationSaved / durationBaseline) * 100 : 0);

  const costBaseline = baselineMetrics?.costInr ?? 0;
  const costOpt = optimizedMetrics?.costInr ?? 0;
  const costSaved = deltas?.costSavedInr ?? Math.max(costBaseline - costOpt, 0);

  const co2Avoided = deltas?.co2AvoidedKg ?? (distanceSaved > 0 ? Math.max(distanceSaved * 0.22, 0) : 0);
  const slaCertainty = optimizedMetrics?.onTimeCertaintyPercent ?? 99.2;
  const stopsCount = optimizedMetrics?.stopsCount ?? 0;

  return (
    <div className="space-y-3">
      {/* 5 Impact Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Card 1: Distance Reduction */}
        <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Distance</span>
            <Navigation className="w-4 h-4 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums leading-tight">
              {hasOptimized
                ? `${distanceOpt.toFixed(1)} `
                : baselineMetrics?.totalDistanceKm != null
                ? `${baselineMetrics.totalDistanceKm.toFixed(1)} `
                : '— '}
              <span className="text-xs font-sans text-slate-500 font-normal">km</span>
            </div>
            {hasOptimized ? (
              distanceSaved > 0.02 ? (
                <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                  <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="tabular-nums">-{distanceSaved.toFixed(1)} km (-{distancePct.toFixed(1)}%)</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-slate-500 font-mono font-normal">
                  Optimal sequence
                </div>
              )
            ) : (
              <div className="text-xs text-slate-400 font-mono mt-1">
                Awaiting run
              </div>
            )}
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            Baseline: {distanceBaseline > 0 ? `${distanceBaseline.toFixed(1)} km` : '—'}
          </span>
        </div>

        {/* Card 2: Drive Time Saved */}
        <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Drive time</span>
            <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums leading-tight">
              {hasOptimized
                ? `${durationOpt} `
                : baselineMetrics?.totalDurationMin != null
                ? `${baselineMetrics.totalDurationMin} `
                : '— '}
              <span className="text-xs font-sans text-slate-500 font-normal">min</span>
            </div>
            {hasOptimized ? (
              durationSaved > 0.1 ? (
                <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                  <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="tabular-nums">-{durationSaved.toFixed(0)} min (-{durationPct.toFixed(1)}%)</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-slate-500 font-mono font-normal">
                  Optimal time
                </div>
              )
            ) : (
              <div className="text-xs text-slate-400 font-mono mt-1">
                Awaiting run
              </div>
            )}
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            Baseline: {durationBaseline > 0 ? `${durationBaseline.toFixed(0)} min` : '—'}
          </span>
        </div>

        {/* Card 3: Fuel & Energy Cost Saved */}
        <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Operating cost</span>
            <IndianRupee className="w-4 h-4 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums leading-tight">
              {hasOptimized
                ? `₹${costOpt.toLocaleString('en-IN')}`
                : baselineMetrics?.costInr != null
                ? `₹${baselineMetrics.costInr.toLocaleString('en-IN')}`
                : '—'}
            </div>
            {hasOptimized ? (
              costSaved > 0.5 ? (
                <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                  <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="tabular-nums">₹{costSaved.toLocaleString('en-IN')} saved</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-slate-500 font-mono font-normal">
                  Verified optimal
                </div>
              )
            ) : (
              <div className="text-xs text-slate-400 font-mono mt-1">
                Awaiting run
              </div>
            )}
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            Baseline: {costBaseline > 0 ? `₹${costBaseline.toLocaleString('en-IN')}` : '—'}
          </span>
        </div>

        {/* Card 4: Carbon Avoided */}
        <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">CO2 avoided</span>
            <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums leading-tight">
              {hasOptimized ? `${co2Avoided.toFixed(1)} ` : '— '}
              <span className="text-xs font-sans text-slate-500 font-normal">kg</span>
            </div>
            <div className="flex items-center gap-1 mt-1 text-xs text-slate-500 font-normal">
              <span>{hasOptimized ? 'Calculated reduction' : 'Emissions model'}</span>
            </div>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            Emissions baseline
          </span>
        </div>

        {/* Card 5: Stops & SLA Certainty */}
        <div className="col-span-2 md:col-span-1 p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">SLA & stops</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums leading-tight">
              {hasOptimized ? `${slaCertainty.toFixed(1)}% ` : '— '}
              <span className="text-xs font-sans text-slate-500 font-normal">on-time</span>
            </div>
            <div className="flex items-center gap-1 mt-1 text-xs text-slate-500 font-mono">
              <span>{hasOptimized ? `${stopsCount} manifest stops` : '— stops'}</span>
            </div>
          </div>
          <div className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <span>Unassigned:</span>
            {hasOptimized ? (
              unassignedCount > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">{unassignedCount} parcels</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">0 unassigned</span>
              )
            ) : (
              <span className="text-slate-400">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Master Dispatch Route Banner */}
      <div className="p-4 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-2 h-2 rounded-full ${
              isDispatched
                ? 'bg-emerald-500'
                : hasOptimized
                ? 'bg-emerald-500'
                : 'bg-slate-400'
            }`}
          />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {isDispatched
              ? 'Route dispatched • Active in driver mobile HUD'
              : hasOptimized
              ? (deltas?.isImproved
                ? 'Optimization ready • Verified efficiency improvements'
                : 'Route verified optimal • Ready for dispatch')
              : 'Manifest sequence ready • Ready for dispatch'}
          </span>
        </div>

        {onTriggerDispatch && (
          <Button
            size="sm"
            variant="primary"
            disabled={isDispatched}
            onClick={onTriggerDispatch}
            className="rounded-md"
            leftIcon={<Send className="w-3.5 h-3.5" strokeWidth={1.5} />}
          >
            {isDispatched
              ? 'Dispatched'
              : hasOptimized
              ? (deltas?.isImproved
                ? 'Dispatch optimized route'
                : 'Dispatch route (already optimal)')
              : 'Dispatch current route'}
          </Button>
        )}
      </div>
    </div>
  );
};
