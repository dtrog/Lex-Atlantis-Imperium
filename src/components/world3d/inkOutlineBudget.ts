/**
 * Ink-outline draw-call budget — pure Three.js helpers for the world view.
 *
 * Wave 7 telemetry showed the hardware overview at 7,508 draw calls, of which
 * ~3,467 were the per-mesh `LineSegments` ink outlines installed by
 * `addInkOutline()` in `ImperiumWorld3DView.tsx` (one `EdgesGeometry` child per
 * mesh). Every such child is its own draw call. This module lets the world view
 * collapse all outlines that can never move independently into a handful of
 * merged `LineSegments`, and — for the still-animated actors — apply a
 * distance/hysteresis LOD that switches the thin outline off at overview range.
 *
 * Nothing here touches the DOM or WebGL: every function works on plain Three
 * objects and can be unit-tested in Node (see
 * `src/game/inkOutlineBudget.test.ts`).
 *
 * Typical wiring (Round 14, not wired yet):
 *
 * ```ts
 * const inkBudget = new InkOutlineBudget({ target: scene, dynamicRoots });
 * inkBudget.ingest(scene);                 // once after the static scene is built
 * // …and again after every async GLB callback adds + scene.add(model) (idempotent)
 *
 * const inkLod = new InkOutlineLodController(dynamicInkLines, { hideBeyond: 36, showBelow: 30 });
 * // in the animate loop, after controls.update()/camera.updateMatrixWorld(), before render:
 * inkLod.update(camera);
 * ```
 *
 * The module deliberately does NOT decide which roots are static: the caller
 * passes `dynamicRoots` (animated actors, rigs, office sigils, shrouds, …).
 * Anything reachable from a dynamic root is left as its original per-mesh
 * `LineSegments`, even if it currently happens to be hidden.
 */

import * as THREE from 'three';

/** A single root, or a list that may contain holes (`undefined`/`null`/`false`). */
export type InkOutlineRootLike = THREE.Object3D | null | undefined | false;

/** One root or an array of roots. Falsy array entries are ignored. */
export type InkOutlineRoots = InkOutlineRootLike | readonly InkOutlineRootLike[];

function isObject3D(value: unknown): value is THREE.Object3D {
  return typeof value === 'object' && value !== null && (value as THREE.Object3D).isObject3D === true;
}

function normalizeRoots(roots: InkOutlineRoots | undefined): THREE.Object3D[] {
  if (!roots) return [];
  if (isObject3D(roots)) return [roots];
  const list = roots as readonly InkOutlineRootLike[];
  const output: THREE.Object3D[] = [];
  for (const root of list) {
    if (isObject3D(root)) output.push(root);
  }
  return output;
}

/**
 * Recognises a per-mesh ink outline produced by `addInkOutline()`:
 * `addInkOutline` creates `new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), inkOutlineMaterial)`,
 * sets `renderOrder = 2`, and adds it as a child of the mesh. The shared
 * `inkOutlineMaterial` is a `LineBasicMaterial` (0x05060b, opacity 0.68,
 * depthWrite false).
 *
 * Detection is flag-first (`userData.inkOutline`), then heuristics:
 * - `userData.inkOutline === false` → never an ink outline (merged buckets use
 *   this marker so a second `ingest()` never re-merges them);
 * - `userData.inkOutline === true` → always an ink outline;
 * - otherwise: `LineSegments` whose parent is a `Mesh` and `renderOrder === 2`.
 *   Non-ink line helpers in the world view (marble grid helper, pedigree
 *   connectors) are children of Groups and/or use renderOrder 0, so they do
 *   not match.
 */
export function isInkOutlineLine(object: THREE.Object3D): boolean {
  const line = object as THREE.LineSegments;
  if (!line.isLineSegments || !line.geometry) return false;
  const flag = line.userData ? line.userData.inkOutline : undefined;
  if (flag === false) return false;
  if (flag === true) return true;
  const parent = line.parent as THREE.Mesh | null;
  return line.renderOrder === 2 && parent !== null && parent.isMesh === true;
}

export interface InkOutlineCollectionOptions {
  /**
   * Roots whose subtrees must stay per-mesh (animated actors/rigs, office
   * sigils, chancery slots, candle flames, marble shrouds, rose decal, …).
   * A dynamic root may itself be a mesh or a group.
   */
  dynamicRoots?: readonly InkOutlineRootLike[];
  /** Extra exclusion predicate, evaluated per visited object before descending. */
  exclude?: (object: THREE.Object3D) => boolean;
  /**
   * Skip outlines under a `visible === false` ancestor (default true).
   * Skipped outlines stay exactly as they are and are never merged.
   */
  skipInvisible?: boolean;
  /** Override the outline detector (defaults to {@link isInkOutlineLine}). */
  isOutline?: (object: THREE.Object3D) => boolean;
}

export interface InkOutlineCollection {
  /** Outline lines eligible for merging (or for the LOD controller), in traversal order. */
  lines: THREE.LineSegments[];
  /** Outline lines left alone because they sit under a dynamic root / exclude hit. */
  linesSkippedDynamic: number;
  /** Outline lines left alone because they sit under a hidden ancestor (when `skipInvisible`). */
  linesSkippedHidden: number;
}

/**
 * Collect the ink-outline `LineSegments` below `roots` without modifying
 * anything. Subtree search order is deterministic (depth-first, children in
 * array order). Descendants of a blocked (dynamic/excluded) or hidden node are
 * counted but not descended into the returned `lines`; nested roots are
 * de-duplicated with a `Set`.
 */
export function collectInkOutlineLines(
  roots: InkOutlineRoots,
  options: InkOutlineCollectionOptions = {},
): InkOutlineCollection {
  const rootList = normalizeRoots(roots);
  const isOutline = options.isOutline ?? isInkOutlineLine;
  const skipInvisible = options.skipInvisible !== false;
  const exclude = options.exclude;

  const blocked = new Set<THREE.Object3D>();
  if (options.dynamicRoots) {
    for (const root of options.dynamicRoots) {
      if (!isObject3D(root)) continue;
      root.traverse((node) => {
        blocked.add(node);
      });
    }
  }

  const seen = new Set<THREE.Object3D>();
  const lines: THREE.LineSegments[] = [];
  let linesSkippedDynamic = 0;
  let linesSkippedHidden = 0;

  const visit = (node: THREE.Object3D, underBlocked: boolean, underHidden: boolean): void => {
    if (seen.has(node)) return;
    seen.add(node);
    const blockedHere = underBlocked || blocked.has(node) || (exclude ? exclude(node) === true : false);
    const hiddenHere = underHidden || node.visible === false;
    if (isOutline(node)) {
      if (blockedHere) {
        linesSkippedDynamic += 1;
        return;
      }
      if (skipInvisible && hiddenHere) {
        linesSkippedHidden += 1;
        return;
      }
      lines.push(node as THREE.LineSegments);
      return;
    }
    for (let i = 0; i < node.children.length; i += 1) {
      visit(node.children[i], blockedHere, hiddenHere);
    }
  };

  for (const root of rootList) visit(root, false, false);

  return { lines, linesSkippedDynamic, linesSkippedHidden };
}

export interface InkOutlineBudgetOptions extends InkOutlineCollectionOptions {
  /** Object that receives the merged `LineSegments` (usually the scene). Merged positions are stored in its local space. */
  target: THREE.Object3D;
  /** Default roots for `ingest()` when called without an argument. */
  roots?: InkOutlineRoots;
  /** Override the bucket key. Default: shared material UUID(s) + renderOrder. */
  bucketKey?: (line: THREE.LineSegments) => string;
  /**
   * Keep the source `EdgesGeometry` instances alive after detaching the lines
   * (default false: they are disposed after a successful merge). Only enable
   * when another system still draws those geometries.
   */
  keepSourceGeometry?: boolean;
  /** Name prefix for the merged objects (default `ink-outline-merged`). */
  name?: string;
}

export interface InkOutlineBudgetStats {
  /** Source `LineSegments` detach-and-merged so far, cumulative across ingest calls. */
  linesMerged: number;
  /** Outlines skipped because they sit under a dynamic root or `exclude` hit. */
  linesSkippedDynamic: number;
  /** Outlines skipped because they sit under a hidden ancestor. */
  linesSkippedHidden: number;
  /** Collected outlines that had no usable position attribute and were left untouched. */
  linesSkippedEmpty: number;
  /** Position vertices held by all merged buckets (6 per LineSegments pair = 2 vertices). */
  vertices: number;
  /** Number of merged `LineSegments` — the draw calls the budget costs. */
  buckets: number;
  /** `linesMerged − buckets`: draw calls removed relative to one call per source outline. */
  drawCallsSaved: number;
}

interface InkOutlineBucket {
  key: string;
  material: THREE.Material | THREE.Material[];
  renderOrder: number;
  positions: number[];
  vertices: number;
  lineCount: number;
  object: THREE.LineSegments | null;
}

interface InkOutlineTotals {
  linesMerged: number;
  linesSkippedDynamic: number;
  linesSkippedHidden: number;
  linesSkippedEmpty: number;
}

function defaultInkOutlineBucketKey(line: THREE.LineSegments): string {
  const material = line.material;
  const materialKey = Array.isArray(material) ? material.map((entry) => entry.uuid).join('+') : material.uuid;
  return `${materialKey}|renderOrder:${line.renderOrder}`;
}

/**
 * Merges static ink-outline `LineSegments` into a small number of target-owned
 * buckets. The default bucket key (material + renderOrder) puts every outline
 * from `addInkOutline()` in the same bucket — the whole static world becomes
 * ONE `LineSegments` draw call.
 *
 * Semantics preserved: colour/opacity via the shared material, renderOrder 2,
 * line-segment topology, and world-space geometry (baked into target-local
 * space so the merged line can never be stale if the target moves itself).
 * NOT preserved: per-mesh frustum culling (the merged bucket is one bounding
 * sphere and is drawn whole) and any per-line `onBeforeRender` hook. Both are
 * irrelevant for the static ink outlines but worth remembering for custom
 * buckets.
 *
 * "Static" is caller-defined: whatever is not under `dynamicRoots`/`exclude`
 * and not under a hidden ancestor gets merged. Hidden subtrees are skipped so
 * a mesh that is invisible now but shown later (e.g. marble shrouds) keeps its
 * original per-mesh outline and never leaves a ghost edge behind.
 *
 * `ingest()` is idempotent and incremental: ingest once after the scene is
 * built and again after async GLBs are added. Already-merged buckets carry
 * `userData.inkOutline = false`, so they are never re-collected.
 */
export class InkOutlineBudget {
  readonly target: THREE.Object3D;

  private readonly namePrefix: string;
  private readonly keepSourceGeometry: boolean;
  private readonly defaultRoots: InkOutlineRoots | undefined;
  private readonly bucketKey: (line: THREE.LineSegments) => string;
  private readonly collectionOptions: InkOutlineCollectionOptions;

  private readonly buckets = new Map<string, InkOutlineBucket>();
  private readonly totals: InkOutlineTotals = {
    linesMerged: 0,
    linesSkippedDynamic: 0,
    linesSkippedHidden: 0,
    linesSkippedEmpty: 0,
  };
  private nextBucketIndex = 0;
  private disposed = false;
  private readonly scratchVector = new THREE.Vector3();

  constructor(options: InkOutlineBudgetOptions) {
    if (!options || !options.target) {
      throw new Error('InkOutlineBudget: options.target (the object that receives the merged lines) is required');
    }
    this.target = options.target;
    this.namePrefix = options.name ?? 'ink-outline-merged';
    this.keepSourceGeometry = options.keepSourceGeometry === true;
    this.defaultRoots = options.roots;
    this.bucketKey = options.bucketKey ?? defaultInkOutlineBucketKey;
    this.collectionOptions = {
      dynamicRoots: options.dynamicRoots,
      exclude: options.exclude,
      skipInvisible: options.skipInvisible,
      isOutline: options.isOutline,
    };
  }

  /** Number of merged `LineSegments` currently owned by the budget (= merged draw calls). */
  get bucketCount(): number {
    return this.buckets.size;
  }

  /** The merged `LineSegments` (direct children of `target`), one per bucket. */
  get mergedLines(): THREE.LineSegments[] {
    const lines: THREE.LineSegments[] = [];
    for (const bucket of this.buckets.values()) {
      if (bucket.object) lines.push(bucket.object);
    }
    return lines;
  }

  get stats(): InkOutlineBudgetStats {
    let vertices = 0;
    for (const bucket of this.buckets.values()) vertices += bucket.vertices;
    return {
      linesMerged: this.totals.linesMerged,
      linesSkippedDynamic: this.totals.linesSkippedDynamic,
      linesSkippedHidden: this.totals.linesSkippedHidden,
      linesSkippedEmpty: this.totals.linesSkippedEmpty,
      vertices,
      buckets: this.buckets.size,
      drawCallsSaved: this.totals.linesMerged - this.buckets.size,
    };
  }

  /**
   * Merge every eligible outline below `roots` (defaults to `options.roots`).
   * World matrices are refreshed for the roots' subtrees and for `target`
   * before the bake, so callers need not call `scene.updateMatrixWorld()`.
   * Source lines are hidden and detached; their geometries are disposed unless
   * `keepSourceGeometry` is set. Returns a stats snapshot.
   */
  ingest(roots: InkOutlineRoots = this.defaultRoots ?? []): InkOutlineBudgetStats {
    if (this.disposed) throw new Error('InkOutlineBudget: ingest() called after dispose()');
    const rootList = normalizeRoots(roots);
    if (rootList.length === 0) return this.stats;

    for (const root of rootList) {
      root.updateWorldMatrix(true, false);
      root.updateMatrixWorld(true);
    }
    this.target.updateWorldMatrix(true, false);

    const collection = collectInkOutlineLines(rootList, this.collectionOptions);
    this.totals.linesSkippedDynamic += collection.linesSkippedDynamic;
    this.totals.linesSkippedHidden += collection.linesSkippedHidden;

    const targetInverse = new THREE.Matrix4().copy(this.target.matrixWorld).invert();
    const lineToTarget = new THREE.Matrix4();
    const vector = this.scratchVector;
    const touchedBuckets = new Set<InkOutlineBucket>();
    const geometriesToDispose = new Set<THREE.BufferGeometry>();
    let linesMerged = 0;
    let linesSkippedEmpty = 0;

    for (const line of collection.lines) {
      const geometry = line.geometry;
      const position = geometry ? geometry.getAttribute('position') : undefined;
      if (!geometry || !position || position.count < 2) {
        linesSkippedEmpty += 1;
        continue;
      }

      const key = this.bucketKey(line);
      let bucket = this.buckets.get(key);
      if (!bucket) {
        bucket = {
          key,
          material: line.material,
          renderOrder: line.renderOrder,
          positions: [],
          vertices: 0,
          lineCount: 0,
          object: null,
        };
        this.buckets.set(key, bucket);
      }

      lineToTarget.multiplyMatrices(targetInverse, line.matrixWorld);
      const index = geometry.getIndex();
      const count = index ? index.count : position.count;
      for (let i = 0; i < count; i += 1) {
        const vertexIndex = index ? index.getX(i) : i;
        vector.fromBufferAttribute(position, vertexIndex).applyMatrix4(lineToTarget);
        bucket.positions.push(vector.x, vector.y, vector.z);
      }
      bucket.vertices = bucket.positions.length / 3;
      bucket.lineCount += 1;
      touchedBuckets.add(bucket);
      linesMerged += 1;

      line.visible = false;
      line.removeFromParent();
      if (!this.keepSourceGeometry) geometriesToDispose.add(geometry);
    }

    for (const geometry of geometriesToDispose) geometry.dispose();
    for (const bucket of touchedBuckets) this.refreshBucketObject(bucket);

    this.totals.linesMerged += linesMerged;
    this.totals.linesSkippedEmpty += linesSkippedEmpty;

    return this.stats;
  }

  /**
   * Remove the merged objects from `target` and free their geometries. Source
   * outlines that were already merged are NOT re-attached (dispose is final;
   * reload/remount to rebuild the scene). Idempotent.
   */
  dispose(): void {
    if (this.disposed) return;
    for (const bucket of this.buckets.values()) {
      const object = bucket.object;
      if (!object) continue;
      object.removeFromParent();
      object.geometry.dispose();
    }
    this.buckets.clear();
    this.totals.linesMerged = 0;
    this.totals.linesSkippedDynamic = 0;
    this.totals.linesSkippedHidden = 0;
    this.totals.linesSkippedEmpty = 0;
    this.disposed = true;
  }

  private refreshBucketObject(bucket: InkOutlineBucket): void {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.positions, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    if (bucket.object) {
      const previous = bucket.object.geometry;
      bucket.object.geometry = geometry;
      previous.dispose();
      return;
    }

    const merged = new THREE.LineSegments(geometry, bucket.material);
    merged.name = `${this.namePrefix}-${this.nextBucketIndex}`;
    this.nextBucketIndex += 1;
    merged.renderOrder = bucket.renderOrder;
    merged.userData.inkOutline = false;
    merged.userData.inkOutlineMerged = true;
    merged.userData.inkOutlineBucket = bucket.key;
    this.target.add(merged);
    bucket.object = merged;
  }
}

/**
 * One-call convenience wrapper: build a budget and ingest `roots` immediately.
 * Equivalent to `const b = new InkOutlineBudget(opts); b.ingest(roots);`.
 */
export function mergeStaticInkOutlines(
  options: InkOutlineBudgetOptions & { roots: InkOutlineRoots },
): InkOutlineBudget {
  const { roots, ...rest } = options;
  const budget = new InkOutlineBudget(rest);
  budget.ingest(roots);
  return budget;
}

// ---------------------------------------------------------------------------
// Distance LOD (hysteresis) for the outlines that must stay per-mesh.
// ---------------------------------------------------------------------------

export interface InkOutlineLodThresholds {
  /** A visible outline stays visible until its distance exceeds this many world units. */
  hideBeyond: number;
  /** A hidden outline becomes visible again when its distance is at most this many world units (≤ hideBeyond). */
  showBelow: number;
}

/**
 * Default thresholds for the animated-actor outlines only (NEVER apply this to
 * the whole merged static bucket — a single merged line is one object whose
 * bounding centre is not where the visible edges are).
 *
 * Distances measured from the Wave-8 `LANDMARK_CAMERAS` to the dynamic
 * outline anchors (world coordinates):
 *   - overview camera `[2.5, 26, 36]` → nearest anchors: Marble 34.3,
 *     Libitinarius / Ash Lictor 34.3, Nocturne 35.1, civic posts 37.4,
 *     arena 39.5, offices 39.3–41.4, council 48.2, palace hologram 47.5;
 *   - every district / subject landmark camera is within ≈29 units of the
 *     dynamic groups (e.g. houses → arena 25, marble → chancery 29).
 * So `hideBeyond 32 / showBelow 26` switches ALL dynamic actor outlines off
 * at overview while keeping them visible in every neighbourhood view, with a
 * 6-unit hysteresis band against orbit-camera jitter. Re-measure in the perf
 * E2E when the landmark cameras or the world layout change.
 */
export const DEFAULT_INK_OUTLINE_LOD: Readonly<InkOutlineLodThresholds> = Object.freeze({
  hideBeyond: 32,
  showBelow: 26,
});

/** Fill missing thresholds from the defaults; `showBelow` is clamped to `hideBeyond`. */
export function normalizeInkOutlineLodThresholds(
  thresholds?: Partial<InkOutlineLodThresholds>,
): InkOutlineLodThresholds {
  const hideBeyond = thresholds?.hideBeyond ?? DEFAULT_INK_OUTLINE_LOD.hideBeyond;
  const showBelowInput = thresholds?.showBelow ?? DEFAULT_INK_OUTLINE_LOD.showBelow;
  if (!Number.isFinite(hideBeyond) || !Number.isFinite(showBelowInput) || hideBeyond < 0 || showBelowInput < 0) {
    throw new RangeError('InkOutlineLodThresholds must be finite, non-negative numbers');
  }
  return { hideBeyond, showBelow: Math.min(showBelowInput, hideBeyond) };
}

/**
 * Hysteresis visibility predicate. Pure: the current state is the third
 * argument, the next state is the return value.
 *
 * - currently visible → visible while `distance <= hideBeyond`;
 * - currently hidden → visible again only once `distance <= showBelow`;
 * - non-finite distance (bad camera matrix) → keep the current state;
 * - `showBelow` must be ≤ `hideBeyond` (use {@link normalizeInkOutlineLodThresholds}).
 */
export function shouldShowInkOutline(
  distance: number,
  thresholds: InkOutlineLodThresholds,
  currentlyVisible: boolean,
): boolean {
  if (!Number.isFinite(distance)) return currentlyVisible;
  return currentlyVisible ? distance <= thresholds.hideBeyond : distance <= thresholds.showBelow;
}

/** Stateful per-line gate around {@link shouldShowInkOutline}. */
export class InkOutlineLodGate {
  readonly thresholds: InkOutlineLodThresholds;
  private readonly initialVisibility: boolean;
  private visible: boolean;

  constructor(thresholds: InkOutlineLodThresholds, initialVisibility = true) {
    this.thresholds = normalizeInkOutlineLodThresholds(thresholds);
    this.initialVisibility = initialVisibility;
    this.visible = initialVisibility;
  }

  get isVisible(): boolean {
    return this.visible;
  }

  /** Feed the current camera distance, get the next visibility. */
  update(distance: number): boolean {
    this.visible = shouldShowInkOutline(distance, this.thresholds, this.visible);
    return this.visible;
  }

  /** Back to the initial visibility. */
  reset(): boolean {
    this.visible = this.initialVisibility;
    return this.visible;
  }
}

export interface InkOutlineLodUpdateResult {
  visible: number;
  hidden: number;
  changed: number;
}

const lodCameraWorldPosition = new THREE.Vector3();
const lodLineWorldPosition = new THREE.Vector3();

/**
 * Drives `line.visible` for a set of LIVE per-mesh outline `LineSegments`
 * (typically the outlines still attached to animated rigs, office sigils,
 * chancery slots, candle flames, marble shrouds, …). Do not pass the merged
 * static buckets.
 *
 * Each line's world position is its origin (the mesh it is a child of), and
 * `getWorldPosition` refreshes ancestor matrices, so `update(camera)` reads
 * this frame's transforms. The controller owns each line's `visible` flag
 * after construction; its initial state is the line's visibility at
 * construction time.
 */
export class InkOutlineLodController {
  readonly thresholds: InkOutlineLodThresholds;
  private readonly gates = new Map<THREE.LineSegments, InkOutlineLodGate>();

  constructor(
    lines: Iterable<THREE.LineSegments>,
    thresholds?: Partial<InkOutlineLodThresholds>,
  ) {
    this.thresholds = normalizeInkOutlineLodThresholds(thresholds);
    this.addLines(lines);
  }

  /**
   * Track more live outlines after construction. Needed for groups that only
   * exist once an async loader resolves (for example the Examinator-III GLB,
   * which turns to watch the sovereign and therefore is never merged). Lines
   * that are already tracked or falsy are ignored; the initial gate state is
   * the line's current `visible` flag. Returns how many lines were added.
   */
  addLines(lines: Iterable<THREE.LineSegments>): number {
    let added = 0;
    for (const line of lines) {
      if (!line || this.gates.has(line)) continue;
      this.gates.set(line, new InkOutlineLodGate(this.thresholds, line.visible));
      added += 1;
    }
    return added;
  }

  get lineCount(): number {
    return this.gates.size;
  }

  /**
   * Apply the distance LOD for the current camera world position. Lines no
   * longer attached to a parent are ignored (they are not drawn anyway).
   * Returns how many lines end up visible/hidden and how many changed state.
   */
  update(camera: THREE.Camera): InkOutlineLodUpdateResult {
    camera.getWorldPosition(lodCameraWorldPosition);
    let visible = 0;
    let hidden = 0;
    let changed = 0;
    for (const [line, gate] of this.gates) {
      if (!line.parent) continue;
      line.getWorldPosition(lodLineWorldPosition);
      const shouldShow = gate.update(lodCameraWorldPosition.distanceTo(lodLineWorldPosition));
      if (line.visible !== shouldShow) {
        line.visible = shouldShow;
        changed += 1;
      }
      if (shouldShow) visible += 1;
      else hidden += 1;
    }
    return { visible, hidden, changed };
  }

  /** Restore every controlled line to the visibility it had at construction. */
  reset(): void {
    for (const [line, gate] of this.gates) {
      line.visible = gate.reset();
    }
  }
}
