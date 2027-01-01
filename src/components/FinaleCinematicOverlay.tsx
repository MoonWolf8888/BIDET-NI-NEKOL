import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface FinaleCinematicOverlayProps {
  active: boolean;
  fadeOpacity: number;
  fadeDurationMs: number;
  caption: string;
  greetingVisible: boolean;
  flashKey: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onSkip: () => void;
}

/**
 * Full-screen cinematic layer for the Grand Finale:
 * black fade -> letterboxed camera tour -> golden flash -> birthday greeting.
 */
export const FinaleCinematicOverlay: React.FC<FinaleCinematicOverlayProps> = ({
  active,
  fadeOpacity,
  fadeDurationMs,
  caption,
  greetingVisible,
  flashKey,
  isMuted,
  onToggleMute,
  onSkip,
}) => {
  if (!active) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden">
      {/* The fade to black and back into the moonlit scene */}
      <div
        className="absolute inset-0 bg-[#030207] transition-opacity ease-in-out"
        style={{ opacity: fadeOpacity, transitionDuration: `${fadeDurationMs}ms` }}
      />

      {/* Letterbox bars give the camera tour a film frame */}
      <div className="cinematic-bar cinematic-bar-top" />
      <div className="cinematic-bar cinematic-bar-bottom" />

      {/* Quiet chapter caption for each castle shot */}
      {caption && !greetingVisible && (
        <div className="absolute inset-x-0 bottom-[9vh] flex justify-center px-6">
          <p
            key={caption}
            className="cinematic-caption text-center text-base sm:text-xl font-semibold tracking-wide"
          >
            {caption}
          </p>
        </div>
      )}

      {/* The biggest firework bursts, and her name appears in its light */}
      {greetingVisible && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center">
          <div className="finale-greeting-reveal">
            <p className="font-display text-[clamp(1.35rem,3.4vw,2.4rem)] font-bold tracking-[0.22em] text-[#fff4d6] drop-shadow-[0_3px_18px_rgba(32,12,44,0.9)]">
              HAPPY BIRTHDAY,
            </p>
            <p className="font-display font-bold text-[clamp(3.6rem,11vw,8.5rem)] leading-[1.02] gold-foil-text-light finale-name-glow">
              ALIZA!
            </p>
            <p className="mt-3 text-[clamp(1rem,2.2vh,1.35rem)] font-semibold text-[#fff0f5] tracking-wide drop-shadow-[0_2px_12px_rgba(25,8,38,0.95)]">
              The whole kingdom shines for you
            </p>
          </div>
        </div>
      )}

      {/* Golden bloom at the moment of the giant explosion */}
      {flashKey > 0 && <div key={flashKey} className="finale-flash absolute inset-0 z-30" />}

      {/* Discreet sound + skip controls stay reachable even on the black screen */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="cinematic-control"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="cinematic-control px-4 text-sm font-bold tracking-wide"
        >
          Skip cinematic
        </button>
      </div>
    </div>
  );
};
