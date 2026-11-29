import React, { useState, useEffect } from 'react';
import { AdminApi } from '../../api/client';
import { AdminHeader } from '../../components/layout/AdminHeader';
import {
  FileText,
  Search,
  Filter,
  RotateCw,
  Activity,
  Calendar,
  User,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { useIsMobile } from '../../hooks/useIsMobile';

export const AuditLogsPage: React.FC = () => {
  const isMobile = useIsMobile();
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const params: Record<string, any> = { limit: 100 };
      if (roleFilter) params.actorRole = roleFilter;
      if (typeFilter) params.type = typeFilter;
      const res = await AdminApi.getAuditLogs(params);
      setLogs(res.data.logs || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [roleFilter, typeFilter]);

  return (
    <div className="space-y-4">
      <AdminHeader
        title="System Audit Logs"
        subtitle="Immutable operational and administrative ledger documenting system mutations"
        actions={
          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-surface-lowest border border-outline-variant text-on-surface focus:outline-none"
            >
              <option value="">All Actor Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="FLEET_MANAGER">FLEET_MANAGER</option>
              <option value="DRIVER">DRIVER</option>
              <option value="SYSTEM">SYSTEM</option>
            </select>

            <Button variant="outline" size="sm" onClick={fetchLogs} isLoading={isLoading}>
              <RotateCw className="w-3.5 h-3.5 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {isMobile ? (
        /* Mobile Audit Event Timeline Cards */
        <div className="flex flex-col gap-2.5 pb-16">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-on-surface-variant bg-surface-lowest dark:bg-obsidian-900 rounded-xl border border-outline-variant/60">
              <RotateCw className="w-5 h-5 animate-spin mx-auto text-emerald-600 mb-2" strokeWidth={1.5} />
              Loading audit records...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-on-surface-variant bg-surface-lowest dark:bg-obsidian-900 rounded-xl border border-outline-variant/60">
              No audit records matching criteria.
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log._id || log.id}
                onClick={() => setSelectedLog(log)}
                className="p-3.5 rounded-xl border border-outline-variant/60 dark:border-obsidian-750 bg-surface-lowest dark:bg-obsidian-900 space-y-2 shadow-xs cursor-pointer hover:border-emerald-500/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-surface-low border border-outline-variant/60 text-on-surface">
                    {log.type}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-on-surface-variant">
                    {new Date(log.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                <p className="text-xs font-medium text-on-surface">{log.action}</p>
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/30">
                  <span>{log.actorId?.name || log.actorRole} ({log.actorRole})</span>
                  <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                    Inspect <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Desktop Audit Log Table */
        <div className="rounded-xl bg-surface-lowest dark:bg-obsidian-900 border border-outline-variant/60 dark:border-obsidian-750 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-surface-low dark:bg-obsidian-850 text-on-surface-variant font-medium border-b border-outline-variant/60 dark:border-obsidian-750 text-xs">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Actor</th>
                  <th className="py-2.5 px-4">Event classification</th>
                  <th className="py-2.5 px-4">Action summary</th>
                  <th className="py-2.5 px-4">Target entity</th>
                  <th className="py-2.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 dark:divide-obsidian-750">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-on-surface-variant">
                      <RotateCw className="w-6 h-6 animate-spin mx-auto text-emerald-600 dark:text-emerald-400 mb-2" strokeWidth={1.5} />
                      Querying immutable audit ledger...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-on-surface-variant">
                      No audit records matching criteria.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log._id || log.id}
                      className="hover:bg-surface-low/50 dark:hover:bg-obsidian-850/60 transition-colors cursor-pointer"
                      onClick={() => setSelectedLog(log)}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[11px] text-on-surface-variant whitespace-nowrap">
                        {new Date(log.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-on-surface">{log.actorId?.name || log.actorRole}</div>
                        <div className="text-[11px] font-mono text-on-surface-variant">{log.actorRole}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-surface-low dark:bg-obsidian-850 border border-outline-variant/60 dark:border-obsidian-750 text-on-surface font-medium">
                          {log.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-on-surface max-w-sm truncate">{log.action}</td>
                      <td className="py-2.5 px-4 text-on-surface-variant font-mono text-[11px]">
                        {log.metadata?.entity || 'System'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium flex items-center gap-1 ml-auto text-xs cursor-pointer"
                        >
                          Inspect <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Audit Log Details */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Audit Event Inspector"
        subtitle="Immutable transaction proof and actor signature"
        maxWidth="lg"
        footer={
          <Button size="sm" variant="outline" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        }
      >
        {selectedLog && (
          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-on-surface-variant block text-[11px] font-medium">Action</span>
              <span className="font-semibold text-on-surface text-sm">{selectedLog.action}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
                <span className="text-on-surface-variant block text-[11px] font-medium">Actor</span>
                <span className="text-on-surface font-mono font-medium">{selectedLog.actorId?.name || selectedLog.actorRole}</span>
              </div>
              <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
                <span className="text-on-surface-variant block text-[11px] font-medium">Timestamp</span>
                <span className="text-on-surface font-mono tabular-nums text-[11px]">{new Date(selectedLog.at).toISOString()}</span>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-on-surface-variant block text-[11px] font-medium mb-1">
                Raw event payload
              </span>
              <pre className="p-3.5 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/60 dark:border-obsidian-750 text-[11px] font-mono text-on-surface overflow-x-auto max-h-48">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
