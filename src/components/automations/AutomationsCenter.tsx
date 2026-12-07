import React, { useState, useEffect } from 'react';
import {
  Zap,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  FileSpreadsheet,
  Play,
  RefreshCw,
  ArrowUpRight,
  SlidersHorizontal,
  Users,
  Wallet,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { UserRole, IMandalAutomationConfig } from '../../types.ts';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { downloadStyledExcelSheet } from '../../utils/exportDocuments.ts';

interface AutomationsCenterProps {
  onNavigateToTab: (tab: NavTab) => void;
}

interface CatalogRule {
  key: keyof Pick<
    IMandalAutomationConfig,
    | 'autoLowCreditAlert'
    | 'autoWhatsappDispatch'
    | 'autoPledgeReminder'
    | 'autoBudgetAlert'
    | 'autoDailyDigest'
    | 'autoCollectorSettlement'
    | 'autoCaWorkbookSync'
  >;
  title: string;
  description: string;
  requiredPlan: string;
  category: 'CREDITS' | 'COLLECTIONS' | 'BUDGET' | 'FINANCE';
  enabled: boolean;
  unlocked: boolean;
}

interface OverduePledgeRow {
  id: string;
  personName: string;
  mobile: string;
  expectedAmount: number;
  dueDate: string;
  status: string;
  isOverdue: boolean;
  whatsappReminderUrl: string;
}

interface CollectorSettlementRow {
  collectorName: string;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
  receiptCount: number;
}

export const AutomationsCenter: React.FC<AutomationsCenterProps> = ({ onNavigateToTab }) => {
  const { mandal, hasRole, refreshMandal } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [runningSweep, setRunningSweep] = useState<string | null>(null);
  const [planId, setPlanId] = useState<string>('FREE');
  const [config, setConfig] = useState<IMandalAutomationConfig | null>(null);
  const [catalog, setCatalog] = useState<CatalogRule[]>([]);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [recentRuns, setRecentRuns] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canConfigure = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER
  );

  const loadAutomations = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAutomations();
      setPlanId(res.planId || 'FREE');
      setConfig(res.config);
      setCatalog(res.catalog || []);
      setTelemetry(res.telemetry || {});
      setRecentRuns(res.recentRuns || []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to load Mandal automations.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAutomations();
  }, [mandal?.id, mandal?.billing?.currentPlanId]);

  const handleToggleRule = (key: CatalogRule['key']) => {
    if (!canConfigure || !config) return;
    setConfig((prev) => (prev ? { ...prev, [key]: !prev[key] } : prev));
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfigure || !config) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const payload: Record<string, any> = {
        lowCreditThreshold: Number(config.lowCreditThreshold),
        pledgeReminderDays: Number(config.pledgeReminderDays),
        budgetAlertPct: Number(config.budgetAlertPct),
      };
      for (const rule of catalog) {
        if (rule.unlocked) {
          payload[rule.key] = Boolean(config[rule.key]);
        }
      }
      const res = await api.updateAutomations(payload);
      setConfig(res.config);
      setFeedback({ type: 'success', text: res.message || 'Automation thresholds and rules saved.' });
      await refreshMandal();
      await loadAutomations();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update automation settings.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunSweep = async (
    action: 'PLEDGE_REMINDERS' | 'DAILY_DIGEST' | 'COLLECTOR_RECONCILIATION' | 'BUDGET_CHECK'
  ) => {
    if (!canConfigure) return;
    setRunningSweep(action);
    setFeedback(null);
    try {
      const res = await api.runAutomationSweep(action);
      setConfig(res.config);
      setFeedback({ type: 'success', text: res.message || 'Automation sweep finished.' });
      await loadAutomations();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Sweep could not complete.' });
    } finally {
      setRunningSweep(null);
    }
  };

  const handleExportSettlementExcel = () => {
    const rows: CollectorSettlementRow[] = telemetry?.collectorSettlement || [];
    if (rows.length === 0) return;

    const totalCash = rows.reduce((s, r) => s + Number(r.cashAmount || 0), 0);
    const totalUpi = rows.reduce((s, r) => s + Number(r.upiAmount || 0), 0);
    const totalAll = rows.reduce((s, r) => s + Number(r.totalAmount || 0), 0);
    const totalCount = rows.reduce((s, r) => s + Number(r.receiptCount || 0), 0);

    const saved = downloadStyledExcelSheet(
      `${mandal?.name || 'Mandairy'}_Collector_Settlement`,
      'Collector_Settlement',
      ['Collector / Karyakarta', 'Receipts Count', 'Cash Collected (INR)', 'UPI / Bank (INR)', 'Total Reconciled (INR)'],
      rows.map((r) => [
        r.collectorName,
        r.receiptCount,
        r.cashAmount,
        r.upiAmount,
        r.totalAmount,
      ]),
      {
        subtitle: `${mandal?.name || 'Mandal'} — Collector EOD Cash vs UPI Settlement Sheet`,
        currencyColumns: [2, 3, 4],
        totalsRow: ['TOTAL SETTLEMENT', totalCount, totalCash, totalUpi, totalAll],
      }
    );
    setFeedback({ type: 'success', text: `Styled Excel settlement sheet downloaded (${saved}).` });
  };

  if (isLoading && !config) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 shadow-xs">
        <MandairyLogoLoader
          size="lg"
          label="Loading Mandal Automations..."
          sublabel="Evaluating plan rules, pending pledge queues, and budget guardrails"
        />
      </div>
    );
  }

  const overduePledges: OverduePledgeRow[] = telemetry?.overduePledges || [];
  const collectorSettlement: CollectorSettlementRow[] = telemetry?.collectorSettlement || [];
  const digest = config?.lastDigestSummary;

  const isPlanSufficient = (reqPlan: string) => {
    const rank: Record<string, number> = { FREE: 0, STARTER: 1, GROWTH: 2, PRO: 3, ENTERPRISE: 4 };
    return (rank[planId.toUpperCase()] ?? 0) >= (rank[reqPlan.toUpperCase()] ?? 0);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
            <span className="text-[#10B981]">Mandal Autopilot Engine</span>
            <span className="text-slate-300">·</span>
            <span className="font-mono text-[#0D0E10]">Active Plan: {planId}</span>
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0D0E10] tracking-tight">
            System Automations &amp; Scheduled Checks
          </h1>
          <p className="text-xs text-slate-500 max-w-2xl">
            Automate low-credit alerts, overdue vargani WhatsApp follow-ups, budget utilization guardrails, daily surplus digests, and collector EOD reconciliation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadAutomations}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Refresh Telemetry</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateToTab('billing')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer shadow-xs"
          >
            <span>Upgrade Plan Tiers</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!canConfigure && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 flex items-center gap-2">
          <Lock className="h-4 w-4 text-amber-700 shrink-0" />
          <span>
            Read-only automation telemetry view. Only Mandal Owner, Admin, or Treasurer roles can modify thresholds or trigger sweeps.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top KPI Telemetry Strip (2x2 on mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Credits &amp; Guardrail
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-heading text-2xl font-extrabold text-[#0D0E10] tabular-nums">
              {telemetry?.remainingCredits ?? 0}
            </span>
            <span
              className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                telemetry?.isLowCredits ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-[#10B981]'
              }`}
            >
              {telemetry?.isLowCredits
                ? `Low (≤ ${config?.lowCreditThreshold || 10})`
                : `Healthy (> ${config?.lowCreditThreshold || 10})`}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Overdue Pledges Queue
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-heading text-2xl font-extrabold text-[#0D0E10] tabular-nums">
              {telemetry?.overdueCount ?? 0}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
              of {telemetry?.pendingCount ?? 0} pending
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Active Utsav Budget Usage
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-heading text-2xl font-extrabold text-[#0D0E10] tabular-nums">
              {telemetry?.budgetUtilizationPct ?? 0}%
            </span>
            <span
              className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                telemetry?.budgetExceededAlert ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-[#10B981]'
              }`}
            >
              Guardrail: {config?.budgetAlertPct ?? 85}%
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Last Automation Sweep
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="font-mono text-xs sm:text-sm font-extrabold text-[#0D0E10] truncate">
              {config?.lastSweepAt
                ? new Date(config.lastSweepAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Not Run Yet'}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-[#10B981] shrink-0">
              <Clock className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Automation Rules & Thresholds (7 cols) + Instant Sweep Console (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Rule Catalog & Threshold Config */}
        <form
          onSubmit={handleSaveRules}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between shadow-2xs"
        >
          <div className="border-b border-slate-200 bg-[#FAFAFA] px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                Automation Rules by Mandal Plan
              </h2>
            </div>
            {canConfigure && (
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[36px] rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-1.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Rules'}
              </button>
            )}
          </div>

          <div className="p-5 space-y-5">
            {/* Numeric Threshold Controls */}
            {config && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Low-Credit Alert (1–200)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    disabled={!canConfigure}
                    value={config.lowCreditThreshold}
                    onChange={(e) =>
                      setConfig({ ...config, lowCreditThreshold: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Pledge Overdue Days (1–30)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    disabled={!canConfigure}
                    value={config.pledgeReminderDays}
                    onChange={(e) =>
                      setConfig({ ...config, pledgeReminderDays: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Budget Guardrail % (50–100)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    disabled={!canConfigure}
                    value={config.budgetAlertPct}
                    onChange={(e) =>
                      setConfig({ ...config, budgetAlertPct: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none disabled:bg-slate-100"
                  />
                </div>
              </div>
            )}

            {/* 7 Automation Rules */}
            <div className="space-y-3">
              {catalog.map((rule) => {
                const isOn = Boolean(config?.[rule.key]);
                return (
                  <div
                    key={rule.key}
                    className={`rounded-2xl border p-4 flex items-start justify-between gap-4 transition-colors ${
                      rule.unlocked
                        ? isOn
                          ? 'border-[#10B981]/50 bg-emerald-50/20'
                          : 'border-slate-200 bg-white'
                        : 'border-slate-200 bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-[#0D0E10] text-[#D2F801]">
                          {rule.requiredPlan}+
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {rule.category}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-[#0D0E10]">{rule.title}</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{rule.description}</p>
                    </div>

                    <div className="shrink-0 pt-1">
                      {rule.unlocked ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          disabled={!canConfigure}
                          onClick={() => handleToggleRule(rule.key)}
                          className={`flex h-7 w-13 items-center rounded-full border p-0.5 transition-colors cursor-pointer disabled:opacity-50 ${
                            isOn
                              ? 'bg-[#D2F801] border-[#BFE200] justify-end'
                              : 'bg-slate-200 border-slate-300 justify-start'
                          }`}
                        >
                          <span className="h-5 w-5 rounded-full bg-[#0D0E10] shadow-xs" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigateToTab('billing')}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
                        >
                          <Lock className="h-3 w-3 text-slate-500" />
                          <span>Unlock {rule.requiredPlan}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>

        {/* Right: Manual Sweep Triggers & Daily Digest Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                <Zap className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                Instant Automation Sweeps
              </h2>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    action: 'BUDGET_CHECK' as const,
                    title: 'Run Utsav Budget Guardrail Check',
                    subtitle: 'Verify current expenditure % against active Utsav budget',
                    reqPlan: 'FREE',
                  },
                  {
                    action: 'PLEDGE_REMINDERS' as const,
                    title: 'Scan Overdue Pledges & WhatsApp Queue',
                    subtitle: 'Refresh overdue donor pledges & generate wa.me links',
                    reqPlan: 'STARTER',
                  },
                  {
                    action: 'DAILY_DIGEST' as const,
                    title: 'Generate Daily Surplus Digest',
                    subtitle: 'Snapshot day-end Vargani inflow, expense & cash balance',
                    reqPlan: 'GROWTH',
                  },
                  {
                    action: 'COLLECTOR_RECONCILIATION' as const,
                    title: 'Run Collector EOD Settlement Tally',
                    subtitle: 'Reconcile Cash vs UPI per karyakarta for handover',
                    reqPlan: 'PRO',
                  },
                ]
              ).map((sweep) => {
                const unlocked = isPlanSufficient(sweep.reqPlan);
                return (
                  <div
                    key={sweep.action}
                    className="rounded-xl border border-slate-200 bg-[#FAFAFA] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg font-mono text-[9px] font-bold uppercase px-2 py-0.5 bg-[#0D0E10] text-white">
                          {sweep.reqPlan}+
                        </span>
                        <p className="text-xs font-bold text-[#0D0E10] truncate">{sweep.title}</p>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{sweep.subtitle}</p>
                    </div>
                    {unlocked ? (
                      <button
                        type="button"
                        disabled={!canConfigure || runningSweep === sweep.action}
                        onClick={() => handleRunSweep(sweep.action)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0D0E10] px-3.5 py-2 text-[11px] font-bold text-[#D2F801] hover:bg-black cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <Play className="h-3 w-3" />
                        <span>{runningSweep === sweep.action ? 'Running' : 'Run'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigateToTab('billing')}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:text-[#0D0E10] cursor-pointer shrink-0"
                      >
                        <Lock className="h-3 w-3" />
                        <span>{sweep.reqPlan}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Surplus Digest Snapshot Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-[#0D0E10]">
                  <Wallet className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                  Latest Daily Surplus Digest
                </h3>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {digest?.generatedAt
                  ? new Date(digest.generatedAt).toLocaleDateString('en-IN')
                  : 'Pending'}
              </span>
            </div>

            {digest ? (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Total Vargani</p>
                  <p className="font-mono text-base font-extrabold text-[#10B981] tabular-nums mt-0.5">
                    ₹{Number(digest.totalCollection || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Net Surplus</p>
                  <p className="font-mono text-base font-extrabold text-[#0D0E10] tabular-nums mt-0.5">
                    ₹{Number(digest.netBalance || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Expenses</p>
                  <p className="font-mono text-sm font-bold text-slate-700 tabular-nums mt-0.5">
                    ₹{Number(digest.totalExpense || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Overdue Pledges</p>
                  <p className="font-mono text-sm font-bold text-amber-600 tabular-nums mt-0.5">
                    {digest.overdueCount} / {digest.pendingCount}
                  </p>
                </div>
              </div>
            ) : (
              <p className="py-4 text-xs text-slate-500">
                Run the Daily Surplus Digest sweep (Growth+ tier) to store an executive snapshot of Mandal cashflow here.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Split: Overdue Pledge WhatsApp Queue + Collector EOD Settlement Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Overdue Pledges Queue */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="border-b border-slate-200 bg-[#FAFAFA] px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#10B981]" />
              <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                Pending Pledge WhatsApp Follow-Up Queue
              </h3>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
              {overduePledges.length} items
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {overduePledges.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No pending or overdue vargani pledges found.
              </p>
            ) : (
              overduePledges.map((row) => (
                <div key={row.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-[#0D0E10] truncate">{row.personName}</p>
                      <span
                        className={`rounded-lg px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          row.isOverdue
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.isOverdue ? 'OVERDUE' : row.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      ₹{row.expectedAmount.toLocaleString('en-IN')} · Due {row.dueDate}
                    </p>
                  </div>

                  {row.whatsappReminderUrl ? (
                    <a
                      href={row.whatsappReminderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600 shrink-0"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Remind</span>
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">No Phone</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Collector EOD Settlement Table + Pro Excel Export */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="border-b border-slate-200 bg-[#FAFAFA] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0D0E10]" />
              <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                Collector EOD Cash vs UPI Settlement
              </h3>
            </div>
            <button
              type="button"
              onClick={handleExportSettlementExcel}
              disabled={collectorSettlement.length === 0}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Export Excel (.xls)</span>
            </button>
          </div>

          <div>
            {collectorSettlement.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No completed vargani receipts recorded yet.
              </p>
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {collectorSettlement.map((row) => (
                    <div key={row.collectorName} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#0D0E10]">{row.collectorName}</span>
                        <span className="font-mono text-sm font-extrabold text-[#0D0E10] tabular-nums">
                          ₹{row.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] border border-slate-100 p-2.5 text-[11px]">
                        <div>
                          <span className="block text-[10px] text-slate-400">Receipts</span>
                          <span className="font-mono font-bold text-[#0D0E10] tabular-nums">{row.receiptCount}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-slate-400">Cash</span>
                          <span className="font-mono font-bold text-slate-700 tabular-nums">
                            ₹{row.cashAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-slate-400">UPI / Bank</span>
                          <span className="font-mono font-bold text-[#10B981] tabular-nums">
                            ₹{row.upiAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block max-h-80 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 whitespace-nowrap">Collector</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Receipts</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Cash</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">UPI / Bank</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {collectorSettlement.map((row) => (
                        <tr key={row.collectorName} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-bold text-[#0D0E10]">{row.collectorName}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {row.receiptCount}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            ₹{row.cashAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#10B981]">
                            ₹{row.upiAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-extrabold text-[#0D0E10] tabular-nums">
                            ₹{row.totalAmount.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Recent Audit Runs */}
      {recentRuns.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0D0E10]">
              Recent Automation Activity Log
            </h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs max-h-60 overflow-y-auto">
            {recentRuns.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold text-[#10B981] mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {new Date(log.timestamp).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
