import React, { useState } from 'react';
import { Download, Share, PlusSquare, WifiOff, X, Smartphone, RefreshCw } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'sidebar' | 'landing';
  onActionComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'navbar',
  onActionComplete,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Never show install controls once running inside standalone PWA mode
  if (isInstalled) {
    return null;
  }

  // Only show when browser supports native install prompt or device is iOS Safari
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const accepted = await install();
        if (accepted && onActionComplete) {
          onActionComplete();
        }
      } finally {
        setInstalling(false);
      }
      return;
    }

    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'flex w-full items-center justify-center gap-2 rounded-[2px] border border-[#1E3A8A] bg-[#1E3A8A] px-3 py-2 text-xs font-bold text-white hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'landing'
      ? 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3A8A]/25 bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#1E3A8A] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'flex h-9 items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-[#1E3A8A] px-2.5 sm:px-3 text-xs font-bold text-white hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        aria-label="Install Mandairy App"
        className={buttonClasses}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{installing ? 'Installing...' : 'Install App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-install-title"
        >
          <div className="w-full max-w-sm rounded-[2px] border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MandairyLogo className="h-11 w-11 shrink-0" />
                  <div>
                    <h3
                      id="ios-pwa-install-title"
                      className="font-heading text-base font-extrabold text-[#0D0E10]"
                    >
                      Install Mandairy on iPhone
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Add to your Home Screen for full-screen app access
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="rounded-[2px] p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-xs text-slate-700">
                <li className="flex items-start gap-3 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#1E3A8A] text-[11px] font-extrabold text-white">
                    1
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <span>Tap the Share icon in Safari</span>
                      <Share className="h-3.5 w-3.5 text-[#1E3A8A]" />
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Located at the bottom toolbar on iPhone or top toolbar on iPad.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#0D9488] text-[11px] font-extrabold text-white">
                    2
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <span>Tap &ldquo;Add to Home Screen&rdquo;</span>
                      <PlusSquare className="h-3.5 w-3.5 text-[#0D9488]" />
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Scroll down in the Share sheet and tap Add to Home Screen.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3 rounded-[2px] border border-slate-200 bg-[#F8FAFC] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#D97706] text-[11px] font-extrabold text-white">
                    3
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#0D0E10] inline-flex items-center gap-1.5">
                      <span>Launch Mandairy from Home Screen</span>
                      <Smartphone className="h-3.5 w-3.5 text-[#D97706]" />
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tap Add in the top right corner to open in standalone mode.
                    </p>
                  </div>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  if (onActionComplete) onActionComplete();
                }}
                className="mt-5 w-full rounded-[2px] bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm z-50 flex items-center justify-between gap-3 rounded-[2px] border border-amber-300 bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-amber-950 shadow-lg"
    >
      <div className="flex items-center gap-2 min-w-0">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
        <span className="font-semibold truncate">
          You are offline · Cached view active
        </span>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1 rounded-[2px] border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-50 shrink-0 cursor-pointer"
      >
        <RefreshCw className="h-3 w-3" />
        <span>Retry</span>
      </button>
    </div>
  );
};
