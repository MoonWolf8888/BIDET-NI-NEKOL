import React, { useRef } from 'react';
import { ImagePlus, ChevronRight, X, Sparkles } from 'lucide-react';

export const PRINCESS_MESSAGES = [
  'Oh! Hello there! ♡',
  'Welcome to my little kingdom!',
  'Today is my special day!',
  "I'm so happy you came to celebrate with me!",
];

interface PrincessDialogOverlayProps {
  stepIndex: number;
  /** Where her head is on screen, so the chat bubble can sit just above her. */
  anchor: { x: number; y: number } | null;
  customPhotoUrl: string | null;
  onContinue: () => void;
  onClose: () => void;
  onUploadPhoto: (dataUrl: string) => void;
}

/**
 * The princess only talks through chat bubbles, one at a time.
 * Each bubble floats above her head in the 3D scene.
 */
export const PrincessDialogOverlay: React.FC<PrincessDialogOverlayProps> = ({
  stepIndex,
  anchor,
  customPhotoUrl,
  onContinue,
  onClose,
  onUploadPhoto,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const message = PRINCESS_MESSAGES[stepIndex] ?? PRINCESS_MESSAGES[0];
  const isLast = stepIndex >= PRINCESS_MESSAGES.length - 1;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Sit in the sky just above her tiara; stay inside the window on small screens
  const bubblePosition = anchor
    ? {
        left: `clamp(168px, ${anchor.x}px, calc(100vw - 168px))`,
        top: `clamp(150px, ${Math.round(anchor.y) - 14}px, calc(100vh - 20px))`,
        transform: 'translate(-50%, -100%)',
      }
    : { left: '50%', top: '46%', transform: 'translate(-50%, -100%)' };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      <div
        style={bubblePosition}
        className="pointer-events-auto absolute w-max max-w-[min(86vw,360px)] transition-[left,top] duration-100 ease-linear"
      >
        <div key={stepIndex} className="chat-bubble animate-bubble-enter relative">
        <div className="relative z-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="absolute -top-2.5 -right-2.5 p-1.5 rounded-full bg-[#fff8ef] border border-[#d9b36c] text-[#7e4d61] hover:text-[#3d2110] shadow-sm transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          {/* What she says */}
          <p className="text-lg sm:text-xl font-extrabold text-[#4a2438] leading-snug text-center px-1">
            {message}
          </p>

          <div className="mt-3 flex items-center justify-center gap-2.5">
            {/* Progress pearls */}
            <div className="flex items-center gap-1">
              {PRINCESS_MESSAGES.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === stepIndex
                      ? 'w-5 bg-[#c99742]'
                      : idx < stepIndex
                        ? 'w-2 bg-[#e39ab0]'
                        : 'w-2 bg-[#ddc4ce]'
                  }`}
                />
              ))}
            </div>

            {/* Optional: show her photo right away instead of replacing the file */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={
                customPhotoUrl
                  ? 'Choose a different photo for her'
                  : 'Use her photo right now (or replace assets/images/princess-photo.jpg)'
              }
              aria-label="Choose her photo"
              className="p-1.5 rounded-full text-[#7e4d61] bg-[#fbe8ee] hover:bg-[#f4d5e0] border border-[#e0b4c3] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={isLast ? onClose : onContinue}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[15px] sm:text-base font-extrabold text-[#3b1f0e] cursor-pointer transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #fae6ae 0%, #e1b763 100%)',
                boxShadow: '0 4px 14px rgba(217, 179, 108, 0.42)',
              }}
            >
              <span>{isLast ? 'Bye for now' : 'Continue'}</span>
              {!isLast ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Little tail pointing down at her */}
        <span className="chat-bubble-tail" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
