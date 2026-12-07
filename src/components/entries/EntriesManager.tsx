import React, { useState, useEffect, useMemo } from 'react';
import {
  PlusCircle,
  MinusCircle,
  Receipt,
  Search,
  AlertTriangle,
  Ban,
  Clock,
  Check,
  X,
  FileSpreadsheet,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ITransaction,
  IPendingVargani,
  IUtsav,
  UserRole,
  TransactionType,
  PaymentMode,
  PendingStatus,
  TransactionStatus,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { downloadCsvSheet, downloadStyledExcelSheet } from '../../utils/exportDocuments.ts';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';

interface EntriesManagerProps {
  utsavs: IUtsav[];
  activeUtsav: IUtsav | null;
  onOpenIncomeModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenPendingModal: () => void;
  onViewReceipt: (receiptId: string) => void;
  onOpenDownloadPage?: (receiptId: string) => void;
  onNavigateToTab?: (tab: NavTab) => void;
  initialTab?: 'income' | 'expense' | 'pending';
  externalSearchQuery?: string;
}

const getInitials = (name?: string) => {
  if (!name) return 'MD';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
};

export const EntriesManager: React.FC<EntriesManagerProps> = ({
  activeUtsav,
  onOpenIncomeModal,
  onOpenExpenseModal,
  onOpenPendingModal,
  onViewReceipt,
  onOpenDownloadPage,
  onNavigateToTab: _onNavigateToTab,
  initialTab = 'income',
  externalSearchQuery,
}) => {
  const { hasRole, mandal } = useAuth();
  const entitlements = getPlanEntitlements(mandal);
  const [activeTab, setActiveTab] = useState<'income' | 'expense' | 'pending'>(initialTab);
  const [incomeList, setIncomeList] = useState<ITransaction[]>([]);
  const [expenseList, setExpenseList] = useState<ITransaction[]>([]);
  const [pendingList, setPendingList] = useState<IPendingVargani[]>([]);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [selectedMode, setSelectedMode] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'VOID'>('ALL');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, selectedMode, statusFilter, pageSize]);

  const [voidModalTx, setVoidModalTx] = useState<ITransaction | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  const [convertPendingItem, setConvertPendingItem] = useState<IPendingVargani | null>(null);
  const [convertMode, setConvertMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [convertNotes, setConvertNotes] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [incomeRes, expenseRes, pendingRes] = await Promise.all([
        api.getIncome({ utsavId: activeUtsav?.id || '', search: searchQuery }),
        api.getExpenses({ utsavId: activeUtsav?.id || '', search: searchQuery }),
        api.getPendingVargani({ utsavId: activeUtsav?.id || '' }),
      ]);

      setIncomeList(incomeRes.transactions || []);
      setExpenseList(expenseRes.transactions || []);
      setPendingList(pendingRes.pendingList || []);
    } catch (err) {
      console.error('Failed to load ledger entries:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeUtsav, searchQuery]);

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidModalTx || !voidReason.trim()) return;

    setIsVoiding(true);
    setActionError(null);
    try {
      if (voidModalTx.type === TransactionType.INCOME) {
        await api.voidIncome(voidModalTx.id, voidReason);
      } else {
        await api.voidExpense(voidModalTx.id, voidReason);
      }
      setVoidModalTx(null);
      setVoidReason('');
      await fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to void transaction');
    } finally {
      setIsVoiding(false);
    }
  };

  const handleConvertPending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertPendingItem) return;

    setIsConverting(true);
    setActionError(null);
    try {
      const res = await api.convertPendingToIncome(convertPendingItem.id, {
        paymentMode: convertMode,
        notes: convertNotes,
      });
      setConvertPendingItem(null);
      await fetchData();
      if (res.receipt) {
        onViewReceipt(res.receipt.id);
      }
    } catch (err: any) {
      setActionError(err.message || 'Failed to convert pledge');
    } finally {
      setIsConverting(false);
    }
  };

  const filteredIncome = useMemo(
    () =>
      incomeList.filter((tx) => {
        if (selectedMode !== 'ALL' && tx.paymentMode !== selectedMode) return false;
        if (statusFilter === 'ACTIVE' && tx.status === TransactionStatus.VOID) return false;
        if (statusFilter === 'VOID' && tx.status !== TransactionStatus.VOID) return false;
        return true;
      }),
    [incomeList, selectedMode, statusFilter]
  );

  const filteredExpense = useMemo(
    () =>
      expenseList.filter((tx) => {
        if (selectedMode !== 'ALL' && tx.paymentMode !== selectedMode) return false;
        if (statusFilter === 'ACTIVE' && tx.status === TransactionStatus.VOID) return false;
        if (statusFilter === 'VOID' && tx.status !== TransactionStatus.VOID) return false;
        return true;
      }),
    [expenseList, selectedMode, statusFilter]
  );

  const filteredPending = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pendingList.filter((p) => {
      if (statusFilter === 'ACTIVE' && p.status !== PendingStatus.PENDING) return false;
      if (statusFilter === 'VOID' && p.status === PendingStatus.PENDING) return false;
      if (q) {
        const match =
          p.personName.toLowerCase().includes(q) ||
          (p.mobile || '').toLowerCase().includes(q) ||
          (p.notes || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [pendingList, searchQuery, statusFilter]);

  const totalFilteredIncome = filteredIncome
    .filter((t) => t.status === TransactionStatus.COMPLETED)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFilteredExpense = filteredExpense
    .filter((t) => t.status === TransactionStatus.COMPLETED)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalPendingAmount = filteredPending
    .filter((p) => p.status === PendingStatus.PENDING)
    .reduce((sum, p) => sum + p.expectedAmount, 0);

  const activeRowsCount =
    activeTab === 'income'
      ? filteredIncome.length
      : activeTab === 'expense'
      ? filteredExpense.length
      : filteredPending.length;

  const totalPages = Math.max(1, Math.ceil(activeRowsCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;

  const pagedIncome = filteredIncome.slice(startIdx, startIdx + pageSize);
  const pagedExpense = filteredExpense.slice(startIdx, startIdx + pageSize);
  const pagedPending = filteredPending.slice(startIdx, startIdx + pageSize);

  const handleExportActiveExcel = () => {
    const mName = mandal?.name || 'Mandal';
    if (activeTab === 'income') {
      const headers = ['Receipt No', 'Donor Name', 'Mobile', 'Purpose / Head', 'Date', 'Mode', 'Collector', 'Status', 'Amount (INR)'];
      const rows = filteredIncome.map((tx) => [
        tx.receiptNumber || 'N/A',
        tx.donorName || '',
        tx.donorMobile || '',
        tx.head,
        new Date(tx.date).toLocaleDateString('en-IN'),
        tx.paymentMode,
        tx.collectorName || 'Office',
        tx.status,
        tx.status === TransactionStatus.COMPLETED ? Number(tx.amount || 0) : 0,
      ]);
      if (!entitlements.styledExcel) {
        downloadCsvSheet(`${mName}_Income_Receipts`, headers, rows);
        return;
      }
      downloadStyledExcelSheet(
        `${mName}_Income_Receipts`,
        'Income_Receipts',
        headers,
        rows,
        {
          subtitle: `${mName} — Income & Vargani Receipts Ledger`,
          currencyColumns: [8],
          totalsRow: ['TOTAL VERIFIED', '', `${filteredIncome.length} rows`, '', '', '', '', '', totalFilteredIncome],
        }
      );
      return;
    }

    if (activeTab === 'expense') {
      const headers = ['ID', 'Date', 'Vendor / Payee', 'Category', 'Mode', 'Status', 'Notes', 'Amount (INR)'];
      const rows = filteredExpense.map((tx) => [
        tx.id,
        new Date(tx.date).toLocaleDateString('en-IN'),
        tx.vendorName || 'Vendor',
        tx.head,
        tx.paymentMode,
        tx.status,
        tx.notes || '',
        tx.status === TransactionStatus.COMPLETED ? Number(tx.amount || 0) : 0,
      ]);
      if (!entitlements.styledExcel) {
        downloadCsvSheet(`${mName}_Utsav_Expenses`, headers, rows);
        return;
      }
      downloadStyledExcelSheet(
        `${mName}_Utsav_Expenses`,
        'Expenses',
        headers,
        rows,
        {
          subtitle: `${mName} — Utsav Expenses Ledger`,
          currencyColumns: [7],
          totalsRow: ['TOTAL EXPENSES', '', `${filteredExpense.length} bills`, '', '', '', '', totalFilteredExpense],
        }
      );
      return;
    }

    const headers = ['Sponsor Name', 'Mobile', 'Due Date', 'Status', 'Collector', 'Notes', 'Expected Amount (INR)'];
    const rows = filteredPending.map((p) => [
      p.personName,
      p.mobile,
      p.dueDate ? new Date(p.dueDate).toLocaleDateString('en-IN') : 'During Utsav',
      p.status,
      p.collectorName || '',
      p.notes || '',
      Number(p.expectedAmount || 0),
    ]);
    if (!entitlements.styledExcel) {
      downloadCsvSheet(`${mName}_Pending_Pledges`, headers, rows);
      return;
    }
    downloadStyledExcelSheet(
      `${mName}_Pending_Pledges`,
      'Pending_Pledges',
      headers,
      rows,
      {
        subtitle: `${mName} — Pending Vargani Pledges Queue`,
        currencyColumns: [6],
        totalsRow: ['TOTAL PENDING', '', '', '', '', '', totalPendingAmount],
      }
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Action Header Strip */}
      <div className="rounded-3xl border border-slate-200 bg-white px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
            Entries &amp; Receipts Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeUtsav ? activeUtsav.name : 'All Festivals Consolidated'} · Audit-protected transaction books &amp; vargani receipts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canIssueIncome && (
            <button
              id="btn-ledger-add-income"
              type="button"
              onClick={onOpenIncomeModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Issue Receipt</span>
            </button>
          )}

          {canManageExpense && (
            <button
              id="btn-ledger-add-expense"
              type="button"
              onClick={onOpenExpenseModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-white hover:bg-black transition-colors cursor-pointer whitespace-nowrap"
            >
              <MinusCircle className="h-3.5 w-3.5 text-red-400" />
              <span>Add Expense</span>
            </button>
          )}

          {canIssueIncome && (
            <button
              id="btn-ledger-add-pending"
              type="button"
              onClick={onOpenPendingModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              <span>Add Pledge</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportActiveExcel}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
            <span>{entitlements.styledExcel ? 'Export Excel' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-500 hover:text-red-800 ml-3 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Unified Filter, Inline Summary & Segmented Sub-Nav Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-b border-slate-100">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search donor, receipt #, mobile, vendor..."
              className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9.5 pr-8 py-2 text-xs font-medium text-[#0D0E10] placeholder:text-slate-400 focus:border-[#0D0E10] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              aria-label="Filter by payment mode"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Mode: All Payment Modes</option>
              <option value={PaymentMode.CASH}>Cash (रोख)</option>
              <option value={PaymentMode.UPI}>UPI / Online</option>
              <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer</option>
              <option value={PaymentMode.CHEQUE}>Cheque</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 md:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter by entry status"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Status: All</option>
              <option value="ACTIVE">Active / Pending</option>
              <option value="VOID">Voided / Closed</option>
            </select>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              aria-label="Rows per page"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none cursor-pointer tabular-nums"
            >
              <option value={15}>15 rows</option>
              <option value={25}>25 rows</option>
              <option value={50}>50 rows</option>
              <option value={250}>250 rows</option>
            </select>
          </div>
        </div>

        {/* Inline Summary & Segmented Ledger Switcher */}
        <div className="px-4 py-3 bg-[#FAFAFA] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center rounded-xl border border-slate-200 bg-white p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('income')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'income'
                  ? 'bg-[#0D0E10] text-white'
                  : 'text-slate-600 hover:text-[#0D0E10]'
              }`}
            >
              <Receipt className={`h-3.5 w-3.5 ${activeTab === 'income' ? 'text-[#D2F801]' : 'text-[#10B981]'}`} />
              <span>Income Receipts</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">({filteredIncome.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('expense')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'expense'
                  ? 'bg-[#0D0E10] text-white'
                  : 'text-slate-600 hover:text-[#0D0E10]'
              }`}
            >
              <MinusCircle className={`h-3.5 w-3.5 ${activeTab === 'expense' ? 'text-[#D2F801]' : 'text-red-500'}`} />
              <span>Expenses</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">({filteredExpense.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'pending'
                  ? 'bg-[#0D0E10] text-white'
                  : 'text-slate-600 hover:text-[#0D0E10]'
              }`}
            >
              <Clock className={`h-3.5 w-3.5 ${activeTab === 'pending' ? 'text-[#D2F801]' : 'text-amber-600'}`} />
              <span>Pending Pledges</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                ({filteredPending.filter((p) => p.status === PendingStatus.PENDING).length})
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
            <span className="text-slate-500">
              Verified Income:{' '}
              <strong className="font-mono text-[#059669]">₹{totalFilteredIncome.toLocaleString('en-IN')}</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-500">
              Total Spend:{' '}
              <strong className="font-mono text-[#0D0E10]">₹{totalFilteredExpense.toLocaleString('en-IN')}</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-500">
              Pending:{' '}
              <strong className="font-mono text-amber-700">₹{totalPendingAmount.toLocaleString('en-IN')}</strong>
            </span>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10">
          <MandairyLogoLoader size="sm" label="Loading ledger entries..." />
        </div>
      )}

      {/* TAB 1: Income Table & Mobile Cards */}
      {!isLoading && activeTab === 'income' && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="md:hidden p-3.5 space-y-3 max-h-[60vh] overflow-y-auto">
            {pagedIncome.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No income records matching criteria.
              </p>
            ) : (
              pagedIncome.map((tx) => {
                const isVoid = tx.status === TransactionStatus.VOID;
                return (
                  <div
                    key={tx.id}
                    className={`rounded-2xl border border-slate-200 p-4 space-y-3 ${
                      isVoid ? 'bg-red-50/40 opacity-70' : 'bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0D0E10]">
                          {getInitials(tx.donorName)}
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold text-slate-500">
                            {tx.receiptNumber || 'N/A'} · {new Date(tx.date).toLocaleDateString('en-IN')}
                          </span>
                          <p className={`text-sm font-extrabold truncate ${isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'}`}>
                            {tx.donorName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {tx.head} · {tx.paymentMode} {tx.collectorName ? `· ${tx.collectorName}` : ''}
                          </p>
                        </div>
                      </div>
                      <p className={`text-base font-extrabold tabular-nums shrink-0 ${isVoid ? 'line-through text-slate-400' : 'text-[#10B981]'}`}>
                        ₹{tx.amount.toLocaleString('en-IN')}
                      </p>
                    </div>
                    {(tx.receiptId || (!isVoid && canManageExpense)) && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                        {tx.receiptId && (
                          <>
                            <button
                              type="button"
                              onClick={() => onViewReceipt(tx.receiptId!)}
                              className="flex-1 min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0D0E10] cursor-pointer"
                            >
                              View पावती
                            </button>
                            {onOpenDownloadPage && (
                              <button
                                type="button"
                                onClick={() => onOpenDownloadPage(tx.receiptId!)}
                                className="flex-1 min-h-[42px] rounded-lg bg-[#0D0E10] px-3 py-1.5 text-xs font-bold text-[#D2F801] cursor-pointer"
                              >
                                PNG / PDF
                              </button>
                            )}
                          </>
                        )}
                        {!isVoid && canManageExpense && (
                          <button
                            type="button"
                            onClick={() => setVoidModalTx(tx)}
                            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 cursor-pointer"
                            title="Void Transaction"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block max-h-[54vh] min-h-[260px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 pl-5 pr-2 font-bold w-10">#</th>
                  <th className="py-3 px-3 font-bold whitespace-nowrap">Receipt No</th>
                  <th className="py-3 px-3 font-bold">Donor &amp; Mobile</th>
                  <th className="py-3 px-3 font-bold">Purpose / Head</th>
                  <th className="py-3 px-3 font-bold whitespace-nowrap">Mode</th>
                  <th className="py-3 px-3 font-bold">Collector</th>
                  <th className="py-3 px-3 font-bold whitespace-nowrap">Date</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-3 font-bold text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 pl-3 pr-5 font-bold text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pagedIncome.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-xs text-slate-400">
                      No income records matching criteria.
                    </td>
                  </tr>
                ) : (
                  pagedIncome.map((tx, idx) => {
                    const isVoid = tx.status === TransactionStatus.VOID;
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-[#F8FAFC] transition-colors ${
                          isVoid ? 'bg-red-50/30 text-slate-400' : ''
                        }`}
                      >
                        <td className="py-3 pl-5 pr-2 font-mono text-[11px] text-slate-400 tabular-nums">
                          {startIdx + idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-block rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0D0E10]">
                            {tx.receiptNumber || 'N/A'}
                          </span>
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#0D0E10]">
                              {getInitials(tx.donorName)}
                            </div>
                            <div className="min-w-0">
                              <p className={`font-bold truncate ${isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'}`}>
                                {tx.donorName}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500 truncate">
                                {tx.donorMobile || '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 font-medium">{tx.head}</td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{tx.paymentMode}</td>
                        <td className="py-3 px-3 text-slate-600">{tx.collectorName || 'Office'}</td>
                        <td className="py-3 px-3 text-slate-500 font-mono tabular-nums whitespace-nowrap">
                          {new Date(tx.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold ${
                              isVoid ? 'text-red-600' : 'text-[#059669]'
                            }`}
                          >
                            {isVoid ? 'Voided' : 'Verified'}
                          </span>
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-extrabold text-sm tabular-nums whitespace-nowrap ${
                          isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'
                        }`}>
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {tx.receiptId && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onViewReceipt(tx.receiptId!)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
                                  title="View & Print Receipt"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                {onOpenDownloadPage && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenDownloadPage(tx.receiptId!)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-[#0D0E10] text-[#D2F801] hover:bg-black cursor-pointer"
                                    title="Download PNG / PDF Receipt"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            )}

                            {!isVoid && canManageExpense && (
                              <button
                                type="button"
                                onClick={() => setVoidModalTx(tx)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 cursor-pointer"
                                title="Void Transaction"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Expense Table & Mobile Cards */}
      {!isLoading && activeTab === 'expense' && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="md:hidden p-3.5 space-y-3 max-h-[60vh] overflow-y-auto">
            {pagedExpense.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No expense records recorded yet.
              </p>
            ) : (
              pagedExpense.map((tx) => {
                const isVoid = tx.status === TransactionStatus.VOID;
                return (
                  <div
                    key={tx.id}
                    className={`rounded-2xl border border-slate-200 p-4 space-y-2.5 ${
                      isVoid ? 'bg-red-50/40 opacity-70' : 'bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(tx.date).toLocaleDateString('en-IN')} · {tx.head}
                        </span>
                        <p className={`text-sm font-extrabold truncate ${isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'}`}>
                          {tx.vendorName || 'Vendor'}
                        </p>
                        {tx.notes && (
                          <p className="text-[11px] text-slate-500 truncate">{tx.notes}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-base font-extrabold tabular-nums ${isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'}`}>
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-slate-500">{tx.paymentMode}</p>
                      </div>
                    </div>
                    {!isVoid && canManageExpense && (
                      <div className="flex justify-end pt-2 border-t border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setVoidModalTx(tx)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-red-600 cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Void Entry</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block max-h-[54vh] min-h-[260px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 pl-5 pr-2 font-bold w-10">#</th>
                  <th className="py-3 px-3 font-bold">Date</th>
                  <th className="py-3 px-3 font-bold">Vendor / Payee</th>
                  <th className="py-3 px-3 font-bold">Category</th>
                  <th className="py-3 px-3 font-bold">Notes</th>
                  <th className="py-3 px-3 font-bold">Mode</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-3 font-bold text-right">Amount</th>
                  <th className="py-3 pl-3 pr-5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pagedExpense.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                      No expense records recorded yet.
                    </td>
                  </tr>
                ) : (
                  pagedExpense.map((tx, idx) => {
                    const isVoid = tx.status === TransactionStatus.VOID;
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-[#F8FAFC] transition-colors ${
                          isVoid ? 'bg-red-50/30 text-slate-400' : ''
                        }`}
                      >
                        <td className="py-3 pl-5 pr-2 font-mono text-[11px] text-slate-400 tabular-nums">
                          {startIdx + idx + 1}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {new Date(tx.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-3 px-3 min-w-[160px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#0D0E10]">
                              {getInitials(tx.vendorName || 'VN')}
                            </div>
                            <span className={`font-bold ${isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'}`}>
                              {tx.vendorName || 'Vendor'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">{tx.head}</td>
                        <td className="py-3 px-3 text-slate-500 max-w-xs truncate">{tx.notes || '—'}</td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{tx.paymentMode}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`text-[11px] font-bold ${isVoid ? 'text-red-600' : 'text-slate-700'}`}>
                            {isVoid ? 'Voided' : 'Paid'}
                          </span>
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-extrabold text-sm tabular-nums whitespace-nowrap ${
                          isVoid ? 'line-through text-slate-400' : 'text-[#0D0E10]'
                        }`}>
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          {!isVoid && canManageExpense && (
                              <button
                              type="button"
                              onClick={() => setVoidModalTx(tx)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 cursor-pointer"
                              title="Void Expense"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Pending Vargani Pledges */}
      {!isLoading && activeTab === 'pending' && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="md:hidden p-3.5 space-y-3 max-h-[60vh] overflow-y-auto">
            {pagedPending.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No pending pledges! All vargani has been collected.
              </p>
            ) : (
              pagedPending.map((item) => {
                const isReceived = item.status === PendingStatus.RECEIVED;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border border-slate-200 p-4 space-y-3 ${
                      isReceived ? 'bg-emerald-50/30 text-slate-500' : 'bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0D0E10]">
                          {getInitials(item.personName)}
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold text-slate-500">
                            {item.status} · {item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-IN') : 'During Utsav'}
                          </span>
                          <p className="text-sm font-extrabold text-[#0D0E10] truncate">{item.personName}</p>
                          <p className="text-[11px] font-mono text-slate-500">{item.mobile || 'No mobile'}</p>
                        </div>
                      </div>
                      <p className="text-base font-extrabold text-[#0D0E10] tabular-nums shrink-0">
                        ₹{item.expectedAmount.toLocaleString('en-IN')}
                      </p>
                    </div>
                    {!isReceived && canIssueIncome && (
                      <button
                        type="button"
                        onClick={() => setConvertPendingItem(item)}
                        className="w-full min-h-[42px] rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] cursor-pointer"
                      >
                        Receive &amp; Issue Receipt
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block max-h-[54vh] min-h-[260px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 pl-5 pr-2 font-bold w-10">#</th>
                  <th className="py-3 px-3 font-bold">Sponsor / Person</th>
                  <th className="py-3 px-3 font-bold">Expected Date</th>
                  <th className="py-3 px-3 font-bold">Notes / Pledge Info</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-3 font-bold text-right">Pledged Amount</th>
                  <th className="py-3 pl-3 pr-5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pagedPending.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                      No pending pledges! All vargani has been collected.
                    </td>
                  </tr>
                ) : (
                  pagedPending.map((item, idx) => {
                    const isReceived = item.status === PendingStatus.RECEIVED;
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-[#F8FAFC] transition-colors ${
                          isReceived ? 'bg-emerald-50/20 text-slate-500' : ''
                        }`}
                      >
                        <td className="py-3 pl-5 pr-2 font-mono text-[11px] text-slate-400 tabular-nums">
                          {startIdx + idx + 1}
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#0D0E10]">
                              {getInitials(item.personName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#0D0E10] truncate">{item.personName}</p>
                              <p className="text-[11px] font-mono text-slate-500 truncate">{item.mobile || 'N/A'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-IN') : 'During Utsav'}
                        </td>
                        <td className="py-3 px-3 text-slate-500 max-w-xs truncate">{item.notes || '—'}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`text-[11px] font-bold ${isReceived ? 'text-[#059669]' : 'text-amber-700'}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-sm text-[#0D0E10] tabular-nums whitespace-nowrap">
                          ₹{item.expectedAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          {!isReceived && canIssueIncome && (
                            <button
                              type="button"
                              onClick={() => setConvertPendingItem(item)}
                              className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-3.5 py-1.5 text-[11px] font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer"
                            >
                              Receive &amp; Issue Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Footer */}
      {!isLoading && activeRowsCount > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 tabular-nums">
            Showing <strong className="text-[#0D0E10]">{startIdx + 1}</strong> to{' '}
            <strong className="text-[#0D0E10]">{Math.min(startIdx + pageSize, activeRowsCount)}</strong> of{' '}
            <strong className="text-[#0D0E10]">{activeRowsCount}</strong> entries
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <span className="inline-flex h-8 min-w-[44px] items-center justify-center rounded-lg bg-[#0D0E10] px-3 font-mono text-xs font-bold text-[#D2F801] tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* VOID CONFIRMATION MODAL */}
      {voidModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold text-[#0D0E10]">Void Transaction (हिशोब रद्द करा)</h3>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              You are about to void transaction <span className="font-bold text-[#0D0E10]">{voidModalTx.receiptNumber || voidModalTx.id}</span> of{' '}
              <span className="font-bold text-[#0D0E10] tabular-nums">₹{voidModalTx.amount}</span>. This reverses its balance and records an immutable audit entry.
            </p>

            <form onSubmit={handleVoidSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Voiding <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="e.g. Duplicate entry or cheque bounced"
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs text-[#0D0E10] focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVoidModalTx(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVoiding}
                  className="rounded-lg bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                >
                  {isVoiding ? 'Voiding...' : 'Confirm Void'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONVERT PENDING MODAL */}
      {convertPendingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0D0E10]">Receive Donation &amp; Generate Receipt</h3>
                <p className="text-xs text-slate-500">From {convertPendingItem.personName}</p>
              </div>
              <button
                type="button"
                onClick={() => setConvertPendingItem(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConvertPending} className="mt-4 space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Amount to Receive</span>
                <span className="text-base font-extrabold text-[#10B981] tabular-nums">
                  ₹{convertPendingItem.expectedAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Mode Received
                </label>
                <select
                  value={convertMode}
                  onChange={(e) => setConvertMode(e.target.value as PaymentMode)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-medium text-[#0D0E10]"
                >
                  <option value={PaymentMode.CASH}>Cash (रोख)</option>
                  <option value={PaymentMode.UPI}>UPI / Online (GPay, PhonePe)</option>
                  <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer</option>
                  <option value={PaymentMode.CHEQUE}>Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={convertNotes}
                  onChange={(e) => setConvertNotes(e.target.value)}
                  placeholder="Optional remarks"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConvertPendingItem(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConverting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>{isConverting ? 'Generating Receipt...' : 'Save & Print Receipt'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
