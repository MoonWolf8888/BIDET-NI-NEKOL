export type CardStage = 'closed' | 'opening' | 'open';

export type OpeningPhase = 0 | 1 | 2 | 3 | 4;

export type InteractiveTarget =
  | 'princess'
  | 'garden'
  | 'cake'
  | 'parchment'
  | 'fireworks';

export type CameraViewId =
  | 'overview'
  | 'panorama'
  | 'princess'
  | 'garden'
  | 'cake'
  | 'parchment'
  | 'fireworks'
  | 'finale';

export interface HotspotScreenCoords {
  id: InteractiveTarget;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SceneCallbacks {
  onPhaseChange: (phase: OpeningPhase) => void;
  onFairyDustArc: () => void;
  onOpeningComplete: () => void;
  onSelectTarget: (target: InteractiveTarget) => void;
  onHoverTarget: (target: InteractiveTarget | null) => void;
  onHotspotsUpdate: (coords: HotspotScreenCoords[]) => void;
  onCameraMovedChange: (isAwayFromDefault: boolean) => void;
  onFinaleFade: (opacity: number, durationMs: number) => void;
  onFinaleCaption: (caption: string) => void;
  onFinaleGreeting: (visible: boolean) => void;
  onFinaleFlash: () => void;
  onFinaleRocket: () => void;
  onFinaleClimax: () => void;
  onFinaleComplete: () => void;
}
