import * as THREE from 'three';

/**
 * Fairy dust for the card opening, in the style of the classic castle film intro.
 *
 * 1. A few specks drift out of the fold as the card starts to open.
 * 2. Once the palace stands, a star flies in an arc over it, right to left. It draws a thin
 *    line of light and sheds fine dust that drifts down and fades.
 *
 * When the last speck has faded the whole effect is hidden and costs nothing per frame.
 * It never runs again after the opening.
 */

const MAX_SPECKS = 520;
const SPECKS_ALONG_ARC = 400;
const ARC_SEGMENTS = 150;
const LINE_RADIUS = 0.12;

/** Half-ellipse over the palace, drawn from right (t = 0) to left (t = 1). */
class ArcPath extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly reach: number,
    private readonly apexY: number
  ) {
    super();
  }

  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const baseY = 0.7;
    const angle = THREE.MathUtils.lerp(0.02, 0.98, t) * Math.PI;
    // Passes just behind the spire tip at the top and lands in front of the card on the left
    const z = THREE.MathUtils.lerp(0.6, 2.4, t) - Math.sin(angle) * 2.6;
    return target.set(
      Math.cos(angle) * this.reach,
      baseY + Math.sin(angle) * (this.apexY - baseY),
      z
    );
  }
}

const SPECK_VERTEX = /* glsl */ `
  attribute vec3 aVelocity;
  attribute vec4 aSpeck; // birth time, lifetime, size, random seed
  uniform float uTime;
  uniform float uViewHeight;
  varying float vAlpha;
  varying float vGlint;

  void main() {
    float age = uTime - aSpeck.x;
    float t = age / max(aSpeck.y, 0.001);
    float seed = aSpeck.w;

    vAlpha = 0.0;
    vGlint = step(0.94, seed);
    gl_PointSize = 0.0;
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // outside the view until born
    if (age < 0.0 || t >= 1.0) return;

    // Thrown off the star, slowed by the air, then sinking gently
    vec3 p = position + aVelocity * (1.0 - exp(-1.8 * age)) / 1.8;
    p.y -= 0.30 * age + 0.14 * age * age;
    p.x += sin(age * (1.6 + seed) + seed * 50.0) * 0.07 * min(age, 1.5);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(2.0, aSpeck.z * uViewHeight * 0.5 * projectionMatrix[1][1] / -mv.z);

    float twinkle = 0.65 + 0.35 * sin(uTime * (7.0 + seed * 9.0) + seed * 90.0);
    vAlpha = smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.3) * twinkle;
  }
`;

const SPECK_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vGlint;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    float speck = exp(-r * r * 5.0);
    float rays = exp(-abs(p.x) * 15.0 - abs(p.y) * 2.6) + exp(-abs(p.y) * 15.0 - abs(p.x) * 2.6);
    float shape = mix(speck, 0.5 * speck + rays, vGlint) * smoothstep(1.0, 0.7, r);
    vec3 color = mix(vec3(1.0, 0.77, 0.38), vec3(1.0, 0.95, 0.84), clamp(shape, 0.0, 1.0));
    gl_FragColor = vec4(color, shape * vAlpha);
  }
`;

const LINE_VERTEX = /* glsl */ `
  uniform float uHead;
  varying float vU;
  varying vec3 vNormalView;
  varying vec3 vToEye;

  void main() {
    vU = uv.x;
    float behind = clamp((uHead - vU) / 0.9, 0.0, 1.0);
    vec3 p = position - normal * ${LINE_RADIUS.toFixed(3)} * 0.72 * behind; // thinner towards the tail
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalMatrix * normal;
    vToEye = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const LINE_FRAGMENT = /* glsl */ `
  uniform float uHead;
  uniform float uFade;
  varying float vU;
  varying vec3 vNormalView;
  varying vec3 vToEye;

  void main() {
    float behind = uHead - vU;
    if (behind < 0.0) discard;
    float facing = abs(dot(normalize(vNormalView), normalize(vToEye)));
    float profile = pow(facing, 5.0) + 0.2 * pow(facing, 1.5); // bright core, soft edge
    float along = pow(clamp(1.0 - behind / 0.95, 0.0, 1.0), 1.6);
    vec3 color = mix(vec3(1.0, 0.77, 0.40), vec3(1.0, 0.96, 0.88), exp(-behind * 12.0));
    gl_FragColor = vec4(color, profile * along * uFade);
  }
`;

export class OpeningFairyDust {
  public readonly group = new THREE.Group();

  /** Where the star is and how bright it is (0 to 1), so the scene can light the palace with it. */
  public readonly starPosition = new THREE.Vector3();
  public starBrightness = 0;

  private time = 0;
  private cursor = 0;
  private lastSpeckFadesAt = 0;

  private arc: ArcPath | null = null;
  private arcProgress = 0;
  private lineFade = 0;

  private readonly speckGeometry = new THREE.BufferGeometry();
  private readonly start: THREE.BufferAttribute;
  private readonly velocity: THREE.BufferAttribute;
  private readonly speck: THREE.BufferAttribute;
  private readonly speckMaterial: THREE.ShaderMaterial;
  private readonly lineMaterial: THREE.ShaderMaterial;
  private readonly line: THREE.Mesh;
  private readonly star = new THREE.Group();
  private readonly starGlow: THREE.Sprite;
  private readonly starRays: THREE.Sprite;
  private readonly scratch = new THREE.Vector3();

  constructor(glowTexture: THREE.Texture, starTexture: THREE.Texture) {
    this.start = new THREE.BufferAttribute(new Float32Array(MAX_SPECKS * 3), 3);
    this.velocity = new THREE.BufferAttribute(new Float32Array(MAX_SPECKS * 3), 3);
    this.speck = new THREE.BufferAttribute(new Float32Array(MAX_SPECKS * 4), 4);
    this.speckGeometry.setAttribute('position', this.start);
    this.speckGeometry.setAttribute('aVelocity', this.velocity);
    this.speckGeometry.setAttribute('aSpeck', this.speck);

    const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.speckMaterial = new THREE.ShaderMaterial({
      ...glow,
      uniforms: { uTime: { value: 0 }, uViewHeight: { value: 900 } },
      vertexShader: SPECK_VERTEX,
      fragmentShader: SPECK_FRAGMENT,
    });
    const specks = new THREE.Points(this.speckGeometry, this.speckMaterial);
    specks.frustumCulled = false;

    this.lineMaterial = new THREE.ShaderMaterial({
      ...glow,
      uniforms: { uHead: { value: 0 }, uFade: { value: 0 } },
      vertexShader: LINE_VERTEX,
      fragmentShader: LINE_FRAGMENT,
    });
    this.line = new THREE.Mesh(new THREE.BufferGeometry(), this.lineMaterial);
    this.line.frustumCulled = false;
    this.line.visible = false;

    this.starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ ...glow, map: glowTexture, color: 0xffe2a6 }));
    this.starRays = new THREE.Sprite(new THREE.SpriteMaterial({ ...glow, map: starTexture }));
    this.star.add(this.starGlow, this.starRays);
    this.star.visible = false;

    this.group.add(specks, this.line, this.star);
    this.group.visible = false;
  }

  /** Releases `count` specks along the fold of the card (x = 0). */
  public driftFromFold(count: number): void {
    for (let i = 0; i < count; i++) {
      this.scratch.set((Math.random() - 0.5) * 0.3, 0.15, -4.2 + Math.random() * 9);
      this.emit(
        this.scratch,
        (Math.random() - 0.5) * 1.6,
        2.6 + Math.random() * 2.6,
        (Math.random() - 0.5) * 0.8,
        1.5 + Math.random() * 1.1,
        0.06 + Math.random() * 0.08
      );
    }
  }

  /** Prepares the flight. `reach` is half the width of the arc, `apexY` the height it clears. */
  public beginArc(reach: number, apexY: number): void {
    this.arc = new ArcPath(reach, apexY);
    this.arcProgress = 0;
    this.lineFade = 1;
    this.line.geometry.dispose();
    this.line.geometry = new THREE.TubeGeometry(this.arc, ARC_SEGMENTS, LINE_RADIUS, 8, false);
    this.line.visible = true;
    this.star.visible = true;
    this.group.visible = true;
  }

  /** Moves the star to `progress` (0 to 1) along the arc, shedding dust on the way. */
  public flyArcTo(progress: number): void {
    if (!this.arc || progress <= this.arcProgress) return;
    const from = this.arcProgress;
    const to = Math.min(progress, 1);

    // Spread the dust over the distance covered, so slow devices still get an unbroken trail
    const count = Math.round(SPECKS_ALONG_ARC * to) - Math.round(SPECKS_ALONG_ARC * from);
    for (let i = 0; i < count; i++) {
      this.arc.getPointAt(from + (to - from) * Math.random(), this.scratch);
      const size = Math.random() < 0.78 ? 0.05 + Math.random() * 0.05 : 0.1 + Math.random() * 0.09;
      this.scratch.x += (Math.random() - 0.5) * 0.16;
      this.scratch.y += (Math.random() - 0.5) * 0.16;
      this.emit(
        this.scratch,
        (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.65) * 0.9,
        (Math.random() - 0.5) * 0.7,
        0.9 + Math.random() * 1.7,
        size
      );
    }

    this.arcProgress = to;
    this.arc.getPointAt(to, this.starPosition);
    this.star.position.copy(this.starPosition);
  }

  /** Advances the effect. `viewHeight` is the drawing buffer height in pixels. */
  public update(dt: number, viewHeight: number): void {
    if (!this.group.visible) return;
    this.time += dt;
    this.speckMaterial.uniforms.uTime.value = this.time;
    this.speckMaterial.uniforms.uViewHeight.value = viewHeight;

    if (this.arc) {
      const landed = this.arcProgress >= 1;
      if (landed) this.lineFade = Math.max(0, this.lineFade - dt / 1.3);
      this.lineMaterial.uniforms.uHead.value = this.arcProgress;
      this.lineMaterial.uniforms.uFade.value = this.lineFade;

      const appear = Math.min(1, this.arcProgress / 0.05);
      this.starBrightness = appear * (landed ? this.lineFade * this.lineFade : 1);
      const flicker = 1 + Math.sin(this.time * 31) * 0.07;
      this.starGlow.scale.setScalar(2.1 * this.starBrightness * flicker + 0.001);
      this.starRays.scale.setScalar(1.25 * this.starBrightness * flicker + 0.001);
      this.starRays.material.rotation = this.time * 0.9;

      if (this.lineFade === 0) {
        this.arc = null;
        this.line.visible = false;
        this.star.visible = false;
        this.starBrightness = 0;
      }
    }

    if (!this.arc && this.time > this.lastSpeckFadesAt) {
      this.group.visible = false;
    }
  }

  public dispose(): void {
    this.speckGeometry.dispose();
    this.speckMaterial.dispose();
    this.line.geometry.dispose();
    this.lineMaterial.dispose();
    this.starGlow.material.dispose();
    this.starRays.material.dispose();
  }

  private emit(from: THREE.Vector3, vx: number, vy: number, vz: number, life: number, size: number): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_SPECKS;

    const seed = Math.random();
    const isGlint = seed > 0.94; // matches the step() in the shader
    this.start.setXYZ(i, from.x, from.y, from.z);
    this.velocity.setXYZ(i, vx, vy, vz);
    this.speck.setXYZW(i, this.time, life, isGlint ? size * 3 : size, seed);
    this.start.needsUpdate = true;
    this.velocity.needsUpdate = true;
    this.speck.needsUpdate = true;

    this.lastSpeckFadesAt = Math.max(this.lastSpeckFadesAt, this.time + life);
    this.group.visible = true;
  }
}
