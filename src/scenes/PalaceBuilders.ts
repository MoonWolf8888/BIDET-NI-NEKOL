import * as THREE from 'three';
import { PalaceTextureSet } from './PaperTextures';
import { InteractiveTarget } from '../types';

export interface PopUpUnit {
  pivot: THREE.Group;
  startProgress: number;
  endProgress: number;
  foldAxis: 'x' | 'y' | 'z' | 'scaleY' | 'slideUp';
  startAngle: number;
  endAngle: number;
}

export interface FlowerRig {
  group: THREE.Group;
  petals: THREE.Mesh[];
  bloomLevel: number;
  targetBloom: number;
  phase: number;
  baseScale: number;
}

export interface CandleRig {
  flame: THREE.Mesh;
  glow: THREE.Sprite;
  wickWorldLocalPos: THREE.Vector3;
  phase: number;
}

export interface SmokeParticle {
  sprite: THREE.Sprite;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
  active: boolean;
}

export interface WaterDropRig {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  phase: number;
  speed: number;
}

export interface PalaceRig {
  root: THREE.Group;
  units: PopUpUnit[];
  interactiveMeshes: THREE.Object3D[];
  windowsMaterial: THREE.MeshStandardMaterial;
  lanternOrbs: THREE.Mesh[];
  lanternGlows: THREE.Sprite[];
  flowers: FlowerRig[];
  waterDrops: WaterDropRig[];
  fountainLight: THREE.PointLight;
  cakeGroup: THREE.Group;
  cakeLight: THREE.PointLight;
  candles: CandleRig[];
  smokeParticles: SmokeParticle[];
  princessGroup: THREE.Group;
  princessHead: THREE.Mesh;
  princessArmR: THREE.Group;
  princessArmL: THREE.Group;
  princessGlow: THREE.Sprite;
  princessLight: THREE.PointLight;
  princessMaterial: THREE.MeshBasicMaterial;
  pennants: THREE.Mesh[];
  parchmentGroup: THREE.Group;
  parchmentSheet: THREE.Mesh;
  parchmentTopRod: THREE.Mesh;
  parchmentBottomRod: THREE.Mesh;
  waxSeal: THREE.Mesh;
  waxSealGlow: THREE.Sprite;
  fireworksUrnGroup: THREE.Group;
  fireworksSparkSprite: THREE.Sprite;
  hotspotAnchors: Record<InteractiveTarget, THREE.Object3D>;
  spireTips: THREE.Vector3[];
  updatePrincessPhoto: (texture: THREE.Texture) => void;
}

function tagInteractive(obj: THREE.Object3D, id: InteractiveTarget): void {
  obj.traverse((child) => {
    child.userData.interactiveId = id;
  });
}

function createCardstockMat(
  map: THREE.Texture,
  bumpMap: THREE.Texture | null,
  color = 0xffffff,
  roughness = 0.85
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    ...(bumpMap ? { bumpMap, bumpScale: 0.016 } : {}),
    color,
    roughness,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
}

function createGoldMat(goldFoil: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: goldFoil,
    color: 0xf7df9d,
    roughness: 0.34,
    metalness: 0.68,
    side: THREE.DoubleSide,
  });
}

// Helper: create a thick cardstock architectural panel with crisp cut-paper feel
function makeCardstockPanel(
  w: number,
  h: number,
  thickness: number,
  mat: THREE.Material,
  goldEdgeMat?: THREE.Material
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, thickness);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (goldEdgeMat) {
    // Thin decorative gold cornice strip along top edge
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, thickness + 0.05), goldEdgeMat);
    trim.position.y = h * 0.5;
    mesh.add(trim);
  }
  return mesh;
}

// Helper: visible triangular V-fold cardstock gusset support tab anchoring architecture to card floor
function makeGussetSupport(
  height: number,
  depth: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(depth, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  geo.translate(0, 0, -0.025);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = Math.PI / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Helper: glowing arched cardstock window
function makeWindow(
  w: number,
  h: number,
  windowMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
  g.add(pane);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.09, 0.055, 0.08), goldMat);
  sill.position.set(0, -h * 0.5, 0.03);
  g.add(sill);
  return g;
}

// Helper: paper-cut lacework balcony railing
function makeBalcony(width: number, depth: number, ivoryMat: THREE.Material, goldMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, depth), ivoryMat);
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.05, 0.05), goldMat);
  railTop.position.set(0, 0.34, depth * 0.5 - 0.03);
  g.add(railTop);

  const posts = Math.max(4, Math.round(width * 4));
  for (let i = 0; i <= posts; i++) {
    const x = -width * 0.48 + (i / posts) * width * 0.96;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), i % 2 === 0 ? goldMat : ivoryMat);
    post.position.set(x, 0.17, depth * 0.5 - 0.03);
    g.add(post);
  }
  // Side rails
  [-1, 1].forEach((side) => {
    const sr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, depth), goldMat);
    sr.position.set(side * (width * 0.5 - 0.03), 0.34, 0);
    g.add(sr);
  });
  return g;
}

// Helper: layered paper origami butterfly
export function createOrigamiButterfly(
  wingMat: THREE.Material,
  bodyMat: THREE.Material,
  scale = 1
): { group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh } {
  const group = new THREE.Group();
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.18, 0.22, 0.38, 0.28, 0.34, 0.06);
  wingShape.bezierCurveTo(0.32, -0.04, 0.2, -0.06, 0.16, -0.08);
  wingShape.bezierCurveTo(0.24, -0.18, 0.14, -0.26, 0.04, -0.15);
  wingShape.lineTo(0, 0);

  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.22, 6), bodyMat);
  body.rotation.x = Math.PI / 2;

  group.add(leftWing, rightWing, body);
  group.scale.setScalar(scale);
  return { group, leftWing, rightWing };
}

// Helper: dimensional layered paper rose flower that blooms open!
function createLayeredFlower(
  petalMat: THREE.Material,
  innerMat: THREE.Material,
  stemMat: THREE.Material,
  goldMat: THREE.Material,
  baseScale: number,
  phase: number
): FlowerRig {
  const group = new THREE.Group();

  // Paper stem & leaf tabs
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.03), stemMat);
  stem.position.y = 0.17;
  group.add(stem);

  [-1, 1].forEach((side) => {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), stemMat);
    leaf.position.set(side * 0.09, 0.14, 0);
    leaf.rotation.z = -side * 0.95;
    leaf.scale.set(1, 1, 0.25);
    group.add(leaf);
  });

  const head = new THREE.Group();
  head.position.y = 0.36;
  group.add(head);

  const center = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 0), goldMat);
  head.add(center);

  const petals: THREE.Mesh[] = [];
  const petalGeo = new THREE.CircleGeometry(0.11, 7);
  petalGeo.translate(0, 0.09, 0);

  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.rotation.order = 'YXZ';
    p.rotation.y = (i / 6) * Math.PI * 2;
    p.rotation.x = 0.35; // closed -> opens toward 1.28
    head.add(p);
    petals.push(p);
  }
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.075, 6).translate(0, 0.06, 0), innerMat);
    p.rotation.order = 'YXZ';
    p.rotation.y = (i / 5) * Math.PI * 2 + 0.35;
    p.rotation.x = 0.28;
    p.position.y = 0.025;
    head.add(p);
    petals.push(p);
  }

  group.scale.setScalar(baseScale);
  return {
    group,
    petals,
    bloomLevel: 0.22,
    targetBloom: 0.22,
    phase,
    baseScale,
  };
}

export function buildPalaceArchitecture(textures: PalaceTextureSet): PalaceRig {
  const root = new THREE.Group();
  const units: PopUpUnit[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];
  const lanternOrbs: THREE.Mesh[] = [];
  const lanternGlows: THREE.Sprite[] = [];
  const flowers: FlowerRig[] = [];
  const waterDrops: WaterDropRig[] = [];
  const pennants: THREE.Mesh[] = [];
  const spireTips: THREE.Vector3[] = [];

  // Shared luxury paper materials
  const ivoryMat = createCardstockMat(textures.ivoryPaper, null, 0xffffff, 0.85);
  const facadeMat = createCardstockMat(textures.palaceFacade, textures.paperBump, 0xffffff, 0.84);
  const blushMat = createCardstockMat(textures.blushPaper, null, 0xffffff, 0.82);
  const lavenderMat = createCardstockMat(textures.lavenderPaper, null, 0xffffff, 0.82);
  const creamMat = createCardstockMat(textures.creamPaper, null, 0xffffff, 0.86);
  const sageMat = createCardstockMat(textures.sagePaper, null, 0xffffff, 0.88);
  const blushRoofMat = createCardstockMat(textures.blushRoof, null, 0xffffff, 0.78);
  const lavenderRoofMat = createCardstockMat(textures.lavenderRoof, null, 0xffffff, 0.78);
  const goldMat = createGoldMat(textures.goldFoil);

  const windowsMaterial = new THREE.MeshStandardMaterial({
    map: textures.windowLit,
    emissive: new THREE.Color(0xffc978),
    emissiveMap: textures.windowLit,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.1,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
  });

  const addPopUnit = (
    pivot: THREE.Group,
    startProgress: number,
    endProgress: number,
    foldAxis: PopUpUnit['foldAxis'] = 'x',
    startAngle = -Math.PI * 0.49,
    endAngle = 0
  ) => {
    units.push({ pivot, startProgress, endProgress, foldAxis, startAngle, endAngle });
  };

  // =========================================================================
  // 1. CENTRAL GRAND PALACE (Multi-level, balconies, arched portico, layered roofs)
  // =========================================================================
  const centralPivot = new THREE.Group();
  centralPivot.position.set(0, 0.02, -1.6);
  root.add(centralPivot);
  addPopUnit(centralPivot, 0.0, 0.36, 'x', -Math.PI * 0.49, 0);

  // Main central facade tier 1 & tier 2 (layered cardstock slabs)
  const centralMain = makeCardstockPanel(4.4, 3.4, 0.48, facadeMat, goldMat);
  centralMain.position.set(0, 1.7, 0);
  centralPivot.add(centralMain);

  // Blush recessed center pavilion
  const centralPavilion = makeCardstockPanel(2.15, 3.85, 0.62, blushMat, goldMat);
  centralPavilion.position.set(0, 1.92, 0.08);
  centralPivot.add(centralPavilion);

  // Side cardstock gusset supports anchoring the central palace physically to the card floor!
  [-1.85, 1.85].forEach((gx) => {
    const gusset = makeGussetSupport(2.1, 1.25, creamMat);
    gusset.position.set(gx, 0, -0.26);
    centralPivot.add(gusset);
  });

  // Grand arched entrance portico & gilded double doors
  const portico = makeCardstockPanel(1.42, 1.48, 0.28, ivoryMat, goldMat);
  portico.position.set(0, 0.74, 0.42);
  centralPivot.add(portico);

  const doorArch = makeWindow(0.92, 1.2, windowsMaterial, goldMat);
  doorArch.position.set(0, 0.66, 0.58);
  centralPivot.add(doorArch);

  // Ornate central balcony above portico
  const centralBalcony = makeBalcony(1.85, 0.56, ivoryMat, goldMat);
  centralBalcony.position.set(0, 1.62, 0.52);
  centralPivot.add(centralBalcony);

  // Illuminated arched windows across Central Palace
  const centralWinCoords: Array<[number, number, number, number, number]> = [
    [0, 2.38, 0.42, 0.76, 1.08],
    [-1.45, 0.95, 0.26, 0.62, 0.9],
    [1.45, 0.95, 0.26, 0.62, 0.9],
    [-1.45, 2.35, 0.26, 0.62, 0.92],
    [1.45, 2.35, 0.26, 0.62, 0.92],
  ];
  centralWinCoords.forEach(([x, y, z, w, h]) => {
    const win = makeWindow(w, h, windowsMaterial, goldMat);
    win.position.set(x, y, z);
    centralPivot.add(win);
  });

  // Layered Symmetrical Mansard Roof (blush scalloped paper + gold cresting)
  const centralRoofPivot = new THREE.Group();
  centralRoofPivot.position.set(0, 3.4, 0);
  centralPivot.add(centralRoofPivot);
  addPopUnit(centralRoofPivot, 0.22, 0.52, 'scaleY', 0.02, 1);

  // Symmetrical 4-sided mansard roof aligned cleanly to the 4.4 x 0.9 footprint
  const mainRoofGeo = new THREE.CylinderGeometry(0.68, 1.0, 1.15, 4);
  mainRoofGeo.rotateY(Math.PI / 4);
  const mainRoof = new THREE.Mesh(mainRoofGeo, blushRoofMat);
  mainRoof.scale.set(3.15, 1.0, 0.62);
  mainRoof.position.set(0, 0.58, 0);
  mainRoof.castShadow = true;
  centralRoofPivot.add(mainRoof);

  // Symmetrical arched central pediment gable seated cleanly on front facade
  const gableGeo = new THREE.CylinderGeometry(0.08, 1.0, 0.88, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gable = new THREE.Mesh(gableGeo, lavenderRoofMat);
  gable.scale.set(1.38, 1.0, 0.42);
  gable.position.set(0, 0.68, 0.22);
  centralRoofPivot.add(gable);

  // Symmetrical central gold finial crest (never crosses behind the Princess Tower portrait!)
  const centralCrest = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), goldMat);
  centralCrest.position.set(0, 1.18, 0.22);
  centralRoofPivot.add(centralCrest);

  // Twin decorative mini dormer spires on central hall corners
  [-1.95, 1.95].forEach((sx) => {
    const miniTower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.95, 8), ivoryMat);
    miniTower.position.set(sx, 0.48, 0.14);
    centralRoofPivot.add(miniTower);
    const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 8), lavenderRoofMat);
    miniRoof.position.set(sx, 1.3, 0.14);
    centralRoofPivot.add(miniRoof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), goldMat);
    finial.position.set(sx, 1.72, 0.14);
    centralRoofPivot.add(finial);
  });

  // =========================================================================
  // 2. TALLEST PRINCESS TOWER & THE PAPER PRINCESS ON HER BALCONY
  // =========================================================================
  const princessTowerPivot = new THREE.Group();
  princessTowerPivot.position.set(0, 0.02, -2.55);
  root.add(princessTowerPivot);
  addPopUnit(princessTowerPivot, 0.34, 0.74, 'x', -Math.PI * 0.49, 0);

  // Tower main tall octagonal paper body
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.28, 4.55, 8), facadeMat);
  towerBase.position.y = 2.275;
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  princessTowerPivot.add(towerBase);

  // Gold decorative rings around tower
  [1.55, 2.95, 4.2, 4.52].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 8, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    princessTowerPivot.add(ring);
  });

  // Open loggia at the top of the tower: a little balcony where the princess stands
  const balconyDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.06, 0.16, 12), ivoryMat);
  balconyDeck.position.y = 4.55;
  balconyDeck.castShadow = true;
  balconyDeck.receiveShadow = true;
  princessTowerPivot.add(balconyDeck);

  const upperBalcony = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.085, 8, 28), goldMat);
  upperBalcony.rotation.x = Math.PI / 2;
  upperBalcony.position.y = 4.65;
  princessTowerPivot.add(upperBalcony);

  // Slender ivory columns with gold capitals framing her, front pair kept wide of the skirt
  [0.62, 2.52, 3.76, 5.66].forEach((az) => {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.088, 2.55, 8), ivoryMat);
    column.position.set(Math.cos(az) * 1.04, 5.86, Math.sin(az) * 1.04);
    column.castShadow = true;
    princessTowerPivot.add(column);
    const capital = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), goldMat);
    capital.position.set(Math.cos(az) * 1.04, 7.13, Math.sin(az) * 1.04);
    princessTowerPivot.add(capital);
  });

  // Matching ivory canopy ring under the spire
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.1, 0.14, 12), ivoryMat);
  canopy.position.y = 7.19;
  canopy.castShadow = true;
  princessTowerPivot.add(canopy);
  const canopyRim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 8, 24), goldMat);
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.position.y = 7.25;
  princessTowerPivot.add(canopyRim);

  // Side tall arched lancet windows on the Princess Tower
  [-0.86, 0.86].forEach((wx) => {
    const w = makeWindow(0.38, 0.88, windowsMaterial, goldMat);
    w.position.set(wx, 3.85, 0.94);
    w.rotation.y = wx > 0 ? 0.45 : -0.45;
    princessTowerPivot.add(w);
  });

  // Tall Fairytale Spire Roof (unfolds & locks into place!)
  const spirePivot = new THREE.Group();
  spirePivot.position.set(0, 7.26, 0);
  princessTowerPivot.add(spirePivot);
  addPopUnit(spirePivot, 0.56, 0.88, 'scaleY', 0.02, 1);

  const spireCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.12, 0.42, 12), lavenderRoofMat);
  spireCollar.position.y = 0.2;
  spirePivot.add(spireCollar);

  const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(1.24, 2.45, 12), blushRoofMat);
  mainSpire.position.y = 1.62;
  mainSpire.castShadow = true;
  spirePivot.add(mainSpire);

  // Delicate golden tiara finial & fluttering blush pennant at the apex
  const apexBall = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), goldMat);
  apexBall.position.y = 2.88;
  spirePivot.add(apexBall);

  const apexNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.62, 8), goldMat);
  apexNeedle.position.y = 3.24;
  spirePivot.add(apexNeedle);

  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.26, 8, 2), blushMat);
  pennant.position.set(0.45, 3.26, 0);
  spirePivot.add(pennant);
  pennants.push(pennant);

  spireTips.push(new THREE.Vector3(0, 10.6, -2.55));

  // --- THE PRINCESS: a cut-paper doll on the balcony whose head is her photograph ---
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe3d0, roughness: 0.74 });

  const princessGroup = new THREE.Group();
  princessGroup.position.set(0, 4.62, 0.66);
  princessTowerPivot.add(princessGroup);

  // Soft halo of warm light behind her
  const princessGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xffdf99,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  princessGlow.scale.set(2.9, 3.3, 1);
  princessGlow.position.set(0, 1.35, -0.2);
  princessGroup.add(princessGlow);

  const princessLight = new THREE.PointLight(0xffe1a8, 1.4, 6.5, 1.6);
  princessLight.position.set(0, 1.5, 1.0);
  princessGroup.add(princessLight);

  // Flat cut-paper pieces with a little thickness, like the rest of the palace
  const paperPiece = (shape: THREE.Shape, depth: number, mat: THREE.Material) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Paper slippers peeking from under the hem
  [-0.18, 0.18].forEach((sx) => {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), goldMat);
    shoe.scale.set(1, 0.55, 1.55);
    shoe.position.set(sx, 0.06, 0.14);
    princessGroup.add(shoe);
  });

  // Bell skirt (ivory) with a shorter blush overskirt, like layered cut paper
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(0, 0.07);
  skirtShape.lineTo(0.7, 0.07);
  skirtShape.bezierCurveTo(0.68, 0.36, 0.46, 0.64, 0.25, 0.86);
  skirtShape.lineTo(-0.25, 0.86);
  skirtShape.bezierCurveTo(-0.46, 0.64, -0.68, 0.36, -0.7, 0.07);
  skirtShape.closePath();
  princessGroup.add(paperPiece(skirtShape, 0.13, ivoryMat));

  const overShape = new THREE.Shape();
  overShape.moveTo(0, 0.31);
  overShape.lineTo(0.55, 0.31);
  overShape.bezierCurveTo(0.51, 0.51, 0.39, 0.69, 0.24, 0.86);
  overShape.lineTo(-0.24, 0.86);
  overShape.bezierCurveTo(-0.39, 0.69, -0.51, 0.51, -0.55, 0.31);
  overShape.closePath();
  princessGroup.add(paperPiece(overShape, 0.15, blushMat));

  // Pearl beads following the ivory hem
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.098;
    const y = 0.1 + (1 - Math.pow(x / 0.7, 2)) * 0.07;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), goldMat);
    bead.position.set(x, y, 0.075);
    princessGroup.add(bead);
  }

  // Gold sash and royal brooch at the waist
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.048, 8, 22), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1, 1, 0.66);
  sash.position.y = 0.86;
  princessGroup.add(sash);
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), goldMat);
  brooch.position.set(0, 0.9, 0.12);
  princessGroup.add(brooch);

  // Blush bodice with a sweetheart neckline
  const bodiceShape = new THREE.Shape();
  bodiceShape.moveTo(-0.23, 0.84);
  bodiceShape.lineTo(0.23, 0.84);
  bodiceShape.bezierCurveTo(0.31, 0.96, 0.32, 1.08, 0.31, 1.19);
  bodiceShape.quadraticCurveTo(0.17, 1.2, 0.09, 1.1);
  bodiceShape.quadraticCurveTo(0.04, 1.02, 0, 1.07);
  bodiceShape.quadraticCurveTo(-0.04, 1.02, -0.09, 1.1);
  bodiceShape.quadraticCurveTo(-0.17, 1.2, -0.31, 1.19);
  bodiceShape.bezierCurveTo(-0.32, 1.08, -0.31, 0.96, -0.23, 0.84);
  bodiceShape.closePath();
  princessGroup.add(paperPiece(bodiceShape, 0.18, blushMat));

  // Puffed ivory sleeves and gold-buttoned arms
  [-0.35, 0.35].forEach((px) => {
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), ivoryMat);
    sleeve.scale.set(1, 0.92, 0.9);
    sleeve.position.set(px, 1.17, 0);
    sleeve.castShadow = true;
    princessGroup.add(sleeve);
  });

  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.35, 1.16, 0.02);
    const armGeo = new THREE.CapsuleGeometry(0.052, 0.33, 4, 8);
    armGeo.translate(0, -0.215, 0);
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 12), goldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.37;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), skinMat);
    hand.position.y = -0.43;
    pivot.add(arm, cuff, hand);
    pivot.rotation.z = side * 0.34;
    princessGroup.add(pivot);
    return pivot;
  };
  const princessArmR = makeArm(1);
  const princessArmL = makeArm(-1);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.13, 10), skinMat);
  neck.position.y = 1.25;
  princessGroup.add(neck);

  // Her photograph IS her head: a round cut-paper photo with a fine gold rim
  const headY = 1.67;
  // A thin blush backing disc gives thickness behind the photo, like the other paper layers
  const headBacking = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), blushMat);
  headBacking.position.set(0, headY, -0.02);
  headBacking.scale.set(0.94, 1.04, 1);
  princessGroup.add(headBacking);

  const princessMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide });
  const princessHead = new THREE.Mesh(new THREE.CircleGeometry(0.53, 44), princessMaterial);
  princessHead.scale.set(0.93, 1.03, 1);
  princessHead.position.set(0, headY, 0.07);
  princessGroup.add(princessHead);

  const faceRim = new THREE.Mesh(new THREE.TorusGeometry(0.532, 0.034, 10, 44), goldMat);
  faceRim.scale.set(0.93, 1.03, 1);
  faceRim.position.set(0, headY, 0.075);
  princessGroup.add(faceRim);

  // Tiny pearl earrings
  [-0.505, 0.505].forEach((ex) => {
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), ivoryMat);
    pearl.position.set(ex, headY - 0.1, 0.055);
    princessGroup.add(pearl);
  });

  // Royal tiara perched on top of her head
  const tiaraGroup = new THREE.Group();
  tiaraGroup.position.set(0, headY + 0.53, 0.085);
  princessGroup.add(tiaraGroup);
  const tiaraBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 18, Math.PI), goldMat);
  tiaraBand.position.y = -0.02;
  tiaraGroup.add(tiaraBand);
  const tiaraPeaks = [
    { x: 0, h: 0.28, r: 0.058, gem: true },
    { x: -0.115, h: 0.2, r: 0.04, gem: false },
    { x: 0.115, h: 0.2, r: 0.04, gem: false },
    { x: -0.205, h: 0.14, r: 0.032, gem: false },
    { x: 0.205, h: 0.14, r: 0.032, gem: false },
  ];
  tiaraPeaks.forEach((pk) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(pk.r * 0.62, pk.h, 5), goldMat);
    spike.position.set(pk.x, pk.h * 0.5 - 0.01, 0);
    tiaraGroup.add(spike);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(pk.r, 10, 10), pk.gem ? blushMat : ivoryMat);
    pearl.position.set(pk.x, pk.h - 0.005, 0.02);
    tiaraGroup.add(pearl);
  });

  // Generous invisible raycast target so she is easy to tap
  const princessHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.5, 0.75),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  princessHitbox.position.set(0, 1.2, 0.08);
  princessGroup.add(princessHitbox);
  tagInteractive(princessGroup, 'princess');
  interactiveMeshes.push(princessGroup);

  // Anchor just above her tiara, where her chat bubbles appear
  const princessAnchor = new THREE.Object3D();
  princessAnchor.position.set(0, 2.56, 0.1);
  princessGroup.add(princessAnchor);

  // =========================================================================
  // 3. EAST & WEST CONNECTED PALACE WINGS + ARCHED SKYBRIDGES
  // =========================================================================
  const buildWing = (side: -1 | 1) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 4.05, 0.02, -1.2);
    root.add(wingPivot);
    addPopUnit(wingPivot, 0.18, 0.54, 'x', -Math.PI * 0.49, 0);

    const body = makeCardstockPanel(2.85, 2.75, 0.44, facadeMat, goldMat);
    body.position.set(0, 1.38, 0);
    wingPivot.add(body);

    // Layered blush accent panel
    const accent = makeCardstockPanel(1.4, 3.05, 0.54, side < 0 ? blushMat : lavenderMat, goldMat);
    accent.position.set(0, 1.52, 0.06);
    wingPivot.add(accent);

    // Paper gusset behind wing
    const gusset = makeGussetSupport(1.75, 1.0, creamMat);
    gusset.position.set(side * 0.9, 0, -0.24);
    wingPivot.add(gusset);

    // Arched windows
    [-0.86, 0, 0.86].forEach((wx, idx) => {
      const w = makeWindow(0.5, 0.78, windowsMaterial, goldMat);
      w.position.set(wx, 0.85, idx === 1 ? 0.36 : 0.24);
      wingPivot.add(w);

      const w2 = makeWindow(0.46, 0.72, windowsMaterial, goldMat);
      w2.position.set(wx, 2.02, idx === 1 ? 0.36 : 0.24);
      wingPivot.add(w2);
    });

    // Wing Balcony
    const bal = makeBalcony(1.3, 0.44, ivoryMat, goldMat);
    bal.position.set(0, 1.44, 0.4);
    wingPivot.add(bal);

    // Symmetrical Layered Mansard Wing Roof (cleanly aligned to 2.85 width)
    const wingRoofGeo = new THREE.CylinderGeometry(0.42, 1.0, 1.18, 4);
    wingRoofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(wingRoofGeo, side < 0 ? lavenderRoofMat : blushRoofMat);
    roof.scale.set(2.04, 1.0, 0.68);
    roof.position.set(0, 3.34, 0);
    roof.castShadow = true;
    wingPivot.add(roof);

    const wingFinial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), goldMat);
    wingFinial.position.set(0, 3.96, 0);
    wingPivot.add(wingFinial);

    // Flanking Round Fairytale Turret attached to outer edge of each wing!
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 4.15, 10), ivoryMat);
    turret.position.set(side * 1.72, 2.08, 0.16);
    turret.castShadow = true;
    turret.receiveShadow = true;
    wingPivot.add(turret);

    const turretCollar = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 8, 20), goldMat);
    turretCollar.rotation.x = Math.PI / 2;
    turretCollar.position.set(side * 1.72, 4.12, 0.16);
    wingPivot.add(turretCollar);

    const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.85, 10), side < 0 ? blushRoofMat : lavenderRoofMat);
    turretRoof.position.set(side * 1.72, 5.08, 0.16);
    turretRoof.castShadow = true;
    wingPivot.add(turretRoof);

    const turretFinial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
    turretFinial.position.set(side * 1.72, 6.08, 0.16);
    wingPivot.add(turretFinial);

    const turretFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.2, 6, 1), side < 0 ? lavenderMat : blushMat);
    turretFlag.position.set(side * 1.72 + 0.28, 6.18, 0.16);
    wingPivot.add(turretFlag);
    pennants.push(turretFlag);

    const turretWin = makeWindow(0.42, 0.72, windowsMaterial, goldMat);
    turretWin.position.set(side * 1.72, 3.05, 0.94);
    wingPivot.add(turretWin);

    spireTips.push(new THREE.Vector3(side * 5.77, 6.15, -1.04));
  };

  buildWing(-1);
  buildWing(1);

  // Elevated Connecting Arched Skybridges (link Central Palace <-> East & West Wings!)
  [-1, 1].forEach((side) => {
    const bridgePivot = new THREE.Group();
    bridgePivot.position.set(side * 2.38, 1.72, -1.35);
    root.add(bridgePivot);
    addPopUnit(bridgePivot, 0.34, 0.66, 'z', side * Math.PI * 0.45, 0);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.56), ivoryMat);
    deck.castShadow = true;
    bridgePivot.add(deck);

    // Arched underside cut-paper support
    const archUnder = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.075, 8, 18, Math.PI), goldMat);
    archUnder.position.set(0, -0.62, 0);
    bridgePivot.add(archUnder);

    // Delicate gilded walkways rails front & back
    [-0.24, 0.24].forEach((rz) => {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.045, 0.045), goldMat);
      topRail.position.set(0, 0.32, rz);
      bridgePivot.add(topRail);
      for (let i = -3; i <= 3; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.3, 0.035), ivoryMat);
        p.position.set(i * 0.22, 0.16, rz);
        bridgePivot.add(p);
      }
    });
  });

  // Outer Garden Conservatory Pavilions (adds extra connected multi-building richness!)
  [-1, 1].forEach((side) => {
    const pavPivot = new THREE.Group();
    pavPivot.position.set(side * 6.85, 0.02, 0.55);
    root.add(pavPivot);
    addPopUnit(pavPivot, 0.44, 0.78, 'x', -Math.PI * 0.49, 0);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.85, 8), blushMat);
    base.position.y = 0.92;
    base.castShadow = true;
    pavPivot.add(base);

    // Connecting miniature garden wall linking wing turret to pavilion
    const wall = makeCardstockPanel(1.35, 1.25, 0.16, creamMat, goldMat);
    wall.position.set(-side * 0.92, 0.62, -0.78);
    wall.rotation.y = side * 0.78;
    pavPivot.add(wall);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.96, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), lavenderRoofMat);
    dome.position.y = 1.85;
    pavPivot.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 8), goldMat);
    spire.position.y = 2.75;
    pavPivot.add(spire);

    const win = makeWindow(0.45, 0.72, windowsMaterial, goldMat);
    win.position.set(0, 1.02, 0.98);
    pavPivot.add(win);
  });

  // =========================================================================
  // 4. UNFOLDING GRAND ROYAL STAIRCASE
  // =========================================================================
  const stairsPivot = new THREE.Group();
  stairsPivot.position.set(0, 0.02, -0.82);
  root.add(stairsPivot);
  addPopUnit(stairsPivot, 0.52, 0.82, 'x', Math.PI * 0.48, 0);

  for (let i = 0; i < 6; i++) {
    const stepW = 1.65 + i * 0.22;
    const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, 0.11, 0.24), creamMat);
    step.position.set(0, 0.62 - i * 0.1, i * 0.21);
    step.receiveShadow = true;
    step.castShadow = true;
    stairsPivot.add(step);

    // Gold step edge trim
    const trim = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.02, 0.025, 0.04), goldMat);
    trim.position.set(0, 0.67 - i * 0.1, i * 0.21 + 0.11);
    stairsPivot.add(trim);
  }
  // Ornate stair balustrades left & right
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.48), goldMat);
    rail.position.set(side * 1.15, 0.58, 0.6);
    rail.rotation.x = 0.42;
    rail.rotation.y = side * 0.18;
    stairsPivot.add(rail);
  });

  // =========================================================================
  // 5. ROYAL COURTYARD: GARDEN, FOUNTAIN, FLOWERS, PATHWAYS, LANTERNS, BENCHES
  // =========================================================================
  const courtyardPivot = new THREE.Group();
  courtyardPivot.position.set(0, 0.02, 0);
  root.add(courtyardPivot);
  addPopUnit(courtyardPivot, 0.58, 0.92, 'scaleY', 0.01, 1);

  // Fountain centerpiece (Interactive target: 'garden')
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, 2.75);
  courtyardPivot.add(fountainGroup);

  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.32, 16), ivoryMat);
  basinOuter.position.y = 0.16;
  basinOuter.castShadow = true;
  basinOuter.receiveShadow = true;
  fountainGroup.add(basinOuter);

  const basinGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 8, 28), goldMat);
  basinGoldRim.rotation.x = Math.PI / 2;
  basinGoldRim.position.y = 0.33;
  fountainGroup.add(basinGoldRim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x8cc9e8,
    emissive: 0x4b7fa8,
    emissiveIntensity: 0.32,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
  });
  const poolSurface = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), waterMat);
  poolSurface.rotation.x = -Math.PI / 2;
  poolSurface.position.y = 0.27;
  fountainGroup.add(poolSurface);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.96, 12), goldMat);
  pedestal.position.y = 0.65;
  fountainGroup.add(pedestal);

  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.22, 0.22, 16), ivoryMat);
  upperBowl.position.y = 1.12;
  fountainGroup.add(upperBowl);

  const topFinial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 10), goldMat);
  topFinial.position.y = 1.44;
  fountainGroup.add(topFinial);

  // Animated crystal water arc droplets
  const dropGeo = new THREE.SphereGeometry(0.048, 8, 8);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xe6f8ff,
    emissive: 0x99dcff,
    emissiveIntensity: 0.65,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    fountainGroup.add(mesh);
    waterDrops.push({
      mesh,
      angle,
      radius: 0.48 + (i % 2) * 0.22,
      phase: (i / 24) * Math.PI * 2,
      speed: 2.3 + (i % 3) * 0.25,
    });
  }

  const fountainLight = new THREE.PointLight(0xa8e0ff, 0.9, 5.5, 1.8);
  fountainLight.position.set(0, 1.1, 0);
  fountainGroup.add(fountainLight);

  const fountainHit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 1.75, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  fountainHit.position.y = 0.85;
  fountainGroup.add(fountainHit);

  // Curved garden beds & blooming layered paper flowers
  const bedCoords: Array<{ x: number; z: number; rot: number }> = [
    { x: -2.45, z: 1.85, rot: 0.35 },
    { x: 2.45, z: 1.85, rot: -0.35 },
    { x: -2.65, z: 3.65, rot: -0.45 },
    { x: 2.65, z: 3.65, rot: 0.45 },
    { x: -1.35, z: 4.35, rot: 0.15 },
    { x: 1.35, z: 4.35, rot: -0.15 },
  ];

  const petalMats = [blushMat, ivoryMat, lavenderMat, blushRoofMat];
  bedCoords.forEach((bed, bIdx) => {
    // Layered cut-paper hedge border
    const hedge = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.85, 0.26, 10), sageMat);
    hedge.position.set(bed.x, 0.13, bed.z);
    hedge.scale.set(1.25, 1, 0.72);
    hedge.rotation.y = bed.rot;
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    courtyardPivot.add(hedge);

    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2 + bIdx * 0.7;
      const dist = f === 0 ? 0.08 : 0.42;
      const fx = bed.x + Math.cos(ang) * dist;
      const fz = bed.z + Math.sin(ang) * dist * 0.72;
      const flower = createLayeredFlower(
        petalMats[(bIdx + f) % petalMats.length],
        petalMats[(bIdx + f + 1) % petalMats.length],
        sageMat,
        goldMat,
        0.85 + (f % 3) * 0.18,
        bIdx * 1.3 + f * 0.9
      );
      flower.group.position.set(fx, 0.2, fz);
      courtyardPivot.add(flower.group);
      flowers.push(flower);
    }
  });

  tagInteractive(courtyardPivot, 'garden');
  interactiveMeshes.push(courtyardPivot);

  const gardenAnchor = new THREE.Object3D();
  gardenAnchor.position.set(0, 1.72, 2.75);
  courtyardPivot.add(gardenAnchor);

  // Miniature Decorative Courtyard Lanterns
  const lanternCoords: Array<[number, number]> = [
    [-1.45, 0.65],
    [1.45, 0.65],
    [-1.75, 2.75],
    [1.75, 2.75],
    [-3.15, 1.25],
    [3.15, 1.25],
    [-1.85, 4.45],
    [1.85, 4.45],
  ];
  lanternCoords.forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.88, 8), goldMat);
    post.position.set(lx, 0.44, lz);
    courtyardPivot.add(post);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffc864,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), orbMat);
    orb.position.set(lx, 0.92, lz);
    courtyardPivot.add(orb);
    lanternOrbs.push(orb);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xffd782,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.position.set(lx, 0.92, lz);
    glow.scale.set(0.65, 0.65, 1);
    courtyardPivot.add(glow);
    lanternGlows.push(glow);
  });

  // Decorative Courtyard Benches
  const benchCoords: Array<[number, number, number]> = [
    [-2.15, 2.68, Math.PI * 0.42],
    [2.15, 2.68, -Math.PI * 0.42],
  ];
  benchCoords.forEach(([bx, bz, rot]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.34), ivoryMat);
    seat.position.y = 0.28;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.05), ivoryMat);
    back.position.set(0, 0.44, -0.15);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.06), goldMat);
    trim.position.set(0, 0.61, -0.15);
    [-0.36, 0.36].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.32), goldMat);
      leg.position.set(lx, 0.14, 0);
      bench.add(leg);
    });
    bench.add(seat, back, trim);
    courtyardPivot.add(bench);
  });

  // =========================================================================
  // 6. INTERACTIVE 3-TIER BIRTHDAY CAKE (Right Courtyard Terrace)
  // =========================================================================
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(4.85, 0.02, 3.15);
  root.add(cakeGroup);
  addPopUnit(cakeGroup, 0.66, 0.94, 'scaleY', 0.01, 1);

  // Ornate Ivory & Gold Terrace Table
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 0.16, 16), creamMat);
  tableBase.position.y = 0.08;
  cakeGroup.add(tableBase);

  const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.68, 12), ivoryMat);
  tablePedestal.position.y = 0.48;
  cakeGroup.add(tablePedestal);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.06, 0.12, 20), ivoryMat);
  tableTop.position.y = 0.84;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  cakeGroup.add(tableTop);

  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.04, 8, 32), goldMat);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = 0.89;
  cakeGroup.add(tableRim);

  // 3-Tier Handcrafted Cake (Blush Pink, Ivory, Champagne Gold)
  const tiers = [
    { r: 0.84, h: 0.48, y: 1.14, mat: blushMat },
    { r: 0.6, h: 0.44, y: 1.6, mat: ivoryMat },
    { r: 0.4, h: 0.38, y: 2.01, mat: blushMat },
  ];
  tiers.forEach((tier) => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r, tier.h, 24), tier.mat);
    cyl.position.y = tier.y;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    cakeGroup.add(cyl);

    // Champagne-gold ribbon band
    const band = new THREE.Mesh(new THREE.TorusGeometry(tier.r + 0.01, 0.028, 8, 32), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = tier.y - tier.h * 0.42;
    cakeGroup.add(band);

    // Delicate champagne-gold bead garland draped around mid-tier
    const swagBeads = Math.round(tier.r * 18);
    for (let b = 0; b < swagBeads; b++) {
      const a = (b / swagBeads) * Math.PI * 2;
      const drape = Math.abs(Math.sin(a * 4)) * 0.055;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), goldMat);
      bead.position.set(
        Math.cos(a) * (tier.r + 0.012),
        tier.y + tier.h * 0.16 - drape,
        Math.sin(a) * (tier.r + 0.012)
      );
      cakeGroup.add(bead);
    }

    // Piped ivory pearl scallops around top rim
    const pearls = Math.round(tier.r * 24);
    for (let p = 0; p < pearls; p++) {
      const a = (p / pearls) * Math.PI * 2;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), tier.mat === ivoryMat ? blushMat : ivoryMat);
      pearl.position.set(Math.cos(a) * (tier.r - 0.01), tier.y + tier.h * 0.48, Math.sin(a) * (tier.r - 0.01));
      cakeGroup.add(pearl);
    }
  });

  // Tiny blush & gold sugar roses around middle and bottom tiers
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.072, 0), i % 2 === 0 ? blushMat : lavenderMat);
    rose.position.set(Math.cos(a) * 0.62, 1.84, Math.sin(a) * 0.62);
    cakeGroup.add(rose);
  }

  // Golden crown ring accent on top tier
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 16), goldMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 2.22;
  cakeGroup.add(crownRing);

  // 5 Birthday Candles with dark wicks, animated flames & curling smoke pool
  const candles: CandleRig[] = [];
  const candleStripeMat = new THREE.MeshStandardMaterial({ color: 0xfff7eb, roughness: 0.42 });
  const candleRoseMat = new THREE.MeshStandardMaterial({ color: 0xf4a4be, roughness: 0.42 });
  const wickMat = new THREE.MeshStandardMaterial({ color: 0x3b2628, roughness: 0.9 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd970 });
  const candlePositions: Array<[number, number]> = [
    [0, 0],
    [0.23, 0.11],
    [-0.23, 0.11],
    [0.14, -0.21],
    [-0.14, -0.21],
  ];
  candlePositions.forEach(([cx, cz], idx) => {
    const h = idx === 0 ? 0.46 : 0.37;
    const waxMat = idx === 0 ? goldMat : idx % 2 === 1 ? candleStripeMat : candleRoseMat;
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, h, 12), waxMat);
    wax.position.set(cx, 2.2 + h * 0.5, cz);
    cakeGroup.add(wax);

    // Subtle gold drip collar at base of each candle
    const holder = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), goldMat);
    holder.rotation.x = Math.PI / 2;
    holder.position.set(cx, 2.205, cz);
    cakeGroup.add(holder);

    // Visible wick revealed clearly once flame is blown out
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.055, 6), wickMat);
    wick.position.set(cx, 2.2 + h + 0.025, cz);
    cakeGroup.add(wick);

    const flameGeo = new THREE.ConeGeometry(0.046, 0.18, 8);
    flameGeo.translate(0, 0.085, 0);
    const flame = new THREE.Mesh(flameGeo, flameMat.clone());
    flame.position.set(cx, 2.2 + h + 0.03, cz);
    cakeGroup.add(flame);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xffca60,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.position.set(cx, 2.2 + h + 0.11, cz);
    glow.scale.set(0.44, 0.44, 1);
    cakeGroup.add(glow);

    candles.push({
      flame,
      glow,
      wickWorldLocalPos: new THREE.Vector3(cx, 2.2 + h + 0.05, cz),
      phase: idx * 1.4,
    });
  });

  const cakeLight = new THREE.PointLight(0xffc970, 1.5, 5.5, 1.6);
  cakeLight.position.set(0, 2.85, 0.25);
  cakeGroup.add(cakeLight);

  // 40 soft curling smoke puffs rising from the 5 extinguished wicks
  const smokeParticles: SmokeParticle[] = [];
  for (let i = 0; i < 40; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.smokeSprite,
        color: 0xe2d6f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.scale.set(0.26, 0.26, 1);
    cakeGroup.add(sp);
    smokeParticles.push({
      sprite: sp,
      age: 0,
      maxAge: 3.8,
      vx: 0,
      vy: 0.48,
      vz: 0,
      active: false,
    });
  }

  const cakeHit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 2.95, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cakeHit.position.y = 1.5;
  cakeGroup.add(cakeHit);
  tagInteractive(cakeGroup, 'cake');
  interactiveMeshes.push(cakeGroup);

  const cakeAnchor = new THREE.Object3D();
  cakeAnchor.position.set(0, 2.95, 0);
  cakeGroup.add(cakeAnchor);

  // =========================================================================
  // 7. FLOATING BIRTHDAY PARCHMENT (Hovering Beside Left Wing)
  // =========================================================================
  const parchmentGroup = new THREE.Group();
  parchmentGroup.position.set(-6.5, 3.25, 2.55);
  parchmentGroup.rotation.y = 0.42;
  root.add(parchmentGroup);

  // Curved ivory parchment sheet with subtle curled top/bottom edges
  const sheetGeo = new THREE.PlaneGeometry(1.55, 2.05, 10, 20);
  const posAttr = sheetGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const x = posAttr.getX(i);
    const ny = y / 1.025; // -1..1
    const curl = Math.pow(Math.abs(ny), 3.2) * 0.24 + Math.sin(x * 2.2) * 0.025;
    posAttr.setZ(i, curl);
  }
  sheetGeo.computeVertexNormals();

  const parchmentMat = new THREE.MeshStandardMaterial({
    map: textures.parchment,
    bumpMap: textures.paperBump,
    bumpScale: 0.015,
    roughness: 0.8,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const parchmentSheet = new THREE.Mesh(sheetGeo, parchmentMat);
  parchmentSheet.castShadow = true;
  parchmentGroup.add(parchmentSheet);

  // Ornate champagne-gold scroll rods top & bottom
  const rodGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.82, 12);
  rodGeo.rotateZ(Math.PI / 2);
  const parchmentTopRod = new THREE.Mesh(rodGeo, goldMat);
  parchmentTopRod.position.set(0, 1.04, 0.22);
  parchmentGroup.add(parchmentTopRod);

  const parchmentBottomRod = new THREE.Mesh(rodGeo, goldMat);
  parchmentBottomRod.position.set(0, -1.04, 0.22);
  parchmentGroup.add(parchmentBottomRod);

  // Rich Ruby Wax Seal on parchment front
  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xa62f4b,
    emissive: 0x5c1125,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.18,
  });
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.07, 18), waxMat);
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, -0.35, 0.12);
  parchmentGroup.add(waxSeal);

  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 20), goldMat);
  sealRing.position.set(0, -0.35, 0.16);
  parchmentGroup.add(sealRing);

  const waxSealGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xffd27a,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  waxSealGlow.position.set(0, -0.35, 0.2);
  waxSealGlow.scale.set(0.95, 0.95, 1);
  parchmentGroup.add(waxSealGlow);

  const parchmentHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 2.55, 0.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  parchmentGroup.add(parchmentHit);
  tagInteractive(parchmentGroup, 'parchment');
  interactiveMeshes.push(parchmentGroup);

  const parchmentAnchor = new THREE.Object3D();
  parchmentAnchor.position.set(0, 1.48, 0.15);
  parchmentGroup.add(parchmentAnchor);

  // =========================================================================
  // 8. INTERACTIVE FIREWORKS LAUNCHER URN (Left Courtyard Terrace)
  // =========================================================================
  const fireworksUrnGroup = new THREE.Group();
  fireworksUrnGroup.position.set(-4.85, 0.02, 3.15);
  root.add(fireworksUrnGroup);
  addPopUnit(fireworksUrnGroup, 0.68, 0.94, 'scaleY', 0.01, 1);

  const urnPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 0.24, 12), creamMat);
  urnPedestal.position.y = 0.12;
  fireworksUrnGroup.add(urnPedestal);

  const urnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.34, 0.82, 12), goldMat);
  urnBowl.position.y = 0.65;
  urnBowl.castShadow = true;
  fireworksUrnGroup.add(urnBowl);

  const urnRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 20), blushMat);
  urnRim.rotation.x = Math.PI / 2;
  urnRim.position.y = 1.06;
  fireworksUrnGroup.add(urnRim);

  // Decorative fairytale celebration sparkler tubes peeking out
  const rocketAngles = [-0.28, 0, 0.28];
  rocketAngles.forEach((ang, idx) => {
    const rTube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 8), idx === 1 ? blushMat : lavenderMat);
    rTube.position.set(ang * 0.95, 1.24, idx === 1 ? 0.04 : -0.05);
    rTube.rotation.z = -ang * 0.55;
    fireworksUrnGroup.add(rTube);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 8), goldMat);
    tip.position.set(ang * 1.18, 1.62, idx === 1 ? 0.04 : -0.05);
    tip.rotation.z = -ang * 0.55;
    fireworksUrnGroup.add(tip);
  });

  const fireworksSparkSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.sparkleSprite,
      color: 0xffd782,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  fireworksSparkSprite.position.set(0, 1.98, 0);
  fireworksSparkSprite.scale.set(0.9, 0.9, 1);
  fireworksUrnGroup.add(fireworksSparkSprite);

  const urnHit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 2.3, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  urnHit.position.y = 1.1;
  fireworksUrnGroup.add(urnHit);
  tagInteractive(fireworksUrnGroup, 'fireworks');
  interactiveMeshes.push(fireworksUrnGroup);

  const fireworksAnchor = new THREE.Object3D();
  fireworksAnchor.position.set(0, 2.32, 0);
  fireworksUrnGroup.add(fireworksAnchor);

  return {
    root,
    units,
    interactiveMeshes,
    windowsMaterial,
    lanternOrbs,
    lanternGlows,
    flowers,
    waterDrops,
    fountainLight,
    cakeGroup,
    cakeLight,
    candles,
    smokeParticles,
    princessGroup,
    princessHead,
    princessArmR,
    princessArmL,
    princessGlow,
    princessLight,
    princessMaterial,
    pennants,
    parchmentGroup,
    parchmentSheet,
    parchmentTopRod,
    parchmentBottomRod,
    waxSeal,
    waxSealGlow,
    fireworksUrnGroup,
    fireworksSparkSprite,
    hotspotAnchors: {
      princess: princessAnchor,
      garden: gardenAnchor,
      cake: cakeAnchor,
      parchment: parchmentAnchor,
      fireworks: fireworksAnchor,
    },
    spireTips,
    updatePrincessPhoto: (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      princessMaterial.map = tex;
      princessMaterial.needsUpdate = true;
    },
  };
}
