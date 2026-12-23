import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ActorAnimController,
  BEAST_ARCHETYPE_PRESETS,
  CombatVfxManager,
  HUMANOID_ARCHETYPE_PRESETS,
  THEME_RIG_PALETTES,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  prefersReducedMotion,
  type AttackVariant,
  type BeastArchetype,
  type HumanoidArchetype,
  type RigWeaponKind,
  type VisualThemeId,
} from '../components/scene3d/index';

const ALL_HUMANOID_ARCHETYPES = Object.keys(
  HUMANOID_ARCHETYPE_PRESETS,
) as HumanoidArchetype[];
const ALL_BEAST_ARCHETYPES = Object.keys(
  BEAST_ARCHETYPE_PRESETS,
) as BeastArchetype[];
const ALL_THEMES = Object.keys(THEME_RIG_PALETTES) as VisualThemeId[];
const ALL_WEAPONS: RigWeaponKind[] = [
  'sword',
  'trident',
  'halberd',
  'axe',
  'scroll',
  'staff',
  'none',
];
const ALL_ATTACK_VARIANTS: AttackVariant[] = ['slash', 'thrust', 'slam', 'cast'];

test('rigFactory builds all 22 humanoid and 4 beast archetypes grounded at y=0 with exact joint hierarchy', () => {
  assert.equal(ALL_HUMANOID_ARCHETYPES.length, 22);
  assert.equal(ALL_BEAST_ARCHETYPES.length, 4);

  for (const archetype of ALL_HUMANOID_ARCHETYPES) {
    const rig = buildArticulatedHumanoid({
      archetype,
      castShadow: true,
      receiveShadow: true,
    });

    assert.equal(rig.kind, 'humanoid');
    assert.deepEqual(rig.root.scale.toArray(), [1, 1, 1]);

    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      Math.abs(box.min.y) < 1e-4,
      `${archetype} min.y=${box.min.y} expected ~0`,
    );

    const p = rig.parts;
    assert.equal(p.pelvis.parent, rig.root);
    assert.equal(p.torso.parent, p.pelvis);
    assert.equal(p.head.parent, p.torso);
    assert.equal(p.leftArm.parent, p.torso);
    assert.equal(p.rightArm.parent, p.torso);
    assert.equal(p.leftLeg.parent, p.pelvis);
    assert.equal(p.rightLeg.parent, p.pelvis);
    assert.ok(p.cloak && p.cloak.parent === p.torso);

    assert.ok(rig.materials.length > 0);
    for (const mat of rig.materials) {
      assert.ok(
        rig.baseEmissive.has(mat),
        `${archetype} missing baseEmissive entry`,
      );
      assert.ok(rig.baseMaterialState.has(mat));
    }

    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        assert.equal(obj.castShadow, true);
        assert.equal(obj.receiveShadow, true);
      }
    });

    rig.dispose();
  }

  for (const archetype of ALL_BEAST_ARCHETYPES) {
    const rig = buildArticulatedBeast({ archetype });
    assert.equal(rig.kind, 'beast');
    assert.deepEqual(rig.root.scale.toArray(), [1, 1, 1]);

    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      Math.abs(box.min.y) < 1e-4,
      `${archetype} min.y=${box.min.y} expected ~0`,
    );

    const p = rig.parts;
    assert.equal(p.pelvis.parent, rig.root);
    assert.equal(p.torso.parent, p.pelvis);
    assert.equal(p.head.parent, p.torso);
    assert.ok(p.tail && p.tail.parent === p.torso);
    assert.ok(p.beastLegs && p.beastLegs.length === 4);
    for (const leg of p.beastLegs) {
      assert.equal(leg.parent, p.pelvis);
    }

    assert.ok(rig.materials.length > 0);
    for (const mat of rig.materials) {
      assert.ok(rig.baseEmissive.has(mat));
    }

    rig.dispose();
  }
});

test('rigFactory supports themes, genders, weapons, shields, halos, material isolation, and idempotent dispose', () => {
  for (const visualTheme of ALL_THEMES) {
    for (const gender of ['male', 'female'] as const) {
      const rig = buildArticulatedHumanoid({
        archetype: 'sovereign',
        visualTheme,
        gender,
      });
      assert.ok(rig.parts.halo, `sovereign ${visualTheme} should have halo`);
      const box = new THREE.Box3().setFromObject(rig.root);
      assert.ok(Math.abs(box.min.y) < 1e-4);
      rig.dispose();
    }
  }

  for (const weaponKind of ALL_WEAPONS) {
    const rig = buildArticulatedHumanoid({
      archetype: 'praetorian',
      weaponKind,
      hasShield: weaponKind !== 'none',
    });
    if (weaponKind === 'none') {
      assert.equal(rig.parts.weapon, undefined);
      assert.equal(rig.parts.shield, undefined);
    } else {
      assert.ok(rig.parts.weapon);
      assert.equal(rig.parts.weapon.parent, rig.parts.rightArm);
      assert.ok(rig.parts.shield);
      assert.equal(rig.parts.shield.parent, rig.parts.leftArm);
    }
    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      Math.abs(box.min.y) < 1e-4,
      `weapon ${weaponKind} min.y=${box.min.y}`,
    );
    rig.dispose();
  }

  // Per-rig material isolation
  const rigA = buildArticulatedHumanoid({ archetype: 'murmillo' });
  const rigB = buildArticulatedHumanoid({ archetype: 'murmillo' });
  for (const mat of rigA.materials) {
    assert.equal(rigB.materials.includes(mat), false);
  }

  // Idempotent dispose() tracking
  let matDisposeCount = 0;
  let geoDisposeCount = 0;
  const seenGeos = new Set<THREE.BufferGeometry>();
  for (const mat of rigA.materials) {
    const orig = mat.dispose.bind(mat);
    mat.dispose = () => {
      matDisposeCount++;
      orig();
    };
  }
  rigA.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !seenGeos.has(obj.geometry)) {
      seenGeos.add(obj.geometry);
      const orig = obj.geometry.dispose.bind(obj.geometry);
      obj.geometry.dispose = () => {
        geoDisposeCount++;
        orig();
      };
    }
  });

  rigA.dispose();
  rigA.dispose(); // repeat call must be a no-op
  assert.equal(matDisposeCount, rigA.materials.length);
  assert.equal(geoDisposeCount, seenGeos.size);
  rigB.dispose();
});

test('ActorAnimController drives distinct time-varying joint deltas across all 5 states and 4 attack variants for humanoid and beast rigs', () => {
  const humanoid = buildArticulatedHumanoid({ archetype: 'sovereign' });
  const hCtrl = new ActorAnimController(humanoid);

  // Idle varies over time
  hCtrl.setState('idle');
  hCtrl.update(0.03, 0.2);
  const idleY1 = humanoid.parts.pelvis.position.y;
  const idleHead1 = humanoid.parts.head.rotation.y;
  hCtrl.update(0.03, 1.1);
  const idleY2 = humanoid.parts.pelvis.position.y;
  const idleHead2 = humanoid.parts.head.rotation.y;
  assert.ok(
    Math.abs(idleY2 - idleY1) > 1e-4 || Math.abs(idleHead2 - idleHead1) > 1e-4,
    'idle should vary over time',
  );

  // Move produces strong leg/arm stride
  hCtrl.reset();
  hCtrl.setState('move');
  for (let i = 0; i < 10; i++) hCtrl.update(0.03, i * 0.03 + 0.15);
  const moveLegA = humanoid.parts.leftLeg.rotation.x;
  for (let i = 0; i < 8; i++) hCtrl.update(0.03, 0.45 + i * 0.03);
  const moveLegB = humanoid.parts.leftLeg.rotation.x;
  assert.ok(Math.abs(moveLegA) > 0.05);
  assert.ok(Math.abs(moveLegB - moveLegA) > 0.05);

  // All 4 attack variants produce distinct peak poses
  const variantSignatures: number[] = [];
  for (const variant of ALL_ATTACK_VARIANTS) {
    hCtrl.reset();
    hCtrl.setState('attack', { variant });
    for (let i = 0; i < 8; i++) hCtrl.update(0.03, i * 0.03);
    const sig =
      Math.abs(humanoid.parts.rightArm.rotation.x) * 1.1 +
      Math.abs(humanoid.parts.rightArm.position.z) * 5.0 +
      Math.abs(humanoid.parts.leftArm.rotation.x) * 1.3 +
      Math.abs(humanoid.parts.torso.rotation.y) * 1.7 +
      Math.abs(humanoid.parts.leftArm.rotation.z) * 2.1;
    assert.ok(sig > 0.2, `${variant} should move joints noticeably`);
    variantSignatures.push(sig);
  }
  assert.ok(
    new Set(variantSignatures.map((v) => v.toFixed(3))).size >= 3,
    'attack variants should produce distinct joint signatures',
  );

  // Hit boosts emissive intensity and decays
  hCtrl.reset();
  const baseEmissives = humanoid.materials.map((m) =>
    m instanceof THREE.MeshStandardMaterial ? m.emissiveIntensity : 0,
  );
  hCtrl.setState('hit', { hitColor: 0xff2200 });
  hCtrl.update(0.04, 0.04);
  hCtrl.update(0.04, 0.08);
  const hitMax = Math.max(
    ...humanoid.materials.map((m, idx) =>
      m instanceof THREE.MeshStandardMaterial
        ? m.emissiveIntensity - baseEmissives[idx]
        : 0,
    ),
  );
  assert.ok(hitMax > 0.4, `expected hit emissive boost, got ${hitMax}`);
  assert.ok(humanoid.parts.torso.rotation.x < -0.05);

  // Defeat collapses & stays defeated until reset()
  hCtrl.setState('defeat');
  for (let i = 0; i < 20; i++) hCtrl.update(0.04, 1 + i * 0.04);
  assert.equal(hCtrl.getState(), 'defeat');
  assert.ok(humanoid.parts.pelvis.rotation.z > 0.8);
  const defeatedY = humanoid.parts.pelvis.position.y;
  assert.ok(defeatedY > 0, `scaled rig pelvis should stay > 0 (got ${defeatedY})`);

  // Subsequent updates keep actor defeated
  hCtrl.update(0.04, 5.0);
  assert.equal(hCtrl.getState(), 'defeat');
  assert.ok(humanoid.parts.pelvis.rotation.z > 0.8);

  // Reset restores rest pose & materials
  hCtrl.reset();
  assert.equal(hCtrl.getState(), 'idle');
  assert.equal(humanoid.parts.pelvis.rotation.z, 0);
  assert.equal(humanoid.parts.pelvis.position.y, humanoid.basePelvisY);

  // Beast animation across states
  const beast = buildArticulatedBeast({ archetype: 'arena_lion' });
  const bCtrl = new ActorAnimController(beast);
  bCtrl.setState('move');
  for (let i = 0; i < 6; i++) bCtrl.update(0.03, i * 0.03 + 0.1);
  assert.ok(beast.parts.beastLegs);
  const fl = beast.parts.beastLegs[0].rotation.x;
  const fr = beast.parts.beastLegs[1].rotation.x;
  assert.ok(Math.abs(fl - fr) > 0.05, 'beast trot alternates FL/FR legs');

  bCtrl.setState('attack');
  for (let i = 0; i < 10; i++) bCtrl.update(0.03, 0.5 + i * 0.03);
  assert.ok(Math.abs(beast.parts.head.rotation.x) > 0.04);

  bCtrl.setState('defeat');
  for (let i = 0; i < 20; i++) bCtrl.update(0.04, 1 + i * 0.04);
  assert.ok(beast.parts.pelvis.rotation.z > 0.8);

  humanoid.dispose();
  beast.dispose();
});

test('ActorAnimController handles one-shot auto-return, dt clamping, hologram modulation, and reducedMotion', () => {
  assert.equal(prefersReducedMotion(), false);

  const holo = buildArticulatedHumanoid({ archetype: 'rival_hologram' });
  const ctrl = new ActorAnimController(holo);

  // dt clamping: 5.0 -> 0.05, -1.0 -> 0, NaN -> 0
  ctrl.setState('attack', { duration: 0.52, returnTo: 'idle' });
  ctrl.update(5.0, 1.0);
  assert.equal(ctrl.getSnapshot().stateTime, 0.05);
  ctrl.update(-1.0, 1.0);
  assert.equal(ctrl.getSnapshot().stateTime, 0.05);
  ctrl.update(Number.NaN, 1.0);
  assert.equal(ctrl.getSnapshot().stateTime, 0.05);

  // One-shot attack -> idle auto-return
  for (let i = 0; i < 12; i++) ctrl.update(0.05, 1.0 + i * 0.05);
  assert.equal(ctrl.getState(), 'idle');

  // One-shot hit -> move auto-return
  ctrl.setState('move');
  ctrl.update(0.03, 2.0);
  ctrl.setState('hit', { duration: 0.36, returnTo: 'move' });
  for (let i = 0; i < 10; i++) ctrl.update(0.05, 2.1 + i * 0.05);
  assert.equal(ctrl.getState(), 'move');

  // Hologram bob + scan pulse modulation
  ctrl.reset();
  ctrl.update(0.04, 0.25, false);
  const holoEmissiveA = (holo.materials[0] as THREE.MeshStandardMaterial)
    .emissiveIntensity;
  const holoPelvisA = holo.parts.pelvis.position.y;
  ctrl.update(0.04, 0.55, false);
  const holoEmissiveB = (holo.materials[0] as THREE.MeshStandardMaterial)
    .emissiveIntensity;
  const holoPelvisB = holo.parts.pelvis.position.y;
  assert.ok(Math.abs(holoEmissiveA - holoEmissiveB) > 1e-3);
  assert.ok(Math.abs(holoPelvisA - holoPelvisB) > 1e-4);

  // Reduced motion attenuates stride excursion while completing one-shot
  const normalRig = buildArticulatedHumanoid({ archetype: 'citadel_sentinel' });
  const reducedRig = buildArticulatedHumanoid({ archetype: 'citadel_sentinel' });
  const normalCtrl = new ActorAnimController(normalRig);
  const reducedCtrl = new ActorAnimController(reducedRig);
  normalCtrl.setState('move');
  reducedCtrl.setState('move');
  for (let i = 0; i < 10; i++) {
    normalCtrl.update(0.03, i * 0.03 + 0.12, false);
    reducedCtrl.update(0.03, i * 0.03 + 0.12, true);
  }
  assert.ok(
    Math.abs(reducedRig.parts.leftLeg.rotation.x) <
      Math.abs(normalRig.parts.leftLeg.rotation.x),
  );

  reducedCtrl.setState('attack', { duration: 0.4 });
  for (let i = 0; i < 10; i++) reducedCtrl.update(0.05, 1 + i * 0.05, true);
  assert.equal(reducedCtrl.getState(), 'idle');

  holo.dispose();
  normalRig.dispose();
  reducedRig.dispose();
});

test('CombatVfxManager spawns, animates, caps pool, expires, and disposes all GPU resources cleanly', () => {
  const scene = new THREE.Scene();
  const createdTextures: THREE.DataTexture[] = [];
  let disposedTexCount = 0;

  const vfx = new CombatVfxManager(scene, {
    maxActive: 8,
    createCalloutTexture: () => {
      const tex = new THREE.DataTexture(
        new Uint8Array([255, 255, 255, 255]),
        1,
        1,
      );
      const origDispose = tex.dispose.bind(tex);
      tex.dispose = () => {
        disposedTexCount++;
        origDispose();
      };
      createdTextures.push(tex);
      return tex;
    },
  });

  let impactCalls = 0;
  vfx.spawnSlashArc({ origin: [0, 1, 0], element: 'imperial', duration: 0.28 });
  vfx.spawnProjectile({
    from: [0, 1, 0],
    to: [2, 1, 0],
    element: 'volt',
    duration: 0.24,
    onImpact: () => {
      impactCalls++;
    },
  });
  vfx.spawnHitBurst({
    position: [2, 1, 0],
    element: 'pyro',
    count: 12,
    duration: 0.3,
  });
  vfx.spawnShockwaveRing({
    position: [2, 0.05, 0],
    element: 'cryo',
    maxRadius: 2.0,
    duration: 0.32,
  });
  vfx.spawnFloatingCallout({
    position: [2, 1.5, 0],
    text: '-42',
    duration: 0.35,
  });

  assert.equal(vfx.getActiveCount(), 5);
  assert.equal(scene.children.length, 5);

  const hitPoints = scene.children.find(
    (c): c is THREE.Points => c instanceof THREE.Points,
  )!;
  const ringMesh = scene.children.find(
    (c) => c.name === 'vfx_shockwave_ring',
  )!;
  const calloutSprite = scene.children.find(
    (c): c is THREE.Sprite => c instanceof THREE.Sprite,
  )!;

  const initialParticleX = (
    hitPoints.geometry.getAttribute('position') as THREE.BufferAttribute
  ).getX(0);
  const initialRingScale = ringMesh.scale.x;
  const initialCalloutY = calloutSprite.position.y;

  // Step a few frames (including dt clamping test)
  vfx.update(0.04);
  vfx.update(0.04);

  const updatedParticleX = (
    hitPoints.geometry.getAttribute('position') as THREE.BufferAttribute
  ).getX(0);
  assert.notEqual(updatedParticleX, initialParticleX);
  assert.ok(ringMesh.scale.x > initialRingScale);
  assert.ok(calloutSprite.position.y > initialCalloutY);

  // Advance until all 5 expire
  for (let i = 0; i < 12; i++) vfx.update(0.04);
  assert.equal(impactCalls, 1);
  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(scene.children.length, 0);
  assert.equal(disposedTexCount, 1);

  // Headless fallback callout without createCalloutTexture
  const headlessScene = new THREE.Scene();
  const cappedVfx = new CombatVfxManager(headlessScene, { maxActive: 3 });
  for (let i = 0; i < 5; i++) {
    cappedVfx.spawnFloatingCallout({ position: [i, 1, 0], text: `HIT ${i}` });
  }
  assert.equal(cappedVfx.getActiveCount(), 3);
  assert.equal(headlessScene.children.length, 3);

  // Spy on remaining tracked resources and verify full dispose()
  const trackedGeos = new Set<THREE.BufferGeometry>();
  const trackedMats = new Set<THREE.Material>();
  let geoDisposes = 0;
  let matDisposes = 0;

  vfx.spawnProjectile({ from: [0, 0, 0], to: [1, 0, 0], duration: 1.0 });
  vfx.spawnHitBurst({ position: [0, 1, 0], duration: 1.0 });
  vfx.spawnShockwaveRing({ position: [0, 0, 0], duration: 1.0 });
  vfx.spawnFloatingCallout({ position: [0, 1, 0], text: 'CRIT', duration: 1.0 });

  scene.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Line
    ) {
      if (obj.geometry && !trackedGeos.has(obj.geometry)) {
        trackedGeos.add(obj.geometry);
        const orig = obj.geometry.dispose.bind(obj.geometry);
        obj.geometry.dispose = () => {
          geoDisposes++;
          orig();
        };
      }
      const m = obj.material as THREE.Material;
      if (m && !trackedMats.has(m)) {
        trackedMats.add(m);
        const orig = m.dispose.bind(m);
        m.dispose = () => {
          matDisposes++;
          orig();
        };
      }
    } else if (obj instanceof THREE.Sprite) {
      const m = obj.material;
      if (m && !trackedMats.has(m)) {
        trackedMats.add(m);
        const orig = m.dispose.bind(m);
        m.dispose = () => {
          matDisposes++;
          orig();
        };
      }
    }
  });

  vfx.dispose();
  vfx.dispose(); // idempotent

  assert.equal(vfx.getStats().isDisposed, true);
  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(scene.children.length, 0);
  assert.equal(disposedTexCount, 2);
  assert.equal(matDisposes, trackedMats.size);
  assert.equal(geoDisposes, trackedGeos.size);

  // Post-dispose safety
  vfx.spawnSlashArc({ origin: [0, 0, 0] });
  vfx.update(0.04);
  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(scene.children.length, 0);

  cappedVfx.dispose();
});

function assertAllTransformsFinite(root: THREE.Object3D, label: string): void {
  root.traverse((obj) => {
    for (const v of [
      obj.position.x,
      obj.position.y,
      obj.position.z,
      obj.rotation.x,
      obj.rotation.y,
      obj.rotation.z,
      obj.scale.x,
      obj.scale.y,
      obj.scale.z,
    ]) {
      assert.ok(Number.isFinite(v), `${label} non-finite transform on ${obj.name}: ${v}`);
    }
  });
}

test('rigFactory, ActorAnimController, and CombatVfxManager guard NaN/Infinity numeric options', () => {
  // 1. rigFactory NaN / Infinity scale guards
  for (const badScale of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const hRig = buildArticulatedHumanoid({ archetype: 'sovereign', scale: badScale });
    assert.ok(Number.isFinite(hRig.scale) && hRig.scale >= 0.25);
    assertAllTransformsFinite(hRig.root, `humanoid scale=${badScale}`);
    const hBox = new THREE.Box3().setFromObject(hRig.root);
    assert.ok(Math.abs(hBox.min.y) < 1e-4, `humanoid bad scale min.y=${hBox.min.y}`);
    hRig.dispose();

    const bRig = buildArticulatedBeast({ archetype: 'arena_lion', scale: badScale });
    assert.ok(Number.isFinite(bRig.scale) && bRig.scale >= 0.25);
    assertAllTransformsFinite(bRig.root, `beast scale=${badScale}`);
    const bBox = new THREE.Box3().setFromObject(bRig.root);
    assert.ok(Math.abs(bBox.min.y) < 1e-4, `beast bad scale min.y=${bBox.min.y}`);
    bRig.dispose();
  }

  // 2. ActorAnimController NaN / Infinity duration & option guards
  const rig = buildArticulatedHumanoid({ archetype: 'murmillo' });
  const ctrl = new ActorAnimController(rig, {
    attackDuration: Number.NaN,
    hitDuration: Number.POSITIVE_INFINITY,
    defeatDuration: Number.NaN,
    phaseOffset: Number.NaN,
  });

  ctrl.setState('attack', { duration: Number.NaN });
  ctrl.update(0.016, 1.0);
  assertAllTransformsFinite(rig.root, 'attack duration=NaN');
  assert.ok(Number.isFinite(ctrl.getSnapshot().progress));
  for (let i = 0; i < 20; i++) ctrl.update(0.05, 1.1 + i * 0.05);
  assert.equal(ctrl.getState(), 'idle', 'attack with NaN duration must auto-return to idle');

  ctrl.setState('hit', {
    duration: Number.POSITIVE_INFINITY,
    hitColor: Number.NaN,
    returnTo: 'move',
  });
  ctrl.update(0.03, 2.0);
  assertAllTransformsFinite(rig.root, 'hit duration=Infinity');
  for (let i = 0; i < 20; i++) ctrl.update(0.05, 2.1 + i * 0.05);
  assert.equal(ctrl.getState(), 'move', 'hit with Infinity duration must auto-return to move');

  // Same-state duration update with NaN must also sanitize
  ctrl.setState('attack', { duration: 0.4 });
  ctrl.setState('attack', { duration: Number.NaN });
  for (let i = 0; i < 20; i++) ctrl.update(0.05, 3.0 + i * 0.05);
  assert.equal(ctrl.getState(), 'idle');
  rig.dispose();

  // 3. CombatVfxManager NaN / Infinity maxActive & spawn options
  const scene = new THREE.Scene();
  const vfx = new CombatVfxManager(scene, { maxActive: Number.NaN });

  for (let i = 0; i < 60; i++) {
    vfx.spawnSlashArc({
      origin: [Number.NaN, 1, Number.POSITIVE_INFINITY],
      directionYaw: Number.NaN,
      scale: Number.NaN,
      duration: Number.NaN,
    });
  }
  assert.equal(vfx.getActiveCount(), 48, 'maxActive: NaN should fall back to 48');
  assert.equal(scene.children.length, 48);

  // Drain all 48 slash arcs cleanly
  for (let i = 0; i < 20; i++) vfx.update(0.05);
  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(scene.children.length, 0);

  // Spawn all 5 VFX types with NaN / Infinity options and verify expiration back to 0
  let impacted = 0;
  vfx.spawnSlashArc({
    origin: [0, 1, 0],
    duration: Number.NaN,
    scale: Number.POSITIVE_INFINITY,
    directionYaw: Number.NaN,
  });
  vfx.spawnProjectile({
    from: [0, 1, Number.NaN],
    to: [2, 1, 0],
    speed: Number.NaN,
    duration: Number.NaN,
    arcHeight: Number.POSITIVE_INFINITY,
    onImpact: () => {
      impacted++;
    },
  });
  vfx.spawnHitBurst({
    position: [1, 1, 0],
    count: Number.NaN,
    speed: Number.NaN,
    duration: Number.POSITIVE_INFINITY,
  });
  vfx.spawnShockwaveRing({
    position: [0, 0, 0],
    maxRadius: Number.NaN,
    duration: Number.NaN,
  });
  vfx.spawnFloatingCallout({
    position: [0, 1.5, 0],
    text: 'GUARD',
    duration: Number.NaN,
    riseDistance: Number.NaN,
    scale: Number.POSITIVE_INFINITY,
  });

  assert.equal(vfx.getActiveCount(), 5);
  vfx.update(0.04);
  for (const child of scene.children) {
    assertAllTransformsFinite(child, 'VFX NaN/Infinity options');
  }
  for (let i = 0; i < 40; i++) vfx.update(0.05);
  assert.equal(impacted, 1);
  assert.equal(vfx.getActiveCount(), 0, 'all NaN/Infinity VFX should expire cleanly');
  assert.equal(scene.children.length, 0);

  vfx.dispose();
});

test('rigFactory differentiates spouse gender/mood and heir focus/madchen rigs', () => {
  const spouseF = buildArticulatedHumanoid({ archetype: 'spouse', gender: 'female', mood: 'content' });
  const spouseM = buildArticulatedHumanoid({ archetype: 'spouse', gender: 'male', mood: 'vengeful' });
  assert.ok(spouseF.parts.halo);
  assert.ok(spouseM.parts.halo);
  const fCloak = (spouseF.parts.cloak?.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  const mCloak = (spouseM.parts.cloak?.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  assert.notEqual(fCloak.color.getHex(), mCloak.color.getHex());
  assert.ok(Math.abs(new THREE.Box3().setFromObject(spouseF.root).min.y) < 1e-4);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(spouseM.root).min.y) < 1e-4);
  spouseF.dispose();
  spouseM.dispose();

  for (const focus of ['Martial', 'Jurisprudence', 'Intrigue', 'Commerce'] as const) {
    const heir = buildArticulatedHumanoid({ archetype: 'heir', gender: 'male', doctrineFocus: focus });
    assert.ok(heir.parts.weapon, `heir ${focus} should carry weapon`);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(heir.root).min.y) < 1e-4);
    heir.dispose();
  }

  const madchen = buildArticulatedHumanoid({ archetype: 'heir', madchenEnrolled: true });
  assert.ok(madchen.parts.weapon, 'Madchen heir should carry halberd');
  assert.ok(madchen.parts.halo, 'Madchen heir should have halo');
  assert.ok(Math.abs(new THREE.Box3().setFromObject(madchen.root).min.y) < 1e-4);
  madchen.dispose();
});

test('completed defeat pose across all 26 archetypes stays visibly collapsed and grounded', () => {
  for (const archetype of ALL_HUMANOID_ARCHETYPES) {
    const rig = buildArticulatedHumanoid({ archetype });
    const ctrl = new ActorAnimController(rig);
    ctrl.setState('defeat');
    for (let i = 0; i < 25; i++) ctrl.update(0.04, 1 + i * 0.04);

    assert.equal(ctrl.getState(), 'defeat');
    assert.ok(
      rig.parts.pelvis.rotation.z > 0.8,
      `${archetype} defeat pelvis.rotation.z=${rig.parts.pelvis.rotation.z}`,
    );
    assert.ok(
      rig.parts.pelvis.position.y >= 0 && rig.parts.pelvis.position.y < rig.basePelvisY,
      `${archetype} defeat pelvis.position.y=${rig.parts.pelvis.position.y} base=${rig.basePelvisY}`,
    );

    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      box.min.y >= -0.04,
      `${archetype} defeat world Box3.min.y=${box.min.y} expected >= -0.04`,
    );
    rig.dispose();
  }

  for (const archetype of ALL_BEAST_ARCHETYPES) {
    const rig = buildArticulatedBeast({ archetype });
    const ctrl = new ActorAnimController(rig);
    ctrl.setState('defeat');
    for (let i = 0; i < 25; i++) ctrl.update(0.04, 1 + i * 0.04);

    assert.equal(ctrl.getState(), 'defeat');
    assert.ok(
      rig.parts.pelvis.rotation.z > 0.8,
      `${archetype} defeat pelvis.rotation.z=${rig.parts.pelvis.rotation.z}`,
    );
    assert.ok(
      rig.parts.pelvis.position.y >= 0 && rig.parts.pelvis.position.y < rig.basePelvisY,
      `${archetype} defeat pelvis.position.y=${rig.parts.pelvis.position.y} base=${rig.basePelvisY}`,
    );

    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      box.min.y >= -0.04,
      `${archetype} defeat world Box3.min.y=${box.min.y} expected >= -0.04`,
    );
    rig.dispose();
  }
});

test('a fallen victim holds the completed defeat pose through a long verdict hold', () => {
  const rig = buildArticulatedHumanoid({ archetype: 'citizen' });
  const ctrl = new ActorAnimController(rig);
  ctrl.setState('defeat');
  for (let i = 0; i < 25; i += 1) ctrl.update(0.04, 1 + i * 0.04);
  assert.equal(ctrl.getState(), 'defeat');
  assert.ok(rig.parts.pelvis.rotation.z > 0.8, 'victim starts on the sand, not at attention');
  const heldZ = rig.parts.pelvis.rotation.z;
  for (let i = 0; i < 150; i += 1) ctrl.update(0.04, 2 + i * 0.04);
  assert.equal(ctrl.getState(), 'defeat', 'defeat never loops round to a standing idle');
  assert.equal(ctrl.getSnapshot().progress, 1, 'the controller stays clamped on the final fall frame');
  assert.ok(Math.abs(rig.parts.pelvis.rotation.z - heldZ) < 0.12, 'the whole verdict wind-up and strike hold the fall');
  rig.dispose();
});

test('CombatVfxManager blood pools: persistent flat decals, deterministic variation, cap 16 recycling, NaN safety and disposal', () => {
  // ------------------------------------------------------------------
  // Spawn, appearance and persistence outside the timed-VFX pool.
  // ------------------------------------------------------------------
  const scene = new THREE.Scene();
  const vfx = new CombatVfxManager(scene, { maxActive: 2 });

  vfx.spawnBloodPool({ position: [1.5, 0, -2], scale: 1.2 });
  vfx.spawnBloodPool({ position: new THREE.Vector3(-3, 0, 4), scale: 0.8 });
  assert.equal(vfx.getBloodPoolCount(), 2);
  assert.equal(vfx.getStats().bloodPoolCount, 2);
  assert.equal(vfx.getActiveCount(), 0, 'blood pools must not occupy timed effects');

  const pools = scene.children.filter((c) => c.name === 'vfx_blood_pool');
  assert.equal(pools.length, 2);
  for (const pool of pools) {
    assert.ok(pool instanceof THREE.Mesh);
    const mesh = pool as THREE.Mesh;
    const material = mesh.material as THREE.MeshBasicMaterial;
    assert.equal(mesh.geometry instanceof THREE.BufferGeometry, true);
    assert.ok(Number.isFinite(mesh.position.x) && Number.isFinite(mesh.position.z));
    assert.ok(Math.abs(mesh.rotation.x - -Math.PI / 2) < 1e-6, 'pool lies flat on the sand');
    assert.ok(mesh.position.y > 0 && mesh.position.y < 0.1, 'pool sits just above the sand');
    assert.equal(material.transparent, true);
    assert.equal(material.depthWrite, false);
    assert.equal(material.polygonOffset, true);
    assert.ok(material.polygonOffsetFactor < 0);
    assert.equal(material.blending, THREE.NormalBlending);
    assert.equal(material.map, null, 'headless/no-canvas fallback has no texture');
    assert.equal(material.color.getHex(), 0x5a0d16, 'headless fallback is flat dark red');
    // Deterministic irregular outline (not a perfect circle): rim radii vary.
    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const radii = new Set<string>();
    for (let i = 1; i < posAttr.count; i++) {
      radii.add(Math.hypot(posAttr.getX(i), posAttr.getY(i)).toFixed(4));
    }
    assert.ok(radii.size > 3, 'pool outline should be an irregular blood splat');
    // Every vertex must stay finite.
    for (let i = 0; i < posAttr.count; i++) {
      assert.ok(Number.isFinite(posAttr.getX(i)) && Number.isFinite(posAttr.getY(i)));
    }
  }
  const firstMesh = pools[0] as THREE.Mesh;

  // A flood of timed VFX beyond maxActive, then drain everything: the pools stay.
  for (let i = 0; i < 6; i++) {
    vfx.spawnSlashArc({ origin: [i, 1, 0], duration: 0.1 });
  }
  for (let i = 0; i < 30; i++) vfx.update(0.05);
  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(vfx.getBloodPoolCount(), 2, 'pools survive timed VFX expiry and pool pressure');
  assert.equal(scene.children.length, 2);
  assert.ok(scene.children.includes(firstMesh));

  // ------------------------------------------------------------------
  // Deterministic variation by spawn index: same index => same shape/orientation.
  // ------------------------------------------------------------------
  const sceneA = new THREE.Scene();
  const sceneB = new THREE.Scene();
  const vfxA = new CombatVfxManager(sceneA);
  const vfxB = new CombatVfxManager(sceneB);
  for (const manager of [vfxA, vfxB]) {
    for (let i = 0; i < 4; i++) manager.spawnBloodPool({ position: [i, 0, 0], scale: 1 });
  }
  const meshesA = sceneA.children.filter((c) => c.name === 'vfx_blood_pool') as THREE.Mesh[];
  const meshesB = sceneB.children.filter((c) => c.name === 'vfx_blood_pool') as THREE.Mesh[];
  assert.equal(meshesA.length, 4);
  const signatures = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const a = meshesA[i];
    const b = meshesB[i];
    assert.deepEqual(
      Array.from((a.geometry.getAttribute('position') as THREE.BufferAttribute).array),
      Array.from((b.geometry.getAttribute('position') as THREE.BufferAttribute).array),
      'pool shape must be deterministic by spawn index',
    );
    assert.ok(Math.abs(a.rotation.z - b.rotation.z) < 1e-9, 'pool rotation deterministic');
    assert.ok(Math.abs(a.scale.x - b.scale.x) < 1e-9 && Math.abs(a.scale.y - b.scale.y) < 1e-9);
    signatures.add(`${a.scale.x.toFixed(3)}:${a.scale.y.toFixed(3)}`);
  }
  assert.ok(signatures.size > 1, 'variation should differ between pool indices');
  vfxA.dispose();
  vfxB.dispose();
  vfx.dispose();

  // ------------------------------------------------------------------
  // Cap at 16, oldest recycled first; disposed resources counted.
  // ------------------------------------------------------------------
  const capScene = new THREE.Scene();
  const capVfx = new CombatVfxManager(capScene);
  for (let i = 0; i < 16; i++) {
    capVfx.spawnBloodPool({ position: [i, 0, 0], scale: 1 });
  }
  assert.equal(capVfx.getBloodPoolCount(), 16);
  const disposedAtCap = capVfx.getStats().disposedResources;
  for (let i = 16; i < 20; i++) {
    capVfx.spawnBloodPool({ position: [i, 0, 0], scale: 1 });
  }
  assert.equal(capVfx.getBloodPoolCount(), 16, 'blood pool cap is 16');
  assert.equal(capScene.children.length, 16);
  assert.ok(capVfx.getStats().disposedResources > disposedAtCap, 'recycled pool resources are disposed');
  const xs = capScene.children.map((c) => c.position.x).sort((a, b) => a - b);
  assert.deepEqual(xs, Array.from({ length: 16 }, (_, i) => i + 4), 'oldest four pools recycled');

  // ------------------------------------------------------------------
  // NaN / Infinity / out-of-range options never throw or produce NaN.
  // ------------------------------------------------------------------
  capVfx.spawnBloodPool({
    position: [Number.NaN, 0, Number.POSITIVE_INFINITY],
    scale: Number.NaN,
  });
  capVfx.spawnBloodPool({ position: [0, Number.NaN, 0], scale: Number.POSITIVE_INFINITY });
  capVfx.spawnBloodPool({ position: [2, 0, 2], scale: -50 });
  for (const child of capScene.children) {
    assertAllTransformsFinite(child, 'blood pool NaN options');
    const m = child as THREE.Mesh;
    assert.ok(Number.isFinite(m.position.x) && Number.isFinite(m.position.y) && Number.isFinite(m.position.z));
    assert.ok(Number.isFinite(m.scale.x) && m.scale.x > 0 && m.scale.y > 0);
  }

  // ------------------------------------------------------------------
  // dispose() clears pools and is idempotent / post-dispose safe.
  // ------------------------------------------------------------------
  const doomed = capScene.children.find((c) => c.name === 'vfx_blood_pool') as THREE.Mesh;
  let geometryDisposed = 0;
  let materialDisposed = 0;
  const originalGeoDispose = doomed.geometry.dispose.bind(doomed.geometry);
  doomed.geometry.dispose = () => {
    geometryDisposed++;
    originalGeoDispose();
  };
  const doomedMaterial = doomed.material as THREE.MeshBasicMaterial;
  const originalMatDispose = doomedMaterial.dispose.bind(doomedMaterial);
  doomedMaterial.dispose = () => {
    materialDisposed++;
    originalMatDispose();
  };
  const sceneChildrenBeforeDispose = capScene.children.length;

  capVfx.dispose();
  capVfx.dispose();
  assert.equal(capVfx.getBloodPoolCount(), 0);
  assert.equal(capVfx.getStats().bloodPoolCount, 0);
  assert.equal(capVfx.getStats().isDisposed, true);
  assert.equal(capScene.children.length, 0, 'all pools removed from the scene on dispose');
  assert.ok(sceneChildrenBeforeDispose > 0);
  assert.equal(geometryDisposed, 1, 'pool geometry disposed');
  assert.equal(materialDisposed, 1, 'pool material disposed');

  capVfx.spawnBloodPool({ position: [0, 0, 0], scale: 1 });
  capVfx.update(0.016);
  assert.equal(capVfx.getBloodPoolCount(), 0, 'spawning after dispose is ignored');
  assert.equal(capScene.children.length, 0);
});
