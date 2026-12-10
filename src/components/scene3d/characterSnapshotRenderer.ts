import * as THREE from 'three';
import {
  ActorAnimController,
  createActorAnimController,
  prefersReducedMotion,
} from './actorAnimator';
import { detectSoftwareWebGL } from './atmosphere';
import type { ArticulatedActorRig } from './rigFactory';

export interface CharacterStageSlotConfig {
  id: string;
  targetCanvas: HTMLCanvasElement;
  rig: ArticulatedActorRig;
  rimColor?: number;
  turntableSpeed?: number;
  onStatusChange?: (status: 'ready' | 'fallback') => void;
}

interface InternalSlot {
  id: string;
  targetCanvas: HTMLCanvasElement;
  rig: ArticulatedActorRig;
  controller: ActorAnimController;
  rimColor: number;
  turntableSpeed: number;
  visible: boolean;
  yaw: number;
  lastStepTime: number;
  observer: IntersectionObserver | null;
  onStatusChange?: (status: 'ready' | 'fallback') => void;
}

class CharacterSnapshotEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private contextLost = false;
  private webglFailed = false;
  private isSoftwareGl = false;
  private rendererWidth = 0;
  private rendererHeight = 0;

  private readonly slots = new Map<string, InternalSlot>();
  private slotOrder: string[] = [];
  private rrCursor = 0;
  private rafId = 0;
  private lastTickMs = 0;
  private lastSoftwareRenderMs = 0;

  private ensureRenderer(): boolean {
    if (this.webglFailed || this.contextLost) return false;
    if (this.renderer && this.scene && this.camera) return true;
    if (typeof document === 'undefined') return false;

    this.isSoftwareGl = detectSoftwareWebGL();
    try {
      const offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = 320;
      offscreenCanvas.height = 400;

      const renderer = new THREE.WebGLRenderer({
        canvas: offscreenCanvas,
        alpha: true,
        antialias: !this.isSoftwareGl,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = false;

      offscreenCanvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.contextLost = true;
        this.stopLoop();
        for (const slot of this.slots.values()) {
          slot.onStatusChange?.('fallback');
        }
      });

      offscreenCanvas.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        for (const slot of this.slots.values()) {
          slot.onStatusChange?.('ready');
          this.renderSlot(slot, 0, performance.now() / 1000);
        }
        this.ensureLoop();
      });

      const scene = new THREE.Scene();
      scene.background = null;

      // Three-point studio lights shared across all CharacterStage3D cards
      const hemi = new THREE.HemisphereLight(0xdce8ff, 0x221614, 1.15);
      const key = new THREE.DirectionalLight(0xffe0b2, 2.35);
      key.position.set(2.4, 3.8, 3.6);
      const rim = new THREE.DirectionalLight(0x3ee8d2, 1.35);
      rim.position.set(-2.8, 2.6, -2.6);
      const fill = new THREE.PointLight(0xd4a44a, 0.85, 8);
      fill.position.set(-1.6, 1.3, 2.6);

      // Subtle marble + gold studio plinth
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.64, 0.08, 24),
        new THREE.MeshStandardMaterial({
          color: 0x1a1520,
          roughness: 0.72,
          metalness: 0.25,
        }),
      );
      plinth.position.y = -0.04;
      const plinthTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.57, 0.016, 8, 32),
        new THREE.MeshStandardMaterial({
          color: 0xd4a44a,
          roughness: 0.35,
          metalness: 0.82,
        }),
      );
      plinthTrim.rotation.x = Math.PI / 2;
      plinthTrim.position.y = 0.002;

      scene.add(hemi, key, rim, fill, plinth, plinthTrim);

      const camera = new THREE.PerspectiveCamera(38, 320 / 400, 0.1, 30);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.rimLight = rim;
      this.rendererWidth = 320;
      this.rendererHeight = 400;
      return true;
    } catch {
      this.webglFailed = true;
      return false;
    }
  }

  getRecommendedDpr(): number {
    if (typeof window === 'undefined') return 1;
    const isSoft = detectSoftwareWebGL();
    return isSoft ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  }

  register(config: CharacterStageSlotConfig): () => void {
    // Clean up any existing slot with same id
    this.unregister(config.id);

    const controller = createActorAnimController(config.rig, {
      initialState: 'idle',
      phaseOffset: (this.slots.size % 7) * 0.45,
    });
    const baseYaw = config.rig.kind === 'beast' ? -0.52 : 0.26;
    config.rig.root.rotation.y = baseYaw;

    const slot: InternalSlot = {
      id: config.id,
      targetCanvas: config.targetCanvas,
      rig: config.rig,
      controller,
      rimColor: config.rimColor ?? 0x3ee8d2,
      turntableSpeed: config.turntableSpeed ?? 0.28,
      visible: true,
      yaw: 0,
      lastStepTime: performance.now(),
      observer: null,
      onStatusChange: config.onStatusChange,
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === config.targetCanvas) {
              slot.visible = entry.isIntersecting;
            }
          }
        },
        { threshold: 0.01 },
      );
      obs.observe(config.targetCanvas);
      slot.observer = obs;
    }

    this.slots.set(config.id, slot);
    this.slotOrder.push(config.id);

    const ok = this.ensureRenderer();
    if (!ok) {
      slot.onStatusChange?.('fallback');
    } else {
      slot.onStatusChange?.('ready');
      // Synchronous Frame-0 paint on mount so <canvas> is non-blank on first paint
      this.renderSlot(slot, 0, 0.25);
      this.ensureLoop();
    }

    return () => {
      this.unregister(config.id);
    };
  }

  unregister(id: string): void {
    const slot = this.slots.get(id);
    if (!slot) return;
    if (slot.observer) {
      slot.observer.disconnect();
      slot.observer = null;
    }
    if (this.scene && slot.rig.root.parent === this.scene) {
      this.scene.remove(slot.rig.root);
    }
    slot.rig.dispose();
    this.slots.delete(id);
    this.slotOrder = this.slotOrder.filter((k) => k !== id);
    if (this.slotOrder.length === 0) {
      this.stopLoop();
    } else {
      this.rrCursor = this.rrCursor % this.slotOrder.length;
    }
  }

  private renderSlot(slot: InternalSlot, dt: number, elapsedSec: number): void {
    if (!this.renderer || !this.scene || !this.camera || this.contextLost) return;

    const canvas = slot.targetCanvas;
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);

    if (this.rendererWidth !== w || this.rendererHeight !== h) {
      this.renderer.setSize(w, h, false);
      this.rendererWidth = w;
      this.rendererHeight = h;
    }

    const reduced = prefersReducedMotion();
    slot.controller.update(dt, elapsedSec, reduced);
    if (!reduced && dt > 0 && slot.turntableSpeed !== 0) {
      slot.yaw += dt * slot.turntableSpeed;
      // Gentle sinusoidal sway around 3/4 portrait angle so face stays visible
      const baseYaw = slot.rig.kind === 'beast' ? -0.52 : 0.26;
      slot.rig.root.rotation.y = baseYaw + Math.sin(slot.yaw) * 0.34;
    }

    // Frame camera accurately for rig scale & kind (humanoid vs quadruped beast)
    const s = slot.rig.scale;
    const aspect = w / h;
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }

    if (slot.rig.kind === 'beast') {
      const camDist = Math.max(1.85, 2.35 * s);
      this.camera.position.set(0, 0.72 * s + 0.12, camDist);
      this.camera.lookAt(0, 0.36 * s, 0);
    } else {
      const centerY = 0.74 * s;
      const camDist = Math.max(1.85, 2.65 * s);
      this.camera.position.set(0, centerY + 0.14 * s, camDist);
      this.camera.lookAt(0, centerY, 0);
    }

    if (this.rimLight) {
      this.rimLight.color.setHex(slot.rimColor);
    }

    this.scene.add(slot.rig.root);
    try {
      this.renderer.render(this.scene, this.camera);
    } finally {
      this.scene.remove(slot.rig.root);
    }

    const ctx2d = canvas.getContext('2d');
    if (ctx2d) {
      ctx2d.clearRect(0, 0, w, h);
      ctx2d.imageSmoothingEnabled = true;
      ctx2d.imageSmoothingQuality = 'high';
      ctx2d.drawImage(
        this.renderer.domElement,
        0,
        0,
        this.renderer.domElement.width,
        this.renderer.domElement.height,
        0,
        0,
        w,
        h,
      );
    }
  }

  private ensureLoop(): void {
    if (this.rafId !== 0 || this.slots.size === 0 || prefersReducedMotion()) return;
    if (typeof requestAnimationFrame !== 'function') return;

    const tick = (now: number) => {
      this.rafId = 0;
      if (this.slots.size === 0 || this.contextLost || this.webglFailed) return;
      if (prefersReducedMotion()) return;

      if (this.isSoftwareGl && now - this.lastSoftwareRenderMs < 50) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }

      const elapsedSec = now / 1000;
      const budget = this.isSoftwareGl ? 1 : Math.min(4, this.slotOrder.length);
      let rendered = 0;
      let checked = 0;

      while (checked < this.slotOrder.length && rendered < budget) {
        const idx = this.rrCursor % this.slotOrder.length;
        this.rrCursor = (idx + 1) % this.slotOrder.length;
        checked++;

        const slot = this.slots.get(this.slotOrder[idx]);
        if (!slot || !slot.visible) continue;

        const dt = Math.min(0.05, Math.max(0, (now - slot.lastStepTime) / 1000));
        slot.lastStepTime = now;
        this.renderSlot(slot, dt, elapsedSec);
        rendered++;
      }

      if (this.isSoftwareGl && rendered > 0) {
        this.lastSoftwareRenderMs = now;
      }
      this.lastTickMs = now;
      this.rafId = requestAnimationFrame(tick);
    };

    this.lastTickMs = performance.now();
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== 0 && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = 0;
  }

  getDebugStats(): {
    activeSlots: number;
    hasRenderer: boolean;
    contextLost: boolean;
    isSoftwareGl: boolean;
    lastTickMs: number;
  } {
    return {
      activeSlots: this.slots.size,
      hasRenderer: Boolean(this.renderer),
      contextLost: this.contextLost,
      isSoftwareGl: this.isSoftwareGl,
      lastTickMs: this.lastTickMs,
    };
  }
}

export const characterSnapshotRenderer = new CharacterSnapshotEngine();
