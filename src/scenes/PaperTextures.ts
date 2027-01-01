import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface PalaceTextureSet {
  ivoryPaper: THREE.CanvasTexture;
  blushPaper: THREE.CanvasTexture;
  lavenderPaper: THREE.CanvasTexture;
  creamPaper: THREE.CanvasTexture;
  sagePaper: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  cardFloor: THREE.CanvasTexture;
  blushRoof: THREE.CanvasTexture;
  lavenderRoof: THREE.CanvasTexture;
  palaceFacade: THREE.CanvasTexture;
  windowLit: THREE.CanvasTexture;
  parchment: THREE.CanvasTexture;
  sparkleSprite: THREE.CanvasTexture;
  softDot: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  smokeSprite: THREE.CanvasTexture;
  goldFoil: THREE.CanvasTexture;
  dispose: () => void;
}

function addCottonFiberNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  intensity = 10
): void {
  const rand = seededRandom(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const delta = (rand() - 0.5) * intensity * 2;
    d[i] = Math.min(255, Math.max(0, d[i] + delta));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + delta * 0.94));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + delta * 0.88));
  }
  ctx.putImageData(img, 0, 0);

  // Fine cotton threads
  ctx.save();
  ctx.strokeStyle = 'rgba(170, 145, 118, 0.085)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 240; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const a = rand() * Math.PI * 2;
    const len = 3 + rand() * 11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function makeSolidPaper(baseColor: string, seed: number, foldShade = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  addCottonFiberNoise(ctx, 512, 512, seed, 9);

  if (foldShade) {
    // Subtle scored paper fold crease line & deckled edge vignette
    const edgeGrad = ctx.createLinearGradient(0, 0, 512, 0);
    edgeGrad.addColorStop(0, 'rgba(110, 74, 88, 0.14)');
    edgeGrad.addColorStop(0.05, 'rgba(255, 255, 255, 0.05)');
    edgeGrad.addColorStop(0.95, 'rgba(255, 255, 255, 0.03)');
    edgeGrad.addColorStop(1, 'rgba(110, 74, 88, 0.16)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(182, 142, 92, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, 500, 500);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePaperBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  addCottonFiberNoise(ctx, 512, 512, 4242, 22);

  // Subtle embossed fold crease grooves
  ctx.strokeStyle = 'rgba(220,220,220,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGoldFoilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#f3d893');
  grad.addColorStop(0.3, '#d7ad5c');
  grad.addColorStop(0.55, '#faecc0');
  grad.addColorStop(0.8, '#c69742');
  grad.addColorStop(1, '#ebd087');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  addCottonFiberNoise(ctx, 512, 512, 9001, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCardFloorTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory cotton cardstock spread
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#fffbf4');
  bg.addColorStop(0.62, '#f9f0e4');
  bg.addColorStop(1, '#eedfcd');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  addCottonFiberNoise(ctx, w, h, 2026, 8);

  // Subtle blush damask dot pattern around perimeter
  ctx.fillStyle = 'rgba(226, 162, 182, 0.14)';
  for (let x = 44; x < w - 32; x += 36) {
    for (let y = 44; y < h - 32; y += 36) {
      if (x > 140 && x < w - 140 && y > 120 && y < h - 120) continue;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer champagne-gold embossed frame
  ctx.strokeStyle = '#d3a959';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  ctx.strokeStyle = 'rgba(211, 169, 89, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  // Blush-rose ornamental corner flourishes
  const corners = [
    [54, 54, 1, 1],
    [w - 54, 54, -1, 1],
    [54, h - 54, 1, -1],
    [w - 54, h - 54, -1, -1],
  ];
  corners.forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = '#d6ac5e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(38, 4, 52, 22, 68, 12);
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(4, 38, 22, 52, 12, 68);
    ctx.stroke();

    // Small blush flower motif
    ctx.fillStyle = 'rgba(232, 154, 176, 0.72)';
    for (let a = 0; a < 5; a++) {
      const ang = (a * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.ellipse(16 + Math.cos(ang) * 8, 16 + Math.sin(ang) * 8, 5.5, 3.2, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d9b36c';
    ctx.beginPath();
    ctx.arc(16, 16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Central vertical spine fold shadow & crease line (authentic greeting card fold!)
  const spineGrad = ctx.createLinearGradient(w * 0.5 - 24, 0, w * 0.5 + 24, 0);
  spineGrad.addColorStop(0, 'rgba(130, 96, 84, 0)');
  spineGrad.addColorStop(0.46, 'rgba(130, 96, 84, 0.14)');
  spineGrad.addColorStop(0.5, 'rgba(98, 68, 60, 0.24)');
  spineGrad.addColorStop(0.54, 'rgba(255, 252, 245, 0.25)');
  spineGrad.addColorStop(1, 'rgba(130, 96, 84, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(w * 0.5 - 24, 28, 48, h - 56);

  // Scored pop-up fold guide marks & gilded courtyard medallion
  ctx.save();
  ctx.strokeStyle = 'rgba(208, 168, 94, 0.45)';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.4;
  // Curved garden pathways painted gently onto the card base
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.67, 175, 118, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.45);
  ctx.lineTo(w * 0.5, h * 0.88);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ornate rose-gold courtyard compass rosette
  ctx.strokeStyle = 'rgba(217, 179, 108, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.67, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242, 182, 198, 0.18)';
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeRoofTexture(baseHex: string, scallopHex: string, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  addCottonFiberNoise(ctx, 512, 512, seed, 7);

  // Layered paper-cut scallop tiles with delicate champagne-gold edge lines
  const rows = 14;
  const cols = 10;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const cx = c * colW + offset;
      const cy = r * rowH;
      ctx.beginPath();
      ctx.arc(cx, cy + rowH * 0.45, colW * 0.54, 0, Math.PI);
      ctx.fillStyle = r % 2 === 0 ? scallopHex : baseHex;
      ctx.fill();
      ctx.strokeStyle = 'rgba(225, 188, 114, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makePalaceFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory architectural cardstock with subtle embossed panel moldings
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#fffcf7');
  g.addColorStop(0.55, '#f9efe3');
  g.addColorStop(1, '#efe0cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  addCottonFiberNoise(ctx, 512, 512, 777, 8);

  // Subtle blush vertical pilaster panels
  ctx.fillStyle = 'rgba(235, 178, 194, 0.14)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(28 + i * 124, 24, 88, 464);
  }

  // Embossed champagne-gold horizontal cornices & fold score lines
  ctx.strokeStyle = '#d8b064';
  ctx.lineWidth = 3;
  [18, 170, 336, 492].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(502, y);
    ctx.stroke();
  });

  // Subtle floral relief medallions
  ctx.strokeStyle = 'rgba(214, 166, 98, 0.36)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const cx = 72 + i * 124;
    ctx.beginPath();
    ctx.arc(cx, 96, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 254, 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeArchedWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 384);

  // Arched clipping path
  const drawArch = (pad: number) => {
    const r = 128 - pad;
    ctx.beginPath();
    ctx.arc(128, 134, r, Math.PI, 0, false);
    ctx.lineTo(128 + r, 366 - pad);
    ctx.lineTo(128 - r, 366 - pad);
    ctx.closePath();
  };

  // Outer ivory-gold cut paper arch frame
  drawArch(6);
  ctx.fillStyle = '#f8eedf';
  ctx.fill();
  ctx.strokeStyle = '#d7ae5e';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Warm illuminated candlelit stained glass interior
  drawArch(22);
  const glow = ctx.createRadialGradient(128, 210, 12, 128, 210, 170);
  glow.addColorStop(0, '#fffdf0');
  glow.addColorStop(0.38, '#ffe4a8');
  glow.addColorStop(0.76, '#f4b58f');
  glow.addColorStop(1, '#c97a8c');
  ctx.fillStyle = glow;
  ctx.fill();

  // Delicate champagne-gold tracery mullions
  ctx.save();
  drawArch(22);
  ctx.clip();
  ctx.strokeStyle = '#c99b49';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 20);
  ctx.lineTo(128, 368);
  ctx.moveTo(20, 150);
  ctx.lineTo(236, 150);
  ctx.moveTo(20, 260);
  ctx.lineTo(236, 260);
  ctx.stroke();

  // Rose window rosette at arch crown
  ctx.beginPath();
  ctx.arc(128, 102, 24, 0, Math.PI * 2);
  ctx.strokeStyle = '#d8ae5d';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeParchmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(256, 340, 40, 256, 340, 410);
  bg.addColorStop(0, '#fffaf0');
  bg.addColorStop(0.65, '#f4e4c5');
  bg.addColorStop(1, '#dcc296');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);
  addCottonFiberNoise(ctx, 512, 680, 5151, 12);

  // Gold ornate border
  ctx.strokeStyle = '#c89a49';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 632);
  ctx.strokeStyle = 'rgba(200, 154, 73, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36, 36, 440, 608);

  // Delicate top & bottom ornamental flourishes
  ctx.fillStyle = '#d5a858';
  ctx.beginPath();
  ctx.arc(256, 86, 7, 0, Math.PI * 2);
  ctx.arc(256, 594, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(186, 134, 62, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 86);
  ctx.lineTo(234, 86);
  ctx.moveTo(278, 86);
  ctx.lineTo(392, 86);
  ctx.moveTo(120, 594);
  ctx.lineTo(234, 594);
  ctx.moveTo(278, 594);
  ctx.lineTo(392, 594);
  ctx.stroke();

  // Blush pink ribbon emblem center
  ctx.fillStyle = 'rgba(232, 154, 176, 0.35)';
  ctx.fillRect(60, 140, 392, 400);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSparkleSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const cx = 64;
  const cy = 64;

  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 56);
  glow.addColorStop(0, 'rgba(255, 253, 240, 1)');
  glow.addColorStop(0.28, 'rgba(255, 232, 174, 0.72)');
  glow.addColorStop(0.65, 'rgba(246, 190, 212, 0.22)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);

  // Four-point fairytale star cross
  ctx.fillStyle = '#fffef7';
  ctx.beginPath();
  ctx.moveTo(cx, 8);
  ctx.quadraticCurveTo(cx + 4, cy - 4, 120, cy);
  ctx.quadraticCurveTo(cx + 4, cy + 4, cx, 120);
  ctx.quadraticCurveTo(cx - 4, cy + 4, 8, cy);
  ctx.quadraticCurveTo(cx - 4, cy - 4, cx, 8);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Plain white round dot, tinted by whatever uses it (stars, firework sparks). */
function makeSoftDot(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.22, 'rgba(255, 255, 255, 0.85)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 250, 236, 0.95)');
  g.addColorStop(0.32, 'rgba(255, 220, 150, 0.55)');
  g.addColorStop(0.7, 'rgba(244, 166, 194, 0.16)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSmokeSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
  g.addColorStop(0, 'rgba(222, 212, 238, 0.92)');
  g.addColorStop(0.38, 'rgba(184, 168, 210, 0.56)');
  g.addColorStop(0.72, 'rgba(154, 138, 186, 0.22)');
  g.addColorStop(1, 'rgba(154, 138, 186, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPalaceTextureSet(): PalaceTextureSet {
  const ivoryPaper = makeSolidPaper('#fbf4ea', 101);
  const blushPaper = makeSolidPaper('#f2b8c9', 102);
  const lavenderPaper = makeSolidPaper('#d6c2ee', 103);
  const creamPaper = makeSolidPaper('#f4e6cf', 104);
  const sagePaper = makeSolidPaper('#7fa78f', 105);
  const paperBump = makePaperBumpTexture();
  const cardFloor = makeCardFloorTexture();
  const blushRoof = makeRoofTexture('#e89db4', '#f5c7d6', 301);
  const lavenderRoof = makeRoofTexture('#bfa4df', '#d8c5f0', 302);
  const palaceFacade = makePalaceFacadeTexture();
  const windowLit = makeArchedWindowTexture();
  const parchment = makeParchmentTexture();
  const sparkleSprite = makeSparkleSprite();
  const softDot = makeSoftDot();
  const glowSprite = makeGlowSprite();
  const smokeSprite = makeSmokeSprite();
  const goldFoil = makeGoldFoilTexture();

  const all = [
    ivoryPaper,
    blushPaper,
    lavenderPaper,
    creamPaper,
    sagePaper,
    paperBump,
    cardFloor,
    blushRoof,
    lavenderRoof,
    palaceFacade,
    windowLit,
    parchment,
    sparkleSprite,
    softDot,
    glowSprite,
    smokeSprite,
    goldFoil,
  ];

  return {
    ivoryPaper,
    blushPaper,
    lavenderPaper,
    creamPaper,
    sagePaper,
    paperBump,
    cardFloor,
    blushRoof,
    lavenderRoof,
    palaceFacade,
    windowLit,
    parchment,
    sparkleSprite,
    softDot,
    glowSprite,
    smokeSprite,
    goldFoil,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
