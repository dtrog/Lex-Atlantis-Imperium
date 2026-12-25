// @consolidated-by scripts/consolidate-tests.mjs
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
import {
  SkinnedCastAnimator,
  buildSkinnedCastClips,
} from '../components/world3d/skinnedCastAnimation';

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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rigFactory builds all 22 humanoid and 4 beast archetypes grounded at y=0 with exact joint hierarchy', () => {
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
}],
  ['rigFactory supports themes, genders, weapons, shields, halos, material isolation, and idempotent dispose', () => {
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
}],
  ['ActorAnimController drives distinct time-varying joint deltas across all 5 states and 4 attack variants for humanoid and beast rigs', () => {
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
}],
  ['ActorAnimController handles one-shot auto-return, dt clamping, hologram modulation, and reducedMotion', () => {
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
}],
  ['CombatVfxManager spawns, animates, caps pool, expires, and disposes all GPU resources cleanly', () => {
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
}],
  ['rigFactory, ActorAnimController, and CombatVfxManager guard NaN/Infinity numeric options', () => {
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
}],
  ['rigFactory differentiates spouse gender/mood and heir focus/madchen rigs', () => {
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
}],
  ['completed defeat pose across all 26 archetypes stays visibly collapsed and grounded', () => {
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
}],
  ['a fallen victim holds the completed defeat pose through a long verdict hold', () => {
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
}],
  ['CombatVfxManager blood pools: persistent flat decals, deterministic variation, cap 16 recycling, NaN safety and disposal', () => {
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
  // Cap at 28 (t54), oldest recycled first; disposed resources counted.
  // ------------------------------------------------------------------
  const capScene = new THREE.Scene();
  const capVfx = new CombatVfxManager(capScene);
  for (let i = 0; i < 28; i++) {
    capVfx.spawnBloodPool({ position: [i, 0, 0], scale: 1 });
  }
  assert.equal(capVfx.getBloodPoolCount(), 28);
  const disposedAtCap = capVfx.getStats().disposedResources;
  for (let i = 28; i < 32; i++) {
    capVfx.spawnBloodPool({ position: [i, 0, 0], scale: 1 });
  }
  assert.equal(capVfx.getBloodPoolCount(), 28, 'blood pool cap is 28');
  assert.equal(capScene.children.length, 28);
  assert.ok(capVfx.getStats().disposedResources > disposedAtCap, 'recycled pool resources are disposed');
  const xs = capScene.children.map((c) => c.position.x).sort((a, b) => a - b);
  assert.deepEqual(xs, Array.from({ length: 28 }, (_, i) => i + 4), 'oldest four pools recycled');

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
}],
  ['W2-VERDICT-CONTACT-01: verdict VFX are a tapered crescent, a thin shockwave and soft sprites', () => {
  const scene = new THREE.Scene();
  const vfx = new CombatVfxManager(scene);
  vfx.spawnSlashArc({
    origin: [0, 1.4, 0],
    directionYaw: 0.4,
    element: 'imperial',
    color: 0xffd27a,
    scale: 2.1,
    duration: 0.58,
  });
  const slash = scene.children.find((c) => c.name === 'vfx_slash_arc') as THREE.Mesh;
  assert.ok(slash, 'the slash mesh is spawned');
  const torus = slash.geometry as THREE.TorusGeometry;
  assert.ok(torus instanceof THREE.TorusGeometry, 'slash must be a torus crescent');
  assert.ok(torus.parameters.radius <= 0.62, `slash major radius ${torus.parameters.radius}`);
  assert.ok(torus.parameters.tube <= 0.022, `slash tube ${torus.parameters.tube}`);
  assert.ok(Math.abs(torus.parameters.arc - Math.PI * 0.72) < 1e-9, 'slash arc is 0.72π');
  const slashMat = slash.material as THREE.MeshBasicMaterial;
  assert.equal(slashMat.opacity, 0.42, 'slash starts at the translucent baseOpacity');
  assert.equal(slashMat.vertexColors, true, 'slash carries the vertex-colour taper');
  const taper = torus.getAttribute('color') as THREE.BufferAttribute;
  const slashUv = torus.getAttribute('uv') as THREE.BufferAttribute;
  assert.ok(taper, 'shared slash geometry must have the taper colour attribute');
  assert.equal(taper.count, slashUv.count);
  let endMax = 0;
  let bellyMax = 0;
  for (let i = 0; i < slashUv.count; i++) {
    const ramp = taper.getX(i);
    assert.equal(taper.getY(i), ramp);
    assert.equal(taper.getZ(i), ramp);
    const u = slashUv.getX(i);
    if (u <= 0.001 || u >= 0.999) endMax = Math.max(endMax, ramp);
    if (Math.abs(u - 0.5) < 0.03) bellyMax = Math.max(bellyMax, ramp);
  }
  assert.ok(endMax < 0.05, `slash tips taper to zero, got ${endMax}`);
  assert.ok(bellyMax > 0.9, `slash belly stays bright, got ${bellyMax}`);

  const slashDt = 0.05;
  vfx.update(slashDt);
  const slashP = slashDt / 0.58;
  assert.ok(
    Math.abs(slashMat.opacity - 0.42 * Math.pow(1 - slashP, 1.6)) < 1e-6,
    `slash fade mismatch: ${slashMat.opacity}`,
  );
  assert.ok(
    Math.abs(slash.scale.x - 2.1 * (0.85 + 0.22 * slashP)) < 1e-5,
    `slash scale mismatch: ${slash.scale.x}`,
  );
  assert.ok(slashMat.opacity < 0.42 && slashMat.opacity > 0.3, 'slash is visibly dimmer one frame in');

  // The thin shockwave ring: a 0.885 inner/outer ratio, not the old 0.32..0.52 plate.
  const waveScene = new THREE.Scene();
  const wave = new CombatVfxManager(waveScene);
  wave.spawnShockwaveRing({
    position: [0, 0.05, 0],
    element: 'imperial',
    maxRadius: 2.25,
    duration: 0.32,
  });
  const ring = waveScene.children.find((c) => c.name === 'vfx_shockwave_ring') as THREE.Mesh;
  assert.ok(ring, 'the shockwave ring is spawned');
  const ringGeo = ring.geometry as THREE.RingGeometry;
  assert.ok(ringGeo instanceof THREE.RingGeometry, 'shockwave must be a ring geometry');
  assert.equal(ringGeo.parameters.innerRadius, 0.46);
  assert.equal(ringGeo.parameters.outerRadius, 0.52);
  assert.ok(
    Math.abs(ringGeo.parameters.innerRadius / ringGeo.parameters.outerRadius - 0.885) < 0.01,
    'shockwave ring is thin (ratio ≈ 0.885)',
  );
  const ringMat = ring.material as THREE.MeshBasicMaterial;
  assert.equal(ringMat.opacity, 0.6, 'shockwave starts at 0.6 opacity');
  wave.update(0.04);
  const ringP = 0.04 / 0.32;
  assert.ok(
    Math.abs(ringMat.opacity - 0.6 * Math.pow(1 - ringP, 1.8)) < 1e-6,
    `shockwave fade mismatch: ${ringMat.opacity}`,
  );
  assert.ok(
    Math.abs(ring.scale.x - (0.5 + (2.25 / 0.52 - 0.5) * ringP)) < 1e-5,
    'shockwave keeps its maxRadius-driven scale curve',
  );

  // The slash still expires back out of the pool on its own duration.
  const expiryScene = new THREE.Scene();
  const expiry = new CombatVfxManager(expiryScene);
  expiry.spawnSlashArc({ origin: [0, 1, 0], element: 'imperial' });
  assert.equal(expiry.getActiveCount(), 1);
  let sawSlashMesh = false;
  for (let i = 0; i < 12; i++) {
    expiry.update(0.05);
    if (expiryScene.children.some((c) => c.name === 'vfx_slash_arc')) sawSlashMesh = true;
  }
  assert.ok(sawSlashMesh, 'slash mesh is in the active scene during its lifetime');
  assert.equal(expiry.getActiveCount(), 0, 'slash expires after 0.6 s at the default 0.32 s duration');
  assert.equal(expiryScene.children.length, 0);

  // Headless (no document) hit burst has no map; with a canvas it uses the soft puff sprite.
  const headlessScene = new THREE.Scene();
  const headless = new CombatVfxManager(headlessScene);
  headless.spawnHitBurst({ position: [0, 1, 0], element: 'pyro', count: 12 });
  const headlessBurst = headlessScene.children.find((c) => c.name === 'vfx_hit_burst') as THREE.Points;
  const headlessMat = headlessBurst.material as THREE.PointsMaterial;
  assert.equal(headlessMat.map, null, 'headless fallback stays map-less');
  assert.equal(headlessMat.size, 0.10, 'hit burst particles shrink to soft 0.10 sprites');

  const previousDocument = (globalThis as { document?: unknown }).document;
  try {
    const gradient = { addColorStop: (_offset: number, _color: string) => {} };
    const ctx = {
      fillStyle: '' as string | CanvasGradient,
      strokeStyle: '',
      lineWidth: 1,
      createRadialGradient: () => gradient,
      fillRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      stroke: () => {},
    };
    (globalThis as { document?: unknown }).document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
    };
    const spriteScene = new THREE.Scene();
    const spriteVfx = new CombatVfxManager(spriteScene);
    spriteVfx.spawnHitBurst({ position: [0, 1, 0], element: 'pyro', count: 12 });
    const spriteBurst = spriteScene.children.find((c) => c.name === 'vfx_hit_burst') as THREE.Points;
    const spriteMat = spriteBurst.material as THREE.PointsMaterial;
    assert.ok(spriteMat.map, 'hit burst PointsMaterial.map must be non-null when a canvas exists');
    assert.ok(spriteMat.map instanceof THREE.CanvasTexture, 'hit burst uses the shared soft CanvasTexture');
    assert.equal(spriteMat.map, (spriteVfx as unknown as { softPuffTexture: THREE.Texture }).softPuffTexture);
    spriteVfx.dispose();
    assert.equal(spriteScene.children.length, 0, 'dispose clears the sprite scene');
  } finally {
    if (previousDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = previousDocument;
    }
  }

  vfx.dispose();
  wave.dispose();
  expiry.dispose();
  headless.dispose();
}],
  ['W2-VERDICT-CONTACT-01: triggerFlinch twitches a fallen actor and a beast, then settles without reviving them', () => {
  const rig = buildArticulatedHumanoid({ archetype: 'citizen' });
  const ctrl = new ActorAnimController(rig);
  ctrl.setState('defeat');
  for (let i = 0; i < 25; i += 1) ctrl.update(0.04, 1 + i * 0.04);
  assert.equal(ctrl.getState(), 'defeat');
  const heldPelvisZ = rig.parts.pelvis.rotation.z;
  const restHead = rig.parts.head.rotation.x;
  const restTorso = rig.parts.torso.rotation.x;
  const restLeftArmZ = rig.parts.leftArm.rotation.z;
  assert.equal(ctrl.flinchPeak, 0);
  assert.equal(ctrl.getSnapshot().flinchPeak, 0);

  ctrl.triggerFlinch();
  assert.equal(ctrl.flinchPeak, 1, 'triggerFlinch raises the 0..1 pulse');
  assert.equal(ctrl.getSnapshot().flinchPeak, 1, 'the pulse is exposed on the snapshot');
  assert.equal(ctrl.getState(), 'defeat', 'triggering a flinch never revives the body');

  let deepestHead = 0;
  let deepestTorso = 0;
  let deepestArm = 0;
  for (let i = 0; i < 4; i += 1) {
    ctrl.update(0.02, 20 + i * 0.02);
    deepestHead = Math.max(deepestHead, restHead - rig.parts.head.rotation.x);
    deepestTorso = Math.max(deepestTorso, restTorso - rig.parts.torso.rotation.x);
    deepestArm = Math.max(deepestArm, restLeftArmZ - rig.parts.leftArm.rotation.z);
  }
  assert.ok(deepestHead > 0.08, `head should pitch through the twitch, got ${deepestHead}`);
  assert.ok(deepestTorso > 0.04, `torso should pitch through the twitch, got ${deepestTorso}`);
  assert.ok(deepestArm > 0.05, `left arm should drop through the twitch, got ${deepestArm}`);
  assert.ok(Math.abs(ctrl.flinchPeak - 0.75) < 1e-6, `pulse decays linearly: ${ctrl.flinchPeak}`);
  assert.equal(ctrl.getState(), 'defeat');
  assert.equal(ctrl.getSnapshot().progress, 1, 'the defeat hold stays clamped at its final frame');

  for (let i = 0; i < 40; i += 1) ctrl.update(0.02, 21 + i * 0.02);
  assert.equal(ctrl.flinchPeak, 0, 'the pulse is spent within 0.32 s');
  assert.equal(ctrl.getState(), 'defeat', 'the fallen body stays fallen after the twitch');
  assert.ok(Math.abs(rig.parts.pelvis.rotation.z - heldPelvisZ) < 0.01, 'the held fall did not move');
  assert.ok(Math.abs(rig.parts.head.rotation.x - restHead) < 0.01, 'the head settles back to its defeat pose');
  assert.ok(Math.abs(rig.parts.leftArm.rotation.z - restLeftArmZ) < 0.01, 'the arm settles back to its defeat pose');

  // Reduced motion keeps the pulse but scales the visible twitch by motionAmp (0.2).
  ctrl.triggerFlinch();
  ctrl.update(0.02, 40, true);
  const reducedHead = restHead - rig.parts.head.rotation.x;
  assert.ok(reducedHead > 0.02 && reducedHead < 0.08, `reduced-motion twitch ${reducedHead}`);
  for (let i = 0; i < 25; i += 1) ctrl.update(0.02, 41 + i * 0.02, true);
  assert.equal(ctrl.flinchPeak, 0);
  assert.equal(ctrl.getState(), 'defeat');

  // Beasts get the same decaying contact pulse as a small leg shake.
  const beast = buildArticulatedBeast({ archetype: ALL_BEAST_ARCHETYPES[0] });
  const beastCtrl = new ActorAnimController(beast);
  beastCtrl.setState('defeat');
  for (let i = 0; i < 25; i += 1) beastCtrl.update(0.04, 1 + i * 0.04);
  const beastLegs = beast.parts.beastLegs!;
  const restLegs = beastLegs.map((leg) => leg.rotation.x);
  const heldBeastPelvis = beast.parts.pelvis.rotation.z;
  beastCtrl.triggerFlinch();
  assert.equal(beastCtrl.getState(), 'defeat');
  let maxLegDelta = 0;
  for (let i = 0; i < 8; i += 1) {
    beastCtrl.update(0.02, 30 + i * 0.02);
    for (let k = 0; k < 4; k += 1) {
      maxLegDelta = Math.max(maxLegDelta, Math.abs(beastLegs[k].rotation.x - restLegs[k]));
    }
  }
  assert.ok(maxLegDelta > 0.01, `beast legs should shake through the pulse, got ${maxLegDelta}`);
  assert.equal(beastCtrl.getState(), 'defeat');
  for (let i = 0; i < 30; i += 1) beastCtrl.update(0.02, 31 + i * 0.02);
  assert.equal(beastCtrl.flinchPeak, 0);
  assert.equal(beastCtrl.getState(), 'defeat');
  assert.ok(Math.abs(beast.parts.pelvis.rotation.z - heldBeastPelvis) < 0.01, 'the beast keeps its held fall');

  rig.dispose();
  beast.dispose();
}],
  ['W2-VERDICT-CONTACT-01: SkinnedCastAnimator layers the contact twitch on the defeat clip without accumulation', () => {
  const root = new THREE.Group();
  for (const name of [
    'root', 'pelvis', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'upperArmR',
    'foreArmL', 'foreArmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR',
    'footL', 'footR', 'cape',
  ]) {
    const bone = new THREE.Bone();
    bone.name = name;
    root.add(bone);
  }
  const clips = buildSkinnedCastClips(root, 'humanoid');
  assert.ok(clips, 'the synthetic humanoid skeleton builds its clips');
  let flinchPeak = 0;
  const controller = {
    getState: () => 'defeat',
    getSnapshot: () => ({
      state: 'defeat',
      stateTime: 1.25,
      stateDuration: 1.25,
      progress: 1,
      flinchPeak,
    }),
  };
  const animator = new SkinnedCastAnimator(root, clips!, controller);
  for (let i = 0; i < 30; i += 1) animator.update(0.04, false);
  assert.equal(animator.state, 'defeat');
  const head = root.getObjectByName('head') as THREE.Bone;
  const leftArm = root.getObjectByName('upperArmL') as THREE.Bone;
  const rightArm = root.getObjectByName('upperArmR') as THREE.Bone;
  const headBefore = head.quaternion.clone();
  const leftArmBefore = leftArm.quaternion.clone();
  const rightArmBefore = rightArm.quaternion.clone();

  flinchPeak = 1;
  animator.update(0.016, false);
  const headTwitch = headBefore.angleTo(head.quaternion);
  const leftArmTwitch = leftArmBefore.angleTo(leftArm.quaternion);
  const rightArmTwitch = rightArmBefore.angleTo(rightArm.quaternion);
  assert.ok(headTwitch > 0.2 && headTwitch < 0.24, `skinned head additive pitch ${headTwitch}`);
  assert.ok(leftArmTwitch > 0.28 && leftArmTwitch < 0.32, `skinned left arm additive roll ${leftArmTwitch}`);
  assert.ok(rightArmTwitch > 0.22 && rightArmTwitch < 0.26, `skinned right arm additive roll ${rightArmTwitch}`);

  flinchPeak = 0;
  animator.update(0.016, false);
  assert.ok(headBefore.angleTo(head.quaternion) < 1e-3, 'a zero pulse leaves no residue on the head');
  assert.ok(leftArmBefore.angleTo(leftArm.quaternion) < 1e-3, 'a zero pulse leaves no residue on the arm');
  assert.ok(rightArmBefore.angleTo(rightArm.quaternion) < 1e-3);
  assert.equal(animator.state, 'defeat', 'the skinned body stays in its defeat hold');
  animator.dispose();
}],
];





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









test('scene3dAnimation.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'scene3dAnimation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
