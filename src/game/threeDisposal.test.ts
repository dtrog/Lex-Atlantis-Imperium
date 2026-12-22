import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { disposeSceneResources } from '../components/scene3d/disposeSceneResources';
import {
  retireLostCinematicRenderer,
  shadowizeLight,
} from '../components/scene3d/atmosphere';

test('disposeSceneResources releases scene geometries, materials and textures exactly once', () => {
  const scene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const texture = new THREE.Texture();
  const material = new THREE.MeshStandardMaterial({ map: texture });

  // Two meshes share one geometry/material/texture, as set dressing often does.
  scene.add(new THREE.Mesh(geometry, material));
  scene.add(new THREE.Mesh(geometry, material));

  let geometryDisposals = 0;
  let materialDisposals = 0;
  let textureDisposals = 0;
  geometry.addEventListener('dispose', () => {
    geometryDisposals += 1;
  });
  material.addEventListener('dispose', () => {
    materialDisposals += 1;
  });
  texture.addEventListener('dispose', () => {
    textureDisposals += 1;
  });

  disposeSceneResources(scene);

  assert.equal(geometryDisposals, 1, 'shared geometry disposed once');
  assert.equal(materialDisposals, 1, 'shared material disposed once');
  assert.equal(textureDisposals, 1, 'material texture disposed once');
});

test('disposeSceneResources walks nested groups and material arrays', () => {
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(0.5, 8, 6);
  const first = new THREE.MeshBasicMaterial();
  const second = new THREE.MeshBasicMaterial();
  const mesh = new THREE.Mesh(geometry, [first, second]);
  group.add(mesh);
  scene.add(group);

  let geometryDisposals = 0;
  let materialDisposals = 0;
  geometry.addEventListener('dispose', () => {
    geometryDisposals += 1;
  });
  first.addEventListener('dispose', () => {
    materialDisposals += 1;
  });
  second.addEventListener('dispose', () => {
    materialDisposals += 1;
  });

  disposeSceneResources(scene);

  assert.equal(geometryDisposals, 1);
  assert.equal(materialDisposals, 2, 'both materials in the array are released');
});

test('disposeSceneResources releases the shadow target of a shadow-casting light', () => {
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xffffff, 1);
  shadowizeLight(key, { size: 1024 });
  scene.add(key);

  let shadowDisposals = 0;
  const original = key.shadow.dispose.bind(key.shadow);
  key.shadow.dispose = () => {
    shadowDisposals += 1;
    original();
  };

  disposeSceneResources(scene);

  assert.equal(shadowDisposals, 1, 'the 1024² shadow render target is released on remount');
});

test('retireLostCinematicRenderer disposes a lost context and keeps a live one', () => {
  const calls: string[] = [];
  const makeRenderer = (lost: boolean) =>
    ({
      getContext: () => ({ isContextLost: () => lost }),
      dispose: () => calls.push('dispose'),
      forceContextLoss: () => calls.push('forceContextLoss'),
    }) as unknown as THREE.WebGLRenderer;

  const lost = makeRenderer(true);
  assert.equal(retireLostCinematicRenderer(lost), null);
  assert.deepEqual(calls, ['dispose', 'forceContextLoss'], 'a dead context is dropped and released');

  calls.length = 0;
  const alive = makeRenderer(false);
  assert.equal(retireLostCinematicRenderer(alive), alive);
  assert.deepEqual(calls, [], 'a healthy renderer is reused untouched');
});
