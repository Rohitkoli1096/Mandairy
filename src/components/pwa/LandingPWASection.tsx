import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Monitor,
  PackageCheck,
  PlusSquare,
  QrCode,
  Share,
  ShieldCheck,
  Smartphone,
  Terminal,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';

type GuideTab = 'apk' | 'ios' | 'desktop';

export const LandingPWASection: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [apkAvailable, setApkAvailable] = useState(false);
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<'apk' | 'ios' | 'guide' | null>(null);
  const [guideTab, setGuideTab] = useState<GuideTab>(isIOS ? 'ios' : 'apk');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const appUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://mandairy.app';

  const bubblewrapCommand = `npx @bubblewrap/cli init --manifest=${appUrl}/manifest.json && npx @bubblewrap/cli build`;

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(appUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#064E3B',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {});

    fetch('/api/apk-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (mounted && data) {
          setApkAvailable(Boolean(data.available));
          setApkDownloadUrl(data.downloadUrl || null);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [appUrl]);

  useEffect(() => {
    if (isIOS) {
      setGuideTab('ios');
    }
  }, [isIOS]);

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  const handlePrimaryApkAction = () => {
    setInstallFeedback(null);
    if (apkAvailable && apkDownloadUrl) {
      const a = document.createElement('a');
      a.href = apkDownloadUrl;
      a.download = 'mandairy.apk';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setInstallFeedback('Downloading Mandairy Android APK (mandairy.apk)...');
      return;
    }
    setActiveModal('apk');
  };

  const handleWebAppInstall = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideTab('desktop');
    setActiveModal('guide');
  };

  return (
    <section
      id="mobile-pwa"
      className="w-full bg-white bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:44px_44px] py-12 sm:py-20 border-b border-slate-200/80"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2px] border border-[#0F241E] bg-[#0B1714] bg-[linear-gradient(to_right,rgba(16,185,129,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.06)_1px,transparent_1px)] bg-[size:44px_44px] shadow-[0_24px_64px_-18px_rgba(6,24,18,0.45)]">
          {/* Executive Mandairy Brand Hairline */}
          <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />

          <div className="p-4 sm:p-8 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
              {/* Left Column: Headline, Description, 2x2 Platform Matrix, Primary CTAs */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6">
                <div className="space-y-3">
                  <p className="text-[11px] font-bold tracking-wide text-[#34D399]">
                    Direct Android APK (TWA) · iOS App · Mandal Counter Tablet
                  </p>

                  <h2
                    style={{
                      fontSize: 'clamp(1.65rem, 3.3vw, 2.85rem)',
                      textWrap: 'balance',
                    }}
                    className="font-heading font-extrabold tracking-tight text-white leading-[1.1]"
                  >
                    Take Mandairy to Every Karyakarta’s Pocket &amp; Mandal Counter.
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                    Field collectors issue QR-verified digital receipts on the spot, donors scan dynamic Mandal UPI QR codes, treasurers inspect Utsav balances offline, and receipts sync straight from your Android APK or mobile app.
                  </p>
                </div>

                {/* 2x2 Platform & Capability Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-[2px] border border-white/10 bg-white/[0.04] p-3 sm:p-3.5 hover:border-emerald-400/35 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white truncate">Direct Android APK</p>
                      <PackageCheck className="h-3.5 w-3.5 text-[#D2F801] shrink-0" />
                    </div>
                    <p className="mt-1 font-mono text-[10px] sm:text-[11px] text-[#34D399] truncate">
                      {apkAvailable ? 'mandairy.apk Ready' : 'TWA APK Package'}
                    </p>
                  </div>

                  <div className="rounded-[2px] border border-white/10 bg-white/[0.04] p-3 sm:p-3.5 hover:border-emerald-400/35 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white truncate">iPhone / iPad App</p>
                      <Smartphone className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    </div>
                    <p className="mt-1 font-mono text-[10px] sm:text-[11px] text-[#34D399] truncate">
                      Standalone iOS View
                    </p>
                  </div>

                  <div className="rounded-[2px] border border-white/10 bg-white/[0.04] p-3 sm:p-3.5 hover:border-emerald-400/35 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white truncate">Offline Capable</p>
                      <WifiOff className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                    </div>
                    <p className="mt-1 font-mono text-[10px] sm:text-[11px] text-[#34D399] truncate">
                      Cached Ledger + Sync
                    </p>
                  </div>

                  <div className="rounded-[2px] border border-white/10 bg-white/[0.04] p-3 sm:p-3.5 hover:border-emerald-400/35 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white truncate">Counter &amp; Kiosk</p>
                      <QrCode className="h-3.5 w-3.5 text-[#D2F801] shrink-0" />
                    </div>
                    <p className="mt-1 font-mono text-[10px] sm:text-[11px] text-[#D2F801] truncate">
                      Instant PDF + UPI QR
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handlePrimaryApkAction}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] bg-[#D2F801] border border-[#BFE200] px-5 py-2.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>{apkAvailable ? 'Download Android APK' : 'Get Direct Android APK'}</span>
                  </button>

                  <div className="grid grid-cols-2 sm:flex gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveModal('ios')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-white bg-white px-3 sm:px-4 py-2.5 text-xs font-extrabold text-[#0D0E10] hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Share className="h-3.5 w-3.5 shrink-0 text-[#065F46]" />
                      <span className="truncate">iPhone / iPad</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleWebAppInstall}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-white/20 bg-white/[0.06] px-3 sm:px-4 py-2.5 text-xs font-bold text-white hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Monitor className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                      <span className="truncate">Desktop &amp; APK Guide</span>
                    </button>
                  </div>
                </div>

                {installFeedback && (
                  <p className="rounded-[2px] border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200">
                    {installFeedback}
                  </p>
                )}
              </div>

              {/* Right Column: Elevated Mobile App Card with Real QR & Key Benefits */}
              <div className="lg:col-span-5">
                <div className="rounded-[2px] border border-white/15 bg-[#11211C] p-4 sm:p-6 shadow-xl">
                  {/* Card Top Brand Lockup */}
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <MandairyLogo className="h-11 w-11 sm:h-12 sm:w-12 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-heading text-base font-extrabold bg-gradient-to-r from-[#93C5FD] via-[#2DD4BF] to-[#FCD34D] bg-clip-text text-transparent">
                            Mandairy
                          </span>
                          <span className="font-heading text-base font-extrabold text-white">App</span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-300 truncate">
                          Android APK Ready · Cloud Synced
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-[2px] border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#34D399]">
                      {apkAvailable ? 'APK Live' : isInstalled ? 'Installed' : 'TWA Ready'}
                    </span>
                  </div>

                  {/* QR Code + Feature Checklist */}
                  <div className="mt-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
                    <div className="flex flex-col items-center rounded-[2px] bg-white p-3 shrink-0 shadow-md w-full max-w-[168px] sm:w-[152px]">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Scan QR code to open Mandairy on mobile"
                          className="h-32 w-32 object-contain"
                        />
                      ) : (
                        <div className="flex h-32 w-32 items-center justify-center bg-slate-100 text-[#0D0E10]">
                          <QrCode className="h-14 w-14 text-[#064E3B]" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyText(appUrl, 'url')}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#064E3B] hover:text-[#0D0E10] cursor-pointer"
                        title="Copy mobile link"
                      >
                        {copiedKey === 'url' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>Link Copied</span>
                          </>
                        ) : (
                          <>
                            <span>Scan Camera QR</span>
                            <Copy className="h-2.5 w-2.5 opacity-70" />
                          </>
                        )}
                      </button>
                    </div>

                    <ul className="flex-1 flex flex-col justify-center space-y-3 text-xs text-slate-200">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          Signed Android APK packaging via Google Bubblewrap TWA (`app.mandairy.twa`)
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          Live vargani ledger &amp; instant bilingual English + मराठी PDF/PNG receipts
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          Dynamic Mandal UPI QR standee &amp; encrypted offline fallback
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Direct Android APK Build & Distribution Modal */}
      {activeModal === 'apk' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D0E10]/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-apk-modal-title"
        >
          <div className="w-full max-w-lg rounded-[2px] border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B] shrink-0" />
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MandairyLogo className="h-11 w-11 shrink-0" />
                  <div>
                    <h3
                      id="android-apk-modal-title"
                      className="font-heading text-base font-extrabold text-[#0D0E10]"
                    >
                      Direct Installable Android APK (TWA)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Generate &amp; host a signed `mandairy.apk` without requiring &ldquo;Add to Chrome&rdquo;
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  aria-label="Close APK modal"
                  className="rounded-[2px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-[2px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <p className="font-bold">Why an .apk file isn&apos;t pre-bundled here:</p>
                <p className="mt-1 text-[11px] leading-relaxed">
                  Compiling a signed Android <code className="font-mono font-bold">.apk</code> binary requires the Android SDK &amp; Java JDK (unavailable inside a browser web server). Everything required by Android is already configured in this app (<code className="font-mono">twa-manifest.json</code>, <code className="font-mono">manifest.json</code>, <code className="font-mono">/.well-known/assetlinks.json</code>, and 512×512 icons).
                </p>
              </div>

              <div className="space-y-3 text-xs text-slate-700">
                <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <Terminal className="h-3.5 w-3.5 text-[#10B981]" />
                      <span>Option 1: 1-Command Build with Google Bubblewrap</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyText(bubblewrapCommand, 'cmd')}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedKey === 'cmd' ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedKey === 'cmd' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="rounded-[2px] bg-[#0D0E10] p-2.5 font-mono text-[10px] text-[#D2F801] overflow-x-auto">
                    {bubblewrapCommand}
                  </pre>
                </div>

                <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-1.5">
                  <p className="font-extrabold text-[#0D0E10]">
                    Option 2: Zero-Setup APK via PWABuilder
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Open <strong>pwabuilder.com</strong>, paste your production HTTPS URL (<span className="font-mono text-[#0D0E10]">{appUrl}</span>), select <strong>Android → Store Package / APK</strong>, and download your signed <code className="font-mono font-bold">.apk</code> zip immediately.
                  </p>
                </div>

                <div className="rounded-[2px] border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-950">
                  <p className="font-bold">Host for Instant 1-Click Mandal Download:</p>
                  <p className="mt-0.5">
                    Place your generated file at <code className="font-mono font-bold">public/downloads/mandairy.apk</code> — this button will automatically become a direct <code className="font-mono">mandairy.apk</code> installer download for all members.
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopyText(appUrl, 'apk-url')}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'apk-url' ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'apk-url' ? 'Copied App URL' : 'Copy HTTPS URL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 min-h-[42px] rounded-[2px] bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated iPhone / iPad Safari Guide Modal */}
      {activeModal === 'ios' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D0E10]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-ios-guide-title"
        >
          <div className="w-full max-w-md rounded-[2px] border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MandairyLogo className="h-11 w-11 shrink-0" />
                  <div>
                    <h3
                      id="landing-ios-guide-title"
                      className="font-heading text-base font-extrabold text-[#0D0E10]"
                    >
                      Install Mandairy on iPhone / iPad
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Run Mandairy full-screen on iOS without App Store delay
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  aria-label="Close iOS install guide"
                  className="rounded-[2px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-xs text-slate-700">
                <li className="flex items-start gap-3 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#1E3A8A] text-[11px] font-extrabold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-bold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <span>Open in Safari &amp; tap Share</span>
                      <Share className="h-3.5 w-3.5 text-[#1E3A8A]" />
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tap the Share icon on the Safari toolbar.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#0D9488] text-[11px] font-extrabold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-bold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <span>Tap &ldquo;Add to Home Screen&rdquo;</span>
                      <PlusSquare className="h-3.5 w-3.5 text-[#0D9488]" />
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Apple iOS launches Mandairy as a standalone full-screen app.
                    </p>
                  </div>
                </li>
              </ol>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyText(appUrl, 'ios-url')}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'ios-url' ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'ios-url' ? 'Copied App Link' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 min-h-[42px] rounded-[2px] bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop & Multi-Platform Setup Guide Modal */}
      {activeModal === 'guide' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D0E10]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-setup-guide-title"
        >
          <div className="w-full max-w-lg rounded-[2px] border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MandairyLogo className="h-11 w-11 shrink-0" />
                  <div>
                    <h3
                      id="landing-setup-guide-title"
                      className="font-heading text-base font-extrabold text-[#0D0E10]"
                    >
                      Mandairy App &amp; APK Deployment Guide
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Android APK packaging, iOS Safari app &amp; Desktop office terminal
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  aria-label="Close setup guide"
                  className="rounded-[2px] p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Platform Tab Switcher */}
              <div className="grid grid-cols-3 gap-1.5 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-1 text-xs font-bold">
                {(
                  [
                    { id: 'apk', label: 'Android APK' },
                    { id: 'ios', label: 'iPhone / iPad' },
                    { id: 'desktop', label: 'Desktop / PC' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGuideTab(tab.id)}
                    className={`rounded-[2px] py-2 text-center transition-colors cursor-pointer ${
                      guideTab === tab.id
                        ? 'bg-[#0D0E10] text-[#D2F801]'
                        : 'text-slate-600 hover:text-[#0D0E10]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {guideTab === 'apk' && (
                <div className="space-y-2.5 text-xs text-slate-700">
                  <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                    <p className="font-bold text-[#0D0E10]">1. Build with Bubblewrap or PWABuilder</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Use the included <code className="font-mono">twa-manifest.json</code> to generate a real signed Android <code className="font-mono">.apk</code> package for direct sideloading or Google Play.
                    </p>
                  </div>
                  <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                    <p className="font-bold text-[#0D0E10]">2. Host at /downloads/mandairy.apk</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Drop your compiled APK into <code className="font-mono">public/downloads/mandairy.apk</code> so volunteers can download &amp; install directly without browser prompts.
                    </p>
                  </div>
                </div>
              )}

              {guideTab === 'ios' && (
                <div className="space-y-2.5 text-xs text-slate-700">
                  <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                    <p className="font-bold text-[#0D0E10]">1. Open in Apple Safari</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      iOS supports standalone app installation exclusively through Safari Share → Add to Home Screen.
                    </p>
                  </div>
                </div>
              )}

              {guideTab === 'desktop' && (
                <div className="space-y-2.5 text-xs text-slate-700">
                  <div className="rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                    <p className="font-bold text-[#0D0E10]">Dedicated Mandal Counter Window</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      On Windows/macOS, install from the browser address bar icon to launch Mandairy in its own desktop window with offline fallback.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 rounded-[2px] border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-950">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0" />
                  <span>Digital Asset Links &amp; Service Worker configured</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(appUrl, 'guide-url')}
                  className="font-bold text-[#065F46] underline cursor-pointer shrink-0"
                >
                  {copiedKey === 'guide-url' ? 'Copied' : 'Copy URL'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full min-h-[42px] rounded-[2px] bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
