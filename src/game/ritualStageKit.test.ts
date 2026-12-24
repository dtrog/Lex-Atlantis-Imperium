// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  addInkOutline,
  createInkOutlineMaterial,
} from '../components/scene3d/inkOutline';
import { heirOverlayLabel } from './madchenEngine';
import type { DynastyHeir } from './types';

const read = (file: string) => readFileSync(file, 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Ink Stage Kit adds an EdgesGeometry LineSegments child per mesh and skips software GL', () => {
  const root = new THREE.Group();
  const first = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const second = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  root.add(first, new THREE.Group());
  root.children[1].add(second);

  const material = createInkOutlineMaterial();
  assert.equal(material.color.getHex(), 0x05060b);
  assert.equal(material.opacity, 0.68);
  assert.equal(material.depthWrite, false);

  const added = addInkOutline(root, { material });
  assert.equal(added, 2);
  const line = first.children.find((child) => child instanceof THREE.LineSegments);
  assert.ok(line instanceof THREE.LineSegments);
  assert.equal(line.material, material);
  assert.equal(line.renderOrder, 2);
  assert.ok(line.geometry instanceof THREE.EdgesGeometry);

  const untouched = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const software = addInkOutline(untouched, { isSoftwareGl: true });
  assert.equal(software, 0);
  assert.equal(untouched.children.length, 0);
}],
  ['both rite chambers use the shared Ink Stage Kit, skip it on software GL, and drop the softening wash', () => {
  for (const file of ['src/components/DomusCeremony3D.tsx', 'src/components/EugenicsExperiment3D.tsx']) {
    const source = read(file);
    assert.ok(source.includes('addInkOutline(scene, { isSoftwareGl })'), `${file}: clears the whole stage`);
    assert.ok(source.includes("container.dataset.inkStageLines = String(inkLines)"), `${file}: exposes the count`);
    assert.ok(source.includes('detectSoftwareWebGL'), `${file}: detects software GL`);
    assert.ok(!source.includes('CinematicOverlay'), `${file}: no softening overlay`);
  }
  const domus = read('src/components/DomusCeremony3D.tsx');
  assert.ok(domus.includes('new THREE.PerspectiveCamera(40, 1, 0.1, 100)'));
  assert.ok(domus.includes('camera.position.set(0, 3.2, 9.5)'));
  assert.ok(domus.includes('camera.lookAt(0, 1.45, 0.55)'));
  for (const map of ['/textures/basalt_ashlar.jpg', '/textures/marble_opus.jpg', '/textures/oxblood_damask.jpg']) {
    assert.ok(domus.includes(map), `domus maps ${map}`);
  }
  const eugenics = read('src/components/EugenicsExperiment3D.tsx');
  assert.ok(eugenics.includes('new THREE.PerspectiveCamera(42, 1, 0.1, 100)'));
  assert.ok(eugenics.includes('camera.position.set(0, 4.0, 10.2)'));
  assert.ok(eugenics.includes('/textures/basalt_ashlar.jpg'));
  assert.ok(eugenics.includes('/textures/gilded_bronze.jpg'));
  assert.ok(eugenics.includes('scale: 1.25'), 'the progeny is large enough to read in the frame');
}],
  ['office cast scale and the Mädchen silhouette are wired in the rig factory', () => {
  const rig = read('src/components/scene3d/rigFactory.ts');
  assert.ok(rig.includes('export const HUMANOID_RIG_HEIGHT = 1.28;'));
  for (const token of ['madchen_sash', 'madchen_braid', '0x7ce0c9', '0x14161f']) {
    assert.ok(rig.includes(token), `rig factory includes ${token}`);
  }
  const domus = read('src/components/DomusCeremony3D.tsx');
  for (const token of ['sovereign: 1.48', 'councillor: 1.42', 'citizen: 1.4', 'daisY', 'laurel']) {
    assert.ok(domus.includes(token), `domus cast includes ${token}`);
  }
}],
  ['the world heir label reads Mädchen once enrolled and Elite at graduation', () => {
  const base = { doctrineFocus: 'Martial' } as Pick<DynastyHeir, 'doctrineFocus' | 'madchen'>;
  assert.equal(heirOverlayLabel(base), 'Heir · Martial');
  assert.equal(
    heirOverlayLabel({ ...base, madchen: { enrolled: true, trainingCycles: 1, graduated: false } }),
    'Mädchen · Martial',
  );
  assert.equal(
    heirOverlayLabel({ ...base, madchen: { enrolled: true, trainingCycles: 3, graduated: true } }),
    'Mädchen · Elite · Martial',
  );
  const world = read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes('heirOverlayLabel(heir)'), 'world uses the helper');
  assert.ok(world.includes('heir.madchen?.enrolled ? 0.86 : 0.68'), 'enrolled heirs stand taller on the overview');
}],
  ['the stage E2Es read the ink-line count on the hardware path', () => {
  const domus = read('tests/e2e/domus-ceremonies.mjs');
  assert.ok(domus.includes('data-ink-stage-lines'));
  assert.ok(domus.includes('inkLines > 0'));
  const eugenics = read('tests/e2e/eugenics-cinematic.mjs');
  assert.ok(eugenics.includes('data-ink-stage-lines'));
  assert.ok(eugenics.includes('inkLines > 0'));
}],
];





test('ritualStageKit.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'ritualStageKit.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
