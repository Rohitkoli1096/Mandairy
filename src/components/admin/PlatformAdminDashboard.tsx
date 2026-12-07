import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Building2,
  TrendingUp,
  CreditCard,
  Receipt,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  Sparkles,
  RefreshCw,
  Search,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserRole } from '../../types.ts';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';

export const PlatformAdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMandal, setSelectedMandal] = useState<any | null>(null);
  const [adjustCredits, setAdjustCredits] = useState<number>(50);
  const [unlockTemplate, setUnlockTemplate] = useState<string>('');
  const [planTier, setPlanTier] = useState<string>('');
  const [adminNote, setAdminNote] = useState<string>('Super Admin promotional grant');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAdminStats();
      setStats(res);
    } catch (err: any) {
      console.error('Failed to load admin stats:', err);
      setFeedback({ type: 'error', text: err.message || 'Unauthorized or failed to load super-admin stats.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleAdjustBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMandal) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await api.adjustMandalBilling({
        mandalId: selectedMandal.id,
        addCredits: adjustCredits ? Number(adjustCredits) : undefined,
        unlockTemplate: unlockTemplate || undefined,
        planTier: planTier || undefined,
        note: adminNote,
      });

      setFeedback({
        type: 'success',
        text: `Successfully updated billing and quota for "${selectedMandal.name}".`,
      });
      setSelectedMandal(null);
      await fetchStats();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update mandal billing.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role !== UserRole.SUPER_ADMIN) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center max-w-md">
          <ShieldAlert className="h-9 w-9 text-red-600 mx-auto" />
          <h2 className="text-base font-extrabold text-red-900 mt-2 font-heading">Super Admin Access Only</h2>
          <p className="text-xs text-red-700 mt-1">
            You do not have the required permissions to access the platform-wide management console. This area is
            restricted to Mandairy platform operators.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12">
        <MandairyLogoLoader
          size="lg"
          label="Loading Platform Telemetry..."
          sublabel="Synchronizing multi-tenant Mandals, orders, and revenue metrics"
        />
      </div>
    );
  }

  const metrics = stats?.metrics || {
    totalMandals: 0,
    paidMandals: 0,
    totalRevenue: 0,
    totalReceiptsIssued: 0,
    totalPackageSales: 0,
    totalTemplateSales: 0,
  };

  const mandals = stats?.mandals || [];
  const recentOrders = stats?.recentOrders || [];

  const filteredMandals = mandals.filter(
    (m: any) =>
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.contactNumber?.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Platform Operations · Super-Admin Console</span>
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0D0E10] tracking-tight mt-0.5">
            Mandairy Platform Control
          </h1>
          <p className="text-xs text-slate-500">
            Multi-tenant oversight, billing adjustment controls, credit grants, and real-time revenue analytics.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStats}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Refresh Stats</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Total Mandals</span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
            {metrics.totalMandals}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{metrics.paidMandals} paid subscribers</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Platform Revenue</span>
            <TrendingUp className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#10B981] font-heading tabular-nums">
            ₹{metrics.totalRevenue}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Razorpay verified gross</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Receipts Issued</span>
            <Receipt className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
            {metrics.totalReceiptsIssued}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Across all Mandals</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Credit Packs</span>
            <CreditCard className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
            {metrics.totalPackageSales}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Quota orders</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Templates Sold</span>
            <Sparkles className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
            {metrics.totalTemplateSales}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Celebration &amp; Signature</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Platform Health</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">99.9%</div>
          <p className="mt-1 text-[11px] text-[#10B981] font-semibold">All systems operational</p>
        </div>
      </div>

      {/* Mandals Management Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">Tenant Mandals Directory</h2>
            <p className="text-xs text-slate-500">Manage tenant accounts, view credit usage, or grant manual bonuses.</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, city, contact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 py-1.5 text-xs text-[#0D0E10] placeholder-slate-400 focus:border-[#0D0E10] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Mobile Registered Mandals Cards */}
        <div className="md:hidden mt-4 space-y-3 max-h-[52vh] overflow-y-auto">
          {filteredMandals.map((m: any) => {
            const b = m.billing || {};
            const rem = b.receiptCredits ?? 0;
            const planName = b.currentPlanId || b.planTier || 'Free';
            const usedCount = b.creditsUsed ?? b.receiptsIssuedCount ?? 0;
            const templateName = b.activeTemplate || b.activeTemplateStyle || 'classic';
            return (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#0D0E10] truncate">{m.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {m.city}, {m.state} · {m.contactNumber}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 rounded-lg bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0D0E10] border border-slate-200">
                    {planName}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-center">
                  <div>
                    <p className="text-[9px] font-bold uppercase text-slate-400">Credits</p>
                    <p className={`font-mono text-xs font-extrabold tabular-nums ${rem <= 5 ? 'text-red-600' : 'text-[#0D0E10]'}`}>
                      {rem}/{b.totalCreditsPurchased || 30}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase text-slate-400">Issued</p>
                    <p className="font-mono text-xs font-extrabold text-[#0D0E10] tabular-nums">{usedCount}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase text-slate-400">Members</p>
                    <p className="font-mono text-xs font-extrabold text-[#0D0E10] tabular-nums">{m.userCount || 1}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-500 capitalize">Template: {templateName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMandal(m);
                      setPlanTier(planName.toLowerCase());
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0D0E10] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-black cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Adjust</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block mt-4 max-h-[52vh] min-h-[240px] overflow-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Mandal Name</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tier</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Available Credits</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Receipts Issued</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Active Template</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Members</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredMandals.map((m: any) => {
                const b = m.billing || {};
                const rem = b.receiptCredits ?? 0;
                const planName = b.currentPlanId || b.planTier || 'Free';
                const usedCount = b.creditsUsed ?? b.receiptsIssuedCount ?? 0;
                const templateName = b.activeTemplate || b.activeTemplateStyle || 'classic';
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-[#0D0E10]">{m.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">ID: {m.id}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>
                        {m.city}, {m.state}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">{m.contactNumber}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#0D0E10] border border-slate-200">
                        {planName}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold tabular-nums whitespace-nowrap">
                      <span className={rem <= 5 ? 'text-red-600' : 'text-[#0D0E10]'}>{rem}</span>
                      <span className="text-[10px] font-normal text-slate-400">
                        {' '}
                        / {b.totalCreditsPurchased || 30}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">{usedCount}</td>
                    <td className="py-3 px-3 capitalize font-medium text-[#0D0E10] whitespace-nowrap">{templateName}</td>
                    <td className="py-3 px-3 font-mono tabular-nums whitespace-nowrap">{m.userCount || 1}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMandal(m);
                          setPlanTier(planName.toLowerCase());
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0D0E10] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black cursor-pointer"
                      >
                        <PlusCircle className="h-3 w-3" />
                        <span>Adjust</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Orders Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-extrabold text-[#0D0E10] font-heading border-b border-slate-200 pb-4">
          Platform-Wide Payment Orders
        </h2>

        {/* Mobile Platform Orders Cards */}
        <div className="md:hidden mt-4 space-y-3 max-h-[52vh] overflow-y-auto">
          {recentOrders.map((ord: any) => (
            <div
              key={ord.id}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0D0E10] truncate">{ord.packageId || ord.itemId}</p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">{ord.orderId || ord.id}</p>
                </div>
                <p className="font-mono text-sm font-extrabold text-[#10B981] tabular-nums shrink-0">₹{ord.amount}</p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px]">
                <span className="font-mono text-slate-500 truncate">
                  {ord.type || ord.itemType} · {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                </span>
                <span className="inline-flex shrink-0 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {ord.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block mt-4 max-h-[52vh] min-h-[240px] overflow-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Order ID</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Mandal ID</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Type</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Item</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Amount</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {recentOrders.map((ord: any) => (
                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-[#0D0E10] whitespace-nowrap">
                    {ord.orderId || ord.id}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">{ord.mandalId}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">{ord.type || ord.itemType}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#0D0E10] whitespace-nowrap">{ord.packageId || ord.itemId}</td>
                  <td className="py-2.5 px-3 font-bold text-[#10B981] tabular-nums whitespace-nowrap">₹{ord.amount}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="inline-flex rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {ord.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 text-[11px] font-mono tabular-nums whitespace-nowrap">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {selectedMandal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">
                  Adjust Mandal Quota &amp; Billing
                </h3>
                <p className="text-xs text-slate-500">{selectedMandal.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMandal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-[#0D0E10] font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAdjustBilling} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Add / Deduct Credits (Positive to add, Negative to deduct)
                </label>
                <input
                  type="number"
                  value={adjustCredits}
                  onChange={(e) => setAdjustCredits(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-mono font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Unlock Receipt Template</label>
                <select
                  value={unlockTemplate}
                  onChange={(e) => setUnlockTemplate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                >
                  <option value="">No change</option>
                  <option value="celebration">Unlock Celebration (₹99)</option>
                  <option value="signature">Unlock Pro Signature (₹149)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Update Plan Tier</label>
                <select
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                >
                  <option value="">No change</option>
                  <option value="free">Free (30 credits)</option>
                  <option value="starter">Starter</option>
                  <option value="growth">Growth</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Admin Reason / Audit Note</label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 min-h-[42px] rounded-lg bg-[#D2F801] border border-[#BFE200] py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Apply Adjustments'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMandal(null)}
                  className="min-h-[42px] rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
