// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  DEFAULT_INK_OUTLINE_LOD,
  InkOutlineBudget,
  InkOutlineLodController,
  InkOutlineLodGate,
  collectInkOutlineLines,
  isInkOutlineLine,
  mergeStaticInkOutlines,
  normalizeInkOutlineLodThresholds,
  shouldShowInkOutline,
} from '../components/world3d/inkOutlineBudget';

const inkMaterial = new THREE.LineBasicMaterial({
  color: 0x05060b,
  transparent: true,
  opacity: 0.68,
  depthWrite: false,
});
const inkMaterialB = new THREE.LineBasicMaterial({ color: 0x101018, transparent: true, opacity: 0.68 });

/** Mirrors addInkOutline() for a single mesh: EdgesGeometry child, renderOrder 2. */
function addOutlineLine(
  mesh: THREE.Mesh,
  material: THREE.LineBasicMaterial = inkMaterial,
  renderOrder = 2,
): THREE.LineSegments {
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 26), material);
  line.renderOrder = renderOrder;
  mesh.add(line);
  return line;
}

function outlinedMesh(
  parent: THREE.Object3D,
  options: {
    geometry?: THREE.BufferGeometry;
    position?: [number, number, number];
    material?: THREE.LineBasicMaterial;
    renderOrder?: number;
  } = {},
): { mesh: THREE.Mesh; line: THREE.LineSegments } {
  const mesh = new THREE.Mesh(
    options.geometry ?? new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  if (options.position) mesh.position.set(...options.position);
  parent.add(mesh);
  const line = addOutlineLine(mesh, options.material ?? inkMaterial, options.renderOrder ?? 2);
  return { mesh, line };
}

/** World-space position triples of a LineSegments geometry, in attribute order. */
function worldPositions(line: THREE.LineSegments): number[] {
  line.updateWorldMatrix(true, false);
  const position = line.geometry.getAttribute('position');
  const output: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i).applyMatrix4(line.matrixWorld);
    output.push(v.x, v.y, v.z);
  }
  return output;
}

function assertNear(actual: number[], expected: number[], tolerance = 1e-4): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < expected.length; i += 1) {
    assert.ok(
      Math.abs(actual[i] - expected[i]) <= tolerance,
      `position[${i}] expected ${expected[i]}, got ${actual[i]}`,
    );
  }
}

function attributeArray(geometry: THREE.BufferGeometry): number[] {
  return Array.from(geometry.getAttribute('position').array as ArrayLike<number>);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['isInkOutlineLine recognises addInkOutline lines and flag overrides', () => {
  const scene = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  scene.add(mesh);
  const line = addOutlineLine(mesh);
  assert.equal(isInkOutlineLine(line), true);
  assert.equal(isInkOutlineLine(mesh), false);

  // Non-ink line helpers: a GridHelper (child of a Group, renderOrder 0) and a
  // LineSegments child of a Mesh at renderOrder 0 must not be treated as ink.
  const grid = new THREE.GridHelper(1.25, 5);
  scene.add(grid);
  assert.equal(isInkOutlineLine(grid), false);
  const weirdChild = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  mesh.add(weirdChild);
  assert.equal(isInkOutlineLine(weirdChild), false);

  // Explicit flags win over the heuristic (and are how merged buckets opt out).
  line.userData.inkOutline = false;
  assert.equal(isInkOutlineLine(line), false);
  grid.userData.inkOutline = true;
  assert.equal(isInkOutlineLine(grid), true);

  // A detached line (after merge) is not recognised by the heuristic; an
  // explicitly flagged one still is.
  const detached = new THREE.LineSegments(new THREE.BufferGeometry(), inkMaterial);
  assert.equal(isInkOutlineLine(detached), false);
  detached.userData.inkOutline = true;
  assert.equal(isInkOutlineLine(detached), true);
}],
  ['collectInkOutlineLines skips dynamic roots and hidden subtrees, honours exclude, dedupes roots', () => {
  const scene = new THREE.Scene();
  const staticRoot = new THREE.Group();
  staticRoot.name = 'static';
  scene.add(staticRoot);
  const staticA = outlinedMesh(staticRoot, { position: [0, 0, 0] });
  const staticB = outlinedMesh(staticRoot, { position: [2, 0, 0] });
  outlinedMesh(staticRoot, { position: [4, 0, 0] }).mesh.name = 'exclude-me';
  const excludedLine = staticRoot.children[2].children[0] as THREE.LineSegments;

  const dynamicRoot = new THREE.Group();
  scene.add(dynamicRoot);
  const dynamicMesh = outlinedMesh(dynamicRoot, { position: [1, 1, 1] });
  dynamicRoot.position.set(5, 0, 0);

  const hiddenGroup = new THREE.Group();
  hiddenGroup.visible = false;
  scene.add(hiddenGroup);
  const hiddenLine = outlinedMesh(hiddenGroup, { position: [0, 2, 0] }).line;

  // A line that is itself invisible directly under a visible static mesh.
  const hiddenLineMesh = outlinedMesh(staticRoot, { position: [0, 0, 2] });
  hiddenLineMesh.line.visible = false;

  const plain = collectInkOutlineLines(scene);
  assert.equal(plain.lines.length, 4, 'no dynamic filter: visible outlines only (hidden ones skipped)');
  assert.equal(plain.linesSkippedDynamic, 0);
  assert.equal(plain.linesSkippedHidden, 2);

  const dynamic = collectInkOutlineLines(scene, { dynamicRoots: [dynamicRoot] });
  assert.equal(dynamic.lines.length, 3, 'static visible outlines only (3 static + hidden + excluded variant)');
  assert.equal(dynamic.linesSkippedDynamic, 1);
  assert.equal(dynamic.linesSkippedHidden, 2, 'hidden group + invisible line');
  assert.ok(dynamic.lines.includes(staticA.line));
  assert.ok(dynamic.lines.includes(staticB.line));
  assert.ok(!dynamic.lines.includes(dynamicMesh.line));
  assert.ok(!dynamic.lines.includes(hiddenLine));
  assert.ok(!dynamic.lines.includes(hiddenLineMesh.line));

  const excluded = collectInkOutlineLines(scene, {
    dynamicRoots: [dynamicRoot],
    exclude: (object) => object.name === 'exclude-me',
  });
  assert.equal(excluded.lines.length, 2);
  assert.equal(excluded.linesSkippedDynamic, 2, 'dynamic subtree + exclude hit');
  assert.ok(!excluded.lines.includes(excludedLine));

  const withHidden = collectInkOutlineLines(scene, {
    dynamicRoots: [dynamicRoot],
    skipInvisible: false,
  });
  assert.equal(withHidden.lines.length, 5);
  assert.equal(withHidden.linesSkippedHidden, 0);

  // Overlapping roots are de-duplicated.
  const deduped = collectInkOutlineLines([scene, staticRoot, null, undefined, false], {
    dynamicRoots: [dynamicRoot],
  });
  assert.equal(deduped.lines.length, 3);

  // Some valid calls: falsy dynamic roots, root arrays with holes, and no roots.
  assert.equal(collectInkOutlineLines([null, false]).lines.length, 0);
  assert.equal(collectInkOutlineLines([]).lines.length, 0);
  assert.equal(collectInkOutlineLines(scene, { dynamicRoots: [null, undefined, false] }).lines.length, 4);
}],
  ['Ingest merges static outlines into one world-space bucket and detaches the originals', () => {
  const scene = new THREE.Scene();
  const staticRoot = new THREE.Group();
  staticRoot.position.set(2, 0.5, -3);
  staticRoot.rotation.y = Math.PI / 2;
  staticRoot.scale.setScalar(1.5);
  scene.add(staticRoot);

  const meshA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  meshA.position.set(1, 2, 3);
  staticRoot.add(meshA);
  const lineA = addOutlineLine(meshA);

  const meshB = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 5), new THREE.MeshBasicMaterial());
  meshB.position.set(-1, 0.5, 0.25);
  staticRoot.add(meshB);
  const lineB = addOutlineLine(meshB);

  scene.updateMatrixWorld(true);
  const expectedWorld = [...worldPositions(lineA), ...worldPositions(lineB)];

  // Track source-geometry disposal.
  let disposed = 0;
  const originalDispose = lineA.geometry.dispose.bind(lineA.geometry);
  lineA.geometry.dispose = () => {
    disposed += 1;
    originalDispose();
  };

  const budget = new InkOutlineBudget({ target: scene });
  const stats = budget.ingest(staticRoot);

  assert.equal(stats.linesMerged, 2);
  assert.equal(stats.linesSkippedDynamic, 0);
  assert.equal(stats.linesSkippedHidden, 0);
  assert.equal(stats.linesSkippedEmpty, 0);
  assert.equal(stats.buckets, 1);
  assert.equal(stats.drawCallsSaved, 1);
  assert.equal(stats.vertices, expectedWorld.length / 3);
  assert.equal(disposed, 1, 'source EdgesGeometry is disposed after merging');

  const merged = budget.mergedLines[0];
  assert.ok(merged);
  assert.equal(budget.mergedLines.length, 1);
  assert.equal(merged.parent, scene, 'merged line is a direct child of the target');
  assert.equal(merged.renderOrder, 2);
  assert.equal(merged.material, inkMaterial, 'shares the original ink material');
  assert.equal(merged.userData.inkOutline, false);
  assert.equal(merged.userData.inkOutlineMerged, true);
  assert.equal(merged.name, 'ink-outline-merged-0');

  const mergedPositions = attributeArray(merged.geometry);
  assert.equal(mergedPositions.length, expectedWorld.length);
  assertNear(mergedPositions, expectedWorld);
  assert.ok(merged.geometry.boundingSphere !== null);
  assert.ok((merged.geometry.boundingSphere?.radius ?? 0) > 0);

  // Originals are removed from the graph and never drawn again.
  assert.equal(lineA.parent, null);
  assert.equal(lineB.parent, null);
  assert.equal(lineA.visible, false);
  assert.equal(lineB.visible, false);
  assert.equal(meshA.children.length, 0);
  assert.equal(meshB.children.length, 0);
  assert.equal(scene.getObjectByProperty('uuid', lineA.uuid), undefined);

  // Idempotence: nothing left to merge under the same root.
  const again = budget.ingest(staticRoot);
  assert.equal(again.linesMerged, 2);
  assert.equal(again.buckets, 1);
  assert.equal(again.vertices, expectedWorld.length / 3);
  assert.equal(budget.mergedLines.length, 1);
}],
  ['Buckets split by material/renderOrder and bake positions into target-local space', () => {
  const scene = new THREE.Scene();
  const target = new THREE.Group();
  target.position.set(0, 10, 0);
  scene.add(target);

  const root = new THREE.Group();
  root.position.set(5, 0, 0);
  scene.add(root);
  const a = outlinedMesh(root, { position: [0, 0, 0], material: inkMaterial });
  const b = outlinedMesh(root, { position: [1, 0, 0], material: inkMaterial });
  const c = outlinedMesh(root, { position: [2, 0, 0], material: inkMaterialB });
  const d = outlinedMesh(root, { position: [3, 0, 0], material: inkMaterial, renderOrder: 5 });
  // The heuristic detector keys on renderOrder 2; a custom-order outline opts
  // in explicitly (the bucket key still splits it out).
  d.line.userData.inkOutline = true;

  scene.updateMatrixWorld(true);
  const expectedA = [...worldPositions(a.line), ...worldPositions(b.line)];
  const expectedC = worldPositions(c.line);

  const budget = mergeStaticInkOutlines({ target, roots: root });
  const stats = budget.stats;
  assert.equal(stats.linesMerged, 4);
  assert.equal(stats.buckets, 3, 'material A + material B + renderOrder 5 bucket');
  assert.equal(stats.drawCallsSaved, 1);
  assert.equal(budget.mergedLines.length, 3);
  assert.ok(budget.mergedLines.every((line) => line.parent === target));

  const mergedA = budget.mergedLines.find((line) => line.material === inkMaterial && line.renderOrder === 2);
  const mergedB = budget.mergedLines.find((line) => line.material === inkMaterialB);
  const mergedRO = budget.mergedLines.find((line) => line.renderOrder === 5);
  assert.ok(mergedA && mergedB && mergedRO);
  assert.equal(mergedRO.material, inkMaterial);

  // Target sits at y=10: stored local positions are world positions minus (0,10,0).
  const localA = attributeArray(mergedA.geometry);
  assertNear(localA, expectedA.map((value, index) => (index % 3 === 1 ? value - 10 : value)));
  const localB = attributeArray(mergedB.geometry);
  assertNear(localB, expectedC.map((value, index) => (index % 3 === 1 ? value - 10 : value)));

  // The merged bucket itself is not re-collected by a later ingest.
  const again = collectInkOutlineLines(target);
  assert.equal(again.lines.length, 0, 'merged lines carry userData.inkOutline=false');

  // A custom bucket key can force a single bucket across the renderOrder split.
  const root2 = new THREE.Group();
  root2.position.set(5, 0, 0);
  scene.add(root2);
  outlinedMesh(root2, { position: [0, 0, 0], material: inkMaterial });
  const customOrder = outlinedMesh(root2, { position: [1, 0, 0], material: inkMaterialB, renderOrder: 5 });
  customOrder.line.userData.inkOutline = true;
  const single = new InkOutlineBudget({ target, bucketKey: () => 'all' });
  const singleStats = single.ingest(root2);
  assert.equal(singleStats.buckets, 1);
  assert.equal(singleStats.linesMerged, 2);
}],
  ['Budget leaves dynamic roots and hidden outlines attached; skipInvisible:false merges hidden ones', () => {
  const buildScene = () => {
    const scene = new THREE.Scene();
    const staticRoot = new THREE.Group();
    scene.add(staticRoot);
    const staticOutline = outlinedMesh(staticRoot, { position: [0, 0, 0] });
    const hiddenGroup = new THREE.Group();
    hiddenGroup.visible = false;
    scene.add(hiddenGroup);
    const hiddenOutline = outlinedMesh(hiddenGroup, { position: [0, 1, 0] });
    const dynamicRoot = new THREE.Group();
    dynamicRoot.name = 'dynamic-root';
    scene.add(dynamicRoot);
    const dynamicOutline = outlinedMesh(dynamicRoot, { position: [0, 0, 3] });
    return { scene, staticRoot, staticOutline, hiddenOutline, dynamicRoot, dynamicOutline };
  };

  const first = buildScene();
  const budget = new InkOutlineBudget({
    target: first.scene,
    dynamicRoots: [first.dynamicRoot],
    exclude: (object) => object.name === 'exclude-me',
  });
  const stats = budget.ingest(first.scene);
  assert.equal(stats.linesMerged, 1);
  assert.equal(stats.linesSkippedDynamic, 1);
  assert.equal(stats.linesSkippedHidden, 1);
  assert.equal(stats.buckets, 1);
  assert.equal(first.staticOutline.line.parent, null, 'static outline merged');
  assert.equal(first.hiddenOutline.line.parent, first.hiddenOutline.mesh, 'hidden outline untouched');
  assert.equal(first.hiddenOutline.line.visible, true);
  assert.equal(first.dynamicOutline.line.parent, first.dynamicOutline.mesh, 'dynamic outline untouched');
  assert.equal(first.dynamicOutline.line.visible, true);
  assert.equal(first.dynamicOutline.mesh.children.length, 1);

  // The exclude predicate blocks a named static mesh as well.
  const second = buildScene();
  second.staticOutline.mesh.name = 'exclude-me';
  const withExclude = collectInkOutlineLines(second.scene, {
    dynamicRoots: [second.dynamicRoot],
    exclude: (object) => object.name === 'exclude-me',
  });
  assert.equal(withExclude.linesSkippedDynamic, 2);
  assert.ok(!withExclude.lines.includes(second.staticOutline.line));

  // Hidden outlines can be merged on request (opt-in).
  const third = buildScene();
  const forced = new InkOutlineBudget({
    target: third.scene,
    dynamicRoots: [third.dynamicRoot],
    skipInvisible: false,
  });
  const forcedStats = forced.ingest(third.scene);
  assert.equal(forcedStats.linesMerged, 2, 'static + hidden group outline');
  assert.equal(forcedStats.linesSkippedHidden, 0);
  assert.equal(forcedStats.linesSkippedDynamic, 1);
  assert.equal(third.hiddenOutline.line.parent, null);
  assert.equal(third.hiddenOutline.line.visible, false);
  assert.equal(third.dynamicOutline.line.parent, third.dynamicOutline.mesh);
}],
  ['shouldShowInkOutline implements hysteretic thresholds; gates and normalization agree', () => {
  const t = normalizeInkOutlineLodThresholds({ hideBeyond: 30, showBelow: 22 });
  assert.deepEqual(t, { hideBeyond: 30, showBelow: 22 });
  assert.deepEqual(normalizeInkOutlineLodThresholds(), DEFAULT_INK_OUTLINE_LOD);

  assert.equal(shouldShowInkOutline(30, t, true), true, 'visible at the hide boundary');
  assert.equal(shouldShowInkOutline(30.0001, t, true), false, 'hides just beyond it');
  assert.equal(shouldShowInkOutline(25, t, false), false, 'stays hidden inside the band');
  assert.equal(shouldShowInkOutline(22, t, false), true, 'shows at the show boundary');
  assert.equal(shouldShowInkOutline(25, t, true), true, 'stays visible inside the band');
  assert.equal(shouldShowInkOutline(Number.NaN, t, true), true, 'NaN keeps state');
  assert.equal(shouldShowInkOutline(Number.POSITIVE_INFINITY, t, false), false);

  assert.equal(normalizeInkOutlineLodThresholds({ hideBeyond: 20 }).showBelow, 20, 'clamped to hideBeyond');
  assert.equal(normalizeInkOutlineLodThresholds({ hideBeyond: 50, showBelow: 45 }).showBelow, 45);
  assert.throws(() => normalizeInkOutlineLodThresholds({ hideBeyond: -1 }), RangeError);
  assert.throws(() => normalizeInkOutlineLodThresholds({ showBelow: Number.NaN }), RangeError);

  const gate = new InkOutlineLodGate(t);
  assert.equal(gate.isVisible, true);
  assert.equal(gate.update(31), false);
  assert.equal(gate.update(25), false);
  assert.equal(gate.update(22), true);
  assert.equal(gate.update(25), true);
  assert.equal(gate.update(31), false);
  assert.equal(gate.reset(), true);

  const initiallyHidden = new InkOutlineLodGate(t, false);
  assert.equal(initiallyHidden.update(25), false);
  assert.equal(initiallyHidden.update(20), true);
  assert.equal(initiallyHidden.reset(), false);
}],
  ['InkOutlineLodController toggles live outlines by camera distance with hysteresis and resets', () => {
  const scene = new THREE.Scene();
  const near = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  near.position.set(0, 0, 85);
  scene.add(near);
  const far = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  far.position.set(0, 0, 0);
  scene.add(far);
  const dangling = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  // Not added to any parent: must be ignored by update().

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 0, 100);
  camera.updateMatrixWorld(true);

  const controller = new InkOutlineLodController([near, far, dangling], { hideBeyond: 30, showBelow: 22 });
  assert.equal(controller.lineCount, 3);
  assert.deepEqual(controller.thresholds, { hideBeyond: 30, showBelow: 22 });

  // camera z=100 → near distance 15, far distance 100.
  let result = controller.update(camera);
  assert.deepEqual(result, { visible: 1, hidden: 1, changed: 1 });
  assert.equal(near.visible, true);
  assert.equal(far.visible, false);
  assert.equal(dangling.visible, true, 'detached line untouched');
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 1, changed: 0 }, 'second update is a no-op');

  camera.position.z = 72; // near 13, far 72
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 1, changed: 0 });

  camera.position.z = 20; // near 65 (hide), far 20 (show again below showBelow)
  camera.updateMatrixWorld(true);
  result = controller.update(camera);
  assert.deepEqual(result, { visible: 1, hidden: 1, changed: 2 });
  assert.equal(near.visible, false);
  assert.equal(far.visible, true);

  camera.position.z = 25; // far 25: inside the band while visible → stays visible
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 1, changed: 0 }, 'hysteresis keeps far visible');

  camera.position.z = 32; // far 32 > hideBeyond → hides
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 0, hidden: 2, changed: 1 });
  assert.equal(far.visible, false);

  camera.position.z = 25; // far 25: inside the band while hidden → stays hidden
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 0, hidden: 2, changed: 0 }, 'hysteresis keeps far hidden');

  controller.reset();
  assert.equal(near.visible, true);
  assert.equal(far.visible, true);

  camera.position.z = 100;
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 1, changed: 1 });

  const noThresholds = new InkOutlineLodController([near]);
  assert.deepEqual(noThresholds.thresholds, DEFAULT_INK_OUTLINE_LOD);
  assert.equal(noThresholds.lineCount, 1);
}],
  ['InkOutlineLodController.addLines tracks async-loaded outlines once and honours current visibility', () => {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 0, 100);
  camera.updateMatrixWorld(true);
  const scene = new THREE.Scene();
  const first = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  first.position.set(0, 0, 0);
  scene.add(first);
  const controller = new InkOutlineLodController([first], { hideBeyond: 30, showBelow: 22 });
  assert.deepEqual(controller.update(camera), { visible: 0, hidden: 1, changed: 1 });

  // Simulates the async Examinator-III GLB: it turns to watch the sovereign, so
  // it stays a live child and enters LOD only after its loader resolves.
  const asyncLine = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  asyncLine.position.set(0, 0, 95); // distance 5 → visible
  scene.add(asyncLine);
  assert.equal(controller.addLines([first, asyncLine, asyncLine]), 1, 'dedupes against tracked and own input');
  assert.equal(controller.lineCount, 2);
  // `asyncLine` starts from its own current `visible` flag, so it is already on.
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 1, changed: 0 });
  assert.equal(asyncLine.visible, true);
  assert.equal(first.visible, false);

  // A line that was hidden when added starts hidden and only wakes below showBelow.
  const hiddenAtAdd = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), inkMaterial);
  hiddenAtAdd.position.set(0, 0, 75); // distance 25: inside the hysteresis band, hidden
  hiddenAtAdd.visible = false;
  scene.add(hiddenAtAdd);
  assert.equal(controller.addLines([hiddenAtAdd]), 1);
  assert.deepEqual(controller.update(camera), { visible: 1, hidden: 2, changed: 0 });
  assert.equal(hiddenAtAdd.visible, false);
  camera.position.set(0, 0, 80); // distance 20 < showBelow → wakes up
  camera.updateMatrixWorld(true);
  assert.deepEqual(controller.update(camera), { visible: 2, hidden: 1, changed: 1 });
  assert.equal(hiddenAtAdd.visible, true);
}],
  ['ingest is incremental and idempotent; dispose removes buckets and blocks further ingest', () => {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const first = outlinedMesh(root, { position: [0, 0, 0] });
  const second = outlinedMesh(root, { position: [1, 0, 0], geometry: new THREE.ConeGeometry(0.6, 1.3, 6) });
  scene.updateMatrixWorld(true);
  const initialVertices = budgetVertexCount(first.line, second.line);

  const budget = new InkOutlineBudget({ target: scene });
  const s1 = budget.ingest(root);
  assert.deepEqual(
    { linesMerged: s1.linesMerged, buckets: s1.buckets, vertices: s1.vertices },
    { linesMerged: 2, buckets: 1, vertices: initialVertices },
  );
  const merged = budget.mergedLines[0];
  const geometryAfterFirst = merged.geometry;

  const s2 = budget.ingest(root);
  assert.equal(s2.linesMerged, 2, 'no double counting');
  assert.equal(s2.buckets, 1);
  assert.equal(s2.vertices, initialVertices);
  assert.equal(budget.mergedLines.length, 1);
  assert.equal(budget.mergedLines[0], merged, 'same bucket object reused');
  assert.equal(merged.geometry, geometryAfterFirst, 'no geometry churn without new outlines');

  // A mesh added after the first ingest (async GLB / late build) is merged on the next pass.
  const late = outlinedMesh(root, { position: [2, 1, 0], geometry: new THREE.CylinderGeometry(0.4, 0.4, 1, 6) });
  scene.updateMatrixWorld(true);
  const lateVertices = late.line.geometry.getAttribute('position').count;
  const s3 = budget.ingest(root);
  assert.equal(s3.linesMerged, 3);
  assert.equal(s3.buckets, 1, 'late outline joins the same bucket');
  assert.equal(s3.vertices, initialVertices + lateVertices);
  assert.equal(budget.mergedLines.length, 1);
  assert.equal(budget.mergedLines[0], merged);
  assert.notEqual(merged.geometry, geometryAfterFirst, 'bucket geometry replaced');
  assert.equal(merged.geometry.getAttribute('position').count, initialVertices + lateVertices);
  assert.equal(late.line.parent, null);
  assert.equal(late.line.visible, false);

  // Empty / null roots are a no-op and never throw.
  assert.equal(budget.ingest([]).linesMerged, 3);
  assert.equal(budget.ingest([null, undefined, false]).linesMerged, 3);

  // dispose: buckets removed from target, stats reset, final.
  budget.dispose();
  assert.equal(budget.mergedLines.length, 0);
  assert.equal(budget.bucketCount, 0);
  assert.equal(budget.stats.buckets, 0);
  assert.equal(budget.stats.linesMerged, 0);
  assert.equal(merged.parent, null);
  assert.throws(() => budget.ingest(root), /after dispose/);
  budget.dispose(); // idempotent

  // keepSourceGeometry keeps the EdgesGeometry for callers that still draw it.
  const scene2 = new THREE.Scene();
  const root2 = new THREE.Group();
  scene2.add(root2);
  const kept = outlinedMesh(root2, { position: [0, 0, 0] });
  let keptDisposed = false;
  kept.line.geometry.addEventListener('dispose', () => {
    keptDisposed = true;
  });
  const keeper = new InkOutlineBudget({ target: scene2, keepSourceGeometry: true });
  keeper.ingest(root2);
  assert.equal(kept.line.parent, null);
  assert.equal(keptDisposed, false);
  assert.equal(keeper.stats.linesMerged, 1);
}],
];









function budgetVertexCount(...lines: THREE.LineSegments[]): number {
  let total = 0;
  for (const line of lines) total += line.geometry.getAttribute('position').count;
  return total;
}

test('inkOutlineBudget.test.ts — 9 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'inkOutlineBudget.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
