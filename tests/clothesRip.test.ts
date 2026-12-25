// t84 — Humiliations clothes-rip for the seven merged slave GLBs: the rip
// hides the RAG_<id> skinned mesh on the live high-res clone (BODY stays).
// Lives under tests/ (not src/game/*.test.ts) so the parity manifest, which
// only tracks the src/game suite, is untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { createInitialCampaign } from '../src/game/strategyEngine';
import { createCombatEncounter } from '../src/game/combatEngine';
import { startArenaShow } from '../src/game/arenaShow';
import { spectacleRipWearers, spectacleRipClothes, spectacleInterventionAvailable } from '../src/game/spectacleInterventions';
import {
  ancillaModelForSlaveUnit,
  CLOTHED_SLAVE_MODEL_IDS,
  HIGH_RES_CAST_MODELS,
  HIGH_RES_RAG_MESH_PREFIX,
  hideHighResRag,
  highResCastHeight,
} from '../src/components/world3d/livingCast';
import type { CampaignState, CombatState } from '../src/game/types';

const profile = { name: 'Valerius Corvus', roleId: 'arbitrator' as const, companionId: 'sentinel' as const, sigilId: 'aquila' as const };

function houseShow(): { campaign: CampaignState; combat: CombatState } {
  const campaign = createInitialCampaign(profile);
  const combat = startArenaShow(createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign), campaign);
  return { campaign, combat };
}

function probeIdFor(model: string): string {
  for (let i = 0; i < 2000; i += 1) {
    const id = `slave_rip_probe_${i}`;
    if (ancillaModelForSlaveUnit(id) === model) return id;
  }
  throw new Error(`no probe id maps to ${model}`);
}

function glbJson(path: string): { meshes?: { name?: string }[]; nodes?: { name?: string; mesh?: number }[]; skins?: unknown[] } {
  const data = readFileSync(path);
  assert.equal(data.toString('ascii', 0, 4), 'glTF', path + ': binary GLB');
  const jsonLength = data.readUInt32LE(12);
  return JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8').trim()) as {
    meshes?: { name?: string }[]; nodes?: { name?: string; mesh?: number }[]; skins?: unknown[];
  };
}

test('jovia and mercuria wearers are listed and each rips only her own unit', () => {
  const { campaign, combat } = houseShow();
  const joviaId = probeIdFor('jovia');
  const mercuriaId = probeIdFor('mercuria');
  const donor = combat.units[combat.units.length - 1];
  const make = (id: string, name: string) => ({ ...donor, id, faction: 'player' as const, name, gender: 'female' as const, roleTag: 'Slave · Enlisted', hp: 8, maxHp: 8 });
  const withSlaves = { ...combat, units: [...combat.units, make(joviaId, 'Jovia · Test Slave'), make(mercuriaId, 'Mercuria · Test Slave')] };

  const wearers = spectacleRipWearers(withSlaves);
  assert.deepEqual(wearers.map((w) => [w.unitId, w.modelId, w.ragMesh]), [
    [joviaId, 'jovia', 'RAG_jovia'],
    [mercuriaId, 'mercuria', 'RAG_mercuria'],
  ]);
  assert.equal(HIGH_RES_RAG_MESH_PREFIX, 'RAG');
  assert.equal(HIGH_RES_CAST_MODELS.jovia.url, '/models/rigged/jovia_rigged.glb');
  assert.equal((HIGH_RES_CAST_MODELS as Record<string, unknown>).jovia_bare, undefined, 't84: no separate bare model');
  assert.equal(HIGH_RES_CAST_MODELS.jovia.verdictUrl, undefined, 'jovia keeps the procedural defeat hold');
  assert.equal(highResCastHeight('jovia', 1), 1.6454);
  assert.equal(highResCastHeight('mercuria', 1), 1.6501);
  assert.ok(spectacleInterventionAvailable(campaign, withSlaves, [], 'rip_clothes').available);

  // Victory phase gates every rip.
  assert.match(spectacleRipClothes(campaign, { ...withSlaves, phase: 'victory' }, joviaId).message, /already settled/i);

  // Aiming at Jovia strips Jovia only.
  const jovia = spectacleRipClothes(campaign, withSlaves, joviaId);
  assert.equal(jovia.ok, true, jovia.message);
  assert.deepEqual(jovia.combat.spectacleRippedUnitIds, [joviaId]);
  assert.match(jovia.combat.logs[0].text, /^Jovia · Test Slave is stripped before the tiers/);
  const again = spectacleRipClothes(campaign, jovia.combat, joviaId);
  assert.equal(again.ok, false);
  assert.match(again.message, /nothing left to tear/i);
  assert.deepEqual(again.combat.spectacleRippedUnitIds, [joviaId]);

  // Mercuria is still clothed and can be ripped afterwards, independently.
  const merch = spectacleRipClothes(campaign, jovia.combat, mercuriaId);
  assert.equal(merch.ok, true, merch.message);
  assert.deepEqual(merch.combat.spectacleRippedUnitIds, [joviaId, mercuriaId]);
  assert.equal(spectacleRipWearers(merch.combat).length, 2, 'wearers stay listed; the ripped ids gate the verb');

  // A unit that is not wearing a tearable gown is refused without state change.
  const wrong = spectacleRipClothes(campaign, withSlaves, 'hero');
  assert.equal(wrong.ok, false);
  assert.equal(wrong.combat, withSlaves);
});

test('generic rip wiring exists in the arena UI and the exposed engine signatures', () => {
  const arena = readFileSync('src/components/CombatArena3D.tsx', 'utf8');
  assert.ok(arena.includes('data-testid={`arena-overlay-rip-${wearer.unitId}`}'), 'per-unit rip button');
  assert.ok(arena.includes('spectacleRipWearers(combat)'), 'the overlay lists every rippable wearer');
  assert.ok(arena.includes('hideHighResRag(rigRoot)'), 'the 3D rip hides the RAG_<id> gown mesh, not a model swap');
  assert.ok(arena.includes('if (actor.skeletalRipped) hideHighResRag(root);'), 'a clone that streams in after the rip hides its RAG too');
  assert.ok(arena.includes('...CLOTHED_SLAVE_MODEL_IDS,'), 'every clothed slave sits in the arena crowd rotation pool');
  assert.ok(!arena.includes('bareVariantOf'), 't84: the model-swap path is gone');
  assert.ok(!arena.includes('detachHighResClone'), 't84: the rip no longer detaches the high-res clone');
  assert.ok(!arena.includes('onSpectacleRipMercuria'), 'no Mercuria-only handler is left');
  const app = readFileSync('src/App.tsx', 'utf8');
  assert.ok(app.includes('spectacleRipClothes(campaign, combat, unitId)'), 'App forwards the unit id');
  assert.ok(app.includes('onSpectacleRipClothes={handleSpectacleRipClothes}'), 'generic prop wired');
});

// t84 — every slave body is one GLB with BODY_<id> + RAG_<id> on one skin.
test('every slave body ships one GLB with a RAG mesh and hides it once through its own button', () => {
  const clothed = [...CLOTHED_SLAVE_MODEL_IDS];
  assert.deepEqual(clothed, ['ancilla_alba', 'ancilla_oliva', 'ancilla_umbra', 'ancilla_bronze', 'guenevera', 'mercuria', 'jovia']);
  for (const id of clothed) {
    const path = `public/models/rigged/${id}_rigged.glb`;
    assert.equal(HIGH_RES_CAST_MODELS[id].url, `/models/rigged/${id}_rigged.glb`);
    assert.ok(existsSync(path), `${id} GLB exists`);
    assert.ok(statSync(path).size > 250000, `${id} is a full-size merged GLB`);
    assert.ok(Number.isFinite(highResCastHeight(id, 1)) && highResCastHeight(id, 1) > 1.5, `${id} has a runtime height`);
    assert.equal((HIGH_RES_CAST_MODELS as Record<string, unknown>)[id + '_bare'], undefined, `${id}: no bare id remains`);
    const glb = glbJson(path);
    assert.equal(glb.skins?.length, 1, `${id}: BODY and RAG share one skin`);
    assert.deepEqual((glb.meshes || []).map((mesh) => mesh.name).sort(), ['BODY_' + id, 'RAG_' + id], `${id}: BODY + RAG meshes`);
    assert.equal((glb.nodes || []).filter((node) => node.name === 'RAG_' + id && node.mesh !== undefined).length, 1, `${id}: RAG node is a skinned mesh`);
  }

  // The runtime helper is generic: hide every RAG_* mesh, none of the BODY.
  const rig = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); body.name = 'BODY_guenevera';
  const rag = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); rag.name = 'RAG_guenevera';
  rag.position.set(0, 1.2, 0);
  rig.add(body, rag); rig.updateMatrixWorld(true);
  const rip = hideHighResRag(rig);
  assert.equal(rip.meshes, 1, 'exactly the RAG mesh is found');
  assert.equal(rag.visible, false, 'the gown mesh is hidden');
  assert.equal(body.visible, true, 'the BODY mesh is untouched');
  assert.ok(rip.center && Math.abs(rip.center.y - 1.2) < 1e-6, 'the cloth burst is centred on the gown bounds');

  const { campaign, combat } = houseShow();
  const donor = combat.units[combat.units.length - 1];
  const slaves = clothed.map((model) => {
    const id = probeIdFor(model);
    return { ...donor, id, faction: 'player' as const, name: `Slave wearing ${model}`, gender: 'female' as const, roleTag: 'Slave · Enlisted', hp: 8, maxHp: 8 };
  });
  let state: CombatState = { ...combat, units: [...combat.units, ...slaves] };
  const wearers = spectacleRipWearers(state);
  assert.equal(wearers.length, clothed.length, 'one wearer per clothed slave on the sand');
  assert.deepEqual(wearers.map((w) => w.unitId), slaves.map((s) => s.id));
  assert.deepEqual(wearers.map((w) => w.ragMesh), clothed.map((id) => `RAG_${id}`));

  // Strip them one at a time; each button names its own unit and each unit rips once.
  for (const slave of slaves) {
    const res = spectacleRipClothes(campaign, state, slave.id);
    assert.equal(res.ok, true, `${slave.id}: ${res.message}`);
    assert.deepEqual(res.combat.spectacleRippedUnitIds, [...(state.spectacleRippedUnitIds ?? []), slave.id]);
    const again = spectacleRipClothes(campaign, res.combat, slave.id);
    assert.equal(again.ok, false, `${slave.id} rips only once`);
    assert.match(again.message, /nothing left to tear/i);
    assert.deepEqual(again.combat.spectacleRippedUnitIds, res.combat.spectacleRippedUnitIds);
    assert.equal(spectacleRipWearers(res.combat).length, clothed.length, 'worn-out wearers stay listed for the disabled button');
    state = res.combat;
  }
  assert.equal(state.spectacleRippedUnitIds?.length, clothed.length);
  // After every slave is bare the verb has nothing left to offer.
  assert.equal(spectacleInterventionAvailable(campaign, state, [], 'rip_clothes').available, false);
  assert.equal(spectacleRipClothes(campaign, state).ok, false);
});

test('the overlay has exactly one per-unit rip button pattern and no model-named leftover', () => {
  const arena = readFileSync('src/components/CombatArena3D.tsx', 'utf8');
  assert.ok(arena.includes('spectacleRipWearers(combat)'), 'the overlay lists the rippable wearers');
  assert.ok(arena.includes('data-testid={`arena-overlay-rip-${wearer.unitId}`}'), 'one per-unit testid');
  assert.ok(arena.includes('data-rip-model={wearer.modelId}'), 'button carries the merged model id');
  assert.ok(arena.includes('fireClothesRip(wearer.unitId)'), 'click hides that unit\'s RAG mesh through the generic rip');
  assert.ok(arena.includes('actor.skeletalRipped'), 'the ripped state is remembered on the actor');
  assert.ok(!arena.includes('data-testid="arena-overlay-rip-mercuria"'), 'legacy model-named testid is gone (t41)');
  assert.ok(arena.includes('wearers.map((wearer) =>'), 'one button rendered per wearer');
});
