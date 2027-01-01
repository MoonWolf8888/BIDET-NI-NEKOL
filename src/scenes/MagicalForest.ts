import * as THREE from 'three';
import { PalaceTextureSet } from './PaperTextures';

export interface ForestTree {
  group: THREE.Group;
  /** 0 = folded seedling, 1 = fully grown */
  growth: number;
  /** Fireflies hover at about this height */
  crownTopY: number;
  swayPhase: number;
  swaySpeed: number;
}

export interface ForestRig {
  root: THREE.Group;
  trees: ForestTree[];
  fireflies: THREE.Sprite[];
  glowMaterial: THREE.SpriteMaterial;
}

/** One ring of a conical cut-paper evergreen. */
function makeConiferRing(
  radius: number,
  height: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, height, 7, 1, true);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A round-crown paper tree: a trunk with stacked squashed spheres. */
function makeRoundTree(
  crownMats: THREE.Material[],
  trunkMat: THREE.Material,
  scale: number
): { group: THREE.Group; topY: number } {
  const group = new THREE.Group();
  const trunkH = 0.62 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * scale, 0.13 * scale, trunkH, 7), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const blobs = [
    { y: trunkH + 0.34 * scale, r: 0.52 * scale, s: [1, 0.8, 1] },
    { y: trunkH + 0.72 * scale, r: 0.42 * scale, s: [1, 0.82, 1] },
    { y: trunkH + 1.02 * scale, r: 0.3 * scale, s: [1, 0.86, 1] },
  ];
  blobs.forEach((b, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 12, 9), crownMats[i % crownMats.length]);
    m.position.y = b.y;
    m.scale.set(b.s[0], b.s[1], b.s[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  return { group, topY: trunkH + 1.34 * scale };
}

export function buildMagicalForest(textures: PalaceTextureSet): ForestRig {
  const root = new THREE.Group();
  const trees: ForestTree[] = [];
  const fireflies: THREE.Sprite[] = [];

  // Dense forest greens, from deep pine to bright spring
  const leafColors = ['#3f6b4a', '#4f7d55', '#638f61', '#7ba06d', '#8fb27f'];
  const coniferMats = leafColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(c),
        map: textures.ivoryPaper,
        roughness: 0.9,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
  );
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x8a6a4f,
    map: textures.ivoryPaper,
    roughness: 0.92,
  });

  // Fireflies share one soft additive material so the forest can pulse together
  const glowMaterial = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: 0xffe9a8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // A scattered ring of trees around the card, denser to the sides and rear
  const placeTree = (
    angle: number,
    radius: number,
    kind: 'conifer' | 'round',
    scale: number,
    startProgress: number
  ) => {
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * radius, 0.02, Math.sin(angle) * radius);
    group.rotation.y = -angle + Math.PI / 2 + (Math.random() - 0.5) * 0.5;

    let topY: number;
    if (kind === 'conifer') {
      const mat = coniferMats[Math.floor(Math.random() * coniferMats.length)];
      const trunkH = 0.3 * scale;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.12 * scale, trunkH, 6), trunkMat);
      trunk.position.y = trunkH / 2;
      trunk.castShadow = true;
      group.add(trunk);
      const tiers = [
        { y: trunkH + 0.34 * scale, r: 0.62 * scale, h: 0.6 * scale },
        { y: trunkH + 0.72 * scale, r: 0.5 * scale, h: 0.55 * scale },
        { y: trunkH + 1.08 * scale, r: 0.38 * scale, h: 0.5 * scale },
        { y: trunkH + 1.4 * scale, r: 0.26 * scale, h: 0.44 * scale },
      ];
      tiers.forEach((t) => {
        const ring = makeConiferRing(t.r, t.h, mat);
        ring.position.y = t.y;
        group.add(ring);
      });
      topY = trunkH + 1.62 * scale;
    } else {
      const built = makeRoundTree(coniferMats.slice(2), trunkMat, scale);
      group.add(built.group);
      topY = built.topY;
    }

    root.add(group);
    trees.push({
      group,
      growth: 0,
      crownTopY: topY,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.5 + Math.random() * 0.5,
    });

    // A few fireflies drift around each tree's crown
    const count = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const fly = new THREE.Sprite(glowMaterial);
      fly.position.set(
        group.position.x + (Math.random() - 0.5) * 1.5,
        topY * (0.55 + Math.random() * 0.4),
        group.position.z + (Math.random() - 0.5) * 1.5
      );
      fly.scale.setScalar(0.3 + Math.random() * 0.18);
      root.add(fly);
      fireflies.push(fly);
    }
    void startProgress;
  };

  // Two hand-placed rings: nearer small trees, farther tall ones
  const near = 12;
  const far = 16.5;
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.86 + (i / 9) * Math.PI * 0.72; // rear arc, behind the palace
    placeTree(a, far + Math.random() * 1.6, i % 3 === 0 ? 'round' : 'conifer', 1.5 + Math.random() * 0.8, 0.42);
  }
  for (let i = 0; i < 14; i++) {
    // Sides, skipping the front centre so the card face stays clear
    const side = i < 7 ? -1 : 1;
    const a = side * (Math.PI * 0.42 + (i % 7) / 6.5 * Math.PI * 0.5);
    placeTree(a, near + Math.random() * 1.8, i % 4 === 0 ? 'round' : 'conifer', 1.05 + Math.random() * 0.7, 0.5);
  }
  // A few small trees right at the front corners of the card
  [-1, 1].forEach((side) => {
    [-0.62, 0.62].forEach((offset) => {
      placeTree(
        Math.atan2(6.4, side * 5.4 + offset * 2.6) + (side > 0 ? Math.PI : 0),
        9.4,
        'conifer',
        0.85,
        0.56
      );
    });
  });

  return { root, trees, fireflies, glowMaterial };
}
