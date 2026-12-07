import React, { useState, useEffect } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import { IAuditLog } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';

export const AuditTrail: React.FC = () => {
  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAuditLogs({
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
      });
      setLogs(res.logs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.userName.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.entityType.toLowerCase().includes(q) ||
      (log.entityId && log.entityId.toLowerCase().includes(q))
    );
  });

  const ACTION_COLORS: Record<string, string> = {
    CREATE_INCOME: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VOID_INCOME: 'bg-red-50 text-red-700 border-red-200',
    CREATE_EXPENSE: 'bg-slate-100 text-slate-700 border-slate-200',
    VOID_EXPENSE: 'bg-red-50 text-red-700 border-red-200',
    CREATE_PENDING: 'bg-sky-50 text-sky-700 border-sky-200',
    CONVERT_PENDING: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CREATE_MEMBER: 'bg-slate-100 text-[#0D0E10] border-slate-200',
    UPDATE_MEMBER: 'bg-slate-100 text-[#0D0E10] border-slate-200',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
              Immutable Audit Trail (क्रिया नोंदी व सुरक्षिता)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
              <ShieldCheck className="h-3 w-3" />
              TAMPER PROOF
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographically logged records of every donation issued, expense recorded, or financial void.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:outline-none focus:border-[#0D0E10]"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATE_INCOME">Income Created (पावती)</option>
            <option value="VOID_INCOME">Income Voided (पावती रद्द)</option>
            <option value="CREATE_EXPENSE">Expense Created (खर्च)</option>
            <option value="VOID_EXPENSE">Expense Voided</option>
            <option value="CONVERT_PENDING">Pending Converted</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit trail by user, action, entity..."
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <MandairyLogoLoader size="md" label="Loading Audit Trail..." />
        ) : filteredLogs.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            No audit logs recorded for this criteria.
          </div>
        ) : (
          <>
            {/* Mobile Audit Log Cards */}
            <div className="md:hidden space-y-3 max-h-[58vh] overflow-y-auto">
              {filteredLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                return (
                  <div
                    key={log.id}
                    className="rounded-[2px] border border-slate-200 bg-[#FAFAFA] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <span
                          className={`inline-block rounded-[2px] px-2 py-0.5 text-[10px] font-bold border ${
                            ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {log.action}
                        </span>
                        <p className="text-xs font-extrabold text-[#0D0E10] truncate">{log.userName}</p>
                        <p className="text-[11px] text-slate-500">
                          {log.entityType}
                          {log.entityId ? ` (${log.entityId.substring(0, 10)})` : ''}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 text-right shrink-0 tabular-nums">
                        {new Date(log.timestamp).toLocaleDateString('en-IN')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/80 pt-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        IP: {log.ipAddress || '127.0.0.1'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="rounded-[2px] border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0D0E10] cursor-pointer"
                      >
                        {isExpanded ? 'Hide Payload' : 'View Payload'}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="rounded-[2px] bg-[#0D0E10] p-3 font-mono text-[10px] overflow-x-auto text-[#10B981]">
                        <pre>{JSON.stringify(log.details, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Audit Table */}
            <div className="hidden md:block max-h-[54vh] min-h-[260px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pl-3 pr-3 whitespace-nowrap">Timestamp</th>
                    <th className="py-3 pr-3 whitespace-nowrap">Action</th>
                    <th className="py-3 pr-3 whitespace-nowrap">User / Actor</th>
                    <th className="py-3 pr-3 whitespace-nowrap">Target Entity</th>
                    <th className="py-3 pr-3 whitespace-nowrap">IP Address</th>
                    <th className="py-3 pr-3 text-right whitespace-nowrap">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredLogs.map((log) => {
                    const isExpanded = expandedLogId === log.id;
                    return (
                      <React.Fragment key={log.id}>
                        <tr className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 pr-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                                ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-bold text-[#0D0E10]">{log.userName}</td>
                          <td className="py-3 pr-3">
                            <span className="font-semibold text-slate-700">{log.entityType}</span>{' '}
                            {log.entityId && (
                              <span className="font-mono text-[10px] text-slate-400">
                                ({log.entityId.substring(0, 10)})
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                            {log.ipAddress || '127.0.0.1'}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer transition-colors"
                            >
                              {isExpanded ? 'Hide Payload' : 'View Payload'}
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#0D0E10] text-slate-200">
                            <td colSpan={6} className="p-4">
                              <div className="rounded-xl bg-black/50 border border-slate-800 p-3.5 font-mono text-[11px] overflow-x-auto text-[#10B981]">
                                <pre>{JSON.stringify(log.details, null, 2)}</pre>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
