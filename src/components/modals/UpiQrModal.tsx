import React, { useState, useEffect } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  Image as ImageIcon,
  FileText,
  ExternalLink,
  Link2,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import {
  StandeeThemeId,
  downloadUpiStandeePdf,
  downloadUpiStandeePng,
} from '../../utils/exportDocuments.ts';

interface UpiQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAmount?: number;
  onOpenFullStudio?: () => void;
}

export const UpiQrModal: React.FC<UpiQrModalProps> = ({
  isOpen,
  onClose,
  defaultAmount,
  onOpenFullStudio,
}) => {
  const { mandal } = useAuth();
  const [amount, setAmount] = useState<string>(defaultAmount ? String(defaultAmount) : '501');
  const [theme, setTheme] = useState<StandeeThemeId>('obsidian');
  const [qrData, setQrData] = useState<{
    upiId: string;
    merchantName: string;
    qrDataUrl: string;
    upiString: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'vpa' | 'link' | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | null>(null);

  const fetchQr = async () => {
    setIsLoading(true);
    try {
      const num = Number(amount);
      const res = await api.getUpiQr({ amount: num > 0 ? num : undefined, note: 'Mandal Vargani' });
      setQrData(res);
    } catch (err) {
      console.error('Failed to load UPI QR:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchQr();
    }
  }, [isOpen, amount]);

  if (!isOpen) return null;

  const handleCopyUpi = () => {
    if (qrData?.upiId) {
      navigator.clipboard.writeText(qrData.upiId);
      setCopiedMode('vpa');
      setTimeout(() => setCopiedMode(null), 2000);
    }
  };

  const handleCopyDeepLink = () => {
    if (qrData?.upiString) {
      navigator.clipboard.writeText(qrData.upiString);
      setCopiedMode('link');
      setTimeout(() => setCopiedMode(null), 2000);
    }
  };

  const handleDownloadPng = async () => {
    if (!mandal || !qrData) return;
    setExportingType('png');
    try {
      await downloadUpiStandeePng({
        mandal,
        upiString: qrData.upiString,
        upiId: qrData.upiId,
        amount: Number(amount) > 0 ? Number(amount) : undefined,
        note: 'Mandal Vargani',
        theme,
      });
    } finally {
      setExportingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!mandal || !qrData) return;
    setExportingType('pdf');
    try {
      await downloadUpiStandeePdf({
        mandal,
        upiString: qrData.upiString,
        upiId: qrData.upiId,
        amount: Number(amount) > 0 ? Number(amount) : undefined,
        note: 'Mandal Vargani',
        theme,
      });
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/70 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden text-center">
        {/* Clean Executive Header */}
        <div className="border-b border-slate-200 bg-white px-5 py-3.5 text-[#0D0E10]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-left min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D0E10] text-[#D2F801]">
                <QrCode className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold font-heading leading-tight">
                  Digital UPI Counter
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  {mandal?.name || 'Mandal Trust'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close UPI QR modal"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Theme Switcher */}
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-1 text-[11px] font-bold">
            {(
              [
                { id: 'obsidian', label: 'Obsidian' },
                { id: 'celebration', label: 'Saffron Gold' },
                { id: 'classic', label: 'Classic Trust' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex-1 rounded-md py-1.5 transition-colors cursor-pointer ${
                  theme === opt.id ? 'bg-[#0D0E10] text-white' : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Shagun Amount (₹)
              </label>
              <button
                type="button"
                onClick={() => setAmount('')}
                className={`text-[11px] font-bold cursor-pointer ${
                  amount === '' ? 'text-[#10B981]' : 'text-slate-400 hover:text-[#0D0E10]'
                }`}
              >
                Open / Any Amount
              </button>
            </div>
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount or leave empty"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-center text-base font-extrabold font-heading tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
            />
            <div className="mt-2.5 flex justify-center gap-1.5 flex-wrap">
              {[101, 251, 501, 1001, 2101, 5001].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                    Number(amount) === val
                      ? 'bg-[#D2F801] border border-[#BFE200] text-[#0D0E10]'
                      : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  ₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Crisp Framed QR Container */}
          <div
            className={`mx-auto flex h-56 w-56 items-center justify-center rounded-2xl border-2 bg-white p-3 shadow-xs ${
              theme === 'celebration'
                ? 'border-[#D97706]'
                : theme === 'classic'
                ? 'border-slate-300'
                : 'border-[#0D0E10]'
            }`}
          >
            {isLoading ? (
              <MandairyLogoLoader size="sm" label="Generating QR..." />
            ) : qrData?.qrDataUrl ? (
              <img
                src={qrData.qrDataUrl}
                alt="Mandal UPI QR"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="text-xs text-red-500">Could not generate QR.</div>
            )}
          </div>

          {/* UPI ID + Link Copy row */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2 text-xs">
            <span className="font-mono font-bold text-[#0D0E10] truncate">
              {qrData?.upiId || 'mandaldonation@upi'}
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyUpi}
                className="flex items-center gap-1 font-bold text-[#10B981] hover:text-emerald-700 cursor-pointer"
                title="Copy UPI ID"
              >
                {copiedMode === 'vpa' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedMode === 'vpa' ? 'Copied' : 'VPA'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyDeepLink}
                className="flex items-center gap-1 font-bold text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
                title="Copy UPI Deep Link"
              >
                {copiedMode === 'link' ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>{copiedMode === 'link' ? 'Copied' : 'Link'}</span>
              </button>
            </div>
          </div>

          {/* Download Standee Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrData || exportingType !== null}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{exportingType === 'png' ? 'Saving...' : 'Download PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!qrData || exportingType !== null}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{exportingType === 'pdf' ? 'Saving...' : 'Poster PDF'}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-[#F8FAFC] p-3 flex items-center gap-2">
          {onOpenFullStudio && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullStudio();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Full Standee Studio</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black cursor-pointer whitespace-nowrap"
          >
            Done / बंद करा
          </button>
        </div>
      </div>
    </div>
  );
};
