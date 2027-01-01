import React, { useState, useEffect, useRef } from 'react';
import { Wind, Mic, MicOff, Sparkles, Flame, X } from 'lucide-react';

interface CakeOverlayProps {
  candlesLit: boolean;
  onBlowCandles: () => void;
  onRelightCandles: () => void;
  onClose: () => void;
}

export const CakeOverlay: React.FC<CakeOverlayProps> = ({
  candlesLit,
  onBlowCandles,
  onRelightCandles,
  onClose,
}) => {
  const [micState, setMicState] = useState<'idle' | 'listening' | 'denied' | 'unsupported'>('idle');
  const [breathLevel, setBreathLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopMicrophone = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setBreathLevel(0);
  };

  useEffect(() => {
    return () => stopMicrophone();
  }, []);

  useEffect(() => {
    if (!candlesLit) {
      stopMicrophone();
      setMicState('idle');
    }
  }, [candlesLit]);

  const startMicBlowDetection = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicState('unsupported');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setMicState('listening');

      let sustainedFrames = 0;
      const checkBreath = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 2; i < 48; i++) {
          sum += dataArray[i];
        }
        const avg = sum / 46;
        const normalized = Math.min(1, avg / 85);
        setBreathLevel(normalized);

        if (avg > 46) {
          sustainedFrames++;
          if (sustainedFrames >= 7) {
            stopMicrophone();
            onBlowCandles();
            return;
          }
        } else {
          sustainedFrames = Math.max(0, sustainedFrames - 1);
        }
        rafRef.current = window.requestAnimationFrame(checkBreath);
      };
      rafRef.current = window.requestAnimationFrame(checkBreath);
    } catch {
      setMicState('denied');
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-4 sm:bottom-5 z-30 flex flex-col items-center gap-1.5 px-3 pointer-events-none">
      {/* Discreet inline mic fallback whisper only if user attempted mic and it's unavailable */}
      {candlesLit && (micState === 'denied' || micState === 'unsupported') && (
        <div className="animate-bubble-enter royal-glass rounded-full px-4 py-1.5 text-center">
          <p className="text-sm text-[#fff6e6]">
            {micState === 'denied'
              ? 'No microphone access. Use the button below instead.'
              : 'No microphone found. Use the button below instead.'}
          </p>
        </div>
      )}

      {/* Compact Live Breath Meter Pill when Microphone is Active */}
      {candlesLit && micState === 'listening' && (
        <div className="animate-bubble-enter royal-glass rounded-full px-4 py-1.5 flex items-center gap-2.5">
          <span className="text-sm text-[#fff6e6]">Blow gently&hellip;</span>
          <div className="w-24 h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${Math.max(10, breathLevel * 100)}%`,
                background: 'linear-gradient(90deg, #f3a6bf, #f6d68b)',
              }}
            />
          </div>
        </div>
      )}

      {/* Slim Translucent Royal-Glass Control Pill — leaves 88%+ of screen open to the 3D cake */}
      <div className="animate-bubble-enter pointer-events-auto royal-glass rounded-3xl sm:rounded-full px-4 sm:px-5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 sm:gap-3 max-w-[95vw]">
        {candlesLit ? (
          <React.Fragment key="lit">
            <span className="basis-full sm:basis-auto text-center text-base sm:text-lg font-bold text-[#fff6e6] px-1 whitespace-nowrap">
              Make a wish and blow the candles!
            </span>

            <button
              type="button"
              onClick={onBlowCandles}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #fae6ae 0%, #e1b763 100%)',
                boxShadow: '0 4px 16px rgba(217, 179, 108, 0.45)',
              }}
            >
              <Wind className="w-3.5 h-3.5 text-[#6e4010]" />
              <span>Blow the Candles</span>
            </button>

            <button
              type="button"
              onClick={micState === 'listening' ? stopMicrophone : startMicBlowDetection}
              title="Blow using microphone (optional)"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-sm text-[#fff6e6] bg-white/10 hover:bg-white/20 border border-[#f5d58c]/35 transition-colors cursor-pointer whitespace-nowrap"
            >
              {micState === 'listening' ? (
                <>
                  <MicOff className="w-3.5 h-3.5 text-[#f3a6bf]" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5 text-[#f5d58c]" />
                  <span>Mic</span>
                </>
              )}
            </button>
          </React.Fragment>
        ) : (
          <React.Fragment key="blown-out">
            <span className="basis-full sm:basis-auto inline-flex items-center justify-center gap-1.5 text-base sm:text-lg font-bold text-[#fff6e6] px-1 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#f6d68b] shrink-0" />
              <span>Your wish has been made!</span>
            </span>

            <button
              type="button"
              onClick={onRelightCandles}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm text-[#fff6e6] bg-white/10 hover:bg-white/20 border border-[#f5d58c]/35 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5 text-[#f5c068]" />
              <span>Relight</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-5 py-2 rounded-full text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-transform duration-200 hover:scale-[1.04] whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #fae6ae 0%, #e1b763 100%)',
                boxShadow: '0 4px 14px rgba(217, 179, 108, 0.38)',
              }}
            >
              <span>Done</span>
            </button>
          </React.Fragment>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close cake controls"
          className="p-1.5 rounded-full text-[#f0d5df]/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
