import React from 'react';
import { ArrowRight, Package, MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface ConsignmentActivityItem {
  id: string;
  orderReference: string;
  recipientOrAction: string;
  zone: string;
  timestamp: string;
  status: string;
  weightKg?: number;
}

interface RecentActivityStreamProps {
  items?: ConsignmentActivityItem[];
}

export const RecentActivityStream: React.FC<RecentActivityStreamProps> = ({ items = [] }) => {
  const displayList = items;

  return (
    <div className="panel-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 space-y-4 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent manifest activity</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Live manifest updates and dispatch event logs</p>
        </div>
        <Link
          to="/admin/audit-logs"
          className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium flex items-center gap-1"
        >
          <span>Audit log</span>
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </Link>
      </div>

      {/* Table List or Clean Empty State */}
      {displayList.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800/80 rounded-lg">
          <Package className="w-8 h-8 text-slate-400/60 mx-auto mb-2" strokeWidth={1.5} />
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200">No consignment events recorded today</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manifest dispatches, status transitions, and driver completions will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800/80">
                <th className="pb-2.5 font-medium">Consignment</th>
                <th className="pb-2.5 font-medium hidden sm:table-cell">Destination zone</th>
                <th className="pb-2.5 font-medium hidden md:table-cell">Time</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 font-medium text-right">Cargo weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {displayList.map((row, idx) => {
                const normalizedStatus =
                  row.status.toLowerCase().includes('complete') || row.status.toLowerCase().includes('success')
                    ? 'Completed'
                    : row.status.toLowerCase().includes('transit')
                    ? 'In transit'
                    : row.status.toLowerCase().includes('fail')
                    ? 'Failed'
                    : row.status;

                const dotColor =
                  normalizedStatus === 'Completed'
                    ? 'bg-emerald-500'
                    : normalizedStatus === 'In transit'
                    ? 'bg-blue-500'
                    : normalizedStatus === 'Failed'
                    ? 'bg-rose-500'
                    : 'bg-amber-500';

                return (
                  <tr key={row.id || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Order Reference & Description */}
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 border border-slate-200 dark:border-slate-700/80">
                          <Package className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-slate-100 block font-mono text-xs">
                            {row.orderReference}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 block truncate max-w-[190px]">
                            {row.recipientOrAction}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Destination Zone */}
                    <td className="py-2.5 text-slate-700 dark:text-slate-200 font-medium text-xs hidden sm:table-cell">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                        <span>{row.zone}</span>
                      </div>
                    </td>

                    {/* Dispatch Time */}
                    <td className="py-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs hidden md:table-cell">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                        <span>{row.timestamp}</span>
                      </div>
                    </td>

                    {/* Status Indicator */}
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        {normalizedStatus}
                      </span>
                    </td>

                    {/* Cargo Weight */}
                    <td className="py-2.5 text-right font-medium text-slate-700 dark:text-slate-200 font-mono tabular-nums text-xs">
                      {row.weightKg ? `${row.weightKg.toFixed(1)} kg` : 'Standard'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
