import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  Share2,
  Check,
  ShieldCheck,
  Copy,
  Image as ImageIcon,
  FileText,
  ExternalLink,
} from 'lucide-react';
import QRCode from 'qrcode';
import { IReceipt, IMandal, IUtsav, ReceiptTemplateType } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import {
  buildReceiptFileBase,
  downloadReceiptPdf,
  downloadReceiptPng,
} from '../../utils/exportDocuments.ts';

interface ReceiptViewerProps {
  receiptId: string;
  onClose: () => void;
  onOpenDownloadPage?: (receiptId: string) => void;
}

const TEMPLATE_LABELS: Record<ReceiptTemplateType, string> = {
  classic: 'Classic Edition',
  celebration: 'Celebration Edition',
  signature: 'Pro Signature',
};

export const ReceiptViewer: React.FC<ReceiptViewerProps> = ({
  receiptId,
  onClose,
  onOpenDownloadPage,
}) => {
  const [receiptData, setReceiptData] = useState<{
    receipt: IReceipt;
    mandal: IMandal;
    utsav: IUtsav;
    whatsappUrl: string;
  } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | null>(null);
  const [exportBanner, setExportBanner] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    api
      .getReceiptById(receiptId)
      .then((res) => {
        setReceiptData(res);
      })
      .catch((err) => {
        console.error('Failed to load receipt:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [receiptId]);

  const receipt = receiptData?.receipt;
  const mandal = receiptData?.mandal;
  const utsav = receiptData?.utsav;
  const templateStyle = (receipt?.templateStyle ||
    mandal?.billing?.activeTemplate ||
    (mandal?.billing as any)?.activeTemplateStyle ||
    'classic') as ReceiptTemplateType;
  const verificationCode = receipt?.verificationCode || (receipt ? `VER-${receipt.receiptNumber}` : '');
  const shareUrl =
    receipt && typeof window !== 'undefined'
      ? `${window.location.origin}/?receipt=${encodeURIComponent(receipt.receiptNumber)}&v=${encodeURIComponent(
          verificationCode
        )}`
      : '';

  useEffect(() => {
    if (!receipt) return;
    const payload = receipt.qrPayload || shareUrl || verificationCode;
    QRCode.toDataURL(payload, {
      width: 180,
      margin: 1,
      color: { dark: '#0D0E10', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [receipt, shareUrl, verificationCode]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleDownloadPng = async () => {
    if (!receipt || !mandal) return;
    setExportingType('png');
    setExportBanner(null);
    try {
      const savedName = await downloadReceiptPng({
        receipt,
        mandal,
        utsav,
        templateStyle,
        verifyUrl: receipt.qrPayload || shareUrl || verificationCode,
      });
      setExportBanner(`Saved PNG by donor name: ${savedName}`);
      setTimeout(() => setExportBanner(null), 4000);
    } catch (err) {
      console.error('PNG export failed:', err);
    } finally {
      setExportingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!receipt || !mandal) return;
    setExportingType('pdf');
    setExportBanner(null);
    try {
      const savedName = await downloadReceiptPdf({
        receipt,
        mandal,
        utsav,
        templateStyle,
        verifyUrl: receipt.qrPayload || shareUrl || verificationCode,
      });
      setExportBanner(`Saved PDF by donor name: ${savedName}`);
      setTimeout(() => setExportBanner(null), 4000);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExportingType(null);
    }
  };

  if (!receiptId) return null;

  const expectedBaseName = receipt
    ? buildReceiptFileBase(receipt.donorName, receipt.receiptNumber)
    : 'Receipt';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/70 p-3 sm:p-5 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Crisp Light Executive Toolbar Header */}
        <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3.5 print:hidden">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Left Metadata */}
            <div className="flex items-center gap-3 min-w-0">
              <MandairyLogo className="h-11 w-11 shrink-0" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <h3 className="text-sm font-extrabold font-heading text-[#0D0E10] whitespace-nowrap">
                    Official Digital Receipt
                  </h3>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-600 whitespace-nowrap">
                    {TEMPLATE_LABELS[templateStyle]}
                  </span>
                  {receipt && (
                    <>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-[#10B981] whitespace-nowrap">
                        {receipt.receiptNumber}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Download name: <span className="font-mono font-semibold text-[#0D0E10]">{expectedBaseName}.png / .pdf</span>
                </p>
              </div>
            </div>

            {/* Right Action Buttons (Single-line clean controls) */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenDownloadPage && receipt && (
                <button
                  type="button"
                  onClick={() => {
                    const idToOpen = receipt.id;
                    onClose();
                    onOpenDownloadPage(idToOpen);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Download Page</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyLink}
                title="Copy verification link"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Link'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!receipt || exportingType !== null}
                title={`Download as ${expectedBaseName}.png`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#0D0E10] px-3 py-1.5 text-xs font-bold text-white hover:bg-black transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#D2F801]" />
                <span>{exportingType === 'png' ? 'Saving...' : 'PNG'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={!receipt || exportingType !== null}
                title={`Download as ${expectedBaseName}.pdf`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-3 py-1.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{exportingType === 'pdf' ? 'Saving...' : 'PDF'}</span>
              </button>

              {receiptData?.whatsappUrl && (
                <a
                  href={receiptData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close receipt viewer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {exportBanner && (
            <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-900">
              <Download className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
              <span>{exportBanner}</span>
            </div>
          )}
        </div>

        {/* Receipt Body Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F8FAFC] flex items-start justify-center">
          {isLoading ? (
            <div className="py-16">
              <MandairyLogoLoader size="md" label="Preparing Official Receipt Voucher..." />
            </div>
          ) : !receiptData || !receipt || !mandal ? (
            <div className="py-12 text-center text-sm font-semibold text-red-600">
              Receipt record could not be loaded.
            </div>
          ) : (
            <ReceiptCardSurface
              receipt={receipt}
              mandal={mandal}
              utsav={utsav}
              templateStyle={templateStyle}
              qrDataUrl={qrDataUrl}
              verificationCode={verificationCode}
            />
          )}
        </div>
      </div>
    </div>
  );
};

interface ReceiptCardSurfaceProps {
  receipt: IReceipt;
  mandal: IMandal;
  utsav?: IUtsav | null;
  templateStyle: ReceiptTemplateType;
  qrDataUrl: string;
  verificationCode: string;
}

export const ReceiptCardSurface: React.FC<ReceiptCardSurfaceProps> = ({
  receipt,
  mandal,
  utsav,
  templateStyle,
  qrDataUrl,
  verificationCode,
}) => {
  return (
    <div
      id="mandairy-printable-receipt"
      className={`w-full max-w-2xl rounded-2xl bg-white p-4 sm:p-6 shadow-md relative transition-all ${
        templateStyle === 'signature'
          ? 'border-[3px] border-slate-900 ring-2 ring-amber-400/50'
          : templateStyle === 'celebration'
          ? 'border-[3px] border-amber-500 bg-gradient-to-b from-amber-50/40 via-white to-amber-50/25'
          : 'border-2 border-slate-800'
      }`}
    >
      <div
        className={`rounded-xl p-4 sm:p-6 ${
          templateStyle === 'signature'
            ? 'border border-amber-500/40 bg-gradient-to-b from-slate-50/60 to-white'
            : templateStyle === 'celebration'
            ? 'border border-dashed border-amber-400'
            : 'border border-slate-200'
        }`}
      >
        {/* Header Band */}
        <div
          className={`rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left ${
            templateStyle === 'signature'
              ? 'bg-slate-900 text-white'
              : templateStyle === 'celebration'
              ? 'bg-amber-50/90 border border-amber-200 text-amber-950'
              : 'bg-[#F8FAFC] border border-slate-200 text-[#0D0E10]'
          }`}
        >
          <MandairyLogo className="h-14 w-14 shrink-0 rounded-sm" />

          <div className="flex-1 min-w-0">
            <p
              className={`text-[10px] font-bold uppercase tracking-widest ${
                templateStyle === 'signature'
                  ? 'text-amber-400'
                  : templateStyle === 'celebration'
                  ? 'text-orange-700'
                  : 'text-[#10B981]'
              }`}
            >
              {templateStyle === 'signature'
                ? 'Trust Verified Charitable Voucher'
                : '॥ श्री गणेशाय नमः ॥'}
            </p>
            <h2
              className={`font-heading text-xl sm:text-2xl font-black uppercase tracking-tight mt-0.5 ${
                templateStyle === 'signature'
                  ? 'text-white'
                  : templateStyle === 'celebration'
                  ? 'text-amber-950'
                  : 'text-[#0D0E10]'
              }`}
            >
              {mandal.name}
            </h2>
            <p
              className={`text-[11px] mt-0.5 ${
                templateStyle === 'signature' ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {mandal.address}, {mandal.city}, {mandal.state} {mandal.pincode ? `- ${mandal.pincode}` : ''}
            </p>
            <p
              className={`text-[10px] font-medium mt-0.5 ${
                templateStyle === 'signature' ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Reg. No: {mandal.registrationNumber || mandal.mandalCode} · Contact: {mandal.contactNumber}
            </p>
          </div>
        </div>

        {/* Official Title Banner */}
        <div className="-mt-3 flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-xs ${
              templateStyle === 'signature'
                ? 'bg-amber-400 text-slate-950'
                : templateStyle === 'celebration'
                ? 'bg-orange-600 text-white'
                : 'bg-[#0D0E10] text-[#D2F801]'
            }`}
          >
            {utsav?.name || 'Ganeshotsav'} — OFFICIAL RECEIPT / देणगी पावती
          </span>
        </div>

        {/* Receipt Number & Date Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Receipt No / पावती क्र:</span>
            <span className="font-mono text-sm font-extrabold text-[#0D0E10]">
              {receipt.receiptNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Date / दिनांक:</span>
            <span className="font-bold text-[#0D0E10] tabular-nums">
              {new Date(receipt.date).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>

        {/* Structured Donor Ledger Table */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] divide-y divide-slate-200/70 text-xs">
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <span className="text-slate-500 font-medium">Received with thanks from / श्री. / सौ.</span>
            <span className="font-extrabold text-[#0D0E10] text-sm text-right">{receipt.donorName}</span>
          </div>
          {receipt.donorMobile && (
            <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
              <span className="text-slate-500 font-medium">Donor Mobile / संपर्क</span>
              <span className="font-mono font-semibold text-slate-800 tabular-nums">{receipt.donorMobile}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <span className="text-slate-500 font-medium">Purpose / देणगीचे कारण</span>
            <span className="font-semibold text-slate-900 text-right">{receipt.purpose}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <span className="text-slate-500 font-medium">Payment Mode / माध्यम</span>
            <span className="font-semibold text-slate-900 text-right">
              {receipt.paymentMode}
              {receipt.transactionRef ? ` · ${receipt.transactionRef}` : ''}
            </span>
          </div>
        </div>

        {/* Split Amount Summary + Scannable Verification QR */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
          <div
            className={`sm:col-span-8 rounded-xl p-4 flex flex-col justify-between ${
              templateStyle === 'signature'
                ? 'bg-slate-900 text-white'
                : templateStyle === 'celebration'
                ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white'
                : 'bg-[#0D0E10] text-white'
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                Amount Received / प्राप्त रक्कम
              </span>
              <span
                className={`text-2xl sm:text-3xl font-black font-heading tabular-nums ${
                  templateStyle === 'signature'
                    ? 'text-amber-300'
                    : templateStyle === 'celebration'
                    ? 'text-white'
                    : 'text-[#D2F801]'
                }`}
              >
                ₹{receipt.amount.toLocaleString('en-IN')}/-
              </span>
            </div>

            <div className="mt-2.5 border-t border-white/15 pt-2 text-[11px]">
              <p className="font-semibold text-white">
                <span className="text-slate-300">अक्षरी:</span> {receipt.amountInWordsMr}
              </p>
              <p className="text-slate-300 mt-0.5 text-[10px]">
                In Words: {receipt.amountInWordsEn}
              </p>
            </div>
          </div>

          <div className="sm:col-span-4 rounded-xl border border-slate-200 bg-white p-3 flex flex-col items-center justify-center text-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Verification ${verificationCode}`}
                className="h-20 w-20 object-contain"
              />
            ) : (
              <div className="h-20 w-20 rounded bg-slate-100 animate-pulse" />
            )}
            <span className="mt-1.5 font-mono text-[9px] font-bold text-slate-600 truncate max-w-full">
              {verificationCode}
            </span>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#10B981] uppercase mt-0.5">
              <ShieldCheck className="h-3 w-3" /> Verified Entry
            </span>
          </div>
        </div>

        {/* Signatory Section */}
        <div className="mt-6 flex items-end justify-between gap-4 px-2 text-xs">
          <div className="text-center">
            <div className="h-8 border-b border-dashed border-slate-300 w-28 sm:w-32 mx-auto" />
            <p className="mt-1.5 text-[11px] font-semibold text-slate-600">Donor / वर्गणीदार</p>
          </div>

          <div className="text-center">
            <div className="h-8 border-b border-dashed border-slate-400 w-36 sm:w-44 mx-auto flex items-end justify-center pb-1 font-mono text-xs font-bold text-[#0D0E10]">
              {receipt.collectorName}
            </div>
            <p className="mt-1.5 text-[11px] font-bold text-slate-800">
              {mandal.authorizedSignatory || 'Authorized Signatory / खजिनदार'}
            </p>
          </div>
        </div>

        {/* Blessing Footer + Mandairy Verified Logo */}
        <div
          className={`mt-4 border-t pt-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold ${
            templateStyle === 'celebration'
              ? 'border-amber-200 text-amber-900'
              : 'border-slate-200 text-slate-700'
          }`}
        >
          <span>{mandal.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥'}</span>
          <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#0D0E10]">
            <MandairyLogo className="h-5 w-5 shrink-0" />
            <span>Mandairy Verified</span>
          </span>
        </div>
      </div>
    </div>
  );
};
