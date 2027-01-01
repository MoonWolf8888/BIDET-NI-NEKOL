import { useEffect, useRef, useState, useCallback } from 'react';
import { PopUpPalaceScene } from './scenes/PopUpPalaceScene';
import { AudioEngine } from './audio/AudioEngine';
import { OpeningCardOverlay } from './components/OpeningCardOverlay';
import { TopHud } from './components/TopHud';
import { InteractionDock } from './components/InteractionDock';
import {
  PrincessDialogOverlay,
  PRINCESS_MESSAGES,
} from './components/PrincessDialogOverlay';
import { CakeOverlay } from './components/CakeOverlay';
import { ParchmentOverlay } from './components/ParchmentOverlay';
import { GrandRevealBanner, FinaleOverlay } from './components/FinaleOverlay';
import { FinaleCinematicOverlay } from './components/FinaleCinematicOverlay';
import {
  CameraViewId,
  CardStage,
  HotspotScreenCoords,
  InteractiveTarget,
  OpeningPhase,
} from './types';

const PHASE_WHISPERS: Record<OpeningPhase, string> = {
  0: '',
  1: 'The ivory cardstock awakens with golden light...',
  2: 'A handcrafted pop-up royal palace rises from the folds...',
  3: 'Fireworks, fairy dust, and butterflies fill the twilight sky...',
  4: '',
};

const GARDEN_WHISPERS = [
  'Blossoms open across the royal courtyard ✨',
  'Origami butterflies awaken around the shimmering crystal fountain 🦋',
  'Golden lanterns illuminate every garden path ♡',
  'The enchanted palace garden glows in full royal splendor ✨',
];

export function App() {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<PopUpPalaceScene | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);

  const [cardStage, setCardStage] = useState<CardStage>('closed');
  const cardStageRef = useRef<CardStage>('closed');
  const gardenCountRef = useRef(0);
  const [isUnfoldingCover, setIsUnfoldingCover] = useState(false);
  const [openingPhase, setOpeningPhase] = useState<OpeningPhase>(0);
  const [showRevealBanner, setShowRevealBanner] = useState(false);

  const [activeTarget, setActiveTarget] = useState<InteractiveTarget | null>(null);
  const [activeView, setActiveView] = useState<CameraViewId>('overview');
  const [hoveredTarget, setHoveredTarget] = useState<InteractiveTarget | null>(null);
  const [cameraMoved, setCameraMoved] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotScreenCoords[]>([]);
  const [visitedTargets, setVisitedTargets] = useState<Set<InteractiveTarget>>(() => new Set());

  // Individual wonder states (completely independent, never reset one another)
  const [isMuted, setIsMuted] = useState(false);
  const [princessStep, setPrincessStep] = useState(0);
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const [candlesLit, setCandlesLit] = useState(true);
  const [whisperToast, setWhisperToast] = useState<string | null>(null);
  const [finaleBannerVisible, setFinaleBannerVisible] = useState(false);
  const [finaleShown, setFinaleShown] = useState(false);
  const [finaleCinematic, setFinaleCinematic] = useState(false);
  const [finaleFade, setFinaleFade] = useState({ opacity: 0, duration: 0 });
  const [finaleCaption, setFinaleCaption] = useState('');
  const [finaleGreeting, setFinaleGreeting] = useState(false);
  const [finaleFlashKey, setFinaleFlashKey] = useState(0);

  const toastTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    cardStageRef.current = cardStage;
  }, [cardStage]);

  const showTransientToast = useCallback((text: string, durationMs = 3600) => {
    setWhisperToast(text);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setWhisperToast(null);
    }, durationMs);
  }, []);

  const handleSelectTarget = useCallback(
    (target: InteractiveTarget) => {
      if (cardStageRef.current !== 'open') return;

      setActiveTarget(target);
      setActiveView(target);
      setFinaleBannerVisible(false);
      setVisitedTargets((prev) => {
        const next = new Set(prev);
        next.add(target);
        return next;
      });

      sceneRef.current?.focusTarget(target);

      const audio = audioRef.current;
      if (target === 'princess') {
        setPrincessStep(0);
        audio?.playPrincessChime();
      } else if (target === 'garden') {
        audio?.playSparkle();
        const idx = Math.min(gardenCountRef.current, GARDEN_WHISPERS.length - 1);
        gardenCountRef.current += 1;
        showTransientToast(GARDEN_WHISPERS[idx], 3400);
      } else if (target === 'cake') {
        audio?.playSparkle();
        if (sceneRef.current) {
          setCandlesLit(sceneRef.current.areCandlesLit());
        }
      } else if (target === 'parchment') {
        audio?.playPaperUnfold();
        audio?.playSparkle();
      } else if (target === 'fireworks') {
        audio?.playFireworks(true);
        showTransientToast('Royal fireworks illuminate the enchanted sky ✨', 2800);
      }
    },
    [showTransientToast]
  );

  // Initialize Three.js Scene & AudioEngine once
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const audio = new AudioEngine();
    audioRef.current = audio;

    const scene = new PopUpPalaceScene(container, {
      onPhaseChange: (phase) => {
        setOpeningPhase(phase);
        if (phase === 2) {
          audio.playMagicalChime();
        } else if (phase === 3) {
          audio.playFireworks(false);
        } else if (phase === 4) {
          audio.playFireworks(true);
          setShowRevealBanner(true);
        }
      },
      onFairyDustArc: () => {
        audio.playMagicalChime();
      },
      onOpeningComplete: () => {
        setCardStage('open');
        setShowRevealBanner(true);
      },
      onSelectTarget: (target) => {
        handleSelectTarget(target);
      },
      onHoverTarget: (target) => {
        setHoveredTarget(target);
      },
      onHotspotsUpdate: (coords) => {
        setHotspots(coords);
      },
      onCameraMovedChange: (moved) => {
        setCameraMoved(moved);
      },
      onFinaleFade: (opacity, duration) => {
        setFinaleFade({ opacity, duration });
      },
      onFinaleCaption: (caption) => {
        setFinaleCaption(caption);
      },
      onFinaleGreeting: (visible) => {
        setFinaleGreeting(visible);
      },
      onFinaleFlash: () => {
        setFinaleFlashKey((k) => k + 1);
      },
      onFinaleRocket: () => {
        audio.playFireworks(false);
      },
      onFinaleClimax: () => {
        audio.playGrandFinaleBoom();
      },
      onFinaleComplete: () => {
        setFinaleCinematic(false);
        setFinaleCaption('');
        setFinaleGreeting(false);
        setFinaleFade({ opacity: 0, duration: 700 });
        setActiveView('overview');
        setFinaleBannerVisible(true);
      },
    });
    sceneRef.current = scene;

    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      scene.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, [handleSelectTarget]);

  // Escape returns to the palace overview, or skips the finale cinematic
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || cardStage !== 'open') return;
      if (finaleCinematic) {
        sceneRef.current?.skipGrandFinale();
        return;
      }
      setActiveTarget(null);
      setActiveView('overview');
      sceneRef.current?.returnToDefaultView();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cardStage, finaleCinematic]);

  // Begin Cinematic 4-Phase Unfolding when YES is clicked on the Crumpled Card
  const handleConfirmOpen = () => {
    if (cardStage !== 'closed' || isUnfoldingCover) return;
    setIsUnfoldingCover(true);
    setCardStage('opening');

    const audio = audioRef.current;
    audio?.initAndUnlock();
    audio?.playPaperUnfold();

    // Begin unfolding the 3D cardstock right as the paper cover glows open
    window.setTimeout(() => {
      audio?.startBackgroundMusic();
      audio?.playMagicalChime();
      sceneRef.current?.startOpeningSequence();
    }, 480);
  };

  const handleToggleMute = () => {
    const muted = audioRef.current?.toggleMute() ?? !isMuted;
    setIsMuted(muted);
  };

  const handleReturnOverview = () => {
    setActiveTarget(null);
    setActiveView('overview');
    setFinaleBannerVisible(false);
    sceneRef.current?.returnToDefaultView();
  };

  const handleSelectCameraView = (view: CameraViewId) => {
    setActiveTarget(null);
    setActiveView(view);
    if (view === 'overview') {
      sceneRef.current?.returnToDefaultView();
    } else {
      sceneRef.current?.setCameraView(view);
    }
  };

  const handlePrincessContinue = () => {
    const next = princessStep + 1;
    if (next >= PRINCESS_MESSAGES.length) {
      sceneRef.current?.triggerPrincessGesture('curtsy');
      setActiveTarget(null);
      setActiveView('overview');
      sceneRef.current?.returnToDefaultView();
      return;
    }
    setPrincessStep(next);
    audioRef.current?.playPrincessChime();
    // Alternate charming wave & curtsy gestures as messages progress
    sceneRef.current?.triggerPrincessGesture(next === 3 ? 'curtsy' : 'wave');
  };

  const handleUploadCustomPhoto = (dataUrl: string) => {
    setCustomPhotoUrl(dataUrl);
    sceneRef.current?.updatePortraitImage(dataUrl);
    sceneRef.current?.triggerPrincessGesture('wave');
    audioRef.current?.playSparkle();
    showTransientToast('Her photo has been updated ♡', 2800);
  };

  const handleBlowCandles = () => {
    sceneRef.current?.blowOutCandles();
    setCandlesLit(false);
    audioRef.current?.playCandleBlow();
  };

  const handleRelightCandles = () => {
    sceneRef.current?.igniteCandles();
    setCandlesLit(true);
    audioRef.current?.playSparkle();
  };

  const handleCloseParchment = () => {
    setActiveTarget(null);
    setActiveView('overview');
    sceneRef.current?.returnToDefaultView();
  };

  const handleSweepCamera = () => {
    setActiveTarget(null);
    setActiveView('overview');
    setFinaleBannerVisible(false);
    audioRef.current?.playMagicalChime();
    sceneRef.current?.sweepCamera();
    showTransientToast('A shimmering breeze sweeps across the kingdom ✨', 2600);
  };

  const handleTriggerGrandFinale = () => {
    if (finaleCinematic) return;
    setActiveTarget(null);
    setActiveView('finale');
    setFinaleShown(true);
    setFinaleBannerVisible(false);
    setFinaleCinematic(true);
    setFinaleCaption('');
    setFinaleGreeting(false);
    setFinaleFade({ opacity: 0, duration: 0 });
    audioRef.current?.startFinaleMusic();
    sceneRef.current?.triggerGrandFinale();
  };

  const handleSkipFinaleCinematic = () => {
    sceneRef.current?.skipGrandFinale();
  };

  const handleGardenBloomMore = () => {
    sceneRef.current?.triggerGardenBloom();
    audioRef.current?.playSparkle();
    const idx = Math.min(gardenCountRef.current, GARDEN_WHISPERS.length - 1);
    gardenCountRef.current += 1;
    showTransientToast(GARDEN_WHISPERS[idx], 3200);
  };

  const handleLaunchMoreFireworks = () => {
    audioRef.current?.playFireworks(true);
    sceneRef.current?.launchFireworksShow(12, true);
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1d112e] select-none">
      {/* Full-Viewport 3D Pop-Up Paper Palace Canvas */}
      <div
        ref={canvasContainerRef}
        className={`fixed inset-0 w-full h-full z-10 touch-none transition-opacity duration-700 ${
          cardStage === 'closed' ? 'opacity-0' : 'opacity-100'
        }`}
        aria-label="NEKOLLLLLL's 3D royal birthday palace"
      />

      {/* Opening Screen: Realistic Crumpled Ivory Cardstock Greeting Card */}
      {cardStage !== 'open' && (
        <OpeningCardOverlay
          isUnfolding={isUnfoldingCover}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onConfirmOpen={handleConfirmOpen}
        />
      )}

      {/* Cinematic Phase Whisper Caption during Phases 1-3 */}
      {cardStage === 'opening' && openingPhase >= 1 && openingPhase <= 3 && (
        <div className="fixed bottom-8 inset-x-0 z-30 pointer-events-none flex justify-center px-4">
          <div
            key={openingPhase}
            className="animate-banner-fade royal-glass rounded-3xl px-6 py-2.5 text-center"
          >
            <p className="text-base sm:text-lg font-semibold text-[#fff6e6] text-balance">
              {PHASE_WHISPERS[openingPhase]}
            </p>
          </div>
        </div>
      )}

      {/* Phase 4 Grand Reveal Background Greeting (when open & no modal covering it) */}
      {cardStage !== 'closed' && !finaleBannerVisible && !finaleCinematic && activeTarget === null && (
        <GrandRevealBanner visible={showRevealBanner} />
      )}

      {/* Minimal Gilded Top Controls & Floating Interactive Wonders Dock */}
      {cardStage === 'open' && !finaleCinematic && (
        <>
          <TopHud
            activeTarget={activeTarget}
            activeView={activeView}
            cameraMoved={cameraMoved}
            isMuted={isMuted}
            finaleShown={finaleShown}
            onToggleMute={handleToggleMute}
            onSelectView={handleSelectCameraView}
            onReturnOverview={handleReturnOverview}
            onSweepCamera={handleSweepCamera}
            onTriggerFinale={handleTriggerGrandFinale}
          />

          <InteractionDock
            hotspots={hotspots}
            activeTarget={activeTarget}
            hoveredTarget={hoveredTarget}
            visitedTargets={visitedTargets}
            onSelectTarget={handleSelectTarget}
            onGardenBloomMore={handleGardenBloomMore}
            onLaunchMoreFireworks={handleLaunchMoreFireworks}
            onCloseTarget={handleReturnOverview}
          />
        </>
      )}

      {/* Subtle Whisper Toast for Garden Blooms, Fireworks, & Photo Swap */}
      {cardStage === 'open' && !finaleCinematic && whisperToast && !finaleBannerVisible && activeTarget !== 'parchment' && activeTarget !== 'cake' && (
        <div className="fixed bottom-24 inset-x-0 z-25 pointer-events-none flex justify-center px-4">
          <div
            key={whisperToast}
            className="animate-bubble-enter royal-glass rounded-3xl px-5 py-1.5 text-center"
          >
            <p className="text-base font-semibold text-[#fff6e6] text-balance">
              {whisperToast}
            </p>
          </div>
        </div>
      )}

      {/* Interactive Wonder 1: Princess Tower Portrait Speech Bubbles */}
      {cardStage === 'open' && activeTarget === 'princess' && (
        <PrincessDialogOverlay
          stepIndex={princessStep}
          anchor={
            hotspots.find((h) => h.id === 'princess') ?? null
          }
          customPhotoUrl={customPhotoUrl}
          onContinue={handlePrincessContinue}
          onClose={handleReturnOverview}
          onUploadPhoto={handleUploadCustomPhoto}
        />
      )}

      {/* Interactive Wonder 2: Birthday Cake Wish & Candle Blowing */}
      {cardStage === 'open' && activeTarget === 'cake' && (
        <CakeOverlay
          candlesLit={candlesLit}
          onBlowCandles={handleBlowCandles}
          onRelightCandles={handleRelightCandles}
          onClose={handleReturnOverview}
        />
      )}

      {/* Interactive Wonder 3: Floating Birthday Parchment (EXACT Permanent Greeting Only) */}
      {cardStage === 'open' && activeTarget === 'parchment' && (
        <ParchmentOverlay onClose={handleCloseParchment} />
      )}

      {/* Grand Finale cinematic, followed by the celebration banner */}
      <FinaleCinematicOverlay
        active={finaleCinematic}
        fadeOpacity={finaleFade.opacity}
        fadeDurationMs={finaleFade.duration}
        caption={finaleCaption}
        greetingVisible={finaleGreeting}
        flashKey={finaleFlashKey}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onSkip={handleSkipFinaleCinematic}
      />
      {cardStage === 'open' && (
        <FinaleOverlay
          visible={finaleBannerVisible}
          onDismiss={() => setFinaleBannerVisible(false)}
          onLaunchMoreFireworks={handleLaunchMoreFireworks}
        />
      )}
    </main>
  );
}

export default App;
