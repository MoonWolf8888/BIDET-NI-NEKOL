import React from 'react';
import {
  Volume2,
  VolumeX,
  Crown,
  Compass,
  Sparkles,
  ArrowLeft,
  Camera,
} from 'lucide-react';
import { CameraViewId, InteractiveTarget } from '../types';

interface TopHudProps {
  activeTarget: InteractiveTarget | null;
  activeView: CameraViewId;
  cameraMoved: boolean;
  isMuted: boolean;
  finaleShown: boolean;
  onToggleMute: () => void;
  onSelectView: (view: CameraViewId) => void;
  onReturnOverview: () => void;
  onSweepCamera: () => void;
  onTriggerFinale: () => void;
}

const CAMERA_PRESETS: Array<{ id: CameraViewId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'panorama', label: 'Side view' },
  { id: 'princess', label: 'Princess' },
  { id: 'garden', label: 'Courtyard' },
  { id: 'cake', label: 'Cake' },
  { id: 'parchment', label: 'Scroll' },
];

export const TopHud: React.FC<TopHudProps> = ({
  activeTarget,
  activeView,
  cameraMoved,
  isMuted,
  finaleShown,
  onToggleMute,
  onSelectView,
  onReturnOverview,
  onSweepCamera,
  onTriggerFinale,
}) => {
  // Minimal focused HUD mode: keep the viewport wide open around interactive wonders!
  if (activeTarget !== null) {
    return (
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-3 sm:px-5 pt-3 sm:pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onReturnOverview}
          className="pointer-events-auto animate-bubble-enter royal-glass rounded-full px-3.5 py-1.5 sm:py-2 flex items-center gap-1.5 text-[#ffe9be] hover:text-white hover:border-[#f6d68e]/80 transition-all duration-300 cursor-pointer text-sm font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#f4b0c7]" />
          <span>Back to Palace</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
          title={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="pointer-events-auto royal-glass rounded-full p-2 sm:px-3 sm:py-2 flex items-center gap-1.5 text-[#f9e7c5] hover:text-white hover:border-[#f5d58c]/75 transition-all duration-300 cursor-pointer text-sm"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-[#e89ab0]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#f5d58c]" />
          )}
          <span className="hidden sm:inline">{isMuted ? 'Sound off' : 'Sound on'}</span>
        </button>
      </header>
    );
  }

  const showReturnButton = cameraMoved || activeView !== 'overview';

  return (
    <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-3 sm:px-5 pt-3 sm:pt-4 flex items-start justify-between gap-2">
      {/* Top-Left: Discreet Royal Crest & Active Return Control */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <div className="royal-glass rounded-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 text-[#f9ead0]">
          <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f2cc78] shrink-0" />
          <span className="text-sm sm:text-base font-extrabold whitespace-nowrap">
            NEKOLLLLLL<span className="hidden sm:inline">&apos;s Kingdom</span>
          </span>
        </div>

        {showReturnButton && (
          <button
            type="button"
            onClick={onReturnOverview}
            className="animate-bubble-enter royal-glass rounded-full px-3 py-1.5 sm:py-2 flex items-center gap-1.5 text-[#ffe7b8] hover:text-white hover:border-[#f6d68e]/80 transition-all duration-300 cursor-pointer text-sm font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#f4b0c7]" />
            <span>Overview</span>
          </button>
        )}
      </div>

      {/* Top-Right: Compact Camera Panning Presets + Sparkle Replay + Finale + Mute */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {/* Smooth Camera Viewpoints Pill (Desktop & Tablet) */}
        <div className="hidden xl:flex items-center gap-0.5 royal-glass rounded-full p-1">
          <Camera className="w-3.5 h-3.5 text-[#d9b36c] mx-2 shrink-0" />
          {CAMERA_PRESETS.map((preset) => {
            const active = activeView === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectView(preset.id)}
                className={`px-3 py-1 rounded-full text-sm transition-all duration-300 cursor-pointer ${
                  active
                    ? 'bg-[#f5d58c]/25 text-[#fff4db] border border-[#f5d58c]/55'
                    : 'text-[#f4e6ec] hover:text-white hover:bg-white/10 border border-transparent'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Compact Camera Pan Toggle on Smaller Screens */}
        <button
          type="button"
          onClick={() => onSelectView(activeView === 'panorama' ? 'overview' : 'panorama')}
          title="Smooth Panoramic Camera Angle"
          aria-label="Toggle panoramic camera angle"
          className="hidden sm:inline-flex xl:hidden royal-glass rounded-full p-2 text-[#f5d58c] hover:text-white transition-all duration-300 cursor-pointer"
        >
          <Compass className="w-4 h-4" />
        </button>

        {/* Camera sweep (never closes the card) */}
        <button
          type="button"
          onClick={onSweepCamera}
          title="Sweep the camera around the palace"
          aria-label="Sweep the camera around the palace"
          className="royal-glass rounded-full p-2 sm:px-3 sm:py-2 flex items-center gap-1.5 text-[#f8e4bc] hover:text-white hover:border-[#f5d58c]/75 transition-all duration-300 cursor-pointer text-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#f5c0d2]" />
          <span className="hidden md:inline">Sweep</span>
        </button>

        {/* Grand Finale Trigger */}
        <button
          type="button"
          onClick={onTriggerFinale}
          className="rounded-full px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1 sm:gap-1.5 text-sm sm:text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-all duration-300 hover:scale-[1.04] active:scale-[0.98] whitespace-nowrap"
          style={{
            background: 'linear-gradient(135deg, #fae6ae 0%, #e5bd6d 52%, #d4a14c 100%)',
            boxShadow: '0 6px 20px rgba(217, 179, 108, 0.42), inset 0 1px 2px rgba(255,253,244,0.9)',
          }}
        >
          <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6b3f0e] shrink-0" />
          <span className="sm:hidden">Finale</span>
          <span className="hidden sm:inline">{finaleShown ? 'Finale' : 'Grand Finale'}</span>
        </button>

        {/* Discreet Mute / Unmute Button */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
          title={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="royal-glass rounded-full p-2 sm:px-3 sm:py-2 flex items-center gap-1.5 text-[#f9e7c5] hover:text-white hover:border-[#f5d58c]/75 transition-all duration-300 cursor-pointer text-sm"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-[#e89ab0]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#f5d58c]" />
          )}
          <span className="hidden sm:inline">{isMuted ? 'Sound off' : 'Sound on'}</span>
        </button>
      </div>
    </header>
  );
};
