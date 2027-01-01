import * as THREE from 'three';
import {
  CameraViewId,
  HotspotScreenCoords,
  InteractiveTarget,
  OpeningPhase,
  SceneCallbacks,
} from '../types';
import { createPalaceTextureSet, PalaceTextureSet } from './PaperTextures';
import {
  buildPalaceArchitecture,
  createOrigamiButterfly,
  PalaceRig,
} from './PalaceBuilders';
import { OpeningFairyDust } from './OpeningFairyDust';
import { buildMagicalForest, ForestRig } from './MagicalForest';

interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

interface FireworkRocket {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  targetY: number;
  color: THREE.Color;
  age: number;
  exploded: boolean;
  trailTimer: number;
}

interface FireworkSpark {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  age: number;
  maxAge: number;
  size: number;
}

interface ShootingStar {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  active: boolean;
  mesh: THREE.Mesh;
}

interface ButterflyActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  heightAmp: number;
  speed: number;
  phase: number;
  unlocked: boolean;
}

interface ConfettiPiece {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  active: boolean;
}

interface GrandFinaleRocket {
  sprite: THREE.Sprite;
  start: THREE.Vector3;
  target: THREE.Vector3;
  age: number;
  duration: number;
  active: boolean;
}

const FIREWORK_COLORS = [
  new THREE.Color('#f7a1bd'), // blush pink
  new THREE.Color('#f6d482'), // champagne gold
  new THREE.Color('#fff8eb'), // warm ivory
  new THREE.Color('#cdb0f2'), // pale lavender
  new THREE.Color('#f2bfd1'), // soft rose pearl
];

// Grand Finale cinematic timeline (seconds)
const FINALE_FADE_BACK = 2.1;
const FINALE_LAUNCH_TIMES = [2.35, 2.95, 3.55, 4.15, 4.85, 5.65];
const FINALE_TOUR_CUES = [
  { at: 7.0, caption: 'The East & West Palace Wings' },
  { at: 10.2, caption: 'The Enchanted Courtyard' },
  { at: 13.4, caption: "Princess Aliza's Tower" },
  { at: 16.6, caption: 'The Grand Palace & Royal Cake' },
  { at: 19.8, caption: 'One last wish...' },
];
const FINALE_GRAND_LAUNCH = 22.7;
const FINALE_CLIMAX = 24.95;
const FINALE_GREETING_END = 29.3;
const FINALE_END = 30.2;
const FINALE_AMBIENT_ROCKETS = [8.1, 11.3, 14.5, 17.4, 20.45];

// Opening timeline, in seconds. Fairy dust appears only inside this window.
const OPENING_SECONDS = 9.8;
const FOLD_DUST_FROM = 0.5;
const FOLD_DUST_UNTIL = 2.6;
const FOLD_DUST_PER_SECOND = 16;
const ARC_BEGINS = 6.4; // the last roofs are locking into place
const ARC_SECONDS = 2.5;

const WINDOW_UNLIT = new THREE.Color('#5a4468');
const WINDOW_LIT = new THREE.Color('#ffffff');

// Silky C2-style smoothstep helpers
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export class PopUpPalaceScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fog: THREE.FogExp2;
  private textures: PalaceTextureSet;
  private palace: PalaceRig;

  // Foldable physical cardstock base
  private cardGroup: THREE.Group;
  private leftCardWing: THREE.Group;
  private rightCardWing: THREE.Group;
  private spineGlowMesh: THREE.Mesh;
  private spineGlowLight: THREE.PointLight;

  // Sky & Lighting
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private ambientLight: THREE.HemisphereLight;
  private starField: THREE.Points;
  private starMat: THREE.PointsMaterial;

  // Fairy dust (opening only)
  private fairyDust: OpeningFairyDust;
  // Magical forest growing around the card
  private forest: ForestRig;
  private arcStarted = false;
  private foldDustDue = 0;

  private butterflies: ButterflyActor[] = [];
  private shootingStars: ShootingStar[] = [];
  private shootingStarCooldown = 2.2;

  // Fireworks pooled buffers
  private rockets: FireworkRocket[] = [];
  private sparks: FireworkSpark[] = [];
  private maxFireworkSparks = 5000;
  private fireworkGeo: THREE.BufferGeometry;
  private fireworkPosArr: Float32Array;
  private fireworkColArr: Float32Array;
  private fireworkPoints: THREE.Points;
  private streakGeo: THREE.BufferGeometry;
  private streakPosArr: Float32Array;
  private streakColArr: Float32Array;
  private rocketQueue: Array<{ delay: number; grand: boolean }> = [];

  // Confetti (Grand Finale)
  private confettiMesh: THREE.InstancedMesh;
  private confettiPieces: ConfettiPiece[] = [];
  private confettiDummy = new THREE.Object3D();

  // Stage & Choreography Timers
  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private isOpening = false;
  private isOpen = false;
  private openingTime = 0;
  private currentPhase: OpeningPhase = 0;
  private finaleActive = false;
  private finaleTimer = 0;
  private finaleCinematicActive = false;
  private finaleCinematicTime = 0;
  private finaleLaunchIndex = 0;
  private finaleTourCueIndex = 0;
  private finaleAmbientIndex = 0;
  private finaleClimaxDone = false;
  private grandRocket: GrandFinaleRocket | null = null;
  private grandGlow: THREE.Sprite;
  private grandFlashLight: THREE.PointLight;

  // Interactive States
  private activeTarget: InteractiveTarget | null = null;
  private hoveredTarget: InteractiveTarget | null = null;
  private parchmentOpen = false;
  private parchmentLerp = 0;
  private parchmentArrival = 0;
  private candlesLit = true;
  private gardenEnchantmentLevel = 0;
  private fountainSurge = 0;
  private portraitGlowBoost = 0;
  private portraitGesture: 'none' | 'wave' | 'curtsy' = 'none';
  private portraitGestureTime = 0;
  private ambientFireworkTimer = 4.5;

  // Smooth Camera Panning & Damped Orbit Controller
  private camCurrentPos = new THREE.Vector3(0, 6.2, 13.8);
  private camCurrentTarget = new THREE.Vector3(0, 0.8, 0);
  private camGoalPos = new THREE.Vector3(0, 6.2, 13.8);
  private camGoalTarget = new THREE.Vector3(0, 0.8, 0);
  private camCurrentFov = 42;
  private camGoalFov = 42;

  // User gentle orbit offset around current goal
  private orbitYawOffset = 0;
  private orbitPitchOffset = 0;
  private orbitZoomOffset = 0;
  private orbitVelYaw = 0;
  private orbitVelPitch = 0;
  private isDragging = false;
  private dragMoved = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private pointerNdc = new THREE.Vector2(0, 0);
  private smoothPointerParallax = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private lastCameraMovedState = false;

  // Hotspot throttle
  private hotspotTimer = 0;
  private disposed = false;

  // Bound event listeners for clean disposal
  private boundResize: () => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundWheel: (e: WheelEvent) => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // WebGL Renderer with capped pixel ratio for silky 60fps performance
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Scene & Enchanted Twilight Fog (blends tabletop seamlessly into rose-violet dusk horizon)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#201133');
    this.fog = new THREE.FogExp2('#3a1e4d', 0.0175);
    this.scene.fog = this.fog;

    // Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    this.updateResponsiveFraming(width, height);

    // Textures
    this.textures = createPalaceTextureSet();

    // Build Twilight Sky Dome & Enchanted Tabletop Backdrop
    this.buildSkyDome();
    const { starField, starMat } = this.buildStarField();
    this.starField = starField;
    this.starMat = starMat;

    // Dramatic Fairytale Lighting
    this.ambientLight = new THREE.HemisphereLight(0xf6e2f8, 0x3b2248, 0.88);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 1.85);
    this.keyLight.position.set(11, 18, 12);
    this.keyLight.castShadow = true;
    const isMobile = width < 768;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.radius = isMobile ? 2 : 3;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    this.keyLight.shadow.camera.left = -14;
    this.keyLight.shadow.camera.right = 14;
    this.keyLight.shadow.camera.top = 14;
    this.keyLight.shadow.camera.bottom = -14;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xf7a9c8, 1.15);
    this.rimLight.position.set(-14, 10, -10);
    this.scene.add(this.rimLight);

    const lavenderFill = new THREE.DirectionalLight(0xcab2f5, 0.65);
    lavenderFill.position.set(8, 6, -12);
    this.scene.add(lavenderFill);

    // Enchanted Royal Velvet Tabletop beneath the card
    const tableGeo = new THREE.CircleGeometry(46, 48);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x261436,
      roughness: 0.88,
      metalness: 0.08,
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.18;
    table.receiveShadow = true;
    this.scene.add(table);

    // Physical Unfolding Ivory Greeting Card Base
    this.cardGroup = new THREE.Group();
    this.scene.add(this.cardGroup);

    const { leftWing, rightWing, spineGlowMesh, spineGlowLight } = this.buildFoldableCardBase();
    this.leftCardWing = leftWing;
    this.rightCardWing = rightWing;
    this.spineGlowMesh = spineGlowMesh;
    this.spineGlowLight = spineGlowLight;

    // Build the Complete 3D Pop-Up Palace Architecture
    this.palace = buildPalaceArchitecture(this.textures);
    this.scene.add(this.palace.root);

    // Her photograph becomes the princess's head
    this.updatePortraitImage('./assets/images/princess-photo.jpg');

    // Fairy dust, hidden until the card opens
    this.fairyDust = new OpeningFairyDust(this.textures.glowSprite, this.textures.sparkleSprite);
    this.scene.add(this.fairyDust.group);

    // The magical forest, still folded until the card opens
    this.forest = buildMagicalForest(this.textures);
    this.scene.add(this.forest.root);
    this.forest.root.visible = false;

    this.buildButterflies();
    this.buildShootingStars();

    // Fireworks GPU buffer
    this.fireworkPosArr = new Float32Array(this.maxFireworkSparks * 3);
    this.fireworkColArr = new Float32Array(this.maxFireworkSparks * 3);
    this.fireworkGeo = new THREE.BufferGeometry();
    this.fireworkGeo.setAttribute('position', new THREE.BufferAttribute(this.fireworkPosArr, 3));
    this.fireworkGeo.setAttribute('color', new THREE.BufferAttribute(this.fireworkColArr, 3));
    const fwMat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.textures.softDot,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.fireworkPoints = new THREE.Points(this.fireworkGeo, fwMat);
    this.fireworkPoints.frustumCulled = false;
    this.scene.add(this.fireworkPoints);

    // Each spark also draws a short streak behind it, so bursts read as fireworks rather than dust
    this.streakPosArr = new Float32Array(this.maxFireworkSparks * 6);
    this.streakColArr = new Float32Array(this.maxFireworkSparks * 6);
    this.streakGeo = new THREE.BufferGeometry();
    this.streakGeo.setAttribute('position', new THREE.BufferAttribute(this.streakPosArr, 3));
    this.streakGeo.setAttribute('color', new THREE.BufferAttribute(this.streakColArr, 3));
    const streaks = new THREE.LineSegments(
      this.streakGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    streaks.frustumCulled = false;
    this.scene.add(streaks);

    // Grand Finale Confetti InstancedMesh
    this.confettiMesh = this.buildConfetti();

    // Light and glow for the biggest firework of all
    this.grandGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.glowSprite,
        color: 0xffdf9e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.grandGlow.visible = false;
    this.scene.add(this.grandGlow);

    this.grandFlashLight = new THREE.PointLight(0xffe2ae, 0, 130, 1.3);
    this.scene.add(this.grandFlashLight);

    // Set initial closed-card folded state (hidden palace until opening begins)
    this.applyOpeningProgress(0);
    this.palace.root.visible = false;

    // Bind events
    this.boundResize = this.handleResize.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundWheel = this.handleWheel.bind(this);

    window.addEventListener('resize', this.boundResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    dom.addEventListener('wheel', this.boundWheel, { passive: true });

    // Start single smooth RAF loop
    this.clock.start();
    this.animate();
  }

  private buildSkyDome(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#130922');
    g.addColorStop(0.32, '#24143b');
    g.addColorStop(0.58, '#412354');
    g.addColorStop(0.76, '#6e3b61');
    g.addColorStop(0.89, '#a6657d');
    g.addColorStop(1.0, '#331b42');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(72, 32, 24),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(sky);
  }

  private buildStarField(): { starField: THREE.Points; starMat: THREE.PointsMaterial } {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const elevation = THREE.MathUtils.degToRad(12 + Math.random() * 58);
      const r = 62;
      pos[i * 3] = Math.cos(elevation) * Math.cos(theta) * r;
      pos[i * 3 + 1] = Math.sin(elevation) * r;
      pos[i * 3 + 2] = Math.cos(elevation) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff3dc,
      size: 0.72,
      map: this.textures.softDot,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const starField = new THREE.Points(geo, starMat);
    this.scene.add(starField);
    return { starField, starMat };
  }

  private buildFoldableCardBase() {
    const cardW = 8.4;
    const cardD = 11.4;
    const cardT = 0.14;

    const cardTopMat = new THREE.MeshStandardMaterial({
      map: this.textures.cardFloor,
      bumpMap: this.textures.paperBump,
      bumpScale: 0.015,
      roughness: 0.84,
      metalness: 0.03,
    });
    const cardEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xf4e7d5,
      roughness: 0.88,
    });
    const cardUnderMat = new THREE.MeshStandardMaterial({
      map: this.textures.blushPaper,
      roughness: 0.82,
    });

    const makeHalf = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      const geo = new THREE.BoxGeometry(cardW, cardT, cardD);
      // Adjust UVs on top face so left half uses u=[0..0.5] and right half uses u=[0.5..1]
      const uv = geo.attributes.uv;
      const norm = geo.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        if (norm.getY(i) > 0.5) {
          const u = uv.getX(i);
          uv.setX(i, side < 0 ? u * 0.5 : 0.5 + u * 0.5);
        }
      }
      const mats = [
        cardEdgeMat,
        cardEdgeMat,
        cardTopMat,
        cardUnderMat,
        cardEdgeMat,
        cardEdgeMat,
      ];
      const mesh = new THREE.Mesh(geo, mats);
      mesh.position.set(side * (cardW * 0.5), -cardT * 0.5, 0.55);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      pivot.add(mesh);

      // Delicate champagne-gold foil edge trim along the card perimeter
      const goldBorder = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, cardT + 0.015, cardD + 0.04),
        new THREE.MeshStandardMaterial({
          map: this.textures.goldFoil,
          roughness: 0.35,
          metalness: 0.65,
        })
      );
      goldBorder.position.set(side * (cardW - 0.04), -cardT * 0.5, 0.55);
      pivot.add(goldBorder);

      this.cardGroup.add(pivot);
      return pivot;
    };

    const leftWing = makeHalf(-1);
    const rightWing = makeHalf(1);

    // Golden awakening glow emerging along the card's central fold spine!
    const spineGlowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, cardD * 0.88),
      new THREE.MeshBasicMaterial({
        map: this.textures.glowSprite,
        color: 0xffd782,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    spineGlowMesh.rotation.x = -Math.PI / 2;
    spineGlowMesh.position.set(0, 0.04, 0.2);
    this.scene.add(spineGlowMesh);

    const spineGlowLight = new THREE.PointLight(0xffd680, 0, 12, 1.5);
    spineGlowLight.position.set(0, 0.9, 0.2);
    this.scene.add(spineGlowLight);

    return { leftWing, rightWing, spineGlowMesh, spineGlowLight };
  }

  private buildButterflies(): void {
    const wingMats = [
      new THREE.MeshStandardMaterial({ color: 0xf7b2c9, emissive: 0x6b2844, emissiveIntensity: 0.25, side: THREE.DoubleSide, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0xfff5e4, emissive: 0x695335, emissiveIntensity: 0.22, side: THREE.DoubleSide, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0xd6bef5, emissive: 0x453166, emissiveIntensity: 0.25, side: THREE.DoubleSide, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0xf7d88b, emissive: 0x694e1c, emissiveIntensity: 0.28, side: THREE.DoubleSide, roughness: 0.5 }),
    ];
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.4, metalness: 0.5 });

    for (let i = 0; i < 16; i++) {
      const b = createOrigamiButterfly(wingMats[i % wingMats.length], bodyMat, 0.85 + (i % 3) * 0.22);
      b.group.visible = false;
      this.scene.add(b.group);
      this.butterflies.push({
        group: b.group,
        leftWing: b.leftWing,
        rightWing: b.rightWing,
        center: new THREE.Vector3(
          (i % 2 === 0 ? -1 : 1) * (0.8 + (i % 4) * 1.15),
          1.2 + (i % 5) * 0.85,
          1.2 + (i % 3) * 1.15
        ),
        radiusX: 1.4 + (i % 4) * 0.85,
        radiusZ: 1.0 + (i % 3) * 0.7,
        heightAmp: 0.55 + (i % 3) * 0.35,
        speed: 0.42 + (i % 5) * 0.09,
        phase: i * 1.17,
        unlocked: i < 5, // First 5 awaken in Phase 3, more awaken when garden is clicked or Finale triggers!
      });
    }
  }

  private buildShootingStars(): void {
    const geo = new THREE.CylinderGeometry(0.01, 0.075, 4.2, 6);
    geo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfff4d6,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shootingStars.push({
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 1.2,
        active: false,
        mesh,
      });
    }
  }

  private buildConfetti(): THREE.InstancedMesh {
    const count = 170;
    const geo = new THREE.PlaneGeometry(0.18, 0.11);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.52,
      side: THREE.DoubleSide,
    });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.visible = false;
    const colors = [
      new THREE.Color('#f7d683'),
      new THREE.Color('#f5a5bf'),
      new THREE.Color('#fff9ed'),
      new THREE.Color('#cfb3f2'),
      new THREE.Color('#e090ad'),
    ];
    for (let i = 0; i < count; i++) {
      inst.setColorAt(i, colors[i % colors.length]);
      this.confettiPieces.push({
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 20,
          8 + Math.random() * 14,
          (Math.random() - 0.5) * 12 + 1
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.7,
          -(1.1 + Math.random() * 1.1),
          (Math.random() - 0.5) * 0.6
        ),
        rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 3.5,
          (Math.random() - 0.5) * 3.5,
          (Math.random() - 0.5) * 3.5
        ),
        active: false,
      });
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.scene.add(inst);
    return inst;
  }

  private getDefaultOverviewPose(): CameraPose {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(h, 1);

    // Automatically widen framing gracefully on narrow/portrait mobile screens
    if (aspect < 0.75) {
      return {
        position: new THREE.Vector3(0, 13.2, 34.5),
        target: new THREE.Vector3(0, 4.4, -0.3),
        fov: 50,
      };
    }
    if (aspect < 1.15) {
      return {
        position: new THREE.Vector3(0, 10.0, 27.5),
        target: new THREE.Vector3(0, 4.9, -0.3),
        fov: 46,
      };
    }
    return {
      position: new THREE.Vector3(0, 8.8, 24.2),
      target: new THREE.Vector3(0, 4.75, -0.3),
      fov: 43,
    };
  }

  private getPoseForView(view: CameraViewId): CameraPose {
    const aspect = (this.container.clientWidth || 1280) / Math.max(this.container.clientHeight || 720, 1);
    const narrowBoost = aspect < 0.85 ? 1.32 : aspect < 1.15 ? 1.12 : 1.0;

    switch (view) {
      case 'princess':
        // Frame her from slippers to tiara, leaving sky above for the chat bubble
        return {
          position: new THREE.Vector3(0.32, 6.72, 4.7 * narrowBoost),
          target: new THREE.Vector3(0, 6.22, -1.9),
          fov: 38,
        };
      case 'garden':
        // Lift fountain, flowers, lanterns & butterflies cleanly above the minimal bottom pill
        return {
          position: new THREE.Vector3(0.45, 3.95, 10.9 * narrowBoost),
          target: new THREE.Vector3(0, 0.9, 2.4),
          fov: 40,
        };
      case 'cake':
        // Aim lower than the 3-tier cake so all 3 tiers, candles, and rising smoke occupy the unobstructed upper-center spotlight!
        return {
          position: new THREE.Vector3(5.35, 3.72, 8.25 * narrowBoost),
          target: new THREE.Vector3(4.85, 1.28, 3.15),
          fov: 38,
        };
      case 'parchment':
        return {
          position: new THREE.Vector3(-5.1, 3.85, 8.1 * narrowBoost),
          target: new THREE.Vector3(-5.65, 3.3, 2.9),
          fov: 38,
        };
      case 'fireworks':
        return {
          position: new THREE.Vector3(0, 6.1, 24.0 * narrowBoost),
          target: new THREE.Vector3(0, 5.1, -3.0),
          fov: 46,
        };
      case 'panorama':
        return {
          position: new THREE.Vector3(13.8 * narrowBoost, 8.6, 18.8 * narrowBoost),
          target: new THREE.Vector3(0, 3.8, -0.3),
          fov: 43,
        };
      case 'finale':
        return {
          position: new THREE.Vector3(0, 9.2, 26.0 * narrowBoost),
          target: new THREE.Vector3(0, 5.2, -0.4),
          fov: 46,
        };
      case 'overview':
      default:
        return this.getDefaultOverviewPose();
    }
  }

  private updateResponsiveFraming(width: number, height: number): void {
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;
    const overview = this.getDefaultOverviewPose();
    this.fog.density = 0.43 / overview.position.distanceTo(overview.target);
    if (!this.isOpening && !this.isOpen) {
      this.camGoalPos.set(0, 6.2, aspect < 0.8 ? 17.5 : 13.8);
      this.camCurrentPos.copy(this.camGoalPos);
    } else if (!this.activeTarget) {
      const pose = this.getDefaultOverviewPose();
      this.camGoalPos.copy(pose.position);
      this.camGoalTarget.copy(pose.target);
      this.camGoalFov = pose.fov;
    }
    this.camera.updateProjectionMatrix();
  }

  // =========================================================================
  // PUBLIC API FOR REACT ORCHESTRATION
  // =========================================================================

  public startOpeningSequence(): void {
    if (this.isOpening || this.isOpen) return;
    this.isOpening = true;
    this.openingTime = 0;
    this.currentPhase = 1;
    this.callbacks.onPhaseChange(1);
    this.palace.root.visible = true;
  }

  public focusTarget(target: InteractiveTarget | null): void {
    this.activeTarget = target;
    // Reset gentle user orbit offsets so camera glides cleanly into the curated framing
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0;
    this.orbitZoomOffset = 0;
    this.orbitVelYaw = 0;
    this.orbitVelPitch = 0;

    if (target === null) {
      const overview = this.getDefaultOverviewPose();
      this.camGoalPos.copy(overview.position);
      this.camGoalTarget.copy(overview.target);
      this.camGoalFov = overview.fov;
      this.setParchmentOpen(false);
      return;
    }

    const pose = this.getPoseForView(target);
    this.camGoalPos.copy(pose.position);
    this.camGoalTarget.copy(pose.target);
    this.camGoalFov = pose.fov;

    if (target === 'princess') {
      this.triggerPrincessGesture('wave');
    } else if (target === 'garden') {
      this.triggerGardenBloom();
    } else if (target === 'parchment') {
      this.setParchmentOpen(true);
    } else if (target === 'cake') {
      // Preserve current lit/blown candle state so blowing & returning never resets it unexpectedly
      if (this.candlesLit) {
        this.palace.cakeLight.intensity = 1.65;
      }
    } else if (target === 'fireworks') {
      this.launchFireworksShow(9, false);
    }
  }

  public setCameraView(view: CameraViewId): void {
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0;
    this.orbitZoomOffset = 0;
    const pose = this.getPoseForView(view);
    this.camGoalPos.copy(pose.position);
    this.camGoalTarget.copy(pose.target);
    this.camGoalFov = pose.fov;
  }

  public returnToDefaultView(): void {
    this.activeTarget = null;
    this.setParchmentOpen(false);
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0;
    this.orbitZoomOffset = 0;
    const pose = this.getDefaultOverviewPose();
    this.camGoalPos.copy(pose.position);
    this.camGoalTarget.copy(pose.target);
    this.camGoalFov = pose.fov;
    this.callbacks.onCameraMovedChange(false);
    this.lastCameraMovedState = false;
  }

  public sweepCamera(): void {
    // A camera flourish with two fireworks. The palace stays open.
    this.returnToDefaultView();
    this.orbitYawOffset = -0.34;
    this.orbitPitchOffset = 0.08;
    this.palace.flowers.forEach((f) => {
      f.targetBloom = Math.max(f.targetBloom, 0.88);
    });
    this.spawnFireworkBurst(new THREE.Vector3(-3.8, 10.5, -6.5), FIREWORK_COLORS[0]);
    this.spawnFireworkBurst(new THREE.Vector3(3.8, 11.2, -6.8), FIREWORK_COLORS[1]);
  }

  public updatePortraitImage(url: string): void {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        this.palace.updatePrincessPhoto(tex);
      },
      undefined,
      () => {
        // Fallback soft blush crest if custom URL fails
      }
    );
  }

  public triggerPrincessGesture(gesture: 'wave' | 'curtsy'): void {
    this.portraitGesture = gesture;
    this.portraitGestureTime = 0;
    this.portraitGlowBoost = 1.0;
  }

  public triggerGardenBloom(): void {
    this.gardenEnchantmentLevel = Math.min(this.gardenEnchantmentLevel + 1, 4);
    this.fountainSurge = 1.0;

    // Gradually bloom courtyard flowers in organic waves
    const targetLevel = Math.min(0.45 + this.gardenEnchantmentLevel * 0.2, 1.0);
    this.palace.flowers.forEach((flower, idx) => {
      flower.targetBloom = Math.max(flower.targetBloom, targetLevel + (idx % 3) * 0.04);
    });

    // Awaken more origami butterflies smoothly
    const butterflyUnlockTarget = Math.min(5 + this.gardenEnchantmentLevel * 3, this.butterflies.length);
    for (let i = 0; i < butterflyUnlockTarget; i++) {
      this.butterflies[i].unlocked = true;
    }
  }

  public igniteCandles(): void {
    this.candlesLit = true;
    this.palace.candles.forEach((c) => {
      c.flame.visible = true;
      c.glow.visible = true;
    });
    this.palace.cakeLight.intensity = 1.65;
  }

  public blowOutCandles(): void {
    if (!this.candlesLit) return;
    this.candlesLit = false;
    this.palace.candles.forEach((c, cIdx) => {
      c.flame.visible = false;
      c.glow.visible = false;
      // Emit graceful staggered curling smoke ribbons lingering right above each candle wick
      for (let k = 0; k < 8; k++) {
        const p = this.palace.smokeParticles.find((sp) => !sp.active);
        if (p) {
          p.active = true;
          p.age = -k * 0.28 - cIdx * 0.03;
          p.maxAge = 3.6 + Math.random() * 0.7;
          p.sprite.position.copy(c.wickWorldLocalPos);
          p.vx = (Math.random() - 0.5) * 0.08;
          p.vy = 0.22 + Math.random() * 0.09;
          p.vz = (Math.random() - 0.5) * 0.06;
          p.sprite.scale.set(0.2, 0.2, 1);
        }
      }
    });
    this.palace.cakeLight.intensity = 0.28;
  }

  public areCandlesLit(): boolean {
    return this.candlesLit;
  }

  public setParchmentOpen(open: boolean): void {
    this.parchmentOpen = open;
  }

  public launchFireworksShow(count = 9, grand = false): void {
    // Immediate celebratory burst + staggered ascending rockets across the wide twilight sky
    this.spawnFireworkBurst(
      new THREE.Vector3(-4.6, 10.6, -8.5),
      FIREWORK_COLORS[0]
    );
    this.spawnFireworkBurst(
      new THREE.Vector3(4.8, 11.4, -8.8),
      FIREWORK_COLORS[1]
    );

    for (let i = 0; i < count; i++) {
      this.rocketQueue.push({ delay: i * (grand ? 0.18 : 0.24) + Math.random() * 0.12, grand });
    }
    this.spawnShootingStar();
  }

  private launchRocket(grand: boolean): void {
    this.rockets.push({
      pos: new THREE.Vector3((Math.random() - 0.5) * (grand ? 19 : 15), 1.8, -7.5 - Math.random() * 5.5),
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 16.5 + Math.random() * 3.0, 0),
      targetY: 8.4 + Math.random() * 4.8,
      color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
      age: 0,
      exploded: false,
      trailTimer: 0,
    });
  }

  public triggerGrandFinale(): void {
    if (this.finaleCinematicActive) return;

    this.finaleActive = true;
    this.finaleCinematicActive = true;
    this.finaleCinematicTime = 0;
    this.finaleLaunchIndex = 0;
    this.finaleTourCueIndex = 0;
    this.finaleAmbientIndex = 0;
    this.finaleClimaxDone = false;
    this.finaleTimer = 0;
    this.activeTarget = null;
    this.setParchmentOpen(false);
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0;
    this.orbitZoomOffset = 0;

    // Clear the air so the cinema begins with darkness, then the first launches
    this.sparks = [];
    this.rockets = [];
    this.rocketQueue = [];
    this.confettiMesh.visible = false;
    this.confettiPieces.forEach((c) => {
      c.active = false;
    });
    this.removeGrandRocket();
    this.grandGlow.visible = false;
    this.grandFlashLight.intensity = 0;

    // The palace is already blooming; its windows stay lit through the whole show
    this.palace.windowsMaterial.emissiveIntensity = 1.35;
    this.palace.lanternOrbs.forEach((o) => {
      (o.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.1;
    });
    this.palace.lanternGlows.forEach((g) => {
      (g.material as THREE.SpriteMaterial).opacity = 0.95;
    });
    this.palace.flowers.forEach((f) => {
      f.targetBloom = 1.0;
    });
    this.butterflies.forEach((b) => {
      b.unlocked = true;
    });

    this.callbacks.onFinaleGreeting(false);
    this.callbacks.onFinaleCaption('');
    this.callbacks.onFinaleFade(1, 1500);
  }

  public skipGrandFinale(): void {
    if (!this.finaleCinematicActive) return;
    this.finishGrandFinaleCinematic();
  }

  private finishGrandFinaleCinematic(): void {
    if (!this.finaleCinematicActive) return;
    this.finaleCinematicActive = false;
    this.removeGrandRocket();
    this.callbacks.onFinaleGreeting(false);
    this.callbacks.onFinaleCaption('');
    this.callbacks.onFinaleFade(0, 800);
    this.callbacks.onFinaleComplete();
    this.returnToDefaultView();
  }

  /** Cinematic camera moves, keyed to the timeline. */
  private getFinaleCameraPose(t: number): CameraPose | null {
    type Shot = {
      start: number;
      end: number;
      from: [number, number, number];
      to: [number, number, number];
      lookFrom: [number, number, number];
      lookTo: [number, number, number];
      fovFrom: number;
      fovTo: number;
    };
    const shots: Shot[] = [
      // Low, sweeping view while the fireworks lift off
      { start: 2.0, end: 7.0, from: [-10, 2.5, 11], to: [8.5, 3.1, 9.5], lookFrom: [-2, 4, -2], lookTo: [1, 5.3, -2.4], fovFrom: 46, fovTo: 42 },
      // East & West wings and their connecting bridges
      { start: 7.0, end: 10.2, from: [11, 5.4, 10.5], to: [7.8, 4.6, 7.2], lookFrom: [4.4, 2.5, -1.8], lookTo: [3.6, 3.3, -1.3], fovFrom: 42, fovTo: 40 },
      // Garden, fountain, flower beds
      { start: 10.2, end: 13.4, from: [7.5, 4.2, 12.5], to: [-6.8, 4.0, 11.8], lookFrom: [0, 1.3, 2.2], lookTo: [0, 1.35, 2.2], fovFrom: 42, fovTo: 42 },
      // Princess Aliza on her tower balcony
      { start: 13.4, end: 16.6, from: [4.5, 5.0, 7.5], to: [0.2, 7.2, 5.4], lookFrom: [0, 6.4, -2.55], lookTo: [0, 6.7, -2.55], fovFrom: 39, fovTo: 37 },
      // Central palace, then down to the royal cake
      { start: 16.6, end: 19.8, from: [9, 5.5, 10.5], to: [5.8, 4.5, 8], lookFrom: [1.2, 2.7, -1.4], lookTo: [3.4, 1.9, 1.2], fovFrom: 41, fovTo: 40 },
      // Pull back for the final sky
      { start: 19.8, end: 22.6, from: [8.8, 7.5, 17.5], to: [0, 9.0, 24], lookFrom: [0, 3.8, -0.3], lookTo: [0, 5.4, -0.8], fovFrom: 44, fovTo: 43 },
      // Hold wide for the biggest firework
      { start: 22.6, end: FINALE_END, from: [0, 9.0, 24], to: [0, 9.2, 23.6], lookFrom: [0, 5.4, -0.8], lookTo: [0, 5.55, -0.8], fovFrom: 43, fovTo: 43 },
    ];

    const shot = shots.find((s) => t >= s.start && t < s.end);
    if (!shot) return null;
    const u = smootherstep(0, 1, (t - shot.start) / (shot.end - shot.start));
    const position = new THREE.Vector3(...shot.from).lerp(new THREE.Vector3(...shot.to), u);
    const target = new THREE.Vector3(...shot.lookFrom).lerp(new THREE.Vector3(...shot.lookTo), u);
    return { position, target, fov: THREE.MathUtils.lerp(shot.fovFrom, shot.fovTo, u) };
  }

  private updateGrandFinale(dt: number): void {
    if (!this.finaleCinematicActive) return;

    const previous = this.finaleCinematicTime;
    const t = previous + dt;
    this.finaleCinematicTime = t;
    const crossed = (mark: number) => previous < mark && t >= mark;

    if (crossed(FINALE_FADE_BACK)) {
      this.callbacks.onFinaleFade(0, 1400);
      this.callbacks.onFinaleCaption('The royal fireworks take flight');
      this.callbacks.onFinaleRocket();
    }

    while (
      this.finaleLaunchIndex < FINALE_LAUNCH_TIMES.length &&
      t >= FINALE_LAUNCH_TIMES[this.finaleLaunchIndex]
    ) {
      this.launchRocket(this.finaleLaunchIndex % 3 === 0);
      this.callbacks.onFinaleRocket();
      this.finaleLaunchIndex++;
    }

    while (
      this.finaleTourCueIndex < FINALE_TOUR_CUES.length &&
      t >= FINALE_TOUR_CUES[this.finaleTourCueIndex].at
    ) {
      this.callbacks.onFinaleCaption(FINALE_TOUR_CUES[this.finaleTourCueIndex].caption);
      this.finaleTourCueIndex++;
    }

    // Occasional distant bursts during the castle tour
    while (
      this.finaleAmbientIndex < FINALE_AMBIENT_ROCKETS.length &&
      t >= FINALE_AMBIENT_ROCKETS[this.finaleAmbientIndex]
    ) {
      this.launchRocket(this.finaleAmbientIndex % 2 === 0);
      this.callbacks.onFinaleRocket();
      this.finaleAmbientIndex++;
    }

    if (crossed(FINALE_GRAND_LAUNCH)) {
      this.launchGrandRocket();
      this.callbacks.onFinaleCaption('One wish, written across the stars');
    }

    if (crossed(FINALE_CLIMAX)) {
      this.explodeGrandFinale();
      this.callbacks.onFinaleCaption('');
    }

    if (crossed(FINALE_GREETING_END)) {
      this.callbacks.onFinaleGreeting(false);
    }

    if (t >= FINALE_END) {
      this.finishGrandFinaleCinematic();
      return;
    }

    const pose = this.getFinaleCameraPose(t);
    if (pose) {
      this.camGoalPos.copy(pose.position);
      this.camGoalTarget.copy(pose.target);
      this.camGoalFov = pose.fov;
    }
  }

  private launchGrandRocket(): void {
    this.removeGrandRocket();
    const material = new THREE.SpriteMaterial({
      map: this.textures.glowSprite,
      color: 0xfff1b8,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1.25, 1.25, 1);
    this.scene.add(sprite);
    const start = new THREE.Vector3(0, 2.1, -4.5);
    sprite.position.copy(start);
    this.grandRocket = {
      sprite,
      start,
      target: new THREE.Vector3(0, 10.8, -9),
      age: 0,
      duration: FINALE_CLIMAX - FINALE_GRAND_LAUNCH,
      active: true,
    };
  }

  private removeGrandRocket(): void {
    if (!this.grandRocket) return;
    this.scene.remove(this.grandRocket.sprite);
    this.grandRocket.sprite.material.dispose();
    this.grandRocket = null;
  }

  private updateGrandRocket(dt: number): void {
    const rocket = this.grandRocket;
    if (!rocket || !rocket.active) return;
    rocket.age += dt;
    const t = clamp01(rocket.age / rocket.duration);
    const eased = 1 - Math.pow(1 - t, 2.4);
    rocket.sprite.position.lerpVectors(rocket.start, rocket.target, eased);
    rocket.sprite.position.x += Math.sin(t * Math.PI) * 0.8;

    // A bright gold trail behind the rising shell
    if (this.sparks.length < this.maxFireworkSparks - 4) {
      this.sparks.push({
        pos: rocket.sprite.position.clone(),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, -0.4, (Math.random() - 0.5) * 0.35),
        color: FIREWORK_COLORS[1],
        age: 0,
        maxAge: 0.55 + Math.random() * 0.3,
        size: 0.36,
      });
    }

    if (t >= 1) {
      this.explodeGrandFinale();
    }
  }

  private explodeGrandFinale(): void {
    if (this.finaleClimaxDone) return;
    this.finaleClimaxDone = true;
    const center = new THREE.Vector3(0, 10.8, -9);
    this.removeGrandRocket();
    this.spawnGrandFinaleShells(center);

    this.grandGlow.position.copy(center);
    this.grandGlow.scale.set(22, 22, 1);
    this.grandGlow.visible = true;
    (this.grandGlow.material as THREE.SpriteMaterial).opacity = 1;
    this.grandFlashLight.position.copy(center);
    this.grandFlashLight.intensity = 170;

    // Confetti drifts down while the giant firework blooms
    this.confettiMesh.visible = true;
    this.confettiPieces.forEach((c) => {
      c.active = true;
      c.pos.set(
        (Math.random() - 0.5) * 20,
        10 + Math.random() * 12,
        (Math.random() - 0.5) * 11 + 1.5
      );
    });

    this.callbacks.onFinaleFlash();
    this.callbacks.onFinaleGreeting(true);
    this.callbacks.onFinaleClimax();
  }

  /** The biggest firework: gold outer shell, blush heart and an ivory ring. */
  private spawnGrandFinaleShells(center: THREE.Vector3): void {
    const push = (pos: THREE.Vector3, vel: THREE.Vector3, color: THREE.Color, maxAge: number) => {
      if (this.sparks.length >= this.maxFireworkSparks) return;
      this.sparks.push({ pos: pos.clone(), vel, color, age: 0, maxAge, size: 0.5 });
    };

    const randomDirection = () => {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      return new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
    };

    // Champagne-gold outer willow shell (360 sparks)
    for (let i = 0; i < 360; i++) {
      const dir = randomDirection();
      const speed = 8.2 + Math.random() * 1.2;
      push(center, dir.multiplyScalar(speed), FIREWORK_COLORS[1], 2.8 + Math.random() * 0.9);
    }

    // Blush inner peony (220 sparks)
    for (let i = 0; i < 220; i++) {
      const dir = randomDirection();
      const speed = 5.2 + Math.random() * 0.8;
      push(center, dir.multiplyScalar(speed), FIREWORK_COLORS[0], 2.4 + Math.random() * 0.7);
    }

    // Ivory ring around the outside (150 sparks)
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a) * 0.98, Math.sin(a) * 0.72, (Math.random() - 0.5) * 0.18).normalize();
      push(center, dir.multiplyScalar(6.8 + Math.random() * 0.5), FIREWORK_COLORS[2], 2.7 + Math.random() * 0.5);
    }

    // A heart drawn in blush light at the very centre
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(a), 3);
      const hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      const offset = new THREE.Vector3(hx * 0.34, hy * 0.34, (Math.random() - 0.5) * 0.4);
      push(
        center,
        offset.multiplyScalar(0.86).add(new THREE.Vector3(0, 0.8, 0)),
        FIREWORK_COLORS[4],
        2.2 + Math.random() * 0.6
      );
    }

    // Lavender crown at the top (80 sparks)
    for (let i = 0; i < 80; i++) {
      const dir = randomDirection();
      dir.y = Math.abs(dir.y) * 0.7 + 0.4;
      push(center, dir.multiplyScalar(4.4 + Math.random() * 0.8), FIREWORK_COLORS[3], 2.1 + Math.random() * 0.6);
    }
  }

  // =========================================================================
  // PARTICLE SPAWNERS
  // =========================================================================

  private spawnFireworkBurst(center: THREE.Vector3, baseColor: THREE.Color): void {
    const count = 90;
    const secondary = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= this.maxFireworkSparks) break;
      // A round outer shell with a smaller, slower core in a second colour
      const inner = i % 4 === 0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (inner ? 2.6 : 5.6) + Math.random() * 0.7;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 0.7,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      this.sparks.push({
        pos: center.clone(),
        vel,
        color: inner ? secondary : baseColor,
        age: 0,
        maxAge: 1.0 + Math.random() * 0.55,
        size: 0.42,
      });
    }
  }

  private spawnShootingStar(): void {
    const s = this.shootingStars.find((st) => !st.active);
    if (!s) return;
    const fromLeft = Math.random() > 0.5;
    s.active = true;
    s.age = 0;
    s.maxAge = 1.15 + Math.random() * 0.45;
    s.pos.set(fromLeft ? -18 - Math.random() * 8 : 18 + Math.random() * 8, 15 + Math.random() * 6, -24 - Math.random() * 8);
    s.vel.set(fromLeft ? 17 + Math.random() * 6 : -(17 + Math.random() * 6), -5.5 - Math.random() * 2.5, 2.5);
    s.mesh.visible = true;
  }

  // =========================================================================
  // 4-PHASE UNFOLDING CHOREOGRAPHY
  // =========================================================================

  private applyOpeningProgress(p: number): void {
    // 1. Physical Card Unfolding (Phase 1: 0.0 -> 0.26)
    const cardUnfold = smootherstep(0.0, 0.26, p);
    const wingAngle = (1 - cardUnfold) * (Math.PI * 0.44);
    this.leftCardWing.rotation.z = -wingAngle;
    this.rightCardWing.rotation.z = wingAngle;

    // Golden glow from between paper layers during awakening
    const spineGlow = Math.sin(clamp01(p / 0.45) * Math.PI);
    (this.spineGlowMesh.material as THREE.MeshBasicMaterial).opacity = spineGlow * 0.85;
    this.spineGlowLight.intensity = spineGlow * 3.4;

    // 2. Staggered Pop-Up Paper Architecture Construction (Phase 2: 0.16 -> 0.76)
    const buildP = clamp01((p - 0.14) / 0.62);
    this.palace.units.forEach((unit) => {
      const localT = smootherstep(unit.startProgress, unit.endProgress, buildP);
      if (unit.foldAxis === 'scaleY') {
        const s = Math.max(0.001, localT);
        unit.pivot.scale.set(1, s, 1);
        unit.pivot.visible = localT > 0.005;
      } else {
        const angle = unit.startAngle + (unit.endAngle - unit.startAngle) * localT;
        if (unit.foldAxis === 'x') unit.pivot.rotation.x = angle;
        if (unit.foldAxis === 'y') unit.pivot.rotation.y = angle;
        if (unit.foldAxis === 'z') unit.pivot.rotation.z = angle;
        unit.pivot.visible = localT > 0.004;
      }
    });

    // 3. The windows light up as the star passes over the palace
    const starT = smoothstep(ARC_BEGINS / OPENING_SECONDS, (ARC_BEGINS + ARC_SECONDS) / OPENING_SECONDS, p);
    this.palace.windowsMaterial.emissiveIntensity = 0.02 + starT * 0.66;
    this.palace.windowsMaterial.color.copy(WINDOW_UNLIT).lerp(WINDOW_LIT, starT);

    // The scroll joins once the card lies flat, so the unfolding pages never cut through it
    this.parchmentArrival = smootherstep(0.5, 0.64, p);

    // 4. Celebration: butterflies and flowers
    const magicT = smoothstep(0.48, 0.94, p);

    // First wave of butterflies appear smoothly
    this.butterflies.forEach((b, idx) => {
      if (idx < 5 && magicT > 0.25) {
        b.group.visible = true;
      }
    });

    // Flowers begin gently opening
    this.palace.flowers.forEach((f) => {
      f.targetBloom = Math.max(f.targetBloom, 0.24 + magicT * 0.26);
    });

    // 5. The magical forest grows out of the tabletop around the card.
    //    The star's flight lights the windows; the forest keeps rising a little after it.
    const forestP = clamp01((p - 0.34) / 0.62);
    this.updateForestGrowth(forestP);
  }

  /** Grows the forest. p is 0 (folded seedlings) to 1 (full trees). */
  private updateForestGrowth(p: number): void {
    const forest = this.forest;
    forest.root.visible = p > 0.01;
    forest.trees.forEach((tree, idx) => {
      // Trees rise in a stagger so the ring of woodland grows wave by wave
      const local = smootherstep(0, 1, clamp01((p - idx * 0.022) / (1 - idx * 0.022)));
      tree.growth = local;
      const s = Math.max(0.0001, local);
      tree.group.scale.set(s, s, s);
      tree.group.visible = local > 0.01;
      tree.group.rotation.x = (1 - local) * 0.9; // tips up out of the tabletop as it grows
    });

    // Fireflies wake as the trees reach their crowns
    const flyT = smoothstep(0.55, 1, p);
    forest.glowMaterial.opacity = flyT * (0.55 + Math.sin(this.elapsed * 2.4) * 0.16);
    forest.fireflies.forEach((fly, idx) => {
      fly.visible = flyT > 0.02;
      if (!fly.visible) return;
      fly.position.y += Math.sin(this.elapsed * 0.9 + idx * 1.7) * 0.0016;
      fly.position.x += Math.cos(this.elapsed * 0.7 + idx * 2.1) * 0.0014;
    });
  }

  // =========================================================================
  // MAIN 60FPS ANIMATION LOOP
  // =========================================================================

  /** Adds the specks from the fold and flies the star over the palace. Called only while opening. */
  private updateOpeningDust(dt: number): void {
    if (this.openingTime > FOLD_DUST_FROM && this.openingTime < FOLD_DUST_UNTIL) {
      this.foldDustDue += dt * FOLD_DUST_PER_SECOND;
      const count = Math.floor(this.foldDustDue);
      this.foldDustDue -= count;
      this.fairyDust.driftFromFold(count);
    }

    const flight = clamp01((this.openingTime - ARC_BEGINS) / ARC_SECONDS);
    if (flight === 0) return;
    if (!this.arcStarted) {
      this.arcStarted = true;
      // Keep both ends of the arc on screen, including on narrow phones
      const view = this.getDefaultOverviewPose();
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(view.fov / 2)) * view.position.distanceTo(view.target);
      this.fairyDust.beginArc(Math.min(9.4, halfHeight * this.camera.aspect * 0.84), 11.7);
      this.callbacks.onFairyDustArc();
    }
    this.fairyDust.flyArcTo(flight * 0.5 + smoothstep(0, 1, flight) * 0.5);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.animate);
    this.advance(this.clock.getDelta());
    this.renderer.render(this.scene, this.camera);
  };

  private advance(rawDelta: number): void {
    const dt = Math.min(rawDelta, 0.16);
    const timelineDt = Math.min(rawDelta, 0.85);
    this.elapsed += dt;

    // 1. Update Opening Sequence Choreography & Silky Camera Panning
    if (this.isOpening && !this.isOpen) {
      this.openingTime += timelineDt;
      const p = clamp01(this.openingTime / OPENING_SECONDS);

      // Phase milestones
      let nextPhase: OpeningPhase = 1;
      if (this.openingTime >= ARC_BEGINS + ARC_SECONDS) nextPhase = 4;
      else if (this.openingTime >= 4.2) nextPhase = 3;
      else if (this.openingTime >= 1.8) nextPhase = 2;

      if (nextPhase !== this.currentPhase) {
        this.currentPhase = nextPhase;
        this.callbacks.onPhaseChange(nextPhase);

        // A short first wave that clears before the star flies, then the big one as it lands
        if (nextPhase === 3) {
          this.launchFireworksShow(5, false);
        } else if (nextPhase === 4) {
          this.launchFireworksShow(9, true);
        }
      }

      this.applyOpeningProgress(p);
      this.updateOpeningDust(timelineDt);

      // Silky Cinematic Sweeping Crane Camera Pan during Opening!
      const overview = this.getDefaultOverviewPose();
      const panAngle = Math.sin(p * Math.PI * 1.15 - 0.55) * 0.42 * (1 - smoothstep(0.82, 1.0, p));
      const radius = THREE.MathUtils.lerp(13.8, overview.position.z, smootherstep(0.0, 0.78, p));
      const height = THREE.MathUtils.lerp(6.2, overview.position.y, smootherstep(0.05, 0.85, p))
        + Math.sin(p * Math.PI) * 1.6;

      this.camGoalPos.set(Math.sin(panAngle) * radius, height, Math.cos(panAngle) * radius);
      this.camGoalTarget.set(
        0,
        THREE.MathUtils.lerp(0.8, overview.target.y, smootherstep(0.1, 0.8, p)),
        THREE.MathUtils.lerp(0, overview.target.z, smootherstep(0.1, 0.8, p))
      );
      this.camGoalFov = THREE.MathUtils.lerp(42, overview.fov, smoothstep(0.1, 0.9, p));

      if (p >= 1) {
        this.isOpening = false;
        this.isOpen = true;
        this.applyOpeningProgress(1);
        this.camGoalPos.copy(overview.position);
        this.camGoalTarget.copy(overview.target);
        this.camGoalFov = overview.fov;
        this.callbacks.onOpeningComplete();
      }
    }

    // Grand Finale cinematic: fades, rocket cues, and camera shots
    this.updateGrandFinale(dt);

    // 2. Silky Spring-Damped Camera Panning + Gentle Interactive Parallax & Orbit
    this.updateCamera(dt);

    // 3. Palace life: windows, lanterns, fountain, pennants, cake, the princess, parchment
    this.updatePalaceAnimations(dt);

    // 4. Butterflies, shooting stars, fireworks, confetti
    this.updateParticles(dt);

    // 5. Fairy dust from the opening, until the last speck has faded
    this.fairyDust.update(timelineDt, this.renderer.domElement.height);
    if (this.fairyDust.starBrightness > 0) {
      this.spineGlowLight.position.copy(this.fairyDust.starPosition);
      this.spineGlowLight.intensity = this.fairyDust.starBrightness * 14;
    } else if (this.isOpen) {
      this.spineGlowLight.intensity = 0;
    }

    // 6. Sync Projected 2D Interactive Hotspot Coordinates (throttled ~20fps for React efficiency)
    if (this.isOpen) {
      this.hotspotTimer += dt;
      if (this.hotspotTimer >= 0.05) {
        this.hotspotTimer = 0;
        this.projectHotspots();
      }
    }
  }

  private updateCamera(dt: number): void {
    // Critically-damped smooth interpolation (buttery cinematic panning!)
    const smoothRate = this.isOpening ? 2.8 : 4.2;
    const alpha = 1 - Math.exp(-smoothRate * dt);

    // Apply gentle drag-orbit velocity inertia & gentle bounds
    if (!this.isDragging) {
      this.orbitYawOffset += this.orbitVelYaw * dt;
      this.orbitPitchOffset += this.orbitVelPitch * dt;
      const decay = Math.exp(-5.5 * dt);
      this.orbitVelYaw *= decay;
      this.orbitVelPitch *= decay;
    }
    this.orbitYawOffset = THREE.MathUtils.clamp(this.orbitYawOffset, -0.78, 0.78);
    this.orbitPitchOffset = THREE.MathUtils.clamp(this.orbitPitchOffset, -0.26, 0.34);
    this.orbitZoomOffset = THREE.MathUtils.clamp(this.orbitZoomOffset, -4.8, 5.8);

    // Subtle cinematic breathing drift + gentle pointer parallax
    const parallaxAlpha = 1 - Math.exp(-2.2 * dt);
    this.smoothPointerParallax.lerp(this.pointerNdc, parallaxAlpha);

    const driftX = Math.sin(this.elapsed * 0.28) * 0.32 + this.smoothPointerParallax.x * 0.65;
    const driftY = Math.cos(this.elapsed * 0.22) * 0.16 + this.smoothPointerParallax.y * 0.32;

    // Rotate goal position around goal target by gentle orbit offsets
    const rel = this.camGoalPos.clone().sub(this.camGoalTarget);
    const baseRadius = rel.length();
    const spherical = new THREE.Spherical().setFromVector3(rel);
    spherical.theta += this.orbitYawOffset;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + this.orbitPitchOffset, 0.36, Math.PI * 0.465);
    spherical.radius = Math.max(5.5, baseRadius + this.orbitZoomOffset);
    rel.setFromSpherical(spherical);

    const desiredPos = this.camGoalTarget.clone().add(rel);
    desiredPos.x += driftX;
    desiredPos.y = Math.max(1.2, desiredPos.y + driftY);

    this.camCurrentPos.lerp(desiredPos, alpha);
    this.camCurrentTarget.lerp(this.camGoalTarget, alpha);
    this.camCurrentFov = THREE.MathUtils.lerp(this.camCurrentFov, this.camGoalFov, alpha);

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentTarget);
    if (Math.abs(this.camera.fov - this.camCurrentFov) > 0.02) {
      this.camera.fov = this.camCurrentFov;
      this.camera.updateProjectionMatrix();
    }

    // Notify UI if user orbited away from default composition
    const moved =
      Math.abs(this.orbitYawOffset) > 0.06 ||
      Math.abs(this.orbitPitchOffset) > 0.05 ||
      Math.abs(this.orbitZoomOffset) > 0.45;
    if (moved !== this.lastCameraMovedState) {
      this.lastCameraMovedState = moved;
      this.callbacks.onCameraMovedChange(moved);
    }
  }

  private updatePalaceAnimations(dt: number): void {
    // Sky stars gentle twinkle & subtle environmental shimmer
    this.starMat.opacity = 0.75 + Math.sin(this.elapsed * 1.1) * 0.08;
    this.starField.rotation.y = this.elapsed * 0.008;

    // Palace windows subtle candlelit warmth breathing
    if (this.isOpen) {
      const baseEmissive = this.finaleActive ? 1.32 : 0.68;
      this.palace.windowsMaterial.emissiveIntensity = baseEmissive + Math.sin(this.elapsed * 2.1) * 0.07;
    }

    // Courtyard lanterns warm twinkle
    this.palace.lanternGlows.forEach((g, idx) => {
      const twinkle = 0.62 + Math.sin(this.elapsed * 3.1 + idx * 1.3) * 0.16;
      (g.material as THREE.SpriteMaterial).opacity = this.finaleActive ? twinkle + 0.25 : twinkle;
    });

    // Fluttering Royal Pennants atop towers
    this.palace.pennants.forEach((p, idx) => {
      const geo = p.geometry;
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const wave = Math.sin(this.elapsed * 4.2 + x * 5.0 + idx) * 0.045 * (x + 0.45);
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    });

    // Courtyard Flowers blooming & gentle breeze sway
    this.palace.flowers.forEach((f) => {
      f.bloomLevel = THREE.MathUtils.lerp(f.bloomLevel, f.targetBloom, 1 - Math.exp(-2.8 * dt));
      const openAngle = 0.24 + f.bloomLevel * 1.08;
      f.petals.forEach((petal, i) => {
        petal.rotation.x = i < 6 ? openAngle : openAngle * 0.78;
      });
      f.group.rotation.z = Math.sin(this.elapsed * 1.6 + f.phase) * 0.055;
    });

    // Fountain animated crystal water arcs
    this.fountainSurge = Math.max(0, this.fountainSurge - dt * 0.28);
    const surgeBoost = 1 + this.fountainSurge * 0.65 + (this.finaleActive ? 0.35 : 0);
    this.palace.fountainLight.intensity = 0.85 + this.fountainSurge * 1.35 + Math.sin(this.elapsed * 3.5) * 0.14;
    this.palace.waterDrops.forEach((d) => {
      const t = (this.elapsed * d.speed * (1 + this.fountainSurge * 0.4) + d.phase) % 1;
      const r = t * d.radius * (1.05 + this.fountainSurge * 0.35);
      const y = 1.48 + Math.sin(t * Math.PI) * (0.58 * surgeBoost) - t * t * 1.18;
      d.mesh.position.set(Math.cos(d.angle) * r, Math.max(0.28, y), Math.sin(d.angle) * r);
      const s = 0.75 + Math.sin(t * Math.PI) * 0.45;
      d.mesh.scale.setScalar(s);
    });

    // Birthday Cake Candles flickering & rising smoke after blowing out
    if (this.candlesLit) {
      this.palace.candles.forEach((c) => {
        const flick = 0.92 + Math.sin(this.elapsed * 11 + c.phase) * 0.1 + Math.cos(this.elapsed * 17 + c.phase) * 0.06;
        c.flame.scale.set(1, flick, 1);
        c.flame.rotation.z = Math.sin(this.elapsed * 6.5 + c.phase) * 0.09;
        (c.glow.material as THREE.SpriteMaterial).opacity = 0.68 + flick * 0.22;
      });
      this.palace.cakeLight.intensity = 1.45 + Math.sin(this.elapsed * 9.5) * 0.18;
    }

    this.palace.smokeParticles.forEach((sp) => {
      if (!sp.active) return;
      sp.age += dt;
      if (sp.age < 0) {
        (sp.sprite.material as THREE.SpriteMaterial).opacity = 0;
        return;
      }
      if (sp.age >= sp.maxAge) {
        sp.active = false;
        (sp.sprite.material as THREE.SpriteMaterial).opacity = 0;
        return;
      }
      const t = sp.age / sp.maxAge;
      sp.sprite.position.x += (sp.vx + Math.sin(this.elapsed * 2.4 + t * 5.2) * 0.16) * dt;
      sp.sprite.position.y += sp.vy * dt;
      sp.sprite.position.z += sp.vz * dt;
      const scale = 0.24 + t * 0.68;
      sp.sprite.scale.set(scale, scale, 1);
      (sp.sprite.material as THREE.SpriteMaterial).opacity = Math.pow(Math.sin(t * Math.PI), 0.45) * 0.85;
    });

    // The paper princess: gentle idle sway, a wave when greeted and a curtsy when she finishes
    this.portraitGlowBoost = Math.max(0, this.portraitGlowBoost - dt * 0.38);
    const princess = this.palace;
    let sway = Math.sin(this.elapsed * 1.15) * 0.028;
    let bob = Math.sin(this.elapsed * 1.9) * 0.022;
    let bow = 0;
    let dip = 0;
    let rightArm = 0.34;
    const leftArm = -0.34;

    if (this.portraitGesture !== 'none') {
      this.portraitGestureTime += dt;
      if (this.portraitGesture === 'wave') {
        const t = clamp01(this.portraitGestureTime / 2.1);
        const lift = Math.min(1, t * 3.2) * (1 - smoothstep(0.74, 1, t));
        rightArm = 0.34 + lift * (1.98 + Math.sin(this.portraitGestureTime * 12) * 0.26);
        sway += Math.sin(this.portraitGestureTime * 6) * 0.035 * (1 - t);
        if (t >= 1) this.portraitGesture = 'none';
      } else if (this.portraitGesture === 'curtsy') {
        const t = clamp01(this.portraitGestureTime / 1.9);
        bow = Math.sin(t * Math.PI);
        dip = bow;
        if (t >= 1) this.portraitGesture = 'none';
      }
    }

    princess.princessGroup.position.y = 4.62 + bob - dip * 0.17;
    princess.princessGroup.rotation.z = sway;
    princess.princessGroup.rotation.x = bow * 0.24;
    princess.princessGroup.scale.set(
      1 + dip * 0.045,
      1 - dip * 0.06 + this.portraitGlowBoost * 0.02,
      1 + dip * 0.045
    );
    princess.princessArmR.rotation.z = rightArm;
    princess.princessArmL.rotation.z = leftArm;
    princess.princessLight.intensity = 1.4 + this.portraitGlowBoost * 1.8 + Math.sin(this.elapsed * 2.6) * 0.12;
    (princess.princessGlow.material as THREE.SpriteMaterial).opacity =
      0.44 + this.portraitGlowBoost * 0.4 + Math.sin(this.elapsed * 2.2) * 0.06;

    // Floating Birthday Parchment: smooth hover beside palace -> graceful forward unfurl when clicked!
    const targetOpen = this.parchmentOpen ? 1 : 0;
    this.parchmentLerp = THREE.MathUtils.lerp(this.parchmentLerp, targetOpen, 1 - Math.exp(-4.2 * dt));

    const restPos = new THREE.Vector3(-6.45, 3.25 + Math.sin(this.elapsed * 1.7) * 0.18, 2.55);
    const openPos = new THREE.Vector3(-5.65, 3.35 + Math.sin(this.elapsed * 1.5) * 0.06, 4.15);
    this.palace.parchmentGroup.position.lerpVectors(restPos, openPos, this.parchmentLerp);
    this.palace.parchmentGroup.rotation.y = THREE.MathUtils.lerp(
      0.42 + Math.sin(this.elapsed * 1.1) * 0.08,
      0.16,
      this.parchmentLerp
    );
    const pScale = THREE.MathUtils.lerp(1.0, 1.28, this.parchmentLerp) * this.parchmentArrival;
    this.palace.parchmentGroup.scale.setScalar(Math.max(pScale, 0.001));
    this.palace.parchmentGroup.visible = this.parchmentArrival > 0;
    // Wax seal glow intensifies on hover/open
    const sealPulse = 0.55 + Math.sin(this.elapsed * 3.0) * 0.18 + this.parchmentLerp * 0.45;
    (this.palace.waxSealGlow.material as THREE.SpriteMaterial).opacity = Math.min(1, sealPulse);

    // Forest: gentle sway and drifting fireflies
    this.forest.trees.forEach((tree) => {
      if (!tree.group.visible) return;
      const breathe = 1 + Math.sin(this.elapsed * tree.swaySpeed + tree.swayPhase) * 0.012;
      tree.group.rotation.z = Math.sin(this.elapsed * tree.swaySpeed * 0.8 + tree.swayPhase) * 0.035;
      tree.group.scale.set(tree.growth * breathe, tree.growth, tree.growth * breathe);
    });
    if (this.forest.glowMaterial.opacity > 0) {
      this.forest.fireflies.forEach((fly, idx) => {
        fly.position.y += Math.sin(this.elapsed * 0.9 + idx * 1.7) * 0.0022;
        fly.position.x += Math.cos(this.elapsed * 0.7 + idx * 2.1) * 0.0018;
        fly.position.z += Math.sin(this.elapsed * 0.5 + idx) * 0.0014;
      });
    }

    // Fireworks urn sparkler twinkle
    const sparkS = 0.55 + Math.sin(this.elapsed * 3.2) * 0.08;
    this.palace.fireworksSparkSprite.scale.set(sparkS, sparkS, 1);

    // Fade the giant firework's flash and glow after the climax
    if (this.grandFlashLight.intensity > 0) {
      this.grandFlashLight.intensity = Math.max(0, this.grandFlashLight.intensity - dt * 95);
    }
    if (this.grandGlow.visible) {
      const gmat = this.grandGlow.material as THREE.SpriteMaterial;
      gmat.opacity = Math.max(0, gmat.opacity - dt * 0.42);
      this.grandGlow.scale.multiplyScalar(1 + dt * 0.2);
      if (gmat.opacity <= 0) this.grandGlow.visible = false;
    }
  }

  private updateParticles(dt: number): void {
    // 1. Origami butterflies
    this.butterflies.forEach((b) => {
      if (!b.unlocked) return;
      if (this.isOpen) {
        b.group.visible = true;
      }
      if (!b.group.visible) return;

      const t = this.elapsed * b.speed + b.phase;
      const x = b.center.x + Math.cos(t) * b.radiusX;
      const z = b.center.z + Math.sin(t * 1.3) * b.radiusZ;
      const y = b.center.y + Math.sin(t * 2.1) * b.heightAmp;
      const nx = b.center.x + Math.cos(t + 0.08) * b.radiusX;
      const nz = b.center.z + Math.sin((t + 0.08) * 1.3) * b.radiusZ;

      b.group.position.set(x, y, z);
      b.group.lookAt(nx, y, nz);

      const flap = Math.sin(this.elapsed * 13.5 + b.phase) * 0.88;
      b.leftWing.rotation.y = flap;
      b.rightWing.rotation.y = -flap;
    });

    // 2. Occasional Shooting Stars crossing the twilight sky
    if (this.isOpen && !this.finaleCinematicActive) {
      this.shootingStarCooldown -= dt;
      if (this.shootingStarCooldown <= 0) {
        this.spawnShootingStar();
        this.shootingStarCooldown = 3.8 + Math.random() * 5.2;
      }
    }
    this.shootingStars.forEach((s) => {
      if (!s.active) return;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.mesh.visible = false;
        return;
      }
      const t = s.age / s.maxAge;
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      const dir = s.vel.clone().normalize();
      s.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.92;
    });

    this.updateGrandRocket(dt);

    // 3. Settled occasional distant fireworks in Phase 4 / Grand Finale waves
    if (this.isOpen && !this.finaleCinematicActive) {
      this.ambientFireworkTimer -= dt;
      if (this.ambientFireworkTimer <= 0) {
        const x = (Math.random() - 0.5) * 18;
        const y = 9.5 + Math.random() * 4.5;
        const z = -12 - Math.random() * 5;
        this.spawnFireworkBurst(
          new THREE.Vector3(x, y, z),
          FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]
        );
        this.ambientFireworkTimer = this.finaleActive ? 4.2 + Math.random() * 4.2 : 5.8 + Math.random() * 5.4;
      }
    }

    // 4. Fireworks: queued launches, rising rockets, bursts
    for (let i = this.rocketQueue.length - 1; i >= 0; i--) {
      const next = this.rocketQueue[i];
      next.delay -= dt;
      if (next.delay <= 0) {
        this.launchRocket(next.grand);
        this.rocketQueue.splice(i, 1);
      }
    }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      r.pos.addScaledVector(r.vel, dt);
      r.vel.y -= 2.2 * dt;
      r.trailTimer += dt;
      if (r.trailTimer >= 0.035 && this.sparks.length < this.maxFireworkSparks) {
        r.trailTimer = 0;
        this.sparks.push({
          pos: r.pos.clone(),
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, -0.8, (Math.random() - 0.5) * 0.4),
          color: FIREWORK_COLORS[1],
          age: 0,
          maxAge: 0.45,
          size: 0.22,
        });
      }
      if (r.pos.y >= r.targetY || r.vel.y <= 0.5) {
        this.spawnFireworkBurst(r.pos, r.color);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vel.y -= 2.05 * dt; // soft fairytale willow droop
      sp.vel.multiplyScalar(1 - 0.9 * dt);
      sp.pos.addScaledVector(sp.vel, dt);
    }

    // Write active fireworks particles into pre-allocated GPU buffer
    const activeCount = Math.min(this.sparks.length, this.maxFireworkSparks);
    for (let i = 0; i < activeCount; i++) {
      const sp = this.sparks[i];
      const fade = Math.pow(1 - sp.age / sp.maxAge, 1.35);
      const twinkle = 0.78 + Math.sin(this.elapsed * 26 + i * 3.1) * 0.22;
      this.fireworkPosArr[i * 3] = sp.pos.x;
      this.fireworkPosArr[i * 3 + 1] = sp.pos.y;
      this.fireworkPosArr[i * 3 + 2] = sp.pos.z;

      this.fireworkColArr[i * 3] = sp.color.r * fade * twinkle;
      this.fireworkColArr[i * 3 + 1] = sp.color.g * fade * twinkle;
      this.fireworkColArr[i * 3 + 2] = sp.color.b * fade * twinkle;

      // Streak: bright at the spark, black (invisible) at the tail
      const s = i * 6;
      this.streakPosArr[s] = sp.pos.x;
      this.streakPosArr[s + 1] = sp.pos.y;
      this.streakPosArr[s + 2] = sp.pos.z;
      this.streakPosArr[s + 3] = sp.pos.x - sp.vel.x * 0.16;
      this.streakPosArr[s + 4] = sp.pos.y - sp.vel.y * 0.16;
      this.streakPosArr[s + 5] = sp.pos.z - sp.vel.z * 0.16;
      this.streakColArr[s] = sp.color.r * fade;
      this.streakColArr[s + 1] = sp.color.g * fade;
      this.streakColArr[s + 2] = sp.color.b * fade;
      this.streakColArr[s + 3] = 0;
      this.streakColArr[s + 4] = 0;
      this.streakColArr[s + 5] = 0;
    }
    this.streakGeo.setDrawRange(0, activeCount * 2);
    (this.streakGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.streakGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    this.fireworkGeo.setDrawRange(0, activeCount);
    (this.fireworkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.fireworkGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;

    // 5. Grand Finale Shimmering Confetti
    if (this.finaleActive) {
      this.finaleTimer += dt;
      this.confettiPieces.forEach((c, idx) => {
        c.pos.addScaledVector(c.vel, dt);
        c.pos.x += Math.sin(this.elapsed * 2.1 + idx) * 0.35 * dt;
        c.rot.x += c.rotVel.x * dt;
        c.rot.y += c.rotVel.y * dt;
        c.rot.z += c.rotVel.z * dt;

        if (c.pos.y < 0.08) {
          c.pos.set(
            (Math.random() - 0.5) * 18,
            11 + Math.random() * 6,
            (Math.random() - 0.5) * 10 + 1.2
          );
        }
        this.confettiDummy.position.copy(c.pos);
        this.confettiDummy.rotation.copy(c.rot);
        this.confettiDummy.updateMatrix();
        this.confettiMesh.setMatrixAt(idx, this.confettiDummy.matrix);
      });
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private projectHotspots(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const defs: Array<{ id: InteractiveTarget; label: string }> = [
      { id: 'princess', label: 'Princess' },
      { id: 'garden', label: 'Enchanted Garden' },
      { id: 'cake', label: 'Birthday Cake' },
      { id: 'parchment', label: 'Royal Scroll' },
      { id: 'fireworks', label: 'Royal Fireworks' },
    ];

    const coords: HotspotScreenCoords[] = defs.map((d) => {
      const anchor = this.palace.hotspotAnchors[d.id];
      const world = new THREE.Vector3();
      anchor.getWorldPosition(world);
      const proj = world.project(this.camera);
      const visible = proj.z > -1 && proj.z < 1 && !this.parchmentOpen;
      return {
        id: d.id,
        label: d.label,
        x: (proj.x * 0.5 + 0.5) * w,
        y: (-proj.y * 0.5 + 0.5) * h,
        visible,
      };
    });
    this.callbacks.onHotspotsUpdate(coords);
  }

  // =========================================================================
  // POINTER / ORBIT / RAYCAST INTERACTIONS
  // =========================================================================

  private handlePointerDown(e: PointerEvent): void {
    if (!this.isOpen || this.finaleCinematicActive) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  private handlePointerMove(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    }

    if (!this.isOpen || this.finaleCinematicActive) return;

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) {
        this.dragMoved = true;
      }
      this.orbitYawOffset -= dx * 0.0042;
      this.orbitPitchOffset -= dy * 0.003;
      this.orbitVelYaw = -dx * 0.04;
      this.orbitVelPitch = -dy * 0.025;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      return;
    }

    // Hover raycast for crisp pointer cursor & gentle highlight
    const hit = this.raycastTarget(e.clientX, e.clientY);
    if (hit !== this.hoveredTarget) {
      this.hoveredTarget = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.callbacks.onHoverTarget(hit);
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (!this.dragMoved && this.isOpen) {
      const hit = this.raycastTarget(e.clientX, e.clientY);
      if (hit) {
        this.callbacks.onSelectTarget(hit);
      }
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (!this.isOpen || this.finaleCinematicActive) return;
    this.orbitZoomOffset += e.deltaY * 0.0055;
  }

  private raycastTarget(clientX: number, clientY: number): InteractiveTarget | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.palace.interactiveMeshes, true);
    for (const h of hits) {
      const id = h.object.userData.interactiveId as InteractiveTarget | undefined;
      if (id) return id;
    }
    return null;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.updateResponsiveFraming(width, height);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.boundResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    dom.removeEventListener('wheel', this.boundWheel);

    this.removeGrandRocket();
    this.forest.trees.forEach((t) => t.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    }));
    this.forest.glowMaterial.dispose();
    this.fairyDust.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
