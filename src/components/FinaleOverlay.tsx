import React from 'react';
import { Sparkles, X } from 'lucide-react';

interface GrandRevealBannerProps {
  visible: boolean;
}

export const GrandRevealBanner: React.FC<GrandRevealBannerProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className="palace-greeting fixed top-[58px] sm:top-[62px] inset-x-0 z-20 pointer-events-none flex justify-center px-3">
      <div
        className="animate-banner-fade text-center px-2 sm:px-8 py-1"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(30, 14, 48, 0.56) 0%, rgba(30, 14, 48, 0) 80%)',
        }}
      >
        <h1
          className="font-display font-bold sm:whitespace-nowrap tracking-wide text-[#fff8ea] leading-tight"
          style={{
            textShadow:
              '0 2px 18px rgba(246, 206, 120, 0.72), 0 4px 26px rgba(24, 8, 38, 0.95)',
          }}
        >
          HAPPY BIRTHDAY, ALIZA!
        </h1>
        <p
          className="mt-1 font-semibold leading-snug text-[#fff0f5]"
          style={{
            textShadow: '0 2px 14px rgba(18, 6, 32, 0.95)',
          }}
        >
          Today, an entire kingdom celebrates you.
        </p>
      </div>
    </div>
  );
};

interface FinaleOverlayProps {
  visible: boolean;
  onDismiss: () => void;
  onLaunchMoreFireworks: () => void;
}

export const FinaleOverlay: React.FC<FinaleOverlayProps> = ({
  visible,
  onDismiss,
  onLaunchMoreFireworks,
}) => {
  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 top-14 sm:top-16 z-30 flex justify-center px-3 pointer-events-none">
      <div
        className="animate-banner-fade pointer-events-auto relative w-full max-w-3xl rounded-3xl px-5 py-4 sm:px-10 text-center"
        style={{
          background:
            'linear-gradient(145deg, rgba(32, 16, 52, 0.94) 0%, rgba(58, 26, 62, 0.92) 55%, rgba(36, 18, 54, 0.94) 100%)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1.5px solid rgba(246, 214, 138, 0.62)',
          boxShadow:
            '0 16px 46px rgba(10, 4, 22, 0.58), 0 0 36px rgba(246, 206, 120, 0.22), inset 0 1px 0 rgba(255, 245, 220, 0.22)',
        }}
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Continue exploring palace"
          className="absolute top-2.5 right-2.5 p-1.5 rounded-full text-[#f3d8e3]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* EXACT REQUIRED GRAND FINALE GREETING */}
        <h2 className="font-display font-bold text-2xl sm:text-4xl tracking-wide gold-foil-text-light mb-1.5 px-4 sm:px-0">
          HAPPY BIRTHDAY, NEKOLLLLLL!
        </h2>

        <p className="text-base sm:text-lg font-semibold text-[#fff0f5] mx-auto leading-snug text-balance mb-3">
          May your kingdom always be filled with magic, happiness, and beautiful memories.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onLaunchMoreFireworks}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-transform duration-200 hover:scale-[1.04]"
            style={{
              background: 'linear-gradient(135deg, #fae6ae 0%, #e1b763 100%)',
              boxShadow: '0 4px 16px rgba(217, 179, 108, 0.38)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>More fireworks</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-base font-bold text-[#fff0f5] bg-white/10 hover:bg-white/20 border border-[#f5d58c]/45 transition-colors cursor-pointer"
          >
            <span>Keep exploring</span>
          </button>
        </div>
      </div>
    </div>
  );
};
