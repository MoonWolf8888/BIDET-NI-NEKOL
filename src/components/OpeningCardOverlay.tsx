import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Volume2, VolumeX, Heart } from 'lucide-react';

interface OpeningCardOverlayProps {
  isUnfolding: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onConfirmOpen: () => void;
}

const PLAYFUL_NO_MESSAGES = [
  'Wait—really? There is an entire royal palace inside! ✨',
  'Are you sure? The princess is waiting for you! ♡',
  'Pretty please? Just one tiny peek? 🌸',
  'The fireworks are already practicing for you! ✨',
  'Okay, okay—I will stay still now if you change your mind! ♡',
];

export const OpeningCardOverlay: React.FC<OpeningCardOverlayProps> = ({
  isUnfolding,
  isMuted,
  onToggleMute,
  onConfirmOpen,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0 });
  const [noAttempts, setNoAttempts] = useState(0);
  const [noMessage, setNoMessage] = useState<string | null>(null);
  const [noWobble, setNoWobble] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!cardRef.current || isUnfolding) return;
      const rect = cardRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.5)));
      setTilt({
        rx: -ny * 7.5,
        ry: nx * 9.5,
        gx: 50 + nx * 36,
        gy: 50 + ny * 36,
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isUnfolding]);

  const dodgeNoButton = () => {
    const next = noAttempts + 1;
    setNoAttempts(next);
    setNoMessage(PLAYFUL_NO_MESSAGES[(next - 1) % PLAYFUL_NO_MESSAGES.length]);

    // Gently glide away within safe card bounds so it always stays reachable
    const offsets = [
      { x: 52, y: -20 },
      { x: -58, y: 18 },
      { x: 46, y: 24 },
      { x: -38, y: -18 },
      { x: 0, y: 0 }, // settles back nicely after 4 dodges
    ];
    setNoOffset(offsets[(next - 1) % offsets.length]);
  };

  const handleClickNo = () => {
    const next = noAttempts + 1;
    setNoAttempts(next);
    setNoMessage(PLAYFUL_NO_MESSAGES[(next - 1) % PLAYFUL_NO_MESSAGES.length]);
    setNoWobble(true);
    window.setTimeout(() => setNoWobble(false), 450);
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-8 atelier-backdrop transition-opacity duration-1000 ${
        isUnfolding ? 'pointer-events-none' : ''
      }`}
      style={{ opacity: isUnfolding ? 0 : 1, transitionDelay: isUnfolding ? '0.45s' : '0s' }}
    >
      {/* Discreet Audio Control at Top Right */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 flex items-center gap-2 px-3.5 py-2 rounded-full royal-glass text-[#f9e7c5] hover:text-white hover:border-[#f5d58c]/70 transition-all duration-300 cursor-pointer text-sm"
      >
        {isMuted ? <VolumeX className="w-4 h-4 text-[#e89ab0]" /> : <Volume2 className="w-4 h-4 text-[#f5d58c]" />}
        <span className="hidden sm:inline">{isMuted ? 'Sound off' : 'Sound on'}</span>
      </button>

      {/* Golden Glow Bursting Between Paper Layers on Unfold */}
      {isUnfolding && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center animate-spine-flash"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(255, 244, 206, 0.92) 0%, rgba(247, 204, 128, 0.48) 28%, rgba(232, 154, 176, 0.16) 56%, transparent 75%)',
          }}
        />
      )}

      {/* THE CRUMPLED PHYSICAL IVORY CARDSTOCK BIRTHDAY CARD */}
      <div
        className={`relative w-full max-w-[490px] ${isUnfolding ? 'card-unfolding-out' : 'transition-transform duration-300 ease-out'}`}
        style={
          isUnfolding
            ? undefined
            : {
                transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
        }
      >
        {/* Subtle Blush Envelope Liner Peek Behind Card */}
        <div
          className="absolute -inset-2.5 rounded-[22px] opacity-65 blur-[1px]"
          style={{
            background:
              'linear-gradient(145deg, rgba(232,154,176,0.42), rgba(217,179,108,0.34), rgba(181,102,126,0.28))',
            transform: 'rotate(-1.6deg)',
          }}
        />

        <div
          ref={cardRef}
          className="crumpled-cardstock relative overflow-hidden px-7 py-9 sm:px-11 sm:py-12 text-center select-none"
        >
          {/* Tactile Cotton Paper Grain + Realistic Paper Creases */}
          <div
            className="paper-grain-layer"
            style={{ backgroundImage: "url('./assets/textures/paper-grain.png')" }}
          />
          <div className="paper-creases-layer" />

          {/* Dynamic Champagne-Gold Specular Foil Glint Following Cursor */}
          <div
            className="pointer-events-none absolute inset-0 opacity-50 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 244, 210, 0.52) 0%, rgba(245, 212, 145, 0.12) 32%, transparent 62%)`,
            }}
          />

          {/* Slightly Curled Corner Dog-Ear Illusion (Top Right) */}
          <div
            className="pointer-events-none absolute top-0 right-0 w-9 h-9"
            style={{
              background:
                'linear-gradient(225deg, rgba(44,22,62,0.34) 0%, rgba(235,219,198,0.92) 48%, rgba(255,252,245,0.98) 52%, transparent 56%)',
              boxShadow: '-3px 3px 8px rgba(110, 80, 62, 0.16)',
            }}
          />

          {/* Ornate Champagne-Gold Filigree Inner Frame & Blush Floral Corners */}
          <svg
            className="pointer-events-none absolute inset-3 sm:inset-4 w-[calc(100%-24px)] sm:w-[calc(100%-32px)] h-[calc(100%-24px)] sm:h-[calc(100%-32px)]"
            viewBox="0 0 420 520"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#c59541" />
                <stop offset="48%" stopColor="#f0d38c" />
                <stop offset="100%" stopColor="#b07f2d" />
              </linearGradient>
            </defs>
            <rect
              x="4"
              y="4"
              width="412"
              height="512"
              rx="10"
              stroke="url(#goldBorder)"
              strokeWidth="2.2"
              opacity="0.88"
            />
            <rect
              x="13"
              y="13"
              width="394"
              height="494"
              rx="7"
              stroke="url(#goldBorder)"
              strokeWidth="1"
              strokeDasharray="5 4"
              opacity="0.52"
            />
            {/* Blush botanical corner blooms */}
            {[
              [26, 26, 1, 1],
              [394, 26, -1, 1],
              [26, 494, 1, -1],
              [394, 494, -1, -1],
            ].map(([cx, cy, sx, sy], i) => (
              <g key={i} transform={`translate(${cx}, ${cy}) scale(${sx}, ${sy})`}>
                <path
                  d="M0 0 C26 2, 34 15, 52 8 M0 0 C2 26, 15 34, 8 52"
                  stroke="url(#goldBorder)"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <ellipse cx="14" cy="14" rx="8" ry="4.5" transform="rotate(-30 14 14)" fill="#e89ab0" opacity="0.65" />
                <ellipse cx="22" cy="11" rx="7" ry="4" transform="rotate(15 22 11)" fill="#f3bfd0" opacity="0.72" />
                <ellipse cx="11" cy="22" rx="7" ry="4" transform="rotate(-72 11 22)" fill="#f3bfd0" opacity="0.72" />
                <circle cx="14" cy="14" r="3.4" fill="#d9b36c" />
              </g>
            ))}
          </svg>

          {/* Content Inside the Cardstock Cover */}
          <div className="relative z-10 flex flex-col items-center">
            {/* Royal Crown & Blush Wax Emblem */}
            <div className="relative mb-5 flex items-center justify-center">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center shadow-md"
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, #fff7f9 0%, #f5cad7 55%, #d98ea6 100%)',
                  border: '2px solid #d9b36c',
                  boxShadow: '0 6px 18px rgba(176, 108, 130, 0.25), inset 0 2px 6px rgba(255,255,255,0.85)',
                }}
              >
                <svg className="w-9 h-9" viewBox="0 0 48 40" fill="none">
                  <path
                    d="M6 31 L10 13 L18 22 L24 8 L30 22 L38 13 L42 31 Z"
                    fill="#d9b36c"
                    stroke="#9b6d24"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <rect x="7" y="31" width="34" height="4" rx="2" fill="#c79948" />
                  <circle cx="24" cy="8" r="2.6" fill="#fff7e2" stroke="#b68432" strokeWidth="1.2" />
                  <circle cx="24" cy="23" r="2.8" fill="#e88aa7" />
                </svg>
              </div>
            </div>

            {/* EXACT REQUIRED HEADLINE */}
            <h1 className="font-display font-bold text-[2.75rem] sm:text-[3.5rem] leading-[1.08] tracking-wide gold-foil-text mb-2">
              <span className="block">HAPPY</span> <span className="block">BIRTHDAY!</span>
            </h1>

            {/* Delicate Blush & Gold Divider */}
            <div className="flex items-center gap-3 my-2.5 w-48">
              <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d9b36c] to-[#d9b36c]" />
              <Heart className="w-3.5 h-3.5 text-[#d8829d] fill-[#f3c0d0]" />
              <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#d9b36c] to-[#d9b36c]" />
            </div>

            {/* EXACT REQUIRED SUBTITLE */}
            <p className="text-xl sm:text-2xl font-semibold text-[#4a2438] mb-4">
              Do you wish to open it?
            </p>

            {/* Playful Humorous Message when NO is approached/clicked */}
            <div className="min-h-[44px] mb-4 flex items-center justify-center">
              {noMessage && (
                <span
                  key={noAttempts}
                  className="animate-bubble-enter inline-block px-4 py-2 rounded-2xl bg-[#fbe9ef] border border-[#e3a8bb] text-[#5c2c42] text-[15px] sm:text-base leading-snug font-semibold shadow-sm"
                >
                  {noMessage}
                </span>
              )}
            </div>

            {/* YES & NO INTERACTIVE OPTIONS */}
            <div className="relative flex flex-wrap items-center justify-center gap-5 w-full">
              <button
                type="button"
                onClick={onConfirmOpen}
                className="group relative inline-flex items-center gap-2.5 px-9 py-3.5 rounded-full text-lg tracking-wide font-extrabold text-[#3b1f0e] cursor-pointer transition-all duration-300 hover:scale-[1.04] active:scale-[0.98]"
                style={{
                  background:
                    'linear-gradient(135deg, #f9e3a9 0%, #e4bc6c 48%, #d3a14d 100%)',
                  boxShadow:
                    '0 10px 26px rgba(186, 134, 52, 0.42), 0 0 0 2px rgba(255, 248, 232, 0.72), inset 0 2px 4px rgba(255, 252, 242, 0.85)',
                }}
              >
                <Sparkles className="w-4 h-4 text-[#7a4b14] transition-transform duration-300 group-hover:rotate-12" />
                <span>YES</span>
              </button>

              <button
                type="button"
                onMouseEnter={dodgeNoButton}
                onClick={handleClickNo}
                className={`relative inline-flex items-center justify-center px-7 py-3.5 rounded-full text-lg tracking-wide font-extrabold text-[#5c2c42] bg-[#fbeef1] border border-[#d6a4b4] hover:bg-[#f4dce3] shadow-sm cursor-pointer transition-all duration-300 ease-out ${
                  noWobble ? 'scale-95' : ''
                }`}
                style={{
                  transform: `translate(${noOffset.x}px, ${noOffset.y}px) ${
                    noWobble ? 'rotate(-4deg)' : ''
                  }`,
                }}
              >
                NO
              </button>
            </div>

            <p className="mt-6 text-base font-semibold leading-snug text-[#5d384b]">
              For Her Royal Highness,{' '}
              <span className="block sm:inline">NEKOLLLLLL</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
