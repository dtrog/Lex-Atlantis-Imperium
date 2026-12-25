// @consolidated-by scripts/consolidate-tests.mjs
// Wave 103 (E2) — madchenHell: notoriety, reprisals and the manhunt. One test, 7 cases.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  MADCHEN_DYNASTY_FEAR_MAX,
  MADCHEN_FINE_PER_NOTORIETY,
  MADCHEN_MANHUNT_DYNASTY_FEAR,
  MADCHEN_MANHUNT_HEAT,
  MADCHEN_NOTORIETY_DECAY_PER_CYCLE,
  MADCHEN_NOTORIETY_MAX,
  MADCHEN_OPERATION_NOTORIETY,
  MADCHEN_RAID_DOMINANCE_LOSS,
  MADCHEN_RAID_HEAT,
  MADCHEN_REPRISAL_TIERS,
  madchenDynastyFear,
  madchenFineAmount,
  madchenNotoriety,
  madchenReprisalTier,
  stepMadchenHell,
} from './madchenHell';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const GIRL: DynastyHeir = {
  id: 'heir_blade',
  name: 'Sexta Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
  generation: 2,
  bornCycle: 0,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  madchen: { enrolled: true, trainingCycles: 3, graduated: true },
};

/** A fresh campaign with one enrolled Mädchen and a controllable notoriety. */
function campaign(over: Partial<CampaignState> = {}, notoriety = 0): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const heir: DynastyHeir = {
    ...GIRL,
    madchen: {
      enrolled: true,
      trainingCycles: 3,
      graduated: true,
      firstBloodCycle: base.cycle,
      bloodlust: 0,
      heat: 0,
      operations: [],
      notoriety,
    },
  };
  const seeded: CampaignState = { ...base, dinarii: 1000, dominance: 50, ...over };
  return {
    ...seeded,
    dynasty: { ...seeded.dynasty, fear: seeded.dynasty.fear ?? 0, heirs: [heir] },
  };
}

function withMadchen(
  state: CampaignState,
  patch: Partial<NonNullable<DynastyHeir['madchen']>>,
  heirId = GIRL.id
): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, madchen: { ...h.madchen!, ...patch } } : h
      ),
    },
  };
}

function sibling(id: string, name: string): DynastyHeir {
  return { ...GIRL, id, name, gender: 'male', madchen: undefined };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['E2: notoriety defaults, clamps, thresholds, fines and the op table are frozen', () => {
  assert.equal(madchenNotoriety(undefined), 0, 'no heir reads as zero');
  assert.equal(madchenNotoriety(campaign().dynasty.heirs[0]), 0, 'a legacy Mädchen without the field reads as zero');
  assert.equal(madchenNotoriety(withMadchen(campaign(), { notoriety: 150 }).dynasty.heirs[0]), MADCHEN_NOTORIETY_MAX, 'over-cap clamps to 100');
  assert.equal(madchenNotoriety(withMadchen(campaign(), { notoriety: -7 }).dynasty.heirs[0]), 0, 'negative clamps to zero');
  assert.equal(madchenNotoriety(withMadchen(campaign(), { notoriety: Number.NaN }).dynasty.heirs[0]), 0, 'NaN reads as zero');
  assert.equal(madchenNotoriety(withMadchen(campaign(), { notoriety: 63 }).dynasty.heirs[0]), 63);

  assert.deepEqual(
    MADCHEN_REPRISAL_TIERS.map((t) => [t.id, t.min]),
    [['fine', 25], ['raid', 50], ['manhunt', 75]],
    'fine → raid → manhunt at 25 / 50 / 75'
  );
  const tiers: Array<[number, string | null]> = [
    [0, null], [24, null], [25, 'fine'], [49, 'fine'], [50, 'raid'], [74, 'raid'], [75, 'manhunt'], [100, 'manhunt'],
  ];
  for (const [value, expected] of tiers) assert.equal(madchenReprisalTier(value), expected, `notoriety ${value}`);
  assert.equal(madchenReprisalTier(-5), null, 'negative notoriety has no tier');
  assert.equal(madchenReprisalTier(250), 'manhunt', 'over-cap notoriety still reads as manhunt');

  assert.equal(madchenFineAmount(25), 38, '25 × 1.5 = 37.5 → 38 DA');
  assert.equal(madchenFineAmount(49), 74, '49 × 1.5 = 73.5 → 74 DA');
  assert.equal(madchenFineAmount(100), 150);
  assert.equal(madchenFineAmount(0), 0);
  assert.equal(madchenFineAmount(24), Math.round(24 * MADCHEN_FINE_PER_NOTORIETY));

  assert.equal(madchenDynastyFear(undefined), 0);
  assert.equal(madchenDynastyFear(campaign()), 0, 'legacy dynasty has no fear and reads zero');
  const afraid = campaign();
  assert.equal(
    madchenDynastyFear({ ...afraid, dynasty: { ...afraid.dynasty, fear: 150 } }),
    100,
    'fear clamps at 100'
  );
  assert.equal(MADCHEN_DYNASTY_FEAR_MAX, 100);

  assert.deepEqual(MADCHEN_OPERATION_NOTORIETY, {
    sabotage: 4,
    bombing: 8,
    assassination: 18,
    kidnapping: 8,
    arson: 10,
    garrison_turn: 12,
    spectacle_execution: 18,
  });
  assert.equal(MADCHEN_NOTORIETY_DECAY_PER_CYCLE, 5);
}],
  ['E2: 25 notoriety draws a scaled fine, cools 5, and resolves once per cycle', () => {
  const seed = campaign({}, 25);
  const after = stepMadchenHell(seed);
  assert.notEqual(after, seed);
  const heir = after.dynasty.heirs[0];
  assert.equal(madchenNotoriety(heir), 20, '25 − 5 decay');
  assert.equal(heir.madchen?.lastReprisalCycle, seed.cycle);
  assert.equal(after.dinarii, 1000 - 38, 'the 25-notoriety fine is 38 DA');
  assert.equal(after.dominance, 50, 'a fine leaves dominance alone');
  assert.equal(heir.madchen?.heat ?? 0, 0, 'a fine leaves heat alone');
  assert.equal(madchenDynastyFear(after), 0, 'a fine leaves dynasty fear alone');
  assert.equal(after.polityChronicle[0].id, `madchen_hell_${seed.cycle}_${GIRL.id}_fine`);
  assert.equal(after.polityChronicle[0].kind, 'civic_life');
  assert.match(after.polityChronicle[0].headline, /38 DA/);
  assert.match(after.polityChronicle[0].body, /fined the house 38 DA/);
  assert.match(after.markusBriefing, /fine lands/i);
  assert.match(after.markusBriefing, /38 DA/);
  assert.equal(after.polityChronicle.length, seed.polityChronicle.length + 1, 'one chronicle line');
  assert.equal(seed.dynasty.heirs[0].madchen?.notoriety, 25, 'the input campaign is not mutated');
  assert.equal(stepMadchenHell(after), after, 'a second call in the same cycle is a no-op');
  assert.equal(after.dinarii, 962);
}],
  ['E2: 50 notoriety draws a raid: −6 dominance, +10 heat, no fine, and the tier is read before the cool', () => {
  const seed = withMadchen(campaign(), { notoriety: 50, heat: 10 });
  const after = stepMadchenHell(seed);
  assert.equal(after.dinarii, 1000, 'a raid takes no coin');
  assert.equal(after.dominance, 50 - MADCHEN_RAID_DOMINANCE_LOSS);
  assert.equal(after.dominance, 44, '−6 dominance');
  assert.equal(after.dynasty.heirs[0].madchen?.heat, 10 + MADCHEN_RAID_HEAT);
  assert.equal(after.dynasty.heirs[0].madchen?.heat, 20, '+10 heat');
  assert.equal(madchenNotoriety(after.dynasty.heirs[0]), 45, '50 − 5 decay');
  assert.equal(madchenDynastyFear(after), 0, 'a raid does not name a sibling');
  assert.equal(after.dynasty.heirs[0].madchen?.manhunt ?? null, null);
  assert.equal(after.polityChronicle[0].id, `madchen_hell_${seed.cycle}_${GIRL.id}_raid`);
  assert.match(after.markusBriefing, /raid/i);
  assert.equal(after.polityChronicle.length, seed.polityChronicle.length + 1);

  // Clamps on the way in: heat at 95 + 10 → 100; dominance 4 − 6 → 0.
  const clamped = stepMadchenHell(withMadchen({ ...seed, dominance: 4 }, { heat: 95 }));
  assert.equal(clamped.dynasty.heirs[0].madchen?.heat, 100);
  assert.equal(clamped.dominance, 0);

  // 50 is a raid (not a fine), and the next cycle at 45 draws the fine tier.
  const nextCycle = stepMadchenHell({ ...after, cycle: after.cycle + 1 });
  const fine = madchenFineAmount(45);
  assert.equal(fine, 68);
  assert.equal(nextCycle.dinarii, 1000 - fine, 'the cooled 45 draws the fine tier next cycle');
  assert.equal(madchenNotoriety(nextCycle.dynasty.heirs[0]), 40);
  assert.equal(nextCycle.polityChronicle[0].id, `madchen_hell_${after.cycle + 1}_${GIRL.id}_fine`);
}],
  ['E2: 75 notoriety draws a manhunt: a named sibling is hunted, heat +20 and dynasty fear +12, no one dies', () => {
  const sib = sibling('heir_calf', 'Lucius Vex');
  const sibBefore = structuredClone(sib);
  const base = withMadchen(campaign({}, 75), { heat: 0 });
  const seed: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, fear: 10, heirs: [...base.dynasty.heirs, sib] },
  };
  const after = stepMadchenHell(seed);
  const heir = after.dynasty.heirs[0];
  assert.equal(madchenNotoriety(heir), 70, '75 − 5 decay');
  assert.equal(heir.madchen?.heat, MADCHEN_MANHUNT_HEAT);
  assert.equal(heir.madchen?.heat, 20);
  assert.equal(after.dynasty.fear, 10 + MADCHEN_MANHUNT_DYNASTY_FEAR);
  assert.equal(after.dynasty.fear, 22, '+12 dynasty fear');
  assert.equal(after.dinarii, 1000, 'a manhunt takes no coin');
  assert.equal(after.dominance, 50, 'a manhunt costs no dominance');
  assert.deepEqual(heir.madchen?.manhunt, { cycle: seed.cycle, siblingId: sib.id, siblingName: sib.name });
  assert.equal(after.dynasty.heirs.length, 2, 'the sibling is named, never removed');
  assert.deepEqual(after.dynasty.heirs[1], sibBefore, 'the hunted sibling is not mutated');
  assert.equal(after.polityChronicle[0].id, `madchen_hell_${seed.cycle}_${GIRL.id}_manhunt`);
  assert.match(after.polityChronicle[0].headline, /Lucius Vex/);
  assert.match(after.markusBriefing, /manhunt/i);
  assert.match(after.markusBriefing, /Lucius Vex/);
  assert.match(after.markusBriefing, /writ spills no blood/i);
  assert.equal(stepMadchenHell(after), after, 'once per cycle');

  // Dynasty fear clamps at 100.
  const feared = stepMadchenHell({ ...seed, dynasty: { ...seed.dynasty, fear: 95 } });
  assert.equal(feared.dynasty.fear, 100);

  // With no other heir there is nobody to name; the manhunt still burns heat and fear.
  const solo = stepMadchenHell(campaign({}, 75));
  const soloHeir = solo.dynasty.heirs[0];
  assert.equal(soloHeir.madchen?.manhunt ?? null, null, 'no sibling exists, no one is named');
  assert.equal(soloHeir.madchen?.heat, 20);
  assert.equal(solo.dynasty.fear, 12);
  assert.match(solo.polityChronicle[0].headline, /no sibling left to name/i);

  // When several siblings exist, the first other heir is the one named.
  const sib2 = sibling('heir_third', 'Tullia Vex');
  const many = stepMadchenHell({ ...seed, dynasty: { ...seed.dynasty, heirs: [...seed.dynasty.heirs, sib2] } });
  assert.deepEqual(many.dynasty.heirs[0].madchen?.manhunt, {
    cycle: seed.cycle,
    siblingId: sib.id,
    siblingName: sib.name,
  });
}],
  ['E2: only the highest crossed tier lands, once, and a quiet cool below 25 stays quiet', () => {
  const rows: Array<[number, 'fine' | 'raid' | 'manhunt' | null, number]> = [
    [24, null, 19],
    [25, 'fine', 20],
    [49, 'fine', 44],
    [50, 'raid', 45],
    [74, 'raid', 69],
    [75, 'manhunt', 70],
    [100, 'manhunt', 95],
  ];
  for (const [notoriety, tier, cooled] of rows) {
    const seed = campaign({}, notoriety);
    const after = stepMadchenHell(seed);
    const heir = after.dynasty.heirs[0];
    assert.equal(madchenNotoriety(heir), cooled, `notoriety ${notoriety} cools to ${cooled}`);
    assert.equal(heir.madchen?.lastReprisalCycle, seed.cycle);
    assert.equal(stepMadchenHell(after), after, `notoriety ${notoriety}: once per cycle`);
    if (tier === null) {
      assert.equal(after.polityChronicle.length, seed.polityChronicle.length, 'below 25 no chronicle line is written');
      assert.equal(after.dinarii, seed.dinarii);
      assert.equal(after.dominance, seed.dominance);
      assert.equal(madchenDynastyFear(after), 0);
      continue;
    }
    assert.equal(after.polityChronicle.length, seed.polityChronicle.length + 1, `notoriety ${notoriety} writes one line`);
    assert.equal(after.polityChronicle[0].id.endsWith(`_${tier}`), true, `notoriety ${notoriety} lands ${tier}`);
    if (tier === 'fine') {
      assert.equal(after.dinarii, seed.dinarii - madchenFineAmount(notoriety), 'only the fine lands');
      assert.equal(after.dominance, seed.dominance);
      assert.equal(after.dynasty.heirs[0].madchen?.heat ?? 0, 0);
    } else if (tier === 'raid') {
      assert.equal(after.dinarii, seed.dinarii, 'a raid is not also a fine');
      assert.equal(after.dominance, seed.dominance - MADCHEN_RAID_DOMINANCE_LOSS);
      assert.equal(after.dynasty.heirs[0].madchen?.heat, MADCHEN_RAID_HEAT);
      assert.equal(madchenDynastyFear(after), 0);
    } else {
      assert.equal(after.dinarii, seed.dinarii, 'a manhunt is not also a fine');
      assert.equal(after.dominance, seed.dominance, 'a manhunt is not also a raid');
      assert.equal(after.dynasty.heirs[0].madchen?.heat, MADCHEN_MANHUNT_HEAT);
      assert.equal(madchenDynastyFear(after), MADCHEN_MANHUNT_DYNASTY_FEAR);
    }
  }
}],
  ['E2: legacy saves, the un-enrolled, endings and empty houses are untouched; decay floors at zero', () => {
  const legacy = withMadchen(campaign(), { notoriety: undefined });
  assert.equal(stepMadchenHell(legacy), legacy, 'a legacy Mädchen with no notoriety is a no-op');
  const zero = campaign({}, 0);
  assert.equal(stepMadchenHell(zero), zero, 'zero notoriety is a no-op');
  const unenrolled = withMadchen(campaign(), { notoriety: 75, enrolled: false });
  assert.equal(stepMadchenHell(unenrolled), unenrolled, 'an un-enrolled heir is not in hell');
  const ended = campaign({ endingReached: 'codex_infamiae_exile' }, 75);
  assert.equal(stepMadchenHell(ended), ended, 'an ended campaign is not stepped');
  const childlessSeed = campaign({}, 75);
  const childless: CampaignState = { ...childlessSeed, dynasty: { ...childlessSeed.dynasty, heirs: [] } };
  assert.equal(stepMadchenHell(childless), childless, 'a house with no heirs is a no-op');

  // 20 notoriety cools 15 → 10 → 5 → 0 over four cycles without ever drawing a reprisal.
  let cool = campaign({}, 20);
  const chronicleBefore = cool.polityChronicle.length;
  for (let i = 0; i < 4; i += 1) {
    cool = stepMadchenHell({ ...cool, cycle: cool.cycle + 1 });
    assert.equal(madchenNotoriety(cool.dynasty.heirs[0]), 15 - i * 5, `after ${i + 1} cools`);
    assert.equal(cool.dinarii, 1000, 'cooling never charges the purse');
  }
  assert.equal(cool.polityChronicle.length, chronicleBefore, 'a quiet cool writes no chronicle line');
  assert.equal(madchenDynastyFear(cool), 0);
  assert.equal(stepMadchenHell(cool), cool, 'at zero the hell step is a no-op');
  assert.equal(cool.dynasty.heirs[0].madchen?.lastReprisalCycle, cool.cycle, 'the quiet cool was stamped');
}],
  ['E2: two Mädchen resolve independently in one step, each once', () => {
  const sister: DynastyHeir = {
    ...GIRL,
    id: 'heir_dagger',
    name: 'Octavia Vex',
    madchen: { ...GIRL.madchen!, firstBloodCycle: 1, notoriety: 75 },
  };
  const seed0 = campaign({}, 25);
  const seed: CampaignState = { ...seed0, dynasty: { ...seed0.dynasty, heirs: [seed0.dynasty.heirs[0], sister] } };
  const after = stepMadchenHell(seed);
  assert.equal(after.dynasty.heirs.length, 2);
  assert.equal(madchenNotoriety(after.dynasty.heirs[0]), 20, 'the first girl cools 25 → 20 and eats a fine');
  assert.equal(after.dinarii, 1000 - madchenFineAmount(25), 'only the fine is charged');
  assert.equal(madchenNotoriety(after.dynasty.heirs[1]), 70, 'the sister cools 75 → 70 and draws a manhunt');
  assert.equal(after.dynasty.heirs[1].madchen?.heat, MADCHEN_MANHUNT_HEAT);
  assert.equal(madchenDynastyFear(after), MADCHEN_MANHUNT_DYNASTY_FEAR);
  assert.deepEqual(after.dynasty.heirs[1].madchen?.manhunt, {
    cycle: seed.cycle,
    siblingId: GIRL.id,
    siblingName: GIRL.name,
  });
  assert.equal(after.dynasty.heirs[0].madchen?.lastReprisalCycle, seed.cycle);
  assert.equal(after.dynasty.heirs[1].madchen?.lastReprisalCycle, seed.cycle);
  assert.equal(after.polityChronicle.length, seed.polityChronicle.length + 2, 'two reprisals, two chronicle lines');
  assert.notEqual(after.polityChronicle[0].id, after.polityChronicle[1].id);
  assert.equal(stepMadchenHell(after), after, 'the whole step is idempotent in the cycle');
}],
];

test('madchenHell.test.ts — 7 cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'madchenHell.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
