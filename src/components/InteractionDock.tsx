import React from 'react';
import { Crown, Flower2, Cake, ScrollText, Sparkles, X } from 'lucide-react';
import { HotspotScreenCoords, InteractiveTarget } from '../types';

interface InteractionDockProps {
  hotspots: HotspotScreenCoords[];
  activeTarget: InteractiveTarget | null;
  hoveredTarget: InteractiveTarget | null;
  visitedTargets: Set<InteractiveTarget>;
  onSelectTarget: (target: InteractiveTarget) => void;
  onGardenBloomMore: () => void;
  onLaunchMoreFireworks: () => void;
  onCloseTarget: () => void;
}

const WONDER_ITEMS: Array<{
  id: InteractiveTarget;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'princess', label: 'Princess', shortLabel: 'Princess', Icon: Crown },
  { id: 'garden', label: 'Enchanted Garden', shortLabel: 'Garden', Icon: Flower2 },
  { id: 'cake', label: 'Birthday Cake', shortLabel: 'Cake', Icon: Cake },
  { id: 'parchment', label: 'Royal Scroll', shortLabel: 'Scroll', Icon: ScrollText },
  { id: 'fireworks', label: 'Fireworks', shortLabel: 'Fireworks', Icon: Sparkles },
];

export const InteractionDock: React.FC<InteractionDockProps> = ({
  hotspots,
  activeTarget,
  hoveredTarget,
  visitedTargets,
  onSelectTarget,
  onGardenBloomMore,
  onLaunchMoreFireworks,
  onCloseTarget,
}) => {
  // Minimal focused action pill for Garden & Fireworks so the palace and sky remain unobstructed
  if (activeTarget === 'garden' || activeTarget === 'fireworks') {
    const isGarden = activeTarget === 'garden';
    return (
      <div className="fixed inset-x-0 bottom-4 sm:bottom-5 z-30 flex justify-center px-3 pointer-events-none">
        <div className="animate-bubble-enter pointer-events-auto royal-glass rounded-full px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3">
          <span className="text-base sm:text-lg font-bold text-[#fff6e6] px-1 whitespace-nowrap">
            {isGarden ? 'Enchanted garden' : 'Royal fireworks'}
          </span>

          <button
            type="button"
            onClick={isGarden ? onGardenBloomMore : onLaunchMoreFireworks}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm sm:text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] whitespace-nowrap"
            style={{
              background: 'linear-gradient(135deg, #fae6ae 0%, #e1b763 100%)',
              boxShadow: '0 4px 16px rgba(217, 179, 108, 0.42)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#6b3f0e]" />
            <span>{isGarden ? 'Bloom more' : 'Launch more'}</span>
          </button>

          <button
            type="button"
            onClick={onCloseTarget}
            aria-label="Return to palace"
            className="p-1.5 rounded-full text-[#f0d5df]/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Cake, Princess, and Parchment render their own minimal focused controls
  if (activeTarget !== null) {
    return null;
  }

  return (
    <>
      {/* Subtle 3D-Projected Floating Hotspot Rings over Interactive Wonders */}
      <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
        {hotspots.map((spot) => {
          if (!spot.visible) return null;
          const isHovered = hoveredTarget === spot.id;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => onSelectTarget(spot.id)}
              aria-label={`Explore ${spot.label}`}
              style={{
                left: `${spot.x}px`,
                top: `${spot.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-auto group absolute flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <span
                className={`hotspot-pulse w-7 h-7 rounded-full flex items-center justify-center border transition-all duration-300 ${
                  isHovered
                    ? 'scale-125 bg-[#f6dc9b]/90 border-white text-[#3a1d0e]'
                    : 'bg-[#2c1942]/75 border-[#f4d489]/85 text-[#fce8ba] group-hover:scale-125 group-hover:bg-[#f6dc9b]/90 group-hover:text-[#3a1d0e]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span
                className={`mt-1.5 px-3 py-1 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 ${
                  isHovered
                    ? 'opacity-100 translate-y-0 bg-[#2a163d] text-[#fff6e6] border border-[#f5d58c]/65'
                    : 'opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 bg-[#2a163d] text-[#fff6e6] border border-[#f5d58c]/55'
                }`}
              >
                {spot.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Discreet Bottom Floating Wonder Charm Bar */}
      <nav
        aria-label="Palace Wonders"
        className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1.5 max-w-[96vw]"
      >
        <p className="hidden sm:block [@media(max-height:560px)]:hidden text-sm text-[#fff6e6] bg-[#221234]/90 px-4 py-1 rounded-full border border-[#f5d58c]/30">
          Drag to look around. Click anything with a gold ring.
        </p>

        <div className="pointer-events-auto royal-glass rounded-3xl sm:rounded-full px-1.5 py-1.5 sm:px-3 sm:py-2 flex items-center sm:gap-1.5 shadow-2xl">
          {WONDER_ITEMS.map(({ id, label, shortLabel, Icon }) => {
            const visited = visitedTargets.has(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTarget(id)}
                title={label}
                className="relative flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2 px-2 sm:px-3.5 py-1.5 rounded-2xl sm:rounded-full text-[13px] sm:text-base font-bold text-[#fbeef3] hover:text-white hover:bg-white/10 border border-transparent transition-all duration-300 cursor-pointer whitespace-nowrap"
              >
                <Icon className="w-5 h-5 sm:w-[18px] sm:h-[18px] shrink-0 text-[#f2b6c6]" />
                <span>{shortLabel}</span>
                {visited && (
                  <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#f5d58c] opacity-80" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
