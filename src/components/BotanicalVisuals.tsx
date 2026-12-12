import React from 'react';

interface StudioIllustrationProps {
  variant: 'cesta-cafe' | 'cesta-romantica' | 'pelucia-urso';
  className?: string;
}

export const BotanicalSprig: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 220"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M90 212C88 158 94 102 114 22"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M92 168C66 156 50 138 44 114C66 118 82 134 92 168Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M95 138C122 126 138 108 144 82C122 86 106 104 95 138Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M98 104C74 92 60 76 56 54C76 58 90 74 98 104Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M104 68C124 58 136 44 140 24C122 28 110 42 104 68Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <circle cx="115" cy="18" r="4" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export const BotanicalWaveDivider: React.FC<{
  fillColor?: string;
  flip?: boolean;
  className?: string;
}> = ({ fillColor = '#EDF0E8', flip = false, className = '' }) => (
  <div
    className={`w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''} ${className}`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 1440 72"
      preserveAspectRatio="none"
      className="block h-10 w-full sm:h-14"
    >
      <path
        d="M0,36 C280,76 520,2 820,34 C1120,66 1290,18 1440,38 L1440,72 L0,72 Z"
        fill={fillColor}
      />
    </svg>
  </div>
);

export const StudioIllustration: React.FC<StudioIllustrationProps> = ({ variant, className = '' }) => {
  if (variant === 'cesta-cafe') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F7ECE3] via-[#EFE0D4] to-[#E2D3C5] p-8 ${className}`}
      >
        <svg viewBox="0 0 240 260" className="h-full max-h-[240px] w-auto" fill="none" aria-hidden="true">
          <ellipse cx="120" cy="224" rx="76" ry="12" fill="#C7B6A8" opacity="0.5" />
          <path
            d="M46 146C46 146 58 214 120 214C182 214 194 146 194 146H46Z"
            fill="#C79F6B"
            stroke="#8B683B"
            strokeWidth="2.5"
          />
          <path d="M56 168H184M64 190H176" stroke="#9C7644" strokeWidth="2" strokeLinecap="round" />
          <path d="M84 146L90 210M120 146V214M156 146L150 210" stroke="#9C7644" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M64 146C64 90 176 90 176 146"
            stroke="#8B683B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse cx="92" cy="134" rx="24" ry="14" transform="rotate(-12 92 134)" fill="#D99B52" stroke="#8B5E2A" strokeWidth="2" />
          <rect x="122" y="106" width="34" height="40" rx="6" fill="#FAF8F5" stroke="#8B683B" strokeWidth="2" />
          <path d="M156 116C164 116 164 134 156 134" stroke="#8B683B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M168 144C172 114 176 94 182 78" stroke="#4D6D61" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="183" cy="70" r="14" fill="#9E2430" />
          <path d="M175 68C179 62 187 62 190 69" stroke="#F4D3D7" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M120 156L104 172M120 156L136 172" stroke="#9E783B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="120" cy="154" r="6" fill="#9E783B" />
        </svg>
      </div>
    );
  }

  if (variant === 'cesta-romantica') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F7ECE3] via-[#EEDCD1] to-[#E4CFC3] p-8 ${className}`}
      >
        <svg viewBox="0 0 240 260" className="h-full max-h-[240px] w-auto" fill="none" aria-hidden="true">
          <ellipse cx="120" cy="224" rx="74" ry="12" fill="#CEB9B0" opacity="0.45" />
          <rect x="52" y="142" width="136" height="72" rx="18" fill="#FBF7F1" stroke="#8C2D38" strokeWidth="2.5" />
          <path d="M52 162H188" stroke="#8C2D38" strokeWidth="2" />
          <circle cx="94" cy="126" r="20" fill="#8C2D38" />
          <circle cx="124" cy="118" r="22" fill="#A83240" />
          <circle cx="152" cy="128" r="18" fill="#8C2D38" />
          <path d="M74 134C64 126 64 114 76 112" stroke="#4D6D61" strokeWidth="3" strokeLinecap="round" />
          <path d="M168 134C178 124 176 112 166 110" stroke="#4D6D61" strokeWidth="3" strokeLinecap="round" />
          <rect x="92" y="172" width="56" height="28" rx="6" fill="#9E783B" opacity="0.2" stroke="#9E783B" strokeWidth="1.5" />
          <path d="M120 172V200M92 186H148" stroke="#9E783B" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F7ECE3] via-[#EFE1D6] to-[#E2D6CA] p-8 ${className}`}
    >
      <svg viewBox="0 0 240 260" className="h-full max-h-[240px] w-auto" fill="none" aria-hidden="true">
        <ellipse cx="120" cy="224" rx="64" ry="11" fill="#C7C5B8" opacity="0.5" />
        <circle cx="82" cy="72" r="18" fill="#DFCBB2" stroke="#8B6F52" strokeWidth="2" />
        <circle cx="158" cy="72" r="18" fill="#DFCBB2" stroke="#8B6F52" strokeWidth="2" />
        <ellipse cx="120" cy="166" rx="44" ry="50" fill="#E8D8C3" stroke="#8B6F52" strokeWidth="2" />
        <ellipse cx="86" cy="202" rx="18" ry="14" fill="#DFCBB2" stroke="#8B6F52" strokeWidth="2" />
        <ellipse cx="154" cy="202" rx="18" ry="14" fill="#DFCBB2" stroke="#8B6F52" strokeWidth="2" />
        <circle cx="120" cy="96" r="38" fill="#E8D8C3" stroke="#8B6F52" strokeWidth="2" />
        <ellipse cx="120" cy="106" rx="15" ry="12" fill="#FAF8F5" />
        <circle cx="106" cy="88" r="3.5" fill="#2A211B" />
        <circle cx="134" cy="88" r="3.5" fill="#2A211B" />
        <ellipse cx="120" cy="102" rx="5" ry="3.5" fill="#4A3525" />
        <path d="M120 136L100 126V146L120 136Z" fill="#4D6D61" />
        <path d="M120 136L140 126V146L120 136Z" fill="#4D6D61" />
        <circle cx="120" cy="136" r="5" fill="#3B544B" />
      </svg>
    </div>
  );
};
