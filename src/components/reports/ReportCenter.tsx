import React, { useState, useEffect } from 'react';
import {
  Download,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Wallet,
  Archive,
  Lock,
  BarChart3,
  Users,
  FileText,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { jsPDF } from 'jspdf';
import { IUtsav, UserRole } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';
import {
  downloadAllMandalDataWorkbook,
  downloadCsvSheet,
  downloadStyledWorkbook,
} from '../../utils/exportDocuments.ts';

interface ReportCenterProps {
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
  onNavigateToTab?: (tab: NavTab) => void;
}

type ReportViewTab = 'overview' | 'income' | 'expense' | 'collectors' | 'statement';

export const ReportCenter: React.FC<ReportCenterProps> = ({
  utsavs,
  activeUtsav,
  onNavigateToTab,
}) => {
  const { mandal, hasRole } = useAuth();
  const entitlements = getPlanEntitlements(mandal);
  const [selectedUtsavId, setSelectedUtsavId] = useState(activeUtsav?.id || (utsavs[0]?.id || ''));
  const [viewTab, setViewTab] = useState<ReportViewTab>('overview');
  const [reportData, setReportData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportStatus, setExportStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canExportAllData = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.VIEWER
  );

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const res = await api.getFinancialReport(selectedUtsavId);
      setReportData(res);
    } catch (err) {
      console.error('Failed to load financial report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedUtsavId]);

  const COLORS = ['#10B981', '#0D0E10', '#0EA5E9', '#6366F1', '#F59E0B', '#EC4899', '#14B8A6'];

  const totalIncome = Number(reportData?.totalIncome ?? reportData?.summary?.totalIncome ?? 0);
  const totalExpense = Number(reportData?.totalExpense ?? reportData?.summary?.totalExpense ?? 0);
  const netBalance = Number(reportData?.netBalance ?? reportData?.summary?.netBalance ?? totalIncome - totalExpense);
  const selectedUtsavObj = utsavs.find((u) => u.id === selectedUtsavId);

  const incomeCategories: Array<{ head: string; amount: number; percentage: number }> = (
    reportData?.incomeByCategory ||
    reportData?.incomeByHead ||
    []
  ).map((item: any) => {
    const amount = Number(item.amount ?? item.value ?? 0);
    const pct = totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0;
    return {
      head: item.head || item.name || 'General',
      amount,
      percentage: Number(item.percentage ?? pct),
    };
  });

  const expenseCategories: Array<{ head: string; amount: number; percentage: number }> = (
    reportData?.expenseByCategory ||
    reportData?.expenseByHead ||
    []
  ).map((item: any) => {
    const amount = Number(item.amount ?? item.value ?? 0);
    const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
    return {
      head: item.head || item.name || 'Expense',
      amount,
      percentage: Number(item.percentage ?? pct),
    };
  });

  const collectorRanking: Array<{ name: string; count: number; amount: number }> = (
    reportData?.collectorRanking || []
  ).map((c: any) => ({
    name: c.name || 'Office Desk',
    count: Number(c.count || 0),
    amount: Number(c.amount || 0),
  }));

  const handleExportStyledExcel = () => {
    if (!reportData) return;
    const mName = mandal?.name || 'Mandal';
    const utsavLabel = selectedUtsavObj?.name || 'All Festivals';

    if (!entitlements.styledExcel) {
      const savedCsv = downloadCsvSheet(
        `${mName}_Summary_CSV`,
        ['Metric', 'Utsav Scope', 'Amount (INR)'],
        [
          ['Total Vargani Collection', utsavLabel, totalIncome],
          ['Total Utsav Expenditure', utsavLabel, totalExpense],
          ['Net Surplus Balance', utsavLabel, netBalance],
        ]
      );
      setExportStatus({
        type: 'success',
        text: `Core CSV downloaded (${savedCsv}). Upgrade to STARTER (₹79) for Multi-Sheet Styled Excel (.xls).`,
      });
      return;
    }

    downloadStyledWorkbook(`${mName}_Financial_Report`, [
      {
        name: 'Executive_Summary',
        headers: ['Metric', 'Utsav Scope', 'Amount (INR)'],
        rows: [
          ['Total Vargani Collection (जमा)', utsavLabel, totalIncome],
          ['Total Utsav Expenditure (खर्च)', utsavLabel, totalExpense],
          ['Net Surplus Balance (शिल्लक)', utsavLabel, netBalance],
          ['Verified Income Transactions', utsavLabel, Number(reportData?.summary?.incomeCount ?? 0)],
          ['Recorded Expense Bills', utsavLabel, Number(reportData?.summary?.expenseCount ?? 0)],
        ],
        options: {
          subtitle: `${mName} — Financial Audit Statement (${utsavLabel})`,
          currencyColumns: [2],
          columnWidths: [210, 160, 120],
        },
      },
      {
        name: 'Category_Breakdown',
        headers: ['Type', 'Head / Category', 'Share (%)', 'Amount (INR)'],
        rows: [
          ...incomeCategories.map((i) => ['Income', i.head, `${i.percentage}%`, i.amount]),
          ...expenseCategories.map((e) => ['Expense', e.head, `${e.percentage}%`, e.amount]),
        ],
        options: {
          subtitle: `${mName} — Category Income & Expenditure Breakdown`,
          currencyColumns: [3],
          totalsRow: ['NET SURPLUS', utsavLabel, '', netBalance],
        },
      },
      {
        name: 'Collector_Leaderboard',
        headers: ['Karyakarta / Collector', 'Receipts Issued', 'Total Collected (INR)'],
        rows: collectorRanking.map((c) => [c.name, c.count, c.amount]),
        options: {
          subtitle: `${mName} — Collector-Wise Collection Tally`,
          currencyColumns: [2],
          totalsRow: ['TOTAL COLLECTION', '', totalIncome],
        },
      },
    ]);
  };

  const handleExportPdf = () => {
    if (!reportData || !mandal) return;
    const doc = new jsPDF();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(13, 14, 16);
    doc.text(mandal.name.toUpperCase(), 105, 18, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(`FINANCIAL STATEMENT / जमा खर्च अहवाल`, 105, 25, { align: 'center' });
    doc.text(
      `Festival: ${selectedUtsavObj?.name || 'All Festivals'} | Generated: ${new Date().toLocaleDateString('en-IN')}`,
      105,
      31,
      { align: 'center' }
    );

    doc.line(14, 35, 196, 35);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Collection (जमा): Rs. ${totalIncome.toLocaleString('en-IN')}`, 14, 43);
    doc.text(`Total Expenditure (खर्च): Rs. ${totalExpense.toLocaleString('en-IN')}`, 14, 50);
    doc.setTextColor(16, 185, 129);
    doc.text(`Net Balance in Hand (शिल्लक): Rs. ${netBalance.toLocaleString('en-IN')}`, 14, 57);

    doc.setTextColor(30, 30, 30);
    doc.text(`INCOME BREAKDOWN`, 14, 68);
    doc.line(14, 70, 100, 70);

    let y = 77;
    doc.setFont('helvetica', 'normal');
    incomeCategories.forEach((item) => {
      doc.text(`${item.head}: Rs. ${item.amount.toLocaleString('en-IN')} (${item.percentage}%)`, 14, y);
      y += 6;
    });

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text(`EXPENSE BREAKDOWN`, 14, y);
    doc.line(14, y + 2, 100, y + 2);
    y += 8;

    doc.setFont('helvetica', 'normal');
    expenseCategories.forEach((item) => {
      doc.text(`${item.head}: Rs. ${item.amount.toLocaleString('en-IN')} (${item.percentage}%)`, 14, y);
      y += 6;
    });

    y += 20;
    doc.line(14, y, 70, y);
    doc.text(`Treasurer Signature`, 25, y + 5);

    doc.line(140, y, 196, y);
    doc.text(`President Signature`, 150, y + 5);

    doc.save(`Financial_Report_${selectedUtsavObj?.name || mandal.name}.pdf`);
  };

  const handleDownloadAllData = async () => {
    if (!entitlements.allDataBackup) {
      setExportStatus({
        type: 'error',
        text: 'One-Click 11-Sheet All-Data Excel Archive requires STARTER plan (₹79) or higher.',
      });
      if (onNavigateToTab) onNavigateToTab('billing');
      return;
    }

    setIsExportingAll(true);
    setExportStatus(null);
    try {
      const res = await api.exportAllMandalData();
      const saved = downloadAllMandalDataWorkbook(res.bundle);
      setExportStatus({
        type: 'success',
        text: `Downloaded complete 11-sheet Excel archive: ${saved}`,
      });
      setTimeout(() => setExportStatus(null), 5000);
    } catch (err: any) {
      setExportStatus({
        type: 'error',
        text: err?.message || 'Failed to download full Mandal data workbook.',
      });
    } finally {
      setIsExportingAll(false);
    }
  };

  if (isLoading && !reportData) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 shadow-xs">
        <MandairyLogoLoader
          size="lg"
          label="Compiling Financial Audit Reports..."
          sublabel="Aggregating category-wise income and expenditure ledgers"
        />
      </div>
    );
  }

  return (
    <div className="relative space-y-5">
      {isLoading && reportData && (
        <MandairyLogoLoader
          overlay
          size="md"
          label="Refreshing Report..."
          sublabel="Fetching updated festival figures"
        />
      )}

      {/* Top Action Header */}
      <div className="rounded-3xl border border-slate-200 bg-white px-5 py-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
            Hisab &amp; Financial Audit Reports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Balance sheets, category breakdowns, collector tallies, and printable statements (हिशोब अहवाल व ताळेबंद)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedUtsavId}
            onChange={(e) => setSelectedUtsavId(e.target.value)}
            aria-label="Select Festival Report Scope"
            className="min-h-[40px] rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0D0E10] focus:outline-none focus:border-[#0D0E10] cursor-pointer"
          >
            {utsavs.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportStyledExcel}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
            <span>{entitlements.styledExcel ? 'Export Excel' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer transition-colors whitespace-nowrap shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Audit PDF</span>
          </button>

          {canExportAllData && (
            <button
              type="button"
              id="btn-reports-export-all"
              onClick={handleDownloadAllData}
              disabled={isExportingAll}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap ${
                entitlements.allDataBackup
                  ? 'border-[#0D0E10] bg-[#0D0E10] text-[#D2F801] hover:bg-black'
                  : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {entitlements.allDataBackup ? (
                <Archive className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>
                {isExportingAll
                  ? 'Exporting...'
                  : entitlements.allDataBackup
                  ? 'All Data (.xls)'
                  : 'All Data (STARTER+)'}
              </span>
            </button>
          )}
        </div>
      </div>

      {exportStatus && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold ${
            exportStatus.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{exportStatus.text}</span>
          <button
            type="button"
            onClick={() => setExportStatus(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {/* Segmented Report View Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex justify-start sm:justify-center overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
          {(
            [
              { id: 'overview', label: 'Charts Overview', icon: BarChart3 },
              { id: 'income', label: 'Income Heads', icon: TrendingUp },
              { id: 'expense', label: 'Expense Heads', icon: TrendingDown },
              { id: 'collectors', label: 'Collector Tally', icon: Users },
              { id: 'statement', label: 'Audit Sheet', icon: FileText },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = viewTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewTab(item.id)}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap min-h-[38px] ${
                  active
                    ? 'bg-[#0D0E10] text-white shadow-xs'
                    : 'text-slate-500 hover:text-[#0D0E10]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#D2F801]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Collection (एकूण जमा)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-[#10B981]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-[#0D0E10] tabular-nums">
            ₹{totalIncome.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Expenses (एकूण खर्च)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-500">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-[#0D0E10] tabular-nums">
            ₹{totalExpense.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Net Surplus / शिल्लक
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0D0E10] text-[#D2F801]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-[#10B981] tabular-nums">
            ₹{netBalance.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* VIEW 1: Overview Charts */}
      {viewTab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading border-b border-slate-100 pb-3">
              Collection Sources (जमा विभागणी)
            </h3>
            <div className="mt-4 h-64">
              {incomeCategories.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={incomeCategories}
                      dataKey="amount"
                      nameKey="head"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={2}
                      label={({ name, percent }: any) => `${String(name).split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {incomeCategories.map((_entry, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D0E10',
                        border: 'none',
                        borderRadius: '5px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#FFFFFF' }}
                      formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No income categories recorded.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading border-b border-slate-100 pb-3">
              Expenditure by Category (खर्च विभागणी)
            </h3>
            <div className="mt-4 h-64">
              {expenseCategories.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={expenseCategories}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickFormatter={(val) => `₹${val / 1000}k`}
                    />
                    <YAxis
                      type="category"
                      dataKey="head"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      width={100}
                      tickFormatter={(name) => String(name).split(' ')[0]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D0E10',
                        border: 'none',
                        borderRadius: '5px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#FFFFFF' }}
                      formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Expense']}
                    />
                    <Bar dataKey="amount" fill="#0D0E10" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No expense categories recorded.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2 & 3: Income or Expense Structured Table */}
      {(viewTab === 'income' || viewTab === 'expense') && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0D0E10] font-heading">
              {viewTab === 'income' ? 'Income Heads Breakdown (जमा विभागणी)' : 'Expenditure Heads Breakdown (खर्च विभागणी)'}
            </h3>
            <span className="font-mono text-xs font-bold text-[#0D0E10] tabular-nums">
              Total: ₹{(viewTab === 'income' ? totalIncome : totalExpense).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="max-h-[54vh] min-h-[240px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-5 pr-3 w-12">#</th>
                  <th className="py-3 px-3">Head / Category</th>
                  <th className="py-3 px-3">Share Progress</th>
                  <th className="py-3 px-3 text-right">Share %</th>
                  <th className="py-3 pl-3 pr-5 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(viewTab === 'income' ? incomeCategories : expenseCategories).map((row, idx) => (
                  <tr key={row.head} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pl-5 pr-3 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-3 font-bold text-[#0D0E10]">{row.head}</td>
                    <td className="py-3 px-3 w-52">
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${viewTab === 'income' ? 'bg-[#10B981]' : 'bg-[#0D0E10]'}`}
                          style={{ width: `${row.percentage}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                      {row.percentage}%
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono font-extrabold text-[#0D0E10] tabular-nums">
                      ₹{row.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
                {(viewTab === 'income' ? incomeCategories : expenseCategories).length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      No entries recorded in this category scope yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: Collector Tally */}
      {viewTab === 'collectors' && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0D0E10] font-heading">
              Collector / Karyakarta Collection Leaderboard
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {collectorRanking.length} active collectors
            </span>
          </div>
          <div className="max-h-[54vh] min-h-[240px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-5 pr-3 w-12">Rank</th>
                  <th className="py-3 px-3">Collector / Karyakarta</th>
                  <th className="py-3 px-3 text-center">Receipts Issued</th>
                  <th className="py-3 pl-3 pr-5 text-right">Verified Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collectorRanking.map((row, idx) => (
                  <tr key={row.name} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pl-5 pr-3 font-mono font-bold text-[#0D0E10] tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#0D0E10]">{row.name}</td>
                    <td className="py-3 px-3 text-center font-mono text-slate-600 tabular-nums">
                      {row.count}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono font-extrabold text-[#10B981] tabular-nums">
                      ₹{row.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
                {collectorRanking.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-slate-400">
                      No collector collections recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 5: Formal Printable Audit Statement Sheet */}
      {viewTab === 'statement' && (
        <div className="space-y-3">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Formal Sheet</span>
            </button>
          </div>

          <div className="mx-auto max-w-4xl rounded-2xl border-2 border-[#0D0E10] bg-white p-6 sm:p-8 text-xs text-[#0D0E10]">
            {/* Formal Document Header */}
            <div className="border-b-2 border-[#0D0E10] pb-4 text-center">
              <h3 className="font-heading text-lg sm:text-xl font-extrabold uppercase tracking-tight">
                {mandal?.name || 'MANDAIRY MANDAL'}
              </h3>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                Financial Statement &amp; Audit Sheet (जमा खर्च ताळेबंद) — {selectedUtsavObj?.name || 'All Festivals'}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                Mandal Code: {mandal?.mandalCode || 'MND'} · Generated: {new Date().toLocaleDateString('en-IN')}
              </p>
            </div>

            {/* 2-Column Mandal & Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-slate-300">
              <div className="p-3 sm:border-r border-slate-300 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Mandal Information
                </p>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mandal Name</span>
                  <span className="font-bold">{mandal?.name || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">City / Area</span>
                  <span className="font-semibold">{mandal?.city || 'Maharashtra'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Tier</span>
                  <span className="font-mono font-bold">{entitlements.planId}</span>
                </div>
              </div>

              <div className="p-3 space-y-1 border-t sm:border-t-0 border-slate-300">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Statement Scope
                </p>
                <div className="flex justify-between">
                  <span className="text-slate-500">Festival / Utsav</span>
                  <span className="font-bold">{selectedUtsavObj?.name || 'Consolidated'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verified Receipts</span>
                  <span className="font-mono font-bold tabular-nums">{Number(reportData?.summary?.incomeCount ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expense Vouchers</span>
                  <span className="font-mono font-bold tabular-nums">{Number(reportData?.summary?.expenseCount ?? 0)}</span>
                </div>
              </div>
            </div>

            {/* 3-Column Financial Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 border-b border-slate-300">
              <div className="p-3 md:border-r border-slate-300">
                <p className="border-b border-slate-200 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Income / Vargani Heads
                </p>
                <div className="mt-2 space-y-1.5">
                  {incomeCategories.map((i) => (
                    <div key={i.head} className="flex justify-between gap-2">
                      <span className="truncate">{i.head}</span>
                      <span className="font-mono font-bold tabular-nums shrink-0">
                        ₹{i.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  {incomeCategories.length === 0 && <p className="text-slate-400">No income recorded</p>}
                </div>
                <div className="mt-3 flex justify-between border-t border-slate-300 pt-1.5 font-extrabold">
                  <span>Total Income</span>
                  <span className="font-mono tabular-nums">₹{totalIncome.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="p-3 md:border-r border-slate-300 border-t md:border-t-0">
                <p className="border-b border-slate-200 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Expenditure Heads
                </p>
                <div className="mt-2 space-y-1.5">
                  {expenseCategories.map((e) => (
                    <div key={e.head} className="flex justify-between gap-2">
                      <span className="truncate">{e.head}</span>
                      <span className="font-mono font-bold tabular-nums shrink-0">
                        ₹{e.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  {expenseCategories.length === 0 && <p className="text-slate-400">No expenses recorded</p>}
                </div>
                <div className="mt-3 flex justify-between border-t border-slate-300 pt-1.5 font-extrabold">
                  <span>Total Expenditure</span>
                  <span className="font-mono tabular-nums">₹{totalExpense.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="p-3 border-t md:border-t-0 border-slate-300">
                <p className="border-b border-slate-200 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Top Collectors
                </p>
                <div className="mt-2 space-y-1.5">
                  {collectorRanking.slice(0, 6).map((c) => (
                    <div key={c.name} className="flex justify-between gap-2">
                      <span className="truncate">{c.name} ({c.count})</span>
                      <span className="font-mono font-bold tabular-nums shrink-0">
                        ₹{c.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  {collectorRanking.length === 0 && <p className="text-slate-400">No collectors listed</p>}
                </div>
              </div>
            </div>

            {/* Net Payable / Surplus Summary */}
            <div className="mt-4 border-b border-slate-300 pb-4">
              <p className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Audit Balance Summary
              </p>
              <div className="mx-auto max-w-md space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold">Total Verified Vargani (जमा)</span>
                  <span className="font-mono font-bold tabular-nums">₹{totalIncome.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Total Approved Expenses (खर्च)</span>
                  <span className="font-mono font-bold tabular-nums">₹{totalExpense.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-t-2 border-[#0D0E10] pt-1.5 text-sm font-extrabold">
                  <span>Net Closing Balance (निव्वळ शिल्लक)</span>
                  <span className="font-mono text-[#059669] tabular-nums">
                    ₹{netBalance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Formal Signature Footer */}
            <div className="mt-8 grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-bold text-slate-700">
              <div>
                <div className="mx-auto mb-1 w-40 border-t border-slate-400" />
                <span>Treasurer Signature (खजिनदार)</span>
              </div>
              <div>
                <div className="mx-auto mb-1 w-40 border-t border-slate-400" />
                <span>President Signature (अध्यक्ष)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
