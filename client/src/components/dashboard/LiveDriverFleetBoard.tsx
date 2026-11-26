import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Truck, ArrowRight } from 'lucide-react';

interface LiveDriverFleetBoardProps {
  activeDriversCount?: number;
  totalVehicles?: number;
  availableVehicles?: number;
  maintenanceVehicles?: number;
  drivers?: Array<{
    name: string;
    vehicleId?: string;
    type?: string;
    status: string;
  }>;
}

export const LiveDriverFleetBoard: React.FC<LiveDriverFleetBoardProps> = ({
  activeDriversCount = 0,
  totalVehicles = 0,
  availableVehicles = 0,
  maintenanceVehicles = 0,
  drivers = [],
}) => {
  const navigate = useNavigate();

  return (
    <div className="panel-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 flex flex-col justify-between space-y-4 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-slate-700/80">
            <Users className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Fleet operators</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active shift duty</p>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 font-mono tabular-nums">
          {activeDriversCount} on duty
        </span>
      </div>

      {/* 2 Stat Metrics Grid */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Available vehicles</span>
          <span className="text-xl font-semibold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block tabular-nums">
            {availableVehicles}
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Total fleet</span>
          <span className="text-xl font-semibold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block tabular-nums">
            {totalVehicles}
          </span>
        </div>
      </div>

      {/* Driver Roster Snippet or Honest Empty State */}
      <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
          Active couriers
        </span>

        {drivers.length > 0 ? (
          <div className="space-y-1.5">
            {drivers.map((d, i) => {
              const normalizedStatus =
                d.status.toLowerCase().includes('transit')
                  ? 'In transit'
                  : d.status.toLowerCase().includes('duty')
                  ? 'On duty'
                  : d.status.toLowerCase().includes('avail')
                  ? 'Available'
                  : d.status;

              const isTransit = normalizedStatus === 'In transit';

              return (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 text-xs min-h-[36px]"
                >
                  <div className="space-y-0.5">
                    <span className="font-medium text-slate-900 dark:text-slate-200 block">{d.name}</span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Truck className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                      {d.vehicleId || 'Assigned'}{d.type ? ` • ${d.type}` : ''}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                      isTransit
                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {normalizedStatus}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-4 text-center border border-dashed border-slate-200 dark:border-slate-800/80 rounded-lg">
            <p className="text-xs text-slate-500 dark:text-slate-400">No couriers currently on route</p>
          </div>
        )}
      </div>

      {/* Action Link */}
      <button
        onClick={() => navigate('/admin/drivers')}
        className="w-full py-2 px-3 rounded-md bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700/80 transition-colors"
      >
        <span>Drivers roster</span>
        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
};
