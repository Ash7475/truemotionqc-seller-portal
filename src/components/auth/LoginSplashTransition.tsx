import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface LoginSplashTransitionProps {
  onComplete: () => void;
}

const smoothEaseOut: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Minimalist thin-line luxury category icons for the calm diagonal drift backdrop
 */
const CategoryIcon: React.FC<{ index: number }> = ({ index }) => {
  const kind = index % 6;
  const commonProps = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (kind) {
    // 1. Minimalist Sneaker / Shoe
    case 0:
      return (
        <svg {...commonProps}>
          <path d="M3 16.5h17.2a1.3 1.3 0 0 0 1.2-1.8c-.4-1-.9-1.5-2.1-1.9l-4.2-1.3-3.1-4a1 1 0 0 0-1.4-.2L8.5 9.1c-1.1.9-2.4.7-3.4-.2L4 8c-.6 1.8-.9 3.6-.9 5.5v1.7a1.3 1.3 0 0 0 1.2 1.3Z" />
          <path d="M3.2 14.5h17.8" />
          <path d="M12.5 9.5l1.6-1.2" />
        </svg>
      );
    // 2. Luxury Wristwatch
    case 1:
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="5" />
          <path d="M9.5 7.4L10 3.5h4l.5 3.9" />
          <path d="M9.5 16.6l.5 3.9h4l.5-3.9" />
          <path d="M12 9.5v2.7l1.7 1" />
        </svg>
      );
    // 3. Tailored Dress
    case 2:
      return (
        <svg {...commonProps}>
          <path d="M9 3.5l1.5 2.5h3L15 3.5" />
          <path d="M9 3.5L7.5 8l1.7 2.5L6 20.5h12l-3.2-10L16.5 8 15 3.5" />
          <path d="M9.2 10.5h5.6" />
        </svg>
      );
    // 4. Structured Handbag
    case 3:
      return (
        <svg {...commonProps}>
          <path d="M5.5 9.5h13l1 10a1.2 1.2 0 0 1-1.2 1.3H5.7a1.2 1.2 0 0 1-1.2-1.3l1-10Z" />
          <path d="M8.8 9.5V7a3.2 3.2 0 0 1 6.4 0v2.5" />
          <path d="M10.5 13h3" />
        </svg>
      );
    // 5. Minimalist Sunglasses
    case 4:
      return (
        <svg {...commonProps}>
          <path d="M2.5 11.5h19" />
          <path d="M3.5 11.5c0 3 1.4 4.5 3.6 4.5s3.7-1.5 3.9-4.5" />
          <path d="M13 11.5c.2 3 1.7 4.5 3.9 4.5s3.6-1.5 3.6-4.5" />
          <path d="M3 11.5L5.5 7.5M21 11.5l-2.5-4" />
        </svg>
      );
    // 6. Accessory / Faceted Gem
    default:
      return (
        <svg {...commonProps}>
          <path d="M6.5 4.5h11l3.5 5-9 10.5-9-10.5 3.5-5Z" />
          <path d="M3 9.5h18" />
          <path d="M8.5 4.5l-1.5 5 5 10.5 5-10.5-1.5-5" />
        </svg>
      );
  }
};

const TRACK_COUNT = 12;
const ITEMS_PER_HALF = 12;

export const LoginSplashTransition: React.FC<LoginSplashTransitionProps> = ({ onComplete }) => {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const duration = shouldReduceMotion ? 450 : 2100;
    const timer = setTimeout(() => {
      onComplete();
    }, duration);

    return () => clearTimeout(timer);
  }, [onComplete, shouldReduceMotion]);

  if (shouldReduceMotion) {
    return (
      <motion.div
        key="reduced-splash"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed inset-0 z-50 bg-gradient-to-b from-[#060D1A] via-[#0A1529] to-[#060D1A] flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none font-sans"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 460px 320px at center, rgba(6, 13, 26, 0.96) 0%, rgba(10, 21, 41, 0.85) 50%, rgba(6, 13, 26, 0) 80%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center text-center px-6">
          <img
            src="/tm-logo.webp"
            alt="TrueMotion QC"
            width={96}
            height={96}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-slate-300/20 shadow-2xl"
          />
          <h1 className="pt-5 flex items-center justify-center gap-2.5 text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            <span>TrueMotion</span>
            <span className="text-sm font-mono font-bold tracking-wider px-2.5 py-1 rounded-lg bg-[#0A22B8] text-white leading-none">
              QC
            </span>
          </h1>
          <div className="pt-2.5 flex items-center justify-center gap-3">
            <span className="h-px w-7 bg-slate-400/35" />
            <span className="text-[11px] font-semibold tracking-[0.28em] text-[#CBD5E1] uppercase">
              SELLER ATELIER
            </span>
            <span className="h-px w-7 bg-slate-400/35" />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="cinematic-splash"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: smoothEaseOut }}
      className="fixed inset-0 z-50 bg-gradient-to-b from-[#060D1A] via-[#0A1529] to-[#050B16] flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none font-sans"
    >
      {/* 1. Eye-Friendly Uniform Slanting Drift Layer (fades in gently after logo pop-up) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.18 }}
        transition={{ duration: 0.75, delay: 0.52, ease: smoothEaseOut }}
        className="absolute inset-0 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="absolute left-1/2 top-1/2 w-[230vmax] h-[230vmax] flex flex-col justify-center gap-12"
          style={{ transform: 'translate(-50%, -50%) rotate(-26deg)' }}
        >
          {Array.from({ length: TRACK_COUNT }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="flex w-max items-center text-slate-300 animate-splash-drift"
              style={{
                marginLeft: rowIdx % 2 === 0 ? '0px' : '-48px',
              }}
            >
              {/* Two identical seamless halves for continuous loop */}
              {[0, 1].map((half) => (
                <div key={half} className="flex items-center gap-16 pr-16 shrink-0">
                  {Array.from({ length: ITEMS_PER_HALF }).map((__, colIdx) => (
                    <div
                      key={`${half}-${colIdx}`}
                      className="flex items-center justify-center w-8 h-8 text-[#CBD5E1]"
                    >
                      <CategoryIcon index={rowIdx + colIdx} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </motion.div>

      {/* 2. Calm Center Radial Dark-Navy Vignette for Crisp Readability */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          background:
            'radial-gradient(ellipse 480px 340px at center, rgba(6, 13, 26, 0.96) 0%, rgba(10, 21, 41, 0.88) 44%, rgba(6, 13, 26, 0.25) 78%, rgba(5, 11, 22, 0.65) 100%)',
        }}
      />

      {/* Subtle Soft Cobalt Halo Behind Crest */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: smoothEaseOut }}
        className="absolute w-[340px] h-[340px] rounded-full pointer-events-none z-10"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.14) 0%, rgba(10, 34, 184, 0.04) 48%, rgba(6, 13, 26, 0) 75%)',
        }}
      />

      {/* 3. Pop-Up Entrance First: Central TM Crown Logo Image, TrueMotion QC & SELLER ATELIER */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.6, ease: smoothEaseOut }}
        className="relative z-20 flex flex-col items-center text-center max-w-md px-6"
      >
        {/* TM Crown Logo Image */}
        <img
          src="/tm-logo.webp"
          alt="TrueMotion QC"
          width={96}
          height={96}
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-slate-300/20 shadow-[0_16px_48px_rgba(0,0,0,0.55)]"
        />

        {/* Title */}
        <h1 className="pt-5 flex items-center justify-center gap-2.5 text-3xl sm:text-[40px] font-bold tracking-tight text-[#F8FAFC] leading-tight mb-0">
          <span>TrueMotion</span>
          <span className="text-sm sm:text-base font-mono font-bold tracking-wider px-2.5 py-1 rounded-lg bg-[#0A22B8] text-white leading-none shadow-sm">
            QC
          </span>
        </h1>

        {/* Subtitle */}
        <div className="pt-3 flex items-center justify-center gap-3 w-full">
          <span className="h-px w-8 bg-slate-400/35" />
          <span className="text-[11px] uppercase tracking-[0.28em] font-semibold text-[#CBD5E1]">
            SELLER ATELIER
          </span>
          <span className="h-px w-8 bg-slate-400/35" />
        </div>

        {/* Calm Subtle Progress Hairline */}
        <div className="pt-7 flex flex-col items-center space-y-2.5">
          <div className="w-40 h-[2px] bg-slate-300/15 rounded-full overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.5, delay: 0.35, ease: smoothEaseOut }}
              className="h-full w-full bg-gradient-to-r from-[#60A5FA] via-[#93C5FD] to-[#E2E8F0] origin-left rounded-full"
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
