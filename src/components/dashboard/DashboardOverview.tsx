import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  MinusCircle,
  Download,
  ChevronRight,
  RefreshCw,
  QrCode,
  Sparkles,
  Clock,
  BookOpen,
  CreditCard,
  Layers,
  Target,
  AlertCircle,
  MapPin,
  FileDown,
  Archive,
  Zap,
  FileSpreadsheet,
  Lock,
  TrendingUp,
  Wallet,
  Receipt,
} from 'lucide-react';
import {
  ComposedChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.tsx';
import { IUtsav, UserRole, ITransaction, IDonor } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getMandalPlanSummary, getPlanEntitlements } from '../../utils/planFeatures.ts';
import {
  downloadAllMandalDataWorkbook,
  downloadCsvSheet,
  downloadStyledWorkbook,
} from '../../utils/exportDocuments.ts';

interface DashboardOverviewProps {
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
  onOpenIncomeModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenPendingModal: () => void;
  onOpenUpiModal: () => void;
  onOpenAiDrawer: () => void;
  onViewReceipt: (receiptId: string) => void;
  onNavigateToTab: (tab: NavTab) => void;
  reloadTrigger?: number;
}

type ChartStyleMode = 'combo' | 'category';

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  utsavs,
  activeUtsav,
  onOpenIncomeModal,
  onOpenExpenseModal,
  onOpenPendingModal,
  onOpenUpiModal,
  onOpenAiDrawer,
  onViewReceipt,
  onNavigateToTab,
  reloadTrigger = 0,
}) => {
  const { mandal, user, hasRole } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [recentDonors, setRecentDonors] = useState<IDonor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [chartRange, setChartRange] = useState<'ALL' | '30D' | '7D'>('ALL');
  const [chartStyle, setChartStyle] = useState<ChartStyleMode>('combo');

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [statsRes, donorsRes] = await Promise.all([
        api.getDashboardStats(activeUtsav?.id),
        api.getDonors().catch(() => ({ donors: [] })),
      ]);
      setStats(statsRes.stats || {});
      setRecentDonors((donorsRes.donors || []).slice(0, 5));
    } catch (err: any) {
      console.error('Failed to fetch dashboard stats:', err);
      setLoadError(err?.message || 'Unable to load Mandal dashboard metrics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [activeUtsav?.id, mandal?.id, reloadTrigger]);

  const rawTimeline: Array<{ date: string; income: number; expense: number }> = (() => {
    const raw = stats?.dailyTimeline || [];
    if (chartRange === '7D') return raw.slice(-7);
    if (chartRange === '30D') return raw.slice(-30);
    return raw;
  })();

  const timelineData = (() => {
    let runningSpend = 0;
    const totalPoints = Math.max(1, rawTimeline.length);
    const totalWindowSpend = rawTimeline.reduce((s, r) => s + Number(r.expense || 0), 0);
    const utsavGoal = activeUtsav
      ? Number(activeUtsav.budget || 0)
      : utsavs.reduce((acc, u) => acc + Number(u.budget || 0), 0);
    const baselineEnd = utsavGoal > 0 ? Math.max(utsavGoal * 0.45, totalWindowSpend * 0.75) : totalWindowSpend * 0.75;

    return rawTimeline.map((row, idx) => {
      const inc = Number(row.income || 0);
      const exp = Number(row.expense || 0);
      runningSpend += exp;
      const baselineTarget = Math.round((baselineEnd / totalPoints) * (idx + 1));
      return {
        date: row.date,
        dayLabel: idx === rawTimeline.length - 1 ? `${row.date.split('-').slice(1).join('/')} (Latest)` : `Day ${idx + 1}`,
        income: inc,
        expense: exp,
        cumulativeSpend: runningSpend,
        baselineTarget,
      };
    });
  })();

  const entitlements = getPlanEntitlements(mandal);

  const handleExportExcel = () => {
    const totalIn = timelineData.reduce((s, r) => s + r.income, 0);
    const totalOut = timelineData.reduce((s, r) => s + r.expense, 0);
    const lastCum = timelineData[timelineData.length - 1]?.cumulativeSpend || 0;
    const modeEntries = stats?.paymentModes ? Object.entries(stats.paymentModes) : [];
    const totalModeSum = modeEntries.reduce((s, [, v]) => s + Number(v || 0), 0);

    if (!entitlements.styledExcel) {
      const savedCsv = downloadCsvSheet(
        `${mandal?.name || 'Mandairy'}_Analytics_CSV`,
        ['Date', 'Daily Vargani (INR)', 'Daily Spend (INR)', 'Cumulative Spend (INR)'],
        timelineData.map((r) => [r.date, r.income, r.expense, r.cumulativeSpend])
      );
      setExportFeedback({
        type: 'success',
        text: `Core CSV exported (${savedCsv}). Upgrade to STARTER (₹79) for Styled Multi-Sheet Excel (.xls).`,
      });
      setTimeout(() => setExportFeedback(null), 5000);
      return;
    }

    const saved = downloadStyledWorkbook(`${mandal?.name || 'Mandairy'}_Analytics_Report`, [
      {
        name: 'Vargani_vs_Spend',
        headers: ['Date', 'Daily Vargani (INR)', 'Daily Spend (INR)', 'Cumulative Spend (INR)', 'Baseline Target (INR)'],
        rows: timelineData.map((r) => [r.date, r.income, r.expense, r.cumulativeSpend, r.baselineTarget]),
        options: {
          subtitle: `${mandal?.name || 'Mandal'} — Vargani Inflow vs. Utsav Spend Breakdown (${chartRange})`,
          currencyColumns: [1, 2, 3, 4],
          totalsRow: ['TOTAL WINDOW', totalIn, totalOut, lastCum, ''],
        },
      },
      {
        name: 'Collection_Modes',
        headers: ['Payment Mode', 'Total Verified Collection (INR)'],
        rows: modeEntries.map(([mode, amt]) => [mode, Number(amt || 0)]),
        options: {
          subtitle: `${mandal?.name || 'Mandal'} — Collection Breakdown by Payment Mode`,
          currencyColumns: [1],
          totalsRow: ['TOTAL COLLECTED', totalModeSum],
        },
      },
    ]);
    setExportFeedback({
      type: 'success',
      text: `Styled Excel report downloaded (${saved}).`,
    });
    setTimeout(() => setExportFeedback(null), 4000);
  };

  const windowIncomeSum = timelineData.reduce((s, d) => s + Number(d.income || 0), 0);
  const windowExpenseSum = timelineData.reduce((s, d) => s + Number(d.expense || 0), 0);
  const windowNetDelta = windowIncomeSum - windowExpenseSum;

  const paymentEntries = stats?.paymentModes ? Object.entries(stats.paymentModes) : [];
  const categoryBreakdownData = paymentEntries.map(([mode, amount]) => ({
    name: mode,
    amount: Number(amount) || 0,
  }));
  const totalCollection = stats?.totalCollection || 0;
  const totalExpense = stats?.totalExpense || 0;
  const maxModeAmount = Math.max(1, ...paymentEntries.map(([, val]) => Number(val) || 0));

  const handleDownloadAllData = async () => {
    if (!entitlements.allDataBackup) {
      setExportFeedback({
        type: 'error',
        text: 'One-Click All-Data Excel Archive unlocks on STARTER plan (₹79) or higher. Opening Credits & Billing to upgrade.',
      });
      onNavigateToTab('billing');
      return;
    }

    setIsExportingAll(true);
    setExportFeedback(null);
    try {
      const res = await api.exportAllMandalData();
      const savedName = downloadAllMandalDataWorkbook(res.bundle);
      setExportFeedback({
        type: 'success',
        text: `Complete Mandal backup downloaded (${savedName}) with all receipts, entries, donors, utsavs & audit logs.`,
      });
      setTimeout(() => setExportFeedback(null), 5000);
    } catch (err: any) {
      setExportFeedback({
        type: 'error',
        text: err?.message || 'Unable to export full Mandal backup.',
      });
    } finally {
      setIsExportingAll(false);
    }
  };

  const canIssueIncome = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.COLLECTOR
  );
  const canManageExpense = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER
  );
  const canExportAllData = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.VIEWER
  );

  const planSummary = getMandalPlanSummary(mandal);

  const utsavBudgetGoal = activeUtsav
    ? Number(activeUtsav.budget || 0)
    : utsavs.reduce((acc, u) => acc + Number(u.budget || 0), 0);
  const collectionPct =
    utsavBudgetGoal > 0 ? Math.min(100, Math.round((totalCollection / utsavBudgetGoal) * 100)) : 0;
  const expensePct =
    utsavBudgetGoal > 0 ? Math.min(100, Math.round((totalExpense / utsavBudgetGoal) * 100)) : 0;

  const remainingCredits = mandal?.billing?.receiptCredits ?? 30;
  const quotaBaseline = Math.max(30, planSummary.spec.creditsIncluded || 30);
  const creditPct = Math.min(100, Math.max(4, Math.round((remainingCredits / quotaBaseline) * 100)));

  const firstName = user?.fullName?.split(' ')[0] || 'Member';

  if (isLoading && !stats) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12">
        <MandairyLogoLoader
          size="lg"
          label="Loading Mandal Dashboard..."
          sublabel="Synchronizing live vargani collections, receipts, and Utsav ledgers"
        />
      </div>
    );
  }

  return (
    <div className="relative space-y-6">
      {isLoading && stats && (
        <MandairyLogoLoader
          overlay
          size="md"
          label="Reloading Mandal Hisab..."
          sublabel="Fetching updated figures from Cloud SQL"
        />
      )}

      {/* Error Fallback Banner with 1-Tap Retry */}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            Retry Sync
          </button>
        </div>
      )}

      {exportFeedback && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-semibold ${
            exportFeedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{exportFeedback.text}</span>
          <button
            type="button"
            onClick={() => setExportFeedback(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Executive Header Strip */}
      <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />

        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <MandairyLogo className="h-12 w-12 sm:h-14 sm:w-14 shrink-0" />

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-[#0D0E10]">
                  {mandal?.mandalCode || 'MND'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#10B981]" />
                  {mandal?.city || 'Maharashtra'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#10B981]">
                  {activeUtsav ? activeUtsav.name : 'All Festivals Consolidated'}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold font-heading tracking-tight text-[#0D0E10] truncate">
                {mandal?.name || 'Mandal Treasury Console'}
              </h1>

              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Welcome, <strong className="text-[#0D0E10]">{user?.fullName || firstName}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{user?.role.replace('_', ' ').toLowerCase()}</span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-[#0D0E10] tabular-nums">{planSummary.planId}</strong> Tier
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={fetchDashboardData}
              title="Refresh dashboard metrics"
              aria-label="Refresh dashboard metrics"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Sync</span>
            </button>

            {canManageExpense && (
              <button
                type="button"
                id="btn-dash-add-expense"
                onClick={onOpenExpenseModal}
                className="flex-1 md:flex-none inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MinusCircle className="h-3.5 w-3.5 text-red-600" />
                <span>Add Expense</span>
              </button>
            )}

            {canIssueIncome && (
              <button
                type="button"
                id="btn-dash-add-income"
                onClick={onOpenIncomeModal}
                className="flex-1 md:flex-none inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-extrabold text-[#0D0E10] shadow-xs hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Add Income</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Row 1: 4 Curved KPI Cards with Circular Semantic Medallions (2x2 mobile, 4x1 desktop) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Total Vargani
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#10B981]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1 sm:gap-2">
            <p className="text-lg sm:text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹{totalCollection.toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] sm:text-xs font-semibold text-[#10B981]">Verified ↑</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Total Expenses
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1 sm:gap-2">
            <p className="text-lg sm:text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹{totalExpense.toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] sm:text-xs font-medium text-red-600">Utsav Spend</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
              In-Hand Balance
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#0D0E10]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1 sm:gap-2">
            <p className="text-lg sm:text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹{(stats?.currentBalance || 0).toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] sm:text-xs font-semibold text-[#10B981]">Net Surplus</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Pending Pledges
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1 sm:gap-2">
            <p className="text-lg sm:text-2xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
              ₹{(stats?.pendingVargani || 0).toLocaleString('en-IN')}
            </p>
            <button
              type="button"
              onClick={() => onNavigateToTab('entries')}
              className="text-[10px] sm:text-xs font-semibold text-[#0D0E10] hover:text-[#10B981] hover:underline cursor-pointer"
            >
              Follow up →
            </button>
          </div>
        </div>
      </div>

      {/* Row 1.5: Balanced Workspace Split — Counter Shortcuts (7 cols) + Plan & Budget Health (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0D0E10] font-heading">
                Counter Shortcuts &amp; Exports
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fast tools for receipt desk, UPI standees, and Mandal backups
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('help')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#FAFAFA] px-3 py-1 text-[11px] font-semibold text-slate-600 hover:text-[#0D0E10] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Guide</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {canIssueIncome && (
              <button
                type="button"
                onClick={onOpenPendingModal}
                className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-amber-200 hover:bg-white transition-all cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D0E10] truncate">Add Pledge</p>
                  <p className="text-[10px] text-slate-500 truncate">Pending vargani</p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenUpiModal}
              className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-emerald-200 hover:bg-white transition-all cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                <QrCode className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0D0E10] truncate">Quick UPI QR</p>
                <p className="text-[10px] text-slate-500 truncate">Direct Mandal VPA</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToTab('qr')}
              className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0D0E10]">
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0D0E10] truncate">Standee Studio</p>
                <p className="text-[10px] text-slate-500 truncate">Poster PNG &amp; Kiosk</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToTab('receipt-downloads')}
              className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <FileDown className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0D0E10] truncate">PNG / PDF</p>
                <p className="text-[10px] text-slate-500 truncate">Download receipts</p>
              </div>
            </button>

            {canExportAllData && (
              <button
                type="button"
                id="btn-dash-export-all"
                onClick={handleDownloadAllData}
                disabled={isExportingAll}
                title={
                  entitlements.allDataBackup
                    ? 'Download complete Mandal backup in one Excel workbook'
                    : 'Requires STARTER plan (₹79) or higher — Click to upgrade'
                }
                className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-slate-300 hover:bg-white transition-all cursor-pointer disabled:opacity-50"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${entitlements.allDataBackup ? 'bg-slate-100 text-[#0D0E10]' : 'bg-amber-50 text-amber-600'}`}>
                  {entitlements.allDataBackup ? (
                    <Archive className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D0E10] truncate">
                    {isExportingAll ? 'Exporting...' : 'All-Data Excel'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {entitlements.allDataBackup ? 'Full Mandal backup' : 'STARTER+ unlock'}
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateToTab('automations')}
              className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 text-left hover:border-emerald-200 hover:bg-white transition-all cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                <Zap className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0D0E10] truncate">Automations</p>
                <p className="text-[10px] text-slate-500 truncate">Pledge &amp; EOD sweeps</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenAiDrawer}
              className={`${
                canIssueIncome && canExportAllData ? 'col-span-2 sm:col-span-3' : ''
              } flex min-h-[48px] items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-left hover:border-[#10B981] hover:bg-white transition-all cursor-pointer`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0D0E10] text-[#D2F801]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D0E10] truncate">Ask Mandairy AI Ledger</p>
                  <p className="text-[10px] text-slate-500 truncate">
                    Instant questions on collections, unpaid pledges, and Utsav expenses
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* Consolidated Plan, Quota & Utsav Budget Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#0D0E10]">
                  <CreditCard className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-bold text-[#0D0E10] truncate">
                  {planSummary.spec.name}
                </h2>
              </div>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#059669] tabular-nums whitespace-nowrap">
                {remainingCredits} credits left
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-[#0D0E10]" style={{ width: `${creditPct}%` }} />
            </div>

            <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{planSummary.spec.maxCollectorsLabel}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigateToTab('templates')}
                className="font-semibold text-[#0D0E10] hover:text-[#10B981] capitalize cursor-pointer"
              >
                {mandal?.billing?.activeTemplate || 'classic'} template
              </button>
            </p>
          </div>

          <div className="border-t border-slate-100 pt-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Target className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                <span className="text-xs font-bold text-[#0D0E10] truncate">
                  {activeUtsav ? `${activeUtsav.name} Budget` : 'Consolidated Budget'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab('utsavs')}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#0D0E10] whitespace-nowrap cursor-pointer"
              >
                Utsavs →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Vargani Goal</span>
                  <span className="font-mono font-bold text-[#0D0E10] tabular-nums">
                    {utsavBudgetGoal > 0 ? `${collectionPct}%` : '—'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981]"
                    style={{ width: `${utsavBudgetGoal > 0 ? collectionPct : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Budget Spent</span>
                  <span className="font-mono font-bold text-[#0D0E10] tabular-nums">
                    {utsavBudgetGoal > 0 ? `${expensePct}%` : '0%'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${expensePct > 90 ? 'bg-red-500' : 'bg-[#0D0E10]'}`}
                    style={{ width: `${utsavBudgetGoal > 0 ? expensePct : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('billing')}
            className="w-full min-h-[42px] rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
          >
            {planSummary.planId === 'FREE' ? 'Upgrade Subscription & Unlock Features' : 'Manage Plan & Top-Up Credits'}
          </button>
        </div>
      </div>

      {/* Row 2: Dual-Axis Vargani Inflow vs. Utsav Spend Breakdown (8 cols) + Collection Sources (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-extrabold text-[#0D0E10] font-heading">
                Vargani Inflow vs. Utsav Spend Breakdown
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {activeUtsav ? activeUtsav.name : 'Ganeshotsav 2026'} · Daily Collections &amp; Cumulative Expenditure
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                  Daily Vargani
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
                  Cumulative Spend
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-3 border-t-2 border-dashed border-slate-400" />
                  Baseline Target
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setChartStyle('combo')}
                    className={`rounded-lg px-3 py-1 font-semibold transition-colors cursor-pointer ${
                      chartStyle === 'combo'
                        ? 'bg-white text-[#0D0E10] shadow-2xs border border-slate-200'
                        : 'text-slate-500 hover:text-[#0D0E10]'
                    }`}
                  >
                    Daily / Cumulative
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!entitlements.categoryAnalytics) {
                        setExportFeedback({
                          type: 'error',
                          text: 'Category Breakdown Graph unlocks on GROWTH plan (₹199) or higher.',
                        });
                        return;
                      }
                      setChartStyle('category');
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 font-semibold transition-colors cursor-pointer ${
                      chartStyle === 'category'
                        ? 'bg-white text-[#0D0E10] shadow-2xs border border-slate-200'
                        : 'text-slate-500 hover:text-[#0D0E10]'
                    }`}
                  >
                    {!entitlements.categoryAnalytics && (
                      <Lock className="h-3 w-3 text-amber-600 shrink-0" />
                    )}
                    <span>By Category</span>
                  </button>
                </div>

                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-0.5 text-[11px]">
                  {(
                    [
                      { id: 'ALL', label: 'All' },
                      { id: '30D', label: '30D' },
                      { id: '7D', label: '7D' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setChartRange(item.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                        chartRange === item.id
                          ? 'bg-[#0D0E10] text-[#D2F801]'
                          : 'text-slate-500 hover:text-[#0D0E10]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>{entitlements.styledExcel ? 'Export Excel (.xls)' : 'Export CSV (FREE)'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Window Summary Metric Strip */}
          <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] px-4 py-3 text-xs">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Window Inflow
              </span>
              <p className="font-mono font-extrabold text-[#059669] tabular-nums mt-0.5">
                +₹{windowIncomeSum.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Cumulative Spend
              </span>
              <p className="font-mono font-extrabold text-[#EA580C] tabular-nums mt-0.5">
                ₹{windowExpenseSum.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Net Delta
              </span>
              <p
                className={`font-mono font-extrabold tabular-nums mt-0.5 ${
                  windowNetDelta >= 0 ? 'text-[#059669]' : 'text-red-600'
                }`}
              >
                {windowNetDelta >= 0 ? '+' : ''}₹{windowNetDelta.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            {chartStyle === 'category' ? (
              categoryBreakdownData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdownData} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
                    <defs>
                      <linearGradient id="dashCategoryBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#10B981" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#64748B', fontWeight: 600 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94A3B8' }}
                      tickFormatter={(val) => `₹${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                      formatter={(val: any) => [`₹${Number(val || 0).toLocaleString('en-IN')}`, 'Total Collected']}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        color: '#0D0E10',
                        borderRadius: '5px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 8px 20px -4px rgba(13,14,16,0.12)',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    />
                    <Bar dataKey="amount" name="Collected" fill="url(#dashCategoryBar)" radius={[3, 3, 0, 0]} barSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No payment mode breakdown available yet.
                </div>
              )
            ) : timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={timelineData} margin={{ top: 14, right: 12, left: 0, bottom: 2 }}>
                  <defs>
                    <linearGradient id="mandairyEmeraldBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#047857" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                    <linearGradient id="mandairySaffronSpendArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EA580C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#EA580C" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B', fontWeight: 500 }}
                    tickFormatter={(str) => str.split('-').slice(1).join('/')}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0]?.payload;
                      if (!pt) return null;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
                          <span className="font-bold text-[#0D0E10]">{pt.dayLabel}:</span>{' '}
                          <span className="font-mono font-bold text-[#059669]">
                            +₹{Number(pt.income || 0).toLocaleString('en-IN')} collected
                          </span>{' '}
                          <span className="text-slate-400">•</span>{' '}
                          <span className="font-mono font-bold text-[#EA580C]">
                            ₹{Number(pt.cumulativeSpend || 0).toLocaleString('en-IN')} total spend
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="income"
                    name="Daily Vargani"
                    fill="url(#mandairyEmeraldBarGrad)"
                    radius={[2, 2, 0, 0]}
                    barSize={24}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativeSpend"
                    name="Cumulative Spend"
                    stroke="#EA580C"
                    strokeWidth={2.5}
                    fill="url(#mandairySaffronSpendArea)"
                    activeDot={{ r: 5, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="baselineTarget"
                    name="Baseline Target"
                    stroke="#94A3B8"
                    strokeWidth={1.75}
                    dot={false}
                    strokeDasharray="4 4"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-xs text-slate-400">
                <p>No daily transactions recorded yet for this view.</p>
              </div>
            )}
          </div>
        </div>

        {/* Collection Sources */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4">
              <h2 className="text-sm font-bold text-[#0D0E10]">Collection Sources</h2>
              <span className="text-xs text-slate-400">By Mode</span>
            </div>

            <div className="space-y-4">
              {paymentEntries.length > 0 ? (
                paymentEntries.map(([mode, amount]) => {
                  const num = Number(amount) || 0;
                  const pct = Math.max(4, Math.round((num / maxModeAmount) * 100));
                  return (
                    <div key={mode} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{mode}</span>
                        <span className="font-semibold text-[#0D0E10] tabular-nums">
                          ₹{num.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#10B981]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-6 text-center text-xs text-slate-400">
                  No collection sources recorded yet.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between text-xs">
            <span className="text-slate-500">Receipt Template</span>
            <button
              type="button"
              onClick={() => onNavigateToTab('templates')}
              className="font-bold text-[#0D0E10] hover:text-[#10B981] hover:underline capitalize cursor-pointer"
            >
              {mandal?.billing?.activeTemplate || 'classic'} →
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: 12-Col Split -> Transactions (8 cols) + Recent Donors (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8 min-w-0">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-[#0D0E10]">Transactions</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Recent verified donations and Utsav expenditure entries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('entries')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#FAFAFA] px-3 py-1 text-[11px] font-semibold text-slate-600 hover:text-[#0D0E10] whitespace-nowrap cursor-pointer"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
            {stats?.recentTransactions && stats.recentTransactions.length > 0 ? (
              stats.recentTransactions.slice(0, 5).map((tx: ITransaction) => {
                const isVoid = tx.status === 'VOID';
                const isIncome = tx.type === 'INCOME';
                return (
                  <div
                    key={tx.id}
                    className="grid grid-cols-12 items-center gap-3 py-3.5 text-xs hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="col-span-4 sm:col-span-2">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                          isVoid
                            ? 'bg-red-50 text-red-700'
                            : isIncome
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isVoid ? 'Voided' : isIncome ? 'Completed' : 'Expense'}
                      </span>
                    </div>

                    <div className="col-span-4 sm:col-span-4 min-w-0">
                      <p className="font-semibold text-[#0D0E10] truncate">
                        {tx.donorName || tx.vendorName || 'General Entry'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {tx.receiptNumber || tx.head} · {tx.paymentMode}
                      </p>
                    </div>

                    <div className="col-span-4 sm:col-span-3 text-right sm:text-left">
                      <p className="font-bold text-[#0D0E10] tabular-nums">
                        {isIncome ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(tx.date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="hidden sm:block sm:col-span-2 text-slate-500 truncate">
                      {tx.head}
                    </div>

                    <div className="col-span-12 sm:col-span-1 text-right">
                      {tx.receiptId ? (
                        <button
                          type="button"
                          id={`btn-view-rcpt-${tx.receiptId}`}
                          onClick={() => onViewReceipt(tx.receiptId!)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-[#0D0E10] hover:border-[#10B981] hover:text-[#10B981] cursor-pointer"
                        >
                          View
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                No transactions recorded yet. Click Add Income to create the first receipt.
              </div>
            )}
          </div>
        </div>

        {/* Recent Donors Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-[#0D0E10]">Recent Donors</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Patrons &amp; vargani contributors
              </p>
            </div>

            <div className="mt-2 divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {recentDonors.length > 0 ? (
                recentDonors.map((donor) => (
                  <div
                    key={donor.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D0E10] text-xs font-bold text-[#D2F801] shrink-0">
                        {donor.fullName
                          .split(' ')
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0D0E10] truncate">{donor.fullName}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {donor.email || donor.mobile}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#0D0E10] tabular-nums">
                        ₹{(donor.totalDonation || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {donor.donationCount || 1} receipts
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-6 text-center text-xs text-slate-400">
                  Donors will appear here once receipts are issued.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToTab('donors')}
            className="mt-4 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-[#FAFAFA] px-4 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
          >
            <span>See All Donors</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
