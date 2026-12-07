import React, { useState, useEffect } from 'react';
import {
  Search,
  Image as ImageIcon,
  FileText,
  Printer,
  Share2,
  Copy,
  Check,
  Download,
  FileCheck2,
  Palette,
  RefreshCw,
  Archive,
} from 'lucide-react';
import QRCode from 'qrcode';
import { IReceipt, IMandal, IUtsav, ReceiptTemplateType, UserRole } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { ReceiptCardSurface } from './ReceiptViewer.tsx';
import {
  buildReceiptFileBase,
  downloadReceiptPdf,
  downloadReceiptPng,
  downloadAllMandalDataWorkbook,
  ReceiptPdfPaperSize,
  sanitizeFilename,
} from '../../utils/exportDocuments.ts';

interface ReceiptDownloadPageProps {
  activeUtsav: IUtsav | null;
  initialReceiptId?: string | null;
  onClearInitialReceipt?: () => void;
}

export const ReceiptDownloadPage: React.FC<ReceiptDownloadPageProps> = ({
  activeUtsav,
  initialReceiptId,
  onClearInitialReceipt,
}) => {
  const { mandal, hasRole } = useAuth();
  const [receipts, setReceipts] = useState<IReceipt[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialReceiptId || null);
  const [selectedDetail, setSelectedDetail] = useState<{
    receipt: IReceipt;
    mandal: IMandal;
    utsav: IUtsav;
    whatsappUrl: string;
  } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [customFileName, setCustomFileName] = useState('');
  const [paperSize, setPaperSize] = useState<ReceiptPdfPaperSize>('a5');
  const [styleOverride, setStyleOverride] = useState<ReceiptTemplateType | null>(null);

  const [isListLoading, setIsListLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [exportToast, setExportToast] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const canExportAllData = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.VIEWER
  );

  const fetchReceiptsList = async () => {
    setIsListLoading(true);
    try {
      const res = await api.getReceipts({
        ...(activeUtsav?.id ? { utsavId: activeUtsav.id } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      });
      const list: IReceipt[] = res.receipts || [];
      setReceipts(list);
      if (initialReceiptId && list.some((r) => r.id === initialReceiptId)) {
        setSelectedId(initialReceiptId);
        onClearInitialReceipt?.();
      } else if ((!selectedId || !list.some((r) => r.id === selectedId)) && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch receipts:', err);
    } finally {
      setIsListLoading(false);
    }
  };

  useEffect(() => {
    fetchReceiptsList();
  }, [activeUtsav?.id, searchQuery]);

  useEffect(() => {
    if (initialReceiptId) {
      setSelectedId(initialReceiptId);
    }
  }, [initialReceiptId]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    setIsDetailLoading(true);
    api
      .getReceiptById(selectedId)
      .then((res) => {
        setSelectedDetail(res);
        if (res?.receipt) {
          setCustomFileName(buildReceiptFileBase(res.receipt.donorName, res.receipt.receiptNumber));
          setStyleOverride(
            (res.receipt.templateStyle || res.mandal?.billing?.activeTemplate || 'classic') as ReceiptTemplateType
          );
        }
      })
      .catch((err) => {
        console.error('Failed to load receipt detail:', err);
      })
      .finally(() => {
        setIsDetailLoading(false);
      });
  }, [selectedId]);

  const activeReceipt = selectedDetail?.receipt;
  const activeMandal = selectedDetail?.mandal || mandal;
  const activeDetailUtsav = selectedDetail?.utsav || activeUtsav;
  const unlockedTemplates: ReceiptTemplateType[] = (mandal?.billing?.unlockedTemplates || [
    'classic',
  ]) as ReceiptTemplateType[];
  const resolvedStyle: ReceiptTemplateType =
    styleOverride ||
    (activeReceipt?.templateStyle as ReceiptTemplateType) ||
    (activeMandal?.billing?.activeTemplate as ReceiptTemplateType) ||
    'classic';
  const verificationCode =
    activeReceipt?.verificationCode || (activeReceipt ? `VER-${activeReceipt.receiptNumber}` : '');
  const shareUrl =
    activeReceipt && typeof window !== 'undefined'
      ? `${window.location.origin}/?receipt=${encodeURIComponent(
          activeReceipt.receiptNumber
        )}&v=${encodeURIComponent(verificationCode)}`
      : '';

  useEffect(() => {
    if (!activeReceipt) return;
    const payload = activeReceipt.qrPayload || shareUrl || verificationCode;
    QRCode.toDataURL(payload, {
      width: 180,
      margin: 1,
      color: { dark: '#0D0E10', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [activeReceipt, shareUrl, verificationCode]);

  const handleQuickRowDownload = async (item: IReceipt, format: 'png' | 'pdf') => {
    if (!mandal) return;
    setExportingKey(`${item.id}_${format}`);
    setExportToast(null);
    try {
      const verifyPayload =
        item.qrPayload ||
        `${window.location.origin}/?receipt=${encodeURIComponent(item.receiptNumber)}&v=${encodeURIComponent(
          item.verificationCode || `VER-${item.receiptNumber}`
        )}`;
      const tpl = (item.templateStyle || mandal.billing?.activeTemplate || 'classic') as ReceiptTemplateType;
      const saved =
        format === 'png'
          ? await downloadReceiptPng({
              receipt: item,
              mandal,
              utsav: activeUtsav,
              templateStyle: tpl,
              verifyUrl: verifyPayload,
            })
          : await downloadReceiptPdf({
              receipt: item,
              mandal,
              utsav: activeUtsav,
              templateStyle: tpl,
              verifyUrl: verifyPayload,
              pdfPaperSize: paperSize,
            });
      setExportToast(`Downloaded ${saved}`);
      setTimeout(() => setExportToast(null), 4000);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadSelected = async (format: 'png' | 'pdf') => {
    if (!activeReceipt || !activeMandal) return;
    setExportingKey(`main_${format}`);
    setExportToast(null);
    try {
      const base = sanitizeFilename(
        customFileName,
        buildReceiptFileBase(activeReceipt.donorName, activeReceipt.receiptNumber)
      );
      const saved =
        format === 'png'
          ? await downloadReceiptPng({
              receipt: activeReceipt,
              mandal: activeMandal,
              utsav: activeDetailUtsav,
              templateStyle: resolvedStyle,
              verifyUrl: activeReceipt.qrPayload || shareUrl || verificationCode,
              customBaseName: base,
            })
          : await downloadReceiptPdf({
              receipt: activeReceipt,
              mandal: activeMandal,
              utsav: activeDetailUtsav,
              templateStyle: resolvedStyle,
              verifyUrl: activeReceipt.qrPayload || shareUrl || verificationCode,
              customBaseName: base,
              pdfPaperSize: paperSize,
            });
      setExportToast(`Saved file by donor name: ${saved}`);
      setTimeout(() => setExportToast(null), 4000);
    } finally {
      setExportingKey(null);
    }
  };

  const handleCopyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadAllData = async () => {
    setIsExportingAll(true);
    setExportToast(null);
    try {
      const res = await api.exportAllMandalData();
      const saved = downloadAllMandalDataWorkbook(res.bundle);
      setExportToast(`Exported complete 11-sheet Mandal archive: ${saved}`);
      setTimeout(() => setExportToast(null), 5000);
    } catch (err: any) {
      setExportToast(err?.message || 'Unable to export full Mandal archive.');
    } finally {
      setIsExportingAll(false);
    }
  };

  const cleanFilePreview = activeReceipt
    ? sanitizeFilename(
        customFileName,
        buildReceiptFileBase(activeReceipt.donorName, activeReceipt.receiptNumber)
      )
    : 'Donor_Receipt';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0D0E10] text-[#D2F801]">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold font-heading tracking-tight text-[#0D0E10]">
              Receipts Download Center (PNG &amp; PDF by Donor Name)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any issued receipt, customize the donor file name or paper format, and export crisp PNG images or printable PDFs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canExportAllData && (
            <button
              type="button"
              id="btn-receipts-export-all"
              onClick={handleDownloadAllData}
              disabled={isExportingAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#0D0E10] bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>{isExportingAll ? 'Exporting...' : 'Download All Data'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={fetchReceiptsList}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Refresh Receipts</span>
          </button>
        </div>
      </div>

      {exportToast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <Download className="h-4 w-4 text-[#10B981] shrink-0" />
          <span>{exportToast}</span>
        </div>
      )}

      {/* Main 12-Col Split: Donor Receipt Selector (5) + Live Export Studio (7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Donor Receipts List with locked header + Excel-like scrollable rows */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[460px] lg:max-h-[680px] lg:h-[calc(100vh-13rem)] shadow-2xs">
          <div className="shrink-0 border-b border-slate-200 p-4 space-y-3 bg-[#FAFAFA]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0D0E10]">Issued Receipts ({receipts.length})</h2>
              <span className="text-[11px] font-medium text-slate-500">Click row to preview</span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search donor name, receipt no, mobile..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
            {isListLoading ? (
              <div className="p-8">
                <MandairyLogoLoader size="sm" label="Loading receipts..." />
              </div>
            ) : receipts.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No receipts found matching your search.
              </div>
            ) : (
              receipts.map((item) => {
                const isSelected = selectedId === item.id;
                const fileHint = buildReceiptFileBase(item.donorName, item.receiptNumber);
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#D2F801]/20 border-l-0'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0D0E10] truncate">
                          {item.donorName}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                          {item.receiptNumber} · ₹{item.amount.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 tabular-nums shrink-0">
                        {new Date(item.date).toLocaleDateString('en-IN')}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-slate-400 truncate">
                        {fileHint}.*
                      </span>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleQuickRowDownload(item, 'png')}
                          disabled={exportingKey !== null}
                          title={`Download ${fileHint}.png`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                        >
                          <ImageIcon className="h-3 w-3" />
                          <span>{exportingKey === `${item.id}_png` ? '...' : 'PNG'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickRowDownload(item, 'pdf')}
                          disabled={exportingKey !== null}
                          title={`Download ${fileHint}.pdf`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#0D0E10] px-2.5 py-1 text-[10px] font-bold text-[#D2F801] hover:bg-black cursor-pointer disabled:opacity-50"
                        >
                          <FileText className="h-3 w-3" />
                          <span>{exportingKey === `${item.id}_pdf` ? '...' : 'PDF'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Dedicated Export Options & Live Preview */}
        <div className="lg:col-span-7 space-y-5">
          {isDetailLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-14">
              <MandairyLogoLoader size="md" label="Loading selected receipt..." />
            </div>
          ) : !activeReceipt || !activeMandal ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
              Select a receipt on the left to customize its file name and download as PNG or PDF.
            </div>
          ) : (
            <>
              {/* Export Configuration Panel */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0D0E10]">
                      Export Settings for {activeReceipt.donorName}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Files save automatically with the donor&apos;s name and receipt ID.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#10B981]">
                    #{activeReceipt.receiptNumber}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  {/* Custom Filename Input */}
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Download File Name (By Donor Name)
                    </label>
                    <input
                      type="text"
                      value={customFileName}
                      onChange={(e) => setCustomFileName(e.target.value)}
                      placeholder="DonorName_ReceiptNo"
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1 text-[10px] text-slate-400">
                      Output: <span className="font-mono text-slate-600">{cleanFilePreview}.png</span> /{' '}
                      <span className="font-mono text-slate-600">{cleanFilePreview}.pdf</span>
                    </p>
                  </div>

                  {/* PDF Paper Format Selector */}
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      PDF Paper Layout
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setPaperSize('a5')}
                        className={`rounded-lg py-1.5 font-semibold cursor-pointer transition-colors ${
                          paperSize === 'a5'
                            ? 'bg-white text-[#0D0E10] border border-slate-200 shadow-2xs'
                            : 'text-slate-500 hover:text-[#0D0E10]'
                        }`}
                      >
                        A5 Voucher
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaperSize('a4')}
                        className={`rounded-lg py-1.5 font-semibold cursor-pointer transition-colors ${
                          paperSize === 'a4'
                            ? 'bg-white text-[#0D0E10] border border-slate-200 shadow-2xs'
                            : 'text-slate-500 hover:text-[#0D0E10]'
                        }`}
                      >
                        A4 Sheet
                      </button>
                    </div>
                  </div>
                </div>

                {/* Unlocked Template Switcher for Preview & Export */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Palette className="h-4 w-4 text-[#10B981]" />
                    <span className="font-semibold">Voucher Style:</span>
                    <div className="flex items-center gap-1.5">
                      {(['classic', 'celebration', 'signature'] as ReceiptTemplateType[]).map((tpl) => {
                        const unlocked = unlockedTemplates.includes(tpl);
                        return (
                          <button
                            key={tpl}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setStyleOverride(tpl)}
                            title={unlocked ? `Preview ${tpl} layout` : 'Unlock this template under Receipt Templates'}
                            className={`rounded-lg px-3 py-1 text-[11px] font-bold capitalize transition-colors ${
                              resolvedStyle === tpl
                                ? 'bg-[#0D0E10] text-[#D2F801]'
                                : unlocked
                                ? 'border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100 cursor-pointer'
                                : 'border border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                            }`}
                          >
                            {tpl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Primary Export Actions */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleDownloadSelected('png')}
                    disabled={exportingKey !== null}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0D0E10] px-4 py-2.5 text-xs font-bold text-white hover:bg-black cursor-pointer disabled:opacity-50"
                  >
                    <ImageIcon className="h-4 w-4 text-[#D2F801]" />
                    <span>{exportingKey === 'main_png' ? 'Rendering PNG...' : 'Download PNG (1600px)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadSelected('pdf')}
                    disabled={exportingKey !== null}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer disabled:opacity-50"
                  >
                    <FileText className="h-4 w-4" />
                    <span>
                      {exportingKey === 'main_pdf' ? 'Building PDF...' : `Download PDF (${paperSize.toUpperCase()})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  {selectedDetail?.whatsappUrl && (
                    <a
                      href={selectedDetail.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 cursor-pointer ml-auto"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>Send on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Live Receipt Preview Surface */}
              <div className="rounded-2xl border border-slate-200 bg-[#F1F5F9] p-4 sm:p-6 flex justify-center">
                <ReceiptCardSurface
                  receipt={activeReceipt}
                  mandal={activeMandal}
                  utsav={activeDetailUtsav}
                  templateStyle={resolvedStyle}
                  qrDataUrl={qrDataUrl}
                  verificationCode={verificationCode}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
