import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Image as ImageIcon,
  FileText,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Share2,
  Maximize2,
  Minimize2,
  Link2,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';
import {
  StandeeThemeId,
  downloadUpiStandeePdf,
  downloadUpiStandeePng,
} from '../../utils/exportDocuments.ts';

interface QrStandeeHubProps {
  onOpenIncomeModal: () => void;
  onNavigateToTab?: (tab: NavTab) => void;
}

const SHAGUN_PRESETS = [
  { label: 'Any Amount', value: '' },
  { label: '₹101', value: '101' },
  { label: '₹251', value: '251' },
  { label: '₹501', value: '501' },
  { label: '₹1,001', value: '1001' },
  { label: '₹2,101', value: '2101' },
  { label: '₹5,001', value: '5001' },
  { label: '₹11,000', value: '11000' },
];

const POSTER_THEMES: {
  id: StandeeThemeId;
  label: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Executive',
    desc: 'Charcoal + Electric Lime',
    swatch: 'bg-[#0D0E10] border-[#D2F801]',
  },
  {
    id: 'celebration',
    label: 'Celebration Saffron',
    desc: 'Festive Orange & Gold',
    swatch: 'bg-[#EA580C] border-[#F59E0B]',
  },
  {
    id: 'classic',
    label: 'Classic Trust',
    desc: 'Navy Slate & Ivory',
    swatch: 'bg-[#0F172A] border-slate-300',
  },
];

export const QrStandeeHub: React.FC<QrStandeeHubProps> = ({
  onOpenIncomeModal,
  onNavigateToTab,
}) => {
  const { mandal } = useAuth();
  const entitlements = getPlanEntitlements(mandal);
  const [amount, setAmount] = useState<string>('501');
  const [note, setNote] = useState<string>(mandal?.paymentNote || 'Ganeshotsav Vargani Seva');
  const [tagline, setTagline] = useState<string>('Official Digital Vargani Counter');
  const [theme, setTheme] = useState<StandeeThemeId>('obsidian');
  const [showRegDetails, setShowRegDetails] = useState<boolean>(true);
  const [isKioskMode, setIsKioskMode] = useState<boolean>(false);

  const [qrData, setQrData] = useState<{
    upiId: string;
    merchantName: string;
    qrDataUrl: string;
    upiString: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'vpa' | 'link' | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const num = Number(amount);
    api
      .getUpiQr({
        amount: num > 0 ? num : undefined,
        note: note.trim() || 'Mandal Donation',
      })
      .then((res) => setQrData(res))
      .catch((err) => console.error('Failed to load UPI QR:', err))
      .finally(() => setIsLoading(false));
  }, [amount, note, mandal?.id]);

  const handleCopyVpa = () => {
    const vpa = qrData?.upiId || mandal?.upiId;
    if (!vpa) return;
    navigator.clipboard.writeText(vpa);
    setCopiedMode('vpa');
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleCopyDeepLink = () => {
    if (!qrData?.upiString) return;
    navigator.clipboard.writeText(qrData.upiString);
    setCopiedMode('link');
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleShareWhatsapp = () => {
    const amtText = Number(amount) > 0 ? `₹${Number(amount).toLocaleString('en-IN')}` : 'your preferred Shagun amount';
    const vpa = qrData?.upiId || mandal?.upiId || 'mandaldonation@upi';
    const message = [
      `🙏 *${mandal?.name || 'Ganesh Mandal'}*`,
      `${tagline}`,
      '',
      `Contribute *${amtText}* via UPI:`,
      `UPI ID: \`${vpa}\``,
      note ? `Purpose: ${note}` : '',
      '',
      mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥',
    ]
      .filter(Boolean)
      .join('\n');
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPng = async () => {
    if (!mandal || !qrData) return;
    setExportingType('png');
    setExportNotice(null);
    try {
      const saved = await downloadUpiStandeePng({
        mandal,
        upiString: qrData.upiString,
        upiId: qrData.upiId,
        amount: Number(amount) > 0 ? Number(amount) : undefined,
        note: note.trim() || undefined,
        theme,
        tagline: tagline.trim() || undefined,
        showRegDetails,
      });
      setExportNotice(`Downloaded themed standee PNG: ${saved}`);
      setTimeout(() => setExportNotice(null), 4000);
    } finally {
      setExportingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!mandal || !qrData) return;
    setExportingType('pdf');
    setExportNotice(null);
    try {
      const saved = await downloadUpiStandeePdf({
        mandal,
        upiString: qrData.upiString,
        upiId: qrData.upiId,
        amount: Number(amount) > 0 ? Number(amount) : undefined,
        note: note.trim() || undefined,
        theme,
        tagline: tagline.trim() || undefined,
        showRegDetails,
      });
      setExportNotice(`Downloaded printable A4 poster PDF: ${saved}`);
      setTimeout(() => setExportNotice(null), 4000);
    } finally {
      setExportingType(null);
    }
  };

  const previewStyles = (() => {
    if (theme === 'celebration') {
      return {
        outer: 'border-2 border-[#D97706] bg-[#FFFBEB]',
        header: 'bg-[#EA580C] border-b-4 border-[#F59E0B] text-white',
        taglineText: 'text-[#FEF08A]',
        subText: 'text-orange-100',
        amountPill: 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]',
        amountIcon: 'text-[#EA580C]',
        qrBorder: 'border-[#D97706]',
        vpaBox: 'border-amber-300 bg-amber-50 text-amber-950',
      };
    }
    if (theme === 'classic') {
      return {
        outer: 'border-2 border-slate-300 bg-white',
        header: 'bg-[#0F172A] border-b-4 border-[#10B981] text-white',
        taglineText: 'text-[#34D399]',
        subText: 'text-slate-300',
        amountPill: 'border-slate-200 bg-[#F8FAFC] text-[#0F172A]',
        amountIcon: 'text-[#10B981]',
        qrBorder: 'border-[#0F172A]',
        vpaBox: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      };
    }
    return {
      outer: 'border-2 border-[#0D0E10] bg-white',
      header: 'bg-[#0D0E10] border-b-4 border-[#D2F801] text-white',
      taglineText: 'text-[#D2F801]',
      subText: 'text-slate-300',
      amountPill: 'border-slate-200 bg-[#F8FAFC] text-[#0D0E10]',
      amountIcon: 'text-[#10B981]',
      qrBorder: 'border-[#0D0E10]',
      vpaBox: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    };
  })();

  return (
    <div className="space-y-6">
      {/* Bright Architectural Header */}
      <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#10B981] via-[#D2F801] to-[#0D0E10]" />
        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0D0E10] text-[#D2F801]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span className="text-[#10B981]">Direct-to-Bank UPI VPA</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>0% Commission</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>Printable Standee Studio</span>
              </div>
              <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-[#0D0E10] mt-0.5">
                Digital UPI Counter &amp; Standee Studio
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize counter themes, Shagun presets, Pandal kiosk display, and downloadable A4 / PNG posters.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsKioskMode(true)}
              disabled={!qrData}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Kiosk Display</span>
            </button>
            <button
              type="button"
              onClick={onOpenIncomeModal}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Issue Receipt</span>
            </button>
          </div>
        </div>
      </section>

      {exportNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <Check className="h-4 w-4 text-[#10B981]" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* 12-Col Advanced Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Studio Controls */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          {/* Poster Theme Switcher */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Standee Visual Theme
              </label>
              {entitlements.allowedStandeeThemes.length < 3 && onNavigateToTab && (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('billing')}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#10B981] hover:underline cursor-pointer"
                >
                  <span>Unlock All 3 Themes (STARTER+)</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {POSTER_THEMES.map((item) => {
                const selected = theme === item.id;
                const unlocked = entitlements.allowedStandeeThemes.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!unlocked) {
                        setExportNotice(`${item.label} standee theme requires STARTER plan (₹79) or higher.`);
                        return;
                      }
                      setTheme(item.id);
                    }}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      !unlocked
                        ? 'border-slate-200 bg-slate-50 opacity-75 hover:border-slate-300'
                        : selected
                        ? 'border-[#0D0E10] bg-[#F8FAFC] shadow-2xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-4 w-4 rounded-full border-2 shrink-0 ${item.swatch}`} />
                        <span className="text-[11px] font-extrabold text-[#0D0E10] truncate">{item.label}</span>
                      </div>
                      {!unlocked && <Lock className="h-3 w-3 text-amber-600 shrink-0" />}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 truncate">
                      {unlocked ? item.desc : 'Requires STARTER+'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset Shagun Grid */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Shagun Amount Preset
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SHAGUN_PRESETS.map((preset) => {
                const isSelected = amount === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAmount(preset.value)}
                    className={`min-h-[38px] rounded-lg px-3 py-2 text-xs font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#0D0E10] text-[#D2F801]'
                        : 'border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Amount & Payment Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Custom Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Open / Any"
                className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold font-heading tabular-nums text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                UPI Payment Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ganeshotsav Vargani Seva"
                className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Tagline & Reg Toggle */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Standee Header Label
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Official Digital Vargani Counter"
                className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-[#0D0E10]">Show Trust Reg. No. &amp; City on Poster</span>
              <input
                type="checkbox"
                checked={showRegDetails}
                onChange={(e) => setShowRegDetails(e.target.checked)}
                className="h-4 w-4 accent-[#0D0E10] rounded"
              />
            </label>
          </div>

          {/* Verified VPA & Deep Link Actions */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <span>Verified Mandal VPA</span>
              <span className="inline-flex items-center gap-1 text-[#10B981]">
                <ShieldCheck className="h-3.5 w-3.5" /> Active
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
              <span className="font-mono text-xs font-bold text-[#0D0E10] truncate">
                {qrData?.upiId || mandal?.upiId || 'mandaldonation@upi'}
              </span>
              <button
                type="button"
                onClick={handleCopyVpa}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981] hover:text-emerald-700 cursor-pointer shrink-0"
              >
                {copiedMode === 'vpa' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedMode === 'vpa' ? 'Copied' : 'Copy VPA'}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleCopyDeepLink}
                disabled={!qrData?.upiString}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white py-2 text-[11px] font-bold text-[#0D0E10] hover:bg-emerald-50 disabled:opacity-50 cursor-pointer"
              >
                {copiedMode === 'link' ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Link2 className="h-3.5 w-3.5 text-[#10B981]" />}
                <span>{copiedMode === 'link' ? 'UPI Link Copied' : 'Copy UPI Link'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsapp}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#25D366] py-2 text-[11px] font-bold text-white hover:bg-[#1EAD54] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp Appeal</span>
              </button>
            </div>
          </div>

          {/* Poster Export Actions */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrData || exportingType !== null}
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <ImageIcon className="h-4 w-4 text-[#0D0E10]" />
              <span>{exportingType === 'png' ? 'Rendering...' : 'Download PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!qrData || exportingType !== null}
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-[#D2F801] hover:bg-black disabled:opacity-50 cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              <span>{exportingType === 'pdf' ? 'Rendering...' : 'A4 Poster PDF'}</span>
            </button>
          </div>
        </div>

        {/* Right Live Standee Poster Preview */}
        <div className="lg:col-span-7 flex flex-col items-center gap-3">
          <div className={`w-full max-w-md rounded-3xl shadow-xl overflow-hidden text-center transition-colors ${previewStyles.outer}`}>
            <div className={`px-6 py-6 ${previewStyles.header}`}>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white overflow-hidden">
                <MandairyLogo className="h-14 w-14" />
              </div>
              <p className={`mt-3 text-[10px] font-bold uppercase tracking-widest ${previewStyles.taglineText}`}>
                {tagline || 'Official Digital Vargani Counter'}
              </p>
              <h3 className="mt-1 font-heading text-lg font-extrabold tracking-tight text-white">
                {mandal?.name || 'Ganesh Mandal Trust'}
              </h3>
              {showRegDetails && (
                <p className={`text-[11px] mt-0.5 ${previewStyles.subText}`}>
                  {mandal?.city || 'Maharashtra'} · Reg. No: {mandal?.registrationNumber || mandal?.mandalCode}
                </p>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-extrabold tabular-nums ${previewStyles.amountPill}`}>
                <Sparkles className={`h-4 w-4 ${previewStyles.amountIcon}`} />
                <span>
                  {Number(amount) > 0
                    ? `Contribution: ₹${Number(amount).toLocaleString('en-IN')}`
                    : 'Scan & Pay Any Shagun Amount'}
                </span>
              </div>

              <div className={`mx-auto flex h-64 w-64 items-center justify-center rounded-2xl border-2 bg-white p-3 shadow-xs ${previewStyles.qrBorder}`}>
                {isLoading ? (
                  <MandairyLogoLoader size="sm" label="Generating QR..." />
                ) : qrData?.qrDataUrl ? (
                  <img
                    src={qrData.qrDataUrl}
                    alt="Mandal UPI Standee QR"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <p className="text-xs text-red-500">Unable to load QR matrix.</p>
                )}
              </div>

              <div className="space-y-2">
                <div className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-mono font-bold ${previewStyles.vpaBox}`}>
                  <span>{qrData?.upiId || 'mandaldonation@upi'}</span>
                </div>
                {note && <p className="text-xs font-medium text-slate-600">{note}</p>}
              </div>

              <div className="border-t border-slate-200/80 pt-4 space-y-1.5">
                <p className="text-[11px] font-bold text-[#0D0E10] tracking-wide">
                  GPay · PhonePe · Paytm · BHIM · All UPI Apps
                </p>
                <p className="text-[11px] text-slate-500 font-semibold">
                  {mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Theme and preset selection automatically applies to downloaded PNG &amp; A4 PDF posters.
          </p>
        </div>
      </div>

      {/* Fullscreen Kiosk Display Mode */}
      {isKioskMode && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0D0E10] p-6 sm:p-10 text-white">
          <div className="w-full max-w-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MandairyLogo className="h-12 w-12 shrink-0 rounded-xl" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#D2F801]">
                  {tagline}
                </p>
                <h2 className="font-heading text-lg font-extrabold">{mandal?.name}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsKioskMode(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Exit Kiosk</span>
            </button>
          </div>

          <div className="my-auto flex flex-col items-center text-center space-y-5 max-w-md w-full">
            <div className="rounded-3xl border-4 border-[#D2F801] bg-white p-6 shadow-2xl">
              {qrData?.qrDataUrl && (
                <img
                  src={qrData.qrDataUrl}
                  alt="Kiosk UPI QR"
                  className="h-72 w-72 sm:h-80 sm:w-80 object-contain"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-heading text-2xl font-extrabold text-[#D2F801] tabular-nums">
                {Number(amount) > 0
                  ? `₹${Number(amount).toLocaleString('en-IN')} · ${note || 'Vargani Seva'}`
                  : 'Scan & Pay Any Amount'}
              </p>
              <p className="font-mono text-sm text-slate-300">{qrData?.upiId}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {SHAGUN_PRESETS.slice(0, 6).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setAmount(preset.value)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold tabular-nums cursor-pointer ${
                    amount === preset.value
                      ? 'bg-[#D2F801] text-[#0D0E10]'
                      : 'border border-white/20 bg-white/5 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-400">
            GPay · PhonePe · Paytm · BHIM · {mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया ॥'}
          </p>
        </div>
      )}
    </div>
  );
};
