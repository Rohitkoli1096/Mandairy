import React, { useState } from 'react';

interface MandairyLogoProps {
  className?: string;
  alt?: string;
}

export const MandairyLogo: React.FC<MandairyLogoProps> = ({
  className = 'h-10 w-10',
  alt = 'Mandairy Logo',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] via-[#0D9488] to-[#F59E0B] font-heading font-extrabold text-white ${className}`}
      >
        M
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center overflow-hidden bg-white select-none shrink-0 ${className}`}>
      <img
        src="/assets/aistudio/image_d8cd64fb.png"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-contain translate-y-[7%] scale-[1.42] select-none"
      />
    </span>
  );
};

interface MandairyLogoLoaderProps {
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
  fullscreen?: boolean;
  overlay?: boolean;
}

export const MandairyLogoLoader: React.FC<MandairyLogoLoaderProps> = ({
  label = 'Loading Mandairy...',
  sublabel,
  size = 'md',
  fullscreen = false,
  overlay = false,
}) => {
  const dims =
    size === 'sm'
      ? { box: 'h-18 w-18', logo: 'h-10 w-10', pad: 'p-0.5', text: 'text-xs' }
      : size === 'lg'
      ? { box: 'h-30 w-30', logo: 'h-20 w-20', pad: 'p-1', text: 'text-sm' }
      : { box: 'h-24 w-24', logo: 'h-15 w-15', pad: 'p-1', text: 'text-xs' };

  const content = (
    <div className="flex flex-col items-center justify-center text-center">
      <div className={`relative flex items-center justify-center ${dims.box}`}>
        {/* Subtle Ambient Circular Halo matched to Mandairy Cobalt-Teal-Gold */}
        <div
          className="absolute inset-1 rounded-full bg-gradient-to-tr from-[#1E3A8A]/10 via-[#0D9488]/10 to-[#F59E0B]/12"
          aria-hidden="true"
        />

        {/* Outer Cobalt-Teal-Gold Orbital Arc */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 h-full w-full animate-mandairy-orbit"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mandairySpinArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="50%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="url(#mandairySpinArc)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="125 158"
            transform="rotate(-90 50 50)"
          />
          <circle cx="50" cy="5" r="2.8" fill="#1E3A8A" />
        </svg>

        {/* Inner Counter-Rotating Gold Precision Ring */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 h-full w-full animate-mandairy-orbit-slow opacity-85"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="37"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray="34 62 12 125"
          />
        </svg>

        {/* Centered Circular Medallion with Breathing Logo (Borderless) */}
        <div
          className={`relative z-10 flex items-center justify-center rounded-full bg-white animate-mandairy-breath ${dims.pad}`}
        >
          <MandairyLogo className={`${dims.logo} rounded-full`} />
        </div>
      </div>

      {label && (
        <p className={`mt-3 font-heading font-bold text-[#0D0E10] tracking-tight ${dims.text}`}>
          {label}
        </p>
      )}
      {sublabel && <p className="mt-0.5 text-[11px] text-slate-500 max-w-xs">{sublabel}</p>}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] p-6">
        {content}
      </div>
    );
  }

  if (overlay) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 backdrop-blur-xs p-6">
        <div className="rounded-[2px] border border-slate-200 bg-white px-8 py-6 shadow-xl">
          {content}
        </div>
      </div>
    );
  }

  return <div className="flex w-full items-center justify-center py-10">{content}</div>;
};
