import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Calendar,
  X,
  Lock,
  ArrowUpRight,
  Eye,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { IUtsav, UtsavStatus, UserRole } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';

interface UtsavManagerProps {
  utsavs: IUtsav[];
  onRefresh: () => void;
  onSelectActiveUtsav: (utsav: IUtsav) => void;
  onNavigateToTab?: (tab: NavTab) => void;
}

export const UtsavManager: React.FC<UtsavManagerProps> = ({
  utsavs,
  onRefresh,
  onSelectActiveUtsav,
  onNavigateToTab,
}) => {
  const { hasRole, mandal } = useAuth();
  const [selectedId, setSelectedId] = useState<string>(
    () => utsavs.find((u) => u.status === UtsavStatus.RUNNING)?.id || utsavs[0]?.id || ''
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('250000');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (utsavs.length > 0 && !utsavs.some((u) => u.id === selectedId)) {
      setSelectedId(utsavs.find((u) => u.status === UtsavStatus.RUNNING)?.id || utsavs[0].id);
    }
  }, [utsavs, selectedId]);

  const entitlements = getPlanEntitlements(mandal);
  const utsavLimitReached =
    entitlements.maxUtsavs !== null && utsavs.length >= entitlements.maxUtsavs;
  const canManageUtsavs = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER
  );
  const canChangeStatus = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN
  );

  const focusedUtsav = utsavs.find((u) => u.id === selectedId) || utsavs[0] || null;
  const focusedCollected = Number(focusedUtsav?.collected || 0);
  const focusedSpent = Number(focusedUtsav?.spent || 0);
  const focusedBalance = focusedCollected - focusedSpent;
  const focusedBudget = Number(focusedUtsav?.budget || 0);
  const focusedGoalPct =
    focusedBudget > 0 ? Math.min(100, Math.round((focusedCollected / focusedBudget) * 100)) : 0;

  const handleCreateUtsav = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !startDate || !endDate) return;

    setIsSubmitting(true);
    try {
      await api.createUtsav({
        name: name.trim(),
        startDate,
        endDate,
        budget: Number(budget) || 0,
        description: description.trim(),
        status: UtsavStatus.RUNNING,
      });

      setShowCreateModal(false);
      setName('');
      setDescription('');
      setErrorMsg(null);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create utsav');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: UtsavStatus) => {
    setErrorMsg(null);
    try {
      await api.updateUtsav(id, { status });
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update utsav');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Cycle Selector & Action Workspace */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>{entitlements.planId} Plan</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#0D0E10] tabular-nums">
                {utsavs.length} / {entitlements.maxUtsavs ?? 'Unlimited'} Festival Ledgers
              </span>
            </div>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
              Festivals &amp; Utsav Cycles
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {entitlements.maxUtsavs !== null && onNavigateToTab && (
              <button
                type="button"
                onClick={() => onNavigateToTab('billing')}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAFA] px-4 py-2 text-xs font-bold text-[#059669] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Unlock Unlimited (GROWTH)</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}

            {canManageUtsavs &&
              (utsavLimitReached && onNavigateToTab ? (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('billing')}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Limit Reached · Upgrade</span>
                </button>
              ) : (
                <button
                  id="btn-create-utsav"
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Create Festival</span>
                </button>
              ))}
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-800 ml-3 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Horizontal Festival Cycle Cards */}
        {utsavs.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {utsavs.map((utsav) => {
              const isSelected = focusedUtsav?.id === utsav.id;
              return (
                <button
                  key={utsav.id}
                  type="button"
                  onClick={() => setSelectedId(utsav.id)}
                  className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#0D0E10] bg-[#0D0E10] text-white shadow-xs'
                      : 'border-slate-200 bg-[#FAFAFA] text-[#0D0E10] hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <p className="text-xs font-extrabold truncate">{utsav.name}</p>
                  <p
                    className={`mt-1 font-mono text-[10px] tabular-nums truncate ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {new Date(utsav.startDate).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className={isSelected ? 'text-[#D2F801]' : 'text-[#10B981]'}>
                      {utsav.status}
                    </span>
                    <span className="font-mono tabular-nums">
                      ₹{Math.round((utsav.collected || 0) / 1000)}k
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#FAFAFA] py-10 text-center text-xs text-slate-500">
            No festivals created yet. Click <strong>Create Festival</strong> to start your first Utsav ledger.
          </div>
        )}

        {/* 6-Column KPI Summary Strip for Selected Festival */}
        {focusedUtsav && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Target Budget
                </p>
                <p className="mt-1 font-mono text-base font-extrabold text-[#0D0E10] tabular-nums">
                  ₹{focusedBudget.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Collected
                </p>
                <p className="mt-1 font-mono text-base font-extrabold text-[#10B981] tabular-nums">
                  ₹{focusedCollected.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Expenses
                </p>
                <p className="mt-1 font-mono text-base font-extrabold text-red-600 tabular-nums">
                  ₹{focusedSpent.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Net Surplus
                </p>
                <p className="mt-1 font-mono text-base font-extrabold text-[#0D0E10] tabular-nums">
                  ₹{focusedBalance.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Goal Achieved
                </p>
                <p className="mt-1 font-mono text-base font-extrabold text-[#0D0E10] tabular-nums">
                  {focusedGoalPct}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Status
                </p>
                <p
                  className={`mt-1 text-sm font-extrabold uppercase tracking-wide ${
                    focusedUtsav.status === UtsavStatus.RUNNING
                      ? 'text-[#059669]'
                      : focusedUtsav.status === UtsavStatus.UPCOMING
                      ? 'text-sky-700'
                      : 'text-slate-600'
                  }`}
                >
                  {focusedUtsav.status}
                </p>
              </div>
            </div>

            {/* Featured Focused Utsav Action Card */}
            <div className="rounded-2xl border border-slate-300 bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-base font-extrabold text-[#0D0E10] truncate">
                  {focusedUtsav.name}
                </h3>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
                    {new Date(focusedUtsav.startDate).toLocaleDateString('en-IN')} –{' '}
                    {new Date(focusedUtsav.endDate).toLocaleDateString('en-IN')}
                  </span>
                  {focusedUtsav.description && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-md">{focusedUtsav.description}</span>
                    </>
                  )}
                </p>
                <div className="pt-1 max-w-md">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#10B981]"
                      style={{ width: `${focusedGoalPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectActiveUtsav(focusedUtsav)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Open Dashboard</span>
                </button>

                {onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('reports')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Audit Reports</span>
                  </button>
                )}

                {canChangeStatus && (
                  <>
                    {focusedUtsav.status !== UtsavStatus.RUNNING && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(focusedUtsav.id, UtsavStatus.RUNNING)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Set Running</span>
                      </button>
                    )}
                    {focusedUtsav.status !== UtsavStatus.COMPLETED && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(focusedUtsav.id, UtsavStatus.COMPLETED)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <span>Mark Completed</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Consolidated All Campaigns Ledger Table */}
      {utsavs.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0D0E10] font-heading">All Festival Campaigns</h3>
            <span className="text-xs text-slate-500 tabular-nums">{utsavs.length} total campaigns</span>
          </div>

          <div className="max-h-[50vh] min-h-[220px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-5 pr-3">Festival Name</th>
                  <th className="py-3 px-3 whitespace-nowrap">Schedule</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Budget</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Collected</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Spent</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Surplus</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {utsavs.map((utsav) => {
                  const col = Number(utsav.collected || 0);
                  const sp = Number(utsav.spent || 0);
                  const bal = col - sp;
                  return (
                    <tr
                      key={utsav.id}
                      onClick={() => setSelectedId(utsav.id)}
                      className={`cursor-pointer transition-colors ${
                        focusedUtsav?.id === utsav.id ? 'bg-slate-50' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-3 font-bold text-[#0D0E10]">{utsav.name}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(utsav.startDate).toLocaleDateString('en-IN')} –{' '}
                        {new Date(utsav.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[11px] font-bold uppercase ${
                            utsav.status === UtsavStatus.RUNNING ? 'text-[#059669]' : 'text-slate-500'
                          }`}
                        >
                          {utsav.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        ₹{Number(utsav.budget || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#10B981] tabular-nums whitespace-nowrap">
                        ₹{col.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-red-600 tabular-nums whitespace-nowrap">
                        ₹{sp.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-extrabold text-[#0D0E10] tabular-nums whitespace-nowrap">
                        ₹{bal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectActiveUtsav(utsav);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
                        >
                          Open Hisab
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE UTSAV MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0D0E10]">Create New Festival / उत्सव</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUtsav} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Festival Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ganeshotsav 2026"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimated Budget (अंदाजित बजेट ₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="250000"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-[#0D0E10] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Festival Description &amp; Theme
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 15th Year Silver Jubilee Celebration and Mahaprasad"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Creating...' : 'Create Festival'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
