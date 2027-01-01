import React from 'react';
import { X, Sparkles } from 'lucide-react';

interface ParchmentOverlayProps {
  onClose: () => void;
}

export const ParchmentOverlay: React.FC<ParchmentOverlayProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-[#140921]/45 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        className="animate-scroll-unfurl relative w-full max-w-[540px] select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Curled Champagne-Gold Scroll Rod */}
        <div
          className="mx-auto h-5 w-[103%] -ml-[1.5%] rounded-full relative z-10"
          style={{
            background:
              'linear-gradient(180deg, #fbe9b8 0%, #d9ae5d 48%, #9b6c22 100%)',
            boxShadow:
              '0 8px 18px rgba(18, 6, 30, 0.45), inset 0 2px 3px rgba(255, 252, 240, 0.85)',
          }}
        >
          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-5 h-7 rounded-full bg-gradient-to-b from-[#f8de9d] via-[#c7943e] to-[#8a5d18] shadow-md" />
          <span className="absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-7 rounded-full bg-gradient-to-b from-[#f8de9d] via-[#c7943e] to-[#8a5d18] shadow-md" />
        </div>

        {/* Aged Ivory Parchment Sheet with Subtle Curled Edges */}
        <div
          className="relative -my-1.5 px-7 py-10 sm:px-11 sm:py-12 text-center overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse at 50% 45%, #fffbf2 0%, #f5e5c7 62%, #dfc395 100%)',
            borderLeft: '2px solid rgba(198, 152, 74, 0.72)',
            borderRight: '2px solid rgba(198, 152, 74, 0.72)',
            boxShadow:
              '0 26px 64px rgba(14, 5, 26, 0.65), inset 0 18px 26px rgba(140, 98, 42, 0.16), inset 0 -18px 26px rgba(140, 98, 42, 0.18)',
            borderRadius: '6px 10px 8px 12px',
          }}
        >
          {/* Delicate Paper Grain Overlay */}
          <div
            className="paper-grain-layer opacity-30"
            style={{ backgroundImage: "url('./assets/textures/paper-grain.png')" }}
          />

          {/* Ornate Gold Inner Filigree Border */}
          <div className="pointer-events-none absolute inset-3.5 rounded border border-[#c89a49]/70" />
          <div className="pointer-events-none absolute inset-5 rounded border border-dashed border-[#c89a49]/40" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close parchment"
            className="absolute top-5 right-5 z-20 p-1.5 rounded-full text-[#7c5334] hover:text-[#3d2210] hover:bg-[#e7cf9e]/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Top Ornament */}
          <div className="relative z-10 flex items-center justify-center gap-2.5 mb-6">
            <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#c89a49]" />
            <Sparkles className="w-4 h-4 text-[#c89a49]" />
            <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#c89a49]" />
          </div>

          {/* EXACT PERMANENT BIRTHDAY GREETING ONLY */}
          <h2 className="relative z-10 font-display font-bold text-[1.75rem] sm:text-[2.6rem] leading-tight text-[#4a1f33] mb-4">
            <span className="block">Happy Birthday</span>{' '}
            <span className="block whitespace-nowrap">NEKOLLLLLL!!! ♡</span>
          </h2>

          {/* EXACT REQUIRED SMALL DECORATIVE LINE UNDERNEATH */}
          <p className="relative z-10 text-base sm:text-xl whitespace-nowrap font-semibold text-[#5f3722] mb-6">
            With love from your royal kingdom ✨
          </p>

          {/* Glowing Ruby Wax Seal */}
          <div className="relative z-10 flex justify-center mb-6">
            <div
              className="wax-seal-glow w-14 h-14 rounded-full flex items-center justify-center border-2 border-[#e6be70]"
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #d44d6c 0%, #a62f4b 58%, #6d182c 100%)',
              }}
            >
              <span className="font-display text-2xl font-bold text-[#fce4a6]">N</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="relative z-10 inline-flex items-center gap-2 px-6 py-2 rounded-full text-base font-extrabold text-[#472814] bg-[#ecd29f] hover:bg-[#e5c380] border border-[#c59444]/75 transition-all duration-200 cursor-pointer"
          >
            <span>Roll up</span>
          </button>
        </div>

        {/* Bottom Curled Champagne-Gold Scroll Rod */}
        <div
          className="mx-auto h-5 w-[103%] -ml-[1.5%] rounded-full relative z-10"
          style={{
            background:
              'linear-gradient(180deg, #fbe9b8 0%, #d9ae5d 48%, #9b6c22 100%)',
            boxShadow:
              '0 10px 22px rgba(18, 6, 30, 0.48), inset 0 2px 3px rgba(255, 252, 240, 0.85)',
          }}
        >
          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-5 h-7 rounded-full bg-gradient-to-b from-[#f8de9d] via-[#c7943e] to-[#8a5d18] shadow-md" />
          <span className="absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-7 rounded-full bg-gradient-to-b from-[#f8de9d] via-[#c7943e] to-[#8a5d18] shadow-md" />
        </div>
      </div>
    </div>
  );
};
