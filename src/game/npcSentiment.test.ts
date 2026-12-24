// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { computePublicMood, publicMoodLine } from './npcSentiment';
import { spreadPropaganda } from './propagandaEngine';
import { normalizeCampaign } from './saveSystem';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['public mood: virtue and peace earn trust; surveillance and hunger breed fear and resentment', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const good: CampaignState = {
    ...base,
    ethicalScore: 80,
    stateControl: 10,
    oppositionPower: 5,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: -30,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 60, ethicalDebt: 0 },
  };
  const bad: CampaignState = {
    ...base,
    ethicalScore: -80,
    stateControl: 90,
    oppositionPower: 80,
    legioHunger: 80,
    imperialSuspicion: 70,
    imperatorWickedness: 80,
    alignment: { ...base.alignment, tyranny: 70, symbiosis: 0, ethicalDebt: 60 },
  };
  const gm = computePublicMood(good);
  const bm = computePublicMood(bad);
  assert.ok(gm.trust > bm.trust, 'virtue earns trust');
  assert.ok(bm.fear > gm.fear, 'surveillance + terror breeds fear');
  assert.ok(bm.resentment > gm.resentment, 'grievance breeds resentment');
  assert.equal(gm.dominant, 'trust');
  assert.ok(bm.dominant === 'fear' || bm.dominant === 'resentment', 'a cruel, hungry realm is feared or resented');
}],
  ['stateControl is now consumed: raising surveillance shifts the mood', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const low = computePublicMood({ ...base, stateControl: 10 });
  const high = computePublicMood({ ...base, stateControl: 90 });
  assert.ok(high.fear > low.fear, 'surveillance raises fear');
  assert.ok(high.trust < low.trust, 'surveillance erodes trust');
}],
  ['publicMoodLine is silent on quiet cycles and speaks when the mood is intense', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const quiet = publicMoodLine({
    ...base,
    cycle: 1,
    ethicalScore: 0,
    stateControl: 0,
    oppositionPower: 40,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: 0,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 0, ethicalDebt: 0 },
  });
  assert.equal(quiet, null, 'quiet, unremarkable cycle stays silent');

  const trustful = publicMoodLine({
    ...base,
    cycle: 4,
    ethicalScore: 80,
    stateControl: 10,
    oppositionPower: 2,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: -20,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 80, ethicalDebt: 0 },
  });
  assert.equal(typeof trustful, 'string');
  assert.ok(trustful!.includes('affection'), 'a trusted realm speaks of affection');
}],
  ['Wave 89 — domestic White keeps trust and eases resentment; domestic Black buys fear', () => {
  const starter = createInitialCampaign(PROFILE);
  const before = computePublicMood(starter);

  const whiteRes = spreadPropaganda({ ...starter, dinarii: 5000 }, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(whiteRes.ok, true);
  const afterWhite = computePublicMood(whiteRes.state);
  assert.ok(afterWhite.trust >= before.trust, 'White must not cost the city its trust');
  assert.ok(afterWhite.resentment <= before.resentment, 'White must not leave more resentment than it found');

  const blackRes = spreadPropaganda({ ...starter, dinarii: 5000 }, 'atlantis', 'atlantis', 'black_propaganda');
  assert.equal(blackRes.ok, true);
  const afterBlack = computePublicMood(blackRes.state);
  assert.ok(afterBlack.fear > afterWhite.fear, 'Black buys more fear than White');
  assert.ok(afterBlack.trust < afterWhite.trust, 'Black spends trust that White did not');
}],
  ['Wave 89 — a legacy save without propagandaBelief returns today\'s mood exactly', () => {
  const legacy = createInitialCampaign(PROFILE);
  assert.equal(legacy.propagandaBelief, undefined, 'the starter campaign carries no belief field');
  const legacyMood = computePublicMood(legacy);
  assert.deepEqual(legacyMood, { trust: 41, fear: 28, resentment: 41, dominant: 'trust' });
  assert.deepEqual(
    computePublicMood({ ...legacy, propagandaBelief: { trust: 0, fear: 0, resentment: 0 } }),
    legacyMood,
    'a zeroed belief vector is a no-op'
  );

  const normalized = normalizeCampaign(legacy);
  assert.deepEqual(normalized.propagandaBelief, { trust: 0, fear: 0, resentment: 0 });
  assert.deepEqual(computePublicMood(normalized), legacyMood, 'loading a legacy save keeps the old mood');

  const after = spreadPropaganda({ ...legacy, dinarii: 5000 }, 'atlantis', 'atlantis', 'black_propaganda').state;
  assert.deepEqual(
    normalizeCampaign(after).propagandaBelief,
    after.propagandaBelief,
    'a belief-bearing save round-trips through normalization'
  );
}],
];





test('npcSentiment.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'npcSentiment.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
