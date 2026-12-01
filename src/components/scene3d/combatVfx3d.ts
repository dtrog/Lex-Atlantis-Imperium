import * as THREE from 'three';

export type VfxElementTheme =
  | 'physical'
  | 'pyro'
  | 'cryo'
  | 'volt'
  | 'void'
  | 'aether'
  | 'imperial';

export type VfxElementKind = VfxElementTheme;

export type VfxKind =
  | 'slash'
  | 'projectile'
  | 'hitBurst'
  | 'shockwave'
  | 'callout';

export const VFX_ELEMENT_COLORS: Record<VfxElementTheme, number> = {
  physical: 0xf5dba0,
  pyro: 0xff6e2e,
  cryo: 0x5c9ce6,
  volt: 0x3ee8d2,
  void: 0xa864f0,
  aether: 0x62e6cb,
  imperial: 0xe0b04e,
};

export interface CombatVfxManagerOptions {
  maxActive?: number;
  createCalloutTexture?: (
    text: string,
    colorHex: string,
  ) => THREE.Texture | null;
}

export type Vec3Input = THREE.Vector3 | readonly [number, number, number];

export interface SlashArcOptions {
  origin: Vec3Input;
  directionYaw?: number;
  element?: VfxElementTheme;
  color?: number;
  scale?: number;
  duration?: number;
}

export interface ProjectileOptions {
  from: Vec3Input;
  to: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  speed?: number;
  arcHeight?: number;
  duration?: number;
  spawnHitBurstOnImpact?: boolean;
  onImpact?: () => void;
}

export interface HitBurstOptions {
  position: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  count?: number;
  speed?: number;
  duration?: number;
}

export interface ShockwaveRingOptions {
  position: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  maxRadius?: number;
  duration?: number;
}

export interface FloatingCalloutOptions {
  position: Vec3Input;
  text: string;
  color?: string;
  duration?: number;
  riseDistance?: number;
  scale?: number;
}

export interface VfxManagerStats {
  activeCount: number;
  activeByType: Record<VfxKind, number>;
  disposedResources: number;
  isDisposed: boolean;
}

interface ActiveVfxBase {
  kind: VfxKind;
  object: THREE.Object3D;
  elapsed: number;
  duration: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

interface SlashVfxEntry extends ActiveVfxBase {
  kind: 'slash';
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  baseYaw: number;
  baseScale: number;
}

interface ProjectileVfxEntry extends ActiveVfxBase {
  kind: 'projectile';
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  trailLine: THREE.Line;
  trailMat: THREE.LineBasicMaterial;
  trailPositions: Float32Array;
  trailAttr: THREE.BufferAttribute;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  arcHeight: number;
  impactFired: boolean;
  spawnHitBurstOnImpact: boolean;
  element: VfxElementTheme;
  colorHex: number;
  onImpact?: () => void;
}

interface HitBurstVfxEntry extends ActiveVfxBase {
  kind: 'hitBurst';
  points: THREE.Points;
  material: THREE.PointsMaterial;
  posAttr: THREE.BufferAttribute;
  positions: Float32Array;
  velocities: Float32Array;
  count: number;
}

interface ShockwaveVfxEntry extends ActiveVfxBase {
  kind: 'shockwave';
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  maxScale: number;
}

interface CalloutVfxEntry extends ActiveVfxBase {
  kind: 'callout';
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  startY: number;
  riseDistance: number;
}

type ActiveVfxEntry =
  | SlashVfxEntry
  | ProjectileVfxEntry
  | HitBurstVfxEntry
  | ShockwaveVfxEntry
  | CalloutVfxEntry;

function finiteOr(val: number | undefined, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function assignVec3(target: THREE.Vector3, input: Vec3Input): THREE.Vector3 {
  const x = input instanceof THREE.Vector3 ? input.x : input[0];
  const y = input instanceof THREE.Vector3 ? input.y : input[1];
  const z = input instanceof THREE.Vector3 ? input.z : input[2];
  return target.set(
    Number.isFinite(x) ? x : 0,
    Number.isFinite(y) ? y : 0,
    Number.isFinite(z) ? z : 0,
  );
}

function buildCanvasCalloutTexture(
  text: string,
  colorHex: string,
): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(11, 14, 21, 0.84)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;

  const x = 10;
  const y = 8;
  const w = canvas.width - 20;
  const h = canvas.height - 16;
  const r = 12;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 26px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colorHex;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1, w - 16);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export class CombatVfxManager {
  private readonly scene: THREE.Scene;
  private readonly maxActive: number;
  private readonly options: CombatVfxManagerOptions;

  // Shared immutable geometries disposed once in manager.dispose()
  private readonly slashGeo: THREE.TorusGeometry;
  private readonly projectileCoreGeo: THREE.OctahedronGeometry;
  private readonly shockwaveGeo: THREE.RingGeometry;

  private readonly activeEffects: ActiveVfxEntry[] = [];
  private readonly trackedGeometries = new Set<THREE.BufferGeometry>();
  private readonly trackedMaterials = new Set<THREE.Material>();
  private readonly trackedTextures = new Set<THREE.Texture>();

  // Pre-allocated scratch vectors & pending impact buffer (zero per-frame heap allocations)
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchVecB = new THREE.Vector3();
  private readonly scratchColor = new THREE.Color();
  private readonly pendingImpacts: Array<{
    onImpact?: () => void;
    spawnBurst: boolean;
    x: number;
    y: number;
    z: number;
    element: VfxElementTheme;
    colorHex: number;
  }> = [];
  private pendingImpactCount = 0;

  private disposedResources = 0;
  private disposed = false;

  constructor(scene: THREE.Scene, options: CombatVfxManagerOptions = {}) {
    this.scene = scene;
    this.maxActive = Math.min(
      512,
      Math.max(1, Math.floor(finiteOr(options.maxActive, 48))),
    );
    this.options = options;

    this.slashGeo = new THREE.TorusGeometry(0.82, 0.055, 6, 20, Math.PI * 0.85);
    this.projectileCoreGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.shockwaveGeo = new THREE.RingGeometry(0.32, 0.52, 24);
  }

  private resolveColor(element?: VfxElementTheme, color?: number): number {
    if (typeof color === 'number' && Number.isFinite(color)) return color;
    return VFX_ELEMENT_COLORS[element ?? 'imperial'];
  }

  private disposeEntry(entry: ActiveVfxEntry): void {
    this.scene.remove(entry.object);
    for (let i = 0; i < entry.geometries.length; i++) {
      const geo = entry.geometries[i];
      this.trackedGeometries.delete(geo);
      geo.dispose();
      this.disposedResources++;
    }
    for (let i = 0; i < entry.materials.length; i++) {
      const mat = entry.materials[i];
      this.trackedMaterials.delete(mat);
      mat.dispose();
      this.disposedResources++;
    }
    for (let i = 0; i < entry.textures.length; i++) {
      const tex = entry.textures[i];
      this.trackedTextures.delete(tex);
      tex.dispose();
      this.disposedResources++;
    }
  }

  private registerEntry(entry: ActiveVfxEntry): void {
    while (this.activeEffects.length >= this.maxActive) {
      const oldest = this.activeEffects.shift();
      if (oldest) this.disposeEntry(oldest);
    }
    for (let i = 0; i < entry.geometries.length; i++) {
      this.trackedGeometries.add(entry.geometries[i]);
    }
    for (let i = 0; i < entry.materials.length; i++) {
      this.trackedMaterials.add(entry.materials[i]);
    }
    for (let i = 0; i < entry.textures.length; i++) {
      this.trackedTextures.add(entry.textures[i]);
    }
    this.activeEffects.push(entry);
    this.scene.add(entry.object);
  }

  spawnSlashArc(opts: SlashArcOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const baseScale = Math.min(10, Math.max(0.2, finiteOr(opts.scale, 1.0)));
    const baseYaw = finiteOr(opts.directionYaw, 0);
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.32)));

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(this.slashGeo, material);
    mesh.name = 'vfx_slash_arc';
    assignVec3(mesh.position, opts.origin);
    mesh.rotation.set(Math.PI * 0.42, baseYaw - 0.9, 0.25);
    mesh.scale.setScalar(baseScale);

    this.registerEntry({
      kind: 'slash',
      object: mesh,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: [],
      mesh,
      material,
      baseYaw,
      baseScale,
    });
  }

  spawnProjectile(opts: ProjectileOptions): void {
    if (this.disposed) return;
    const element = opts.element ?? 'volt';
    const color = this.resolveColor(element, opts.color);
    const from = assignVec3(this.scratchVecA, opts.from);
    const to = assignVec3(this.scratchVecB, opts.to);
    const dist = from.distanceTo(to);
    const speed = Math.min(200, Math.max(0.5, finiteOr(opts.speed, 14)));
    const autoDuration = Math.min(30, Math.max(0.14, dist / speed));
    const duration = Math.min(
      30,
      Math.max(0.06, finiteOr(opts.duration, autoDuration)),
    );
    const arcHeight = Math.min(20, Math.max(-20, finiteOr(opts.arcHeight, 0.35)));

    const group = new THREE.Group();
    group.name = 'vfx_projectile';
    group.position.copy(from);

    const coreMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(this.projectileCoreGeo, coreMat);
    group.add(coreMesh);

    const trailPositions = new Float32Array(6 * 3);
    for (let i = 0; i < 6; i++) {
      trailPositions[i * 3] = from.x;
      trailPositions[i * 3 + 1] = from.y;
      trailPositions[i * 3 + 2] = from.z;
    }
    const trailGeo = new THREE.BufferGeometry();
    const trailAttr = new THREE.BufferAttribute(trailPositions, 3);
    trailGeo.setAttribute('position', trailAttr);

    const trailMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    // Keep trail in world space inside group by offsetting group or keeping group at origin:
    // Simpler: move coreMesh inside group while group stays at (0,0,0), so trailLine uses world coords directly!
    group.position.set(0, 0, 0);
    coreMesh.position.copy(from);
    group.add(trailLine);

    this.registerEntry({
      kind: 'projectile',
      object: group,
      elapsed: 0,
      duration,
      geometries: [trailGeo],
      materials: [coreMat, trailMat],
      textures: [],
      group,
      coreMesh,
      coreMat,
      trailLine,
      trailMat,
      trailPositions,
      trailAttr,
      fromX: from.x,
      fromY: from.y,
      fromZ: from.z,
      toX: to.x,
      toY: to.y,
      toZ: to.z,
      arcHeight,
      impactFired: false,
      spawnHitBurstOnImpact: Boolean(opts.spawnHitBurstOnImpact),
      element,
      colorHex: color,
      onImpact: opts.onImpact,
    });
  }

  spawnHitBurst(opts: HitBurstOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const count = Math.max(
      4,
      Math.min(64, Math.floor(finiteOr(opts.count, 18))),
    );
    const speed = Math.min(100, Math.max(0.2, finiteOr(opts.speed, 3.4)));
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.45)));
    const origin = assignVec3(this.scratchVecA, opts.position);

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      positions[idx] = origin.x;
      positions[idx + 1] = origin.y;
      positions[idx + 2] = origin.z;

      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.37;
      const elev = 0.25 + ((i * 7) % 10) * 0.085;
      const spd = speed * (0.55 + ((i * 13) % 10) * 0.06);
      velocities[idx] = Math.cos(angle) * spd;
      velocities[idx + 1] = elev * spd;
      velocities[idx + 2] = Math.sin(angle) * spd;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);

    const material = new THREE.PointsMaterial({
      color,
      size: 0.14,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, material);
    points.name = 'vfx_hit_burst';

    this.registerEntry({
      kind: 'hitBurst',
      object: points,
      elapsed: 0,
      duration,
      geometries: [geo],
      materials: [material],
      textures: [],
      points,
      material,
      posAttr,
      positions,
      velocities,
      count,
    });
  }

  spawnShockwaveRing(opts: ShockwaveRingOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const maxRadius = Math.min(
      50,
      Math.max(0.4, finiteOr(opts.maxRadius, 2.2)),
    );
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.48)));

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(this.shockwaveGeo, material);
    mesh.name = 'vfx_shockwave_ring';
    assignVec3(mesh.position, opts.position);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(0.5);

    this.registerEntry({
      kind: 'shockwave',
      object: mesh,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: [],
      mesh,
      material,
      maxScale: maxRadius / 0.52,
    });
  }

  spawnFloatingCallout(opts: FloatingCalloutOptions): void {
    if (this.disposed) return;
    const colorHex = opts.color ?? '#F5DBA0';
    const duration = Math.min(30, Math.max(0.1, finiteOr(opts.duration, 0.9)));
    const riseDistance = Math.min(
      20,
      Math.max(-20, finiteOr(opts.riseDistance, 0.85)),
    );
    const scale = Math.min(10, Math.max(0.2, finiteOr(opts.scale, 1.0)));
    const pos = assignVec3(this.scratchVecA, opts.position);

    const texture =
      this.options.createCalloutTexture?.(opts.text, colorHex) ??
      buildCanvasCalloutTexture(opts.text, colorHex);

    this.scratchColor.set(colorHex);
    const material = new THREE.SpriteMaterial({
      map: texture ?? null,
      color: texture ? 0xffffff : this.scratchColor.getHex(),
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      depthTest: false,
    });

    const sprite = new THREE.Sprite(material);
    sprite.name = 'vfx_floating_callout';
    sprite.position.copy(pos);
    sprite.scale.set(1.65 * scale, 0.44 * scale, 1);
    sprite.renderOrder = 12;

    this.registerEntry({
      kind: 'callout',
      object: sprite,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: texture ? [texture] : [],
      sprite,
      material,
      startY: pos.y,
      riseDistance,
    });
  }

  private queueImpact(
    onImpact: (() => void) | undefined,
    spawnBurst: boolean,
    x: number,
    y: number,
    z: number,
    element: VfxElementTheme,
    colorHex: number,
  ): void {
    const idx = this.pendingImpactCount++;
    if (idx < this.pendingImpacts.length) {
      const slot = this.pendingImpacts[idx];
      slot.onImpact = onImpact;
      slot.spawnBurst = spawnBurst;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.element = element;
      slot.colorHex = colorHex;
    } else {
      this.pendingImpacts.push({
        onImpact,
        spawnBurst,
        x,
        y,
        z,
        element,
        colorHex,
      });
    }
  }

  update(dt: number, reducedMotion = false): void {
    if (this.disposed) return;
    const clampedDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
    const motionAmp = reducedMotion ? 0.5 : 1.0;
    this.pendingImpactCount = 0;

    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const entry = this.activeEffects[i];
      entry.elapsed += clampedDt;
      const p = Math.min(1, entry.elapsed / Math.max(0.001, entry.duration));

      if (entry.kind === 'slash') {
        entry.mesh.rotation.y =
          entry.baseYaw + (-0.9 + 1.8 * p) * motionAmp;
        entry.mesh.scale.setScalar(entry.baseScale * (0.92 + 0.28 * p));
        entry.material.opacity = Math.max(0, 0.95 * (1 - p));
      } else if (entry.kind === 'projectile') {
        const px =
          entry.fromX + (entry.toX - entry.fromX) * p;
        const py =
          entry.fromY +
          (entry.toY - entry.fromY) * p +
          Math.sin(p * Math.PI) * entry.arcHeight * motionAmp;
        const pz =
          entry.fromZ + (entry.toZ - entry.fromZ) * p;

        entry.coreMesh.position.set(px, py, pz);
        entry.coreMesh.rotation.y += clampedDt * 8 * motionAmp;
        entry.coreMesh.rotation.x += clampedDt * 5 * motionAmp;

        for (let k = 0; k < 6; k++) {
          const tailP = Math.max(0, p - (5 - k) * 0.045);
          const idx = k * 3;
          entry.trailPositions[idx] =
            entry.fromX + (entry.toX - entry.fromX) * tailP;
          entry.trailPositions[idx + 1] =
            entry.fromY +
            (entry.toY - entry.fromY) * tailP +
            Math.sin(tailP * Math.PI) * entry.arcHeight * motionAmp;
          entry.trailPositions[idx + 2] =
            entry.fromZ + (entry.toZ - entry.fromZ) * tailP;
        }
        entry.trailAttr.needsUpdate = true;

        if (p >= 1 && !entry.impactFired) {
          entry.impactFired = true;
          this.queueImpact(
            entry.onImpact,
            entry.spawnHitBurstOnImpact,
            entry.toX,
            entry.toY,
            entry.toZ,
            entry.element,
            entry.colorHex,
          );
        }
      } else if (entry.kind === 'hitBurst') {
        for (let k = 0; k < entry.count; k++) {
          const idx = k * 3;
          entry.velocities[idx + 1] -= 4.2 * clampedDt * motionAmp;
          entry.positions[idx] += entry.velocities[idx] * clampedDt * motionAmp;
          entry.positions[idx + 1] +=
            entry.velocities[idx + 1] * clampedDt * motionAmp;
          entry.positions[idx + 2] +=
            entry.velocities[idx + 2] * clampedDt * motionAmp;
        }
        entry.posAttr.needsUpdate = true;
        entry.material.opacity = Math.max(0, 1 - p);
      } else if (entry.kind === 'shockwave') {
        const s = 0.5 + (entry.maxScale - 0.5) * p;
        entry.mesh.scale.setScalar(s);
        entry.material.opacity = Math.max(0, 0.9 * (1 - p));
      } else if (entry.kind === 'callout') {
        const rise = entry.riseDistance * (reducedMotion ? 0.35 : 1.0);
        entry.sprite.position.y = entry.startY + rise * p;
        entry.material.opacity = Math.max(0, p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3);
      }

      if (entry.elapsed >= entry.duration) {
        this.disposeEntry(entry);
        this.activeEffects.splice(i, 1);
      }
    }

    for (let i = 0; i < this.pendingImpactCount; i++) {
      const impact = this.pendingImpacts[i];
      impact.onImpact?.();
      if (impact.spawnBurst && !this.disposed) {
        this.scratchVecA.set(impact.x, impact.y, impact.z);
        this.spawnHitBurst({
          position: this.scratchVecA,
          element: impact.element,
          color: impact.colorHex,
        });
      }
      impact.onImpact = undefined;
    }
    this.pendingImpactCount = 0;
  }

  getActiveCount(): number {
    return this.activeEffects.length;
  }

  getStats(): VfxManagerStats {
    const activeByType: Record<VfxKind, number> = {
      slash: 0,
      projectile: 0,
      hitBurst: 0,
      shockwave: 0,
      callout: 0,
    };
    for (let i = 0; i < this.activeEffects.length; i++) {
      activeByType[this.activeEffects[i].kind]++;
    }
    return {
      activeCount: this.activeEffects.length,
      activeByType,
      disposedResources: this.disposedResources,
      isDisposed: this.disposed,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    while (this.activeEffects.length > 0) {
      const entry = this.activeEffects.pop();
      if (entry) this.disposeEntry(entry);
    }

    for (const geo of this.trackedGeometries) {
      geo.dispose();
      this.disposedResources++;
    }
    this.trackedGeometries.clear();

    for (const mat of this.trackedMaterials) {
      mat.dispose();
      this.disposedResources++;
    }
    this.trackedMaterials.clear();

    for (const tex of this.trackedTextures) {
      tex.dispose();
      this.disposedResources++;
    }
    this.trackedTextures.clear();

    this.slashGeo.dispose();
    this.projectileCoreGeo.dispose();
    this.shockwaveGeo.dispose();
    this.disposedResources += 3;
  }
}
