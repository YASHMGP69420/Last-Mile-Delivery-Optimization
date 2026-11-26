import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Layers,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Route,
  Activity,
} from 'lucide-react';

interface ConsignmentPipelineCardProps {
  metrics: {
    totalDeliveries?: number;
    activeDeliveries?: number;
    completedDeliveries?: number;
    failedDeliveries?: number;
  };
  operational: {
    unassignedDeliveries?: number;
    activeBatches?: number;
    activeRoutes?: number;
  };
}

export const ConsignmentPipelineCard: React.FC<ConsignmentPipelineCardProps> = ({
  metrics,
  operational,
}) => {
  const navigate = useNavigate();

  const total = metrics.totalDeliveries ?? 0;
  const unassigned = operational.unassignedDeliveries ?? 0;
  const inTransit = metrics.activeDeliveries ?? 0;
  const completed = metrics.completedDeliveries ?? 0;
  const exceptions = metrics.failedDeliveries ?? 0;
  const batched = Math.max(0, total - unassigned - inTransit - completed - exceptions);

  const stages = [
    {
      label: 'Unassigned',
      count: unassigned,
      color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
      icon: Package,
      desc: 'Awaiting batching',
    },
    {
      label: 'Batched',
      count: batched,
      color: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80',
      icon: Layers,
      desc: 'Ensemble staging',
    },
    {
      label: 'In transit',
      count: inTransit,
      color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20',
      icon: Truck,
      desc: 'Active road delivery',
    },
    {
      label: 'Delivered',
      count: completed,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      icon: CheckCircle2,
      desc: 'Completed stop',
    },
    {
      label: 'Exceptions',
      count: exceptions,
      color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
      icon: AlertTriangle,
      desc: 'Re-attempt / issue',
    },
  ];

  // Calculate real lifecycle progress ratios from actual data
  const totalCount = total > 0 ? total : 1;
  const unassignedPct = total > 0 ? Math.round((unassigned / totalCount) * 100) : 0;
  const inTransitPct = total > 0 ? Math.round((inTransit / totalCount) * 100) : 0;
  const completedPct = total > 0 ? Math.round((completed / totalCount) * 100) : 0;
  const exceptionsPct = total > 0 ? Math.round((exceptions / totalCount) * 100) : 0;
  const batchedPct = total > 0 ? Math.max(0, 100 - unassignedPct - inTransitPct - completedPct - exceptionsPct) : 0;

  return (
    <div className="panel-card rounded-xl p-5 flex flex-col justify-between space-y-5 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">Consignment lifecycle</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Operational pipeline and stage breakdown across active dispatches
          </p>
        </div>

        <button
          onClick={() => navigate('/admin/optimizer')}
          className="self-start sm:self-auto px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center space-x-1.5 transition-colors"
        >
          <Route className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Optimize pending</span>
        </button>
      </div>

      {/* 5-Stage Horizontal Progression Funnel */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          return (
            <div
              key={idx}
              className="bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-lg p-3 flex flex-col justify-between space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {st.label}
                </span>
                <span className={`p-1 rounded-md border ${st.color}`}>
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                </span>
              </div>

              <div>
                <span className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums font-mono">
                  {st.count}
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                  {st.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Pipeline Distribution Progress Bar */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1.5 text-slate-700 dark:text-slate-300 font-medium">
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
            <span>Consignment distribution</span>
          </div>
          <div className="font-mono text-slate-500 dark:text-slate-400 text-xs">
            <span className="text-slate-900 dark:text-slate-100 font-semibold">{total}</span> total consignments
          </div>
        </div>

        {/* Real Segmented Progress Bar */}
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden flex border border-slate-200 dark:border-slate-800/80">
          {total > 0 ? (
            <>
              {completedPct > 0 && <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${completedPct}%` }} title={`Completed: ${completedPct}%`} />}
              {inTransitPct > 0 && <div className="bg-slate-500 dark:bg-slate-400 h-full transition-all duration-300" style={{ width: `${inTransitPct}%` }} title={`In transit: ${inTransitPct}%`} />}
              {batchedPct > 0 && <div className="bg-slate-400 dark:bg-slate-600 h-full transition-all duration-300" style={{ width: `${batchedPct}%` }} title={`Batched: ${batchedPct}%`} />}
              {unassignedPct > 0 && <div className="bg-amber-500/80 h-full transition-all duration-300" style={{ width: `${unassignedPct}%` }} title={`Unassigned: ${unassignedPct}%`} />}
              {exceptionsPct > 0 && <div className="bg-rose-500 h-full transition-all duration-300" style={{ width: `${exceptionsPct}%` }} title={`Exceptions: ${exceptionsPct}%`} />}
            </>
          ) : (
            <div className="bg-slate-200 dark:bg-slate-800 h-full w-full" />
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-slate-700 dark:text-slate-300 font-medium">Delivered ({completed})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500" />
            <span className="text-slate-700 dark:text-slate-300 font-medium">In transit ({inTransit})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-slate-700 dark:text-slate-300 font-medium">Unassigned ({unassigned})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
