// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 129 — the darker he learns.
 *
 * Doctrine (doctrine/atlantis-jungen.md:31) gives the darkness meter a second
 * edge: each point above ten adds one and a half parts in a thousand to the
 * intelligence yield of an interrogation. This suite pins that scale, the
 * receipt the rite speaks, the save round-trip, and the Zersetzung picker
 * that now prints the scaled erosion and belief move for this Junge.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  enrollInJungen,
  heirJungenDarkness,
  jungenInterrogationYield,
  jungenInterrogationYieldScale,
  JUNGEN_INTERROGATION_YIELD_FLOOR,
  JUNGEN_INTERROGATION_YIELD_STEP,
  performJungenRite,
} from './jungenEngine';
import { normalizeCampaign } from './saveSystem';
import { chosenZersetzungTechnique, zersetzungBeliefMoveLabel, zersetzungTechniqueLine } from '../components/SchoolStrikePanel';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const HEIR = 'heir_129';
const PRISONER = 'prisoner_129';

const mk = (): DynastyHeir => ({
  id: HEIR,
  name: 'Quintus Vex',
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
});

/** One enrolled-age son, one live prisoner from the cells, nothing else. */
const bare = (): CampaignState => {
  const initial = createInitialCampaign(PROFILE);
  return {
    ...initial,
    cycle: 5,
    dinarii: 1000,
    dynasty: { ...initial.dynasty, spouseName: 'Livia Vex', heirs: [mk()] },
    prisoners: [
      {
        id: PRISONER,
        name: 'Crixus',
        originNationId: 'carthage',
        originNationName: 'Carthage',
        source: 'siege',
        capturedCycle: 5,
        infoValue: 40,
        broken: false,
      } as unknown as CampaignState['prisoners'][number],
    ],
  };
};

const enrolled = (): CampaignState => {
  const e = enrollInJungen(bare(), HEIR);
  assert.equal(e.ok, true, e.message);
  return e.state;
};

const heirOf = (state: CampaignState): DynastyHeir => {
  const heir = state.dynasty.heirs.find((h) => h.id === HEIR);
  assert.ok(heir, 'the Junge stands');
  return heir;
};

/** Seals zersetzung (+18) and torture (+12): darkness 30, interrogation is next in order. */
const withFirstTwoRites = (): CampaignState => {
  let state = enrolled();
  const z = performJungenRite(state, HEIR, 'zersetzung', { targetId: 'agent_aurelia' });
  assert.equal(z.ok, true, z.message);
  state = z.state;
  const t = performJungenRite(state, HEIR, 'torture', { victimId: 'beast_molossian_hound' });
  assert.equal(t.ok, true, t.message);
  state = t.state;
  assert.equal(heirJungenDarkness(heirOf(state)), 30, '18 + 12 after the first two rites');
  return state;
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['darkness ten or lower leaves the interrogation yield exactly as authored', () => {
    assert.equal(JUNGEN_INTERROGATION_YIELD_FLOOR, 10);
    assert.equal(JUNGEN_INTERROGATION_YIELD_STEP, 0.0015);
    for (const d of [0, 1, 10, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(jungenInterrogationYieldScale(d), 1, 'scale at darkness ' + d);
    }
    assert.equal(jungenInterrogationYield(40, 0), 40);
    assert.equal(jungenInterrogationYield(40, 10), 40);
    assert.equal(jungenInterrogationYield(10, 10), 10);
  }],

  ['each point above ten adds one and a half parts in a thousand, capped at 100 darkness', () => {
    assert.equal(jungenInterrogationYieldScale(11).toFixed(4), '1.0015');
    assert.equal(jungenInterrogationYieldScale(50).toFixed(4), '1.0600');
    assert.equal(jungenInterrogationYieldScale(65).toFixed(4), '1.0825');
    assert.equal(jungenInterrogationYieldScale(100).toFixed(4), '1.1350');
    assert.equal(jungenInterrogationYieldScale(250).toFixed(4), '1.1350');
    assert.equal(jungenInterrogationYieldScale(Number.NEGATIVE_INFINITY), 1);
  }],

  ['the yield is rounded to the whole point it moves', () => {
    assert.equal(jungenInterrogationYield(40, 30), 41); // 41.2
    assert.equal(jungenInterrogationYield(40, 65), 43); // 43.3
    assert.equal(jungenInterrogationYield(40, 100), 45); // 45.4
    assert.equal(jungenInterrogationYield(10, 30), 10); // 10.3 -> 10
    assert.equal(jungenInterrogationYield(10, 65), 11); // 10.825 -> 11
    assert.equal(jungenInterrogationYield(100, 100), 114); // 113.5 -> 114
    assert.equal(jungenInterrogationYield(0, 100), 0);
    assert.equal(jungenInterrogationYield(-5, 100), 0);
    assert.equal(jungenInterrogationYield(Number.NaN, 100), 0);
    assert.equal(jungenInterrogationYield(1, 100), 1);
  }],

  ['walking the rites: darkness 30 scales a 40-point interrogation to 41 and says so', () => {
    const state = withFirstTwoRites();
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    const rec = heirOf(r.state).jungen?.mindRites?.interrogation;
    assert.ok(rec, 'the interrogation rite is sealed');
    assert.equal(rec.prisonerId, PRISONER);
    assert.equal(rec.infoYield, 41, 'the yield the rite books is the scaled one');
    assert.equal(rec.baseInfoYield, 40, 'the base is kept for the audit');
    assert.equal(rec.yieldScale, 1.03);
    assert.match(r.message, /Quintus Vex seals the interrogation rite/);
    assert.match(r.message, /The interrogation yields 41 intelligence \(base 40, darkness ×1\.030\)\.$/);
    assert.equal(heirJungenDarkness(heirOf(r.state)), 45, 'the rite adds its own +15 after the scale');
  }],

  ['darkness 65 scales a 40-point interrogation to 43 (x1.083) and reads the scale before +15', () => {
    let state = withFirstTwoRites();
    state = addJungenDarkness(state, HEIR, 35);
    assert.equal(heirJungenDarkness(heirOf(state)), 65);
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    const rec = heirOf(r.state).jungen?.mindRites?.interrogation;
    assert.ok(rec);
    assert.equal(rec.infoYield, 43);
    assert.equal(rec.baseInfoYield, 40);
    assert.ok(Math.abs((rec.yieldScale ?? 0) - 1.0825) < 1e-12);
    assert.match(r.message, /The interrogation yields 43 intelligence \(base 40, darkness ×1\.083\)\.$/);
    assert.equal(heirJungenDarkness(heirOf(r.state)), 80, '65 + 15');
  }],

  ['an unscaled interrogation at darkness 10 still speaks the plain sentence', () => {
    let state = withFirstTwoRites(); // 30 already; drop it back to 10 for this case
    state = addJungenDarkness(state, HEIR, -20);
    assert.equal(heirJungenDarkness(heirOf(state)), 10);
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    const rec = heirOf(r.state).jungen?.mindRites?.interrogation;
    assert.ok(rec);
    assert.equal(rec.infoYield, 40);
    assert.equal(rec.baseInfoYield, 40);
    assert.equal(rec.yieldScale, 1);
    assert.match(r.message, /The interrogation yields 40 intelligence\.$/);
  }],

  ['the save round-trip keeps the scaled yield, its base and its scale; a legacy record survives', () => {
    let state = withFirstTwoRites();
    state = addJungenDarkness(state, HEIR, 35);
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    const reopened = normalizeCampaign(JSON.parse(JSON.stringify(r.state)) as CampaignState);
    const rec = heirOf(reopened).jungen?.mindRites?.interrogation;
    assert.ok(rec);
    assert.equal(rec.infoYield, 43);
    assert.equal(rec.baseInfoYield, 40);
    assert.ok(Math.abs((rec.yieldScale ?? 0) - 1.0825) < 1e-12);

    const legacy = JSON.parse(JSON.stringify(r.state)) as CampaignState;
    const legacyRec = legacy.dynasty.heirs.find((h) => h.id === HEIR)!.jungen!.mindRites!.interrogation! as unknown as Record<string, unknown>;
    delete legacyRec.baseInfoYield;
    delete legacyRec.yieldScale;
    const healed = normalizeCampaign(legacy);
    const healedRec = heirOf(healed).jungen?.mindRites?.interrogation;
    assert.ok(healedRec);
    assert.equal(healedRec.infoYield, 43, 'the yield already booked is not lost');
    assert.equal(healedRec.baseInfoYield, undefined);
    assert.equal(healedRec.yieldScale, undefined);
  }],

  ['the Zersetzung picker prints the scaled erosion and belief move for this Junge', () => {
    const sabotage = chosenZersetzungTechnique('simple_sabotage');
    assert.equal(zersetzungTechniqueLine(sabotage, 0), '45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1');
    assert.equal(zersetzungTechniqueLine(sabotage, 10), '45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1');
    assert.equal(zersetzungTechniqueLine(sabotage, 65), '45 DA · 74% · psyche −8 · humiliation +6 · erosion 9 (×1.165) · belief trust −2');
    assert.equal(zersetzungTechniqueLine(sabotage, 100), '45 DA · 74% · psyche −8 · humiliation +6 · erosion 10 (×1.270) · belief trust −2');
    assert.equal(
      zersetzungTechniqueLine(chosenZersetzungTechnique('dead_bird'), 80),
      '55 DA · 68% · psyche −16 · humiliation +20 · erosion 17 (×1.210) · belief fear +3, resentment +2'
    );
  }],

  ['the belief label lists the scaled axes, keeps sign, and says unchanged for no belief', () => {
    assert.equal(zersetzungBeliefMoveLabel(chosenZersetzungTechnique('character_assassination'), 0), 'trust −2, resentment +2');
    assert.equal(zersetzungBeliefMoveLabel(chosenZersetzungTechnique('character_assassination'), 80), 'trust −3, resentment +3');
    assert.equal(zersetzungBeliefMoveLabel(chosenZersetzungTechnique('intimidation'), 80), 'fear +3');
    assert.equal(zersetzungBeliefMoveLabel({ ...chosenZersetzungTechnique('simple_sabotage'), belief: {} }, 80), 'unchanged');
  }],

  ['the panel chooses the line by this heir’s darkness (source wiring)', () => {
    const src = readFileSync(new URL('../components/SchoolStrikePanel.tsx', import.meta.url), 'utf8');
    assert.ok(src.includes('zersetzungTechniqueLine(technique, heirJungenDarkness(heir))'), 'the picker line reads the heir’s darkness');
    assert.ok(src.includes("import { heirJungenDarkness } from '../game/jungenEngine'"), 'the darkness reader is imported');
    assert.ok(src.includes('export function zersetzungTechniqueLine'), 'the line helper is exported');
  }],
];

test('jungenDarkness129.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenDarkness129.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
