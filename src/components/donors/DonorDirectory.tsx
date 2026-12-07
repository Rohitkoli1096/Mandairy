import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  UserPlus,
  X,
  FileSpreadsheet,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { IDonor, ITransaction, IReceipt } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { downloadCsvSheet, downloadStyledExcelSheet } from '../../utils/exportDocuments.ts';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';

interface DonorDirectoryProps {
  onViewReceipt: (receiptId: string) => void;
  onNavigateToTab?: (tab: NavTab) => void;
}

const getInitials = (name?: string) => {
  if (!name) return 'DN';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
};

export const DonorDirectory: React.FC<DonorDirectoryProps> = ({
  onViewReceipt,
  onNavigateToTab: _onNavigateToTab,
}) => {
  const { mandal } = useAuth();
  const entitlements = getPlanEntitlements(mandal);
  const [donors, setDonors] = useState<IDonor[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'ALL' | 'REPEAT' | 'PATRON'>('ALL');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedDonor, setSelectedDonor] = useState<IDonor | null>(null);
  const [donorHistory, setDonorHistory] = useState<{
    transactions: ITransaction[];
    receipts: IReceipt[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDonors = async () => {
    setIsLoading(true);
    try {
      const res = await api.getDonors({ search: searchQuery });
      setDonors(res.donors || []);
    } catch (err) {
      console.error('Failed to fetch donors:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, segmentFilter, pageSize]);

  const handleSelectDonor = async (donor: IDonor) => {
    setSelectedDonor(donor);
    try {
      const res = await api.getDonorById(donor.id);
      setDonorHistory({
        transactions: res.transactions || [],
        receipts: res.receipts || [],
      });
    } catch (err) {
      console.error('Failed to fetch donor history:', err);
    }
  };

  const handleAddDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newMobile.trim()) return;

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await api.createDonor({
        fullName: newName.trim(),
        mobile: newMobile.trim(),
        address: newAddress.trim() || undefined,
      });
      setShowAddModal(false);
      setNewName('');
      setNewMobile('');
      setNewAddress('');
      await fetchDonors();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add donor profile');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredDonors = useMemo(() => {
    return donors.filter((d) => {
      if (segmentFilter === 'REPEAT') return (d.donationCount || 0) >= 2;
      if (segmentFilter === 'PATRON') return (d.totalDonation || 0) >= 5000;
      return true;
    });
  }, [donors, segmentFilter]);

  const totalContributions = donors.reduce((sum, d) => sum + d.totalDonation, 0);
  const repeatCount = donors.filter((d) => (d.donationCount || 0) >= 2).length;
  const totalPages = Math.max(1, Math.ceil(filteredDonors.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedDonors = filteredDonors.slice(startIdx, startIdx + pageSize);

  const handleExportDonorsExcel = () => {
    const mName = mandal?.name || 'Mandal';
    const headers = ['Patron Name', 'Mobile', 'Email', 'Address', 'Receipts Count', 'Last Donation', 'Lifetime Total (INR)'];
    const rows = filteredDonors.map((d) => [
      d.fullName,
      d.mobile,
      d.email || '',
      d.address || '',
      Number(d.donationCount || 0),
      d.lastDonationDate ? new Date(d.lastDonationDate).toLocaleDateString('en-IN') : '',
      Number(d.totalDonation || 0),
    ]);
    if (!entitlements.styledExcel) {
      downloadCsvSheet(`${mName}_Donors_Directory`, headers, rows);
      return;
    }
    downloadStyledExcelSheet(
      `${mName}_Donors_Directory`,
      'Donors_CRM',
      headers,
      rows,
      {
        subtitle: `${mName} — Donors & Patrons Directory`,
        currencyColumns: [6],
        totalsRow: ['TOTAL', '', '', `${filteredDonors.length} Registered Patrons`, '', '', totalContributions],
      }
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
            Donors &amp; Patrons Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {donors.length} registered patrons · ₹{totalContributions.toLocaleString('en-IN')} lifetime vargani (वर्गणीदार व देणगीदार यादी)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportDonorsExcel}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
            <span>{entitlements.styledExcel ? 'Export Excel' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Patron</span>
          </button>
        </div>
      </div>

      {/* Top Patrons Highlight Cards */}
      {donors.length >= 3 && !searchQuery && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {donors.slice(0, 3).map((donor, idx) => (
            <button
              key={donor.id}
              type="button"
              onClick={() => handleSelectDonor(donor)}
              className={`text-left cursor-pointer rounded-2xl p-4 transition-all border ${
                idx === 0
                  ? 'border-[#10B981] bg-white shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                  Rank #{idx + 1} · {idx === 0 ? 'Main Patron' : 'Key Contributor'}
                </span>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#059669] tabular-nums">
                  {donor.donationCount} receipts
                </span>
              </div>
              <h4 className="mt-2.5 font-bold text-[#0D0E10] text-sm truncate">{donor.fullName}</h4>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">{donor.mobile}</p>
              <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-slate-500">Lifetime Vargani</span>
                <span className="font-mono font-extrabold text-[#0D0E10] text-sm tabular-nums">
                  ₹{donor.totalDonation.toLocaleString('en-IN')}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Search, Filter & Directory Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search donor by name, mobile, or address..."
              className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9.5 pr-8 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
                aria-label="Clear donor search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 text-xs gap-0.5">
              <button
                type="button"
                onClick={() => setSegmentFilter('ALL')}
                className={`rounded-lg px-3 py-1 font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  segmentFilter === 'ALL' ? 'bg-[#0D0E10] text-white' : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                All ({donors.length})
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('REPEAT')}
                className={`rounded-lg px-3 py-1 font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  segmentFilter === 'REPEAT' ? 'bg-[#0D0E10] text-white' : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                Repeat ({repeatCount})
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('PATRON')}
                className={`rounded-lg px-3 py-1 font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  segmentFilter === 'PATRON' ? 'bg-[#0D0E10] text-white' : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                ₹5,000+
              </button>
            </div>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              aria-label="Donors rows per page"
              className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D0E10] cursor-pointer tabular-nums"
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={200}>200 / page</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="py-10">
            <MandairyLogoLoader size="sm" label="Loading donor directory..." />
          </div>
        ) : pagedDonors.length === 0 ? (
          <div className="py-12 text-center text-xs font-medium text-slate-400">
            No donors found matching your filter.
          </div>
        ) : (
          <>
            {/* Mobile Tap Cards */}
            <div className="md:hidden p-3.5 space-y-3 max-h-[60vh] overflow-y-auto">
              {pagedDonors.map((donor) => (
                <div
                  key={donor.id}
                  onClick={() => handleSelectDonor(donor)}
                  className="rounded-2xl border border-slate-200 bg-[#FAFAFA] p-4 space-y-2.5 cursor-pointer hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0D0E10]">
                        {getInitials(donor.fullName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0D0E10] truncate">{donor.fullName}</p>
                        <p className="text-[11px] font-mono text-slate-500">{donor.mobile}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-mono font-extrabold text-[#10B981] tabular-nums">
                        ₹{donor.totalDonation.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 tabular-nums">
                        {donor.donationCount} receipts
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px]">
                    <span className="text-slate-500 truncate max-w-[65%]">
                      {donor.address || 'Address not set'}
                    </span>
                    <span className="rounded-lg bg-white border border-slate-200 px-3 py-1 font-bold text-[#0D0E10] shrink-0">
                      View Hisab →
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop High-Density Table (Excel-style frozen header + scrolling rows) */}
            <div className="hidden md:block max-h-[54vh] min-h-[260px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                  <tr className="text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-3 pl-5 pr-2 font-bold w-10">#</th>
                    <th className="py-3 px-3 font-bold">Donor / Patron</th>
                    <th className="py-3 px-3 font-bold whitespace-nowrap">Contact</th>
                    <th className="py-3 px-3 font-bold">Address / Area</th>
                    <th className="py-3 px-3 font-bold text-center whitespace-nowrap">Receipts</th>
                    <th className="py-3 px-3 font-bold whitespace-nowrap">Last Donation</th>
                    <th className="py-3 px-3 font-bold text-right whitespace-nowrap">Lifetime Total</th>
                    <th className="py-3 pl-3 pr-5 font-bold text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {pagedDonors.map((donor, idx) => (
                    <tr
                      key={donor.id}
                      onClick={() => handleSelectDonor(donor)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-5 pr-2 font-mono text-[11px] text-slate-400 tabular-nums">
                        {startIdx + idx + 1}
                      </td>
                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#0D0E10]">
                            {getInitials(donor.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0D0E10] truncate">{donor.fullName}</p>
                            {donor.email && (
                              <p className="text-[11px] text-slate-500 truncate">{donor.email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">{donor.mobile}</td>
                      <td className="py-3 px-3 text-slate-500 max-w-xs truncate">{donor.address || '—'}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-[#0D0E10] tabular-nums">
                        {donor.donationCount}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {donor.lastDonationDate
                          ? new Date(donor.lastDonationDate).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-extrabold text-[#10B981] text-sm tabular-nums whitespace-nowrap">
                        ₹{donor.totalDonation.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectDonor(donor);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Hisab</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredDonors.length > pageSize && (
              <div className="border-t border-slate-200 bg-[#FAFAFA] px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-500 tabular-nums">
                  Showing {startIdx + 1}–{Math.min(startIdx + pageSize, filteredDonors.length)} of {filteredDonors.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1 font-semibold text-[#0D0E10] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1 font-semibold text-[#0D0E10] disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* DONOR HISTORY DRAWER */}
      {selectedDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#0D0E10]/60 backdrop-blur-xs">
          <div className="relative h-full w-full max-w-md rounded-l-3xl bg-white p-6 shadow-2xl overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-[#0D0E10]">{selectedDonor.fullName}</h3>
                  <p className="text-xs text-slate-500 font-mono">{selectedDonor.mobile}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDonor(null)}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 rounded-2xl bg-[#0D0E10] p-5 text-center text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Lifetime Contributions
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#D2F801] tabular-nums">
                  ₹{selectedDonor.totalDonation.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  Across {selectedDonor.donationCount} receipts
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Donation Receipts History
                </h4>

                {donorHistory?.transactions && donorHistory.transactions.length > 0 ? (
                  donorHistory.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#0D0E10]">
                          {tx.receiptNumber || 'MD-RECEIPT'}
                        </span>
                        <span className="font-extrabold text-[#10B981] text-sm tabular-nums">
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-slate-700">{tx.head}</p>
                      <div className="mt-2 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
                        <span className="tabular-nums">{new Date(tx.date).toLocaleDateString('en-IN')}</span>
                        {tx.receiptId && (
                          <button
                            type="button"
                            onClick={() => onViewReceipt(tx.receiptId!)}
                            className="font-bold text-[#0D0E10] hover:text-[#10B981] hover:underline cursor-pointer"
                          >
                            View पावती →
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">No receipt history recorded yet.</p>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedDonor(null)}
                className="w-full min-h-[42px] rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD DONOR MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0D0E10]">Add Patron Profile</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddDonor} className="mt-4 space-y-3">
              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {errorMsg}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name / नाव <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Balasaheb Thorat"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={newMobile}
                  onChange={(e) => setNewMobile(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address / Area</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="e.g. Shivaji Nagar, Pune"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-[#0D0E10]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
