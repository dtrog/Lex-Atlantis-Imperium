// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_WOUNDS,
  ARENA_WOUND_CHANCE,
  ARENA_WOUND_MAX_ACTIVE,
  ARENA_WOUND_TREAT_COST,
  activeArenaWounds,
  applyArenaWounds,
  arenaWoundEffectLabel,
  arenaWoundKey,
  arenaWoundModifiers,
  arenaWoundModifiersForFighter,
  getArenaWound,
  normalizeArenaWounds,
  planArenaWounds,
  remainingWoundCycles,
  tickArenaWounds,
  treatArenaWounds,
  woundsForFighter,
} from './arenaWounds';
import { createInitialCampaign, advanceGlobalCycle, applyCombatOutcome } from './strategyEngine';
import { createCombatEncounter, buildCombatOutcome } from './combatEngine';
import { getFighterCombatStats } from './fighterProgression';
import type { ArenaFighterReport, ArenaWound, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const PET = 'beast_molossian_hound';
const PET_KEY = `beast:${PET}`;

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle };
}

function wound(partial: Partial<ArenaWound> = {}): ArenaWound {
  return {
    woundId: 'split_brow',
    fighterKey: PET_KEY,
    fighterName: 'Brutus',
    gainedCycle: 5,
    healOnCycle: 8,
    ...partial,
  };
}

function report(partial: Partial<ArenaFighterReport> = {}): ArenaFighterReport {
  return {
    fighterKey: PET_KEY,
    unitId: `pet_${PET}`,
    name: 'Brutus',
    survived: true,
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the wound catalog is complete, unique and every entry has a real effect', () => {
  assert.equal(ARENA_WOUNDS.length, 8);
  assert.equal(new Set(ARENA_WOUNDS.map((w) => w.id)).size, 8);
  for (const w of ARENA_WOUNDS) {
    assert.ok(w.name.length > 0 && w.description.length > 0 && w.visual.length > 0);
    assert.ok(w.attackMod < 0, `${w.id} weakens the fighter`);
    assert.ok(w.maxHpMod <= 0, `${w.id} never raises max HP`);
    assert.ok(w.healCycles >= 2 && w.healCycles <= 5, `${w.id} heals in a sane window`);
    assert.equal(getArenaWound(w.id), w);
    assert.match(arenaWoundEffectLabel(w), /attack|max HP/);
  }
  assert.equal(ARENA_WOUND_CHANCE, 35);
  assert.equal(ARENA_WOUND_TREAT_COST, 30);
  assert.equal(arenaWoundKey('hybrid', 'x'), 'beast:x');
  assert.equal(arenaWoundKey('child', 'h1'), 'child:h1');
  assert.equal(getArenaWound('no_such_wound'), undefined);
}],
  ['normalizeArenaWounds drops corrupt entries and repairs a bad heal cycle', () => {
  const good = wound();
  const repaired = { ...wound({ woundId: 'black_eye' }), healOnCycle: 2, gainedCycle: 5 };
  const normalized = normalizeArenaWounds([
    good,
    { ...good, woundId: 'bogus' },
    { ...good, fighterKey: '' },
    null,
    42,
    repaired,
  ]);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].woundId, 'split_brow');
  assert.equal(normalized[1].healOnCycle, 6, 'healOnCycle is always at least gained + 1');
  assert.deepEqual(normalizeArenaWounds('nope'), []);
  assert.deepEqual(normalizeArenaWounds(undefined), []);
}],
  ['active wounds respect cycle expiry, modifiers and remaining cycles', () => {
  const campaign = { ...baseCampaign(7), arenaWounds: [wound(), wound({ woundId: 'rib_wrap', healOnCycle: 10 })] };
  assert.equal(activeArenaWounds(campaign).length, 2);
  assert.deepEqual(arenaWoundModifiers(campaign, PET_KEY), { attack: -2, maxHp: -6 });
  assert.equal(arenaWoundModifiers(campaign, 'beast:someone_else').attack, 0);
  assert.equal(woundsForFighter(campaign, PET_KEY).length, 2);
  assert.equal(remainingWoundCycles(campaign, campaign.arenaWounds![0]), 1);
  assert.equal(remainingWoundCycles(campaign, campaign.arenaWounds![1]), 3);

  const healed = { ...campaign, cycle: 8 };
  assert.equal(activeArenaWounds(healed).length, 1, 'split_brow heals at cycle 8');
  assert.deepEqual(arenaWoundModifiers(healed, PET_KEY), { attack: -1, maxHp: -6 });
  const ticked = tickArenaWounds(healed);
  assert.equal(ticked.arenaWounds?.length, 1);
  const again = tickArenaWounds({ ...campaign, cycle: 10 });
  assert.equal(again.arenaWounds?.length, 0);
  assert.equal(tickArenaWounds(campaign), campaign, 'nothing to prune returns the same state');
}],
  ['planArenaWounds is deterministic and guarantees a mark from every victory', () => {
  const campaign = baseCampaign(5);
  const first = planArenaWounds(campaign, [report()], true);
  const second = planArenaWounds(campaign, [report()], true);
  assert.deepEqual(first, second, 'same cycle + fighter = same wound');
  assert.equal(first.length, 1, 'a victory always leaves at least one mark');
  const def = getArenaWound(first[0].woundId)!;
  assert.equal(first[0].fighterKey, PET_KEY);
  assert.equal(first[0].fighterName, 'Brutus');
  assert.equal(first[0].gainedCycle, 5);
  assert.equal(first[0].healOnCycle, 5 + def.healCycles);

  // A fallen fighter is not wounded and empty rosters plan nothing.
  assert.deepEqual(planArenaWounds(campaign, [report({ survived: false })], true), []);
  assert.deepEqual(planArenaWounds(campaign, [], true), []);
  assert.deepEqual(planArenaWounds(campaign, undefined, true), []);

  // Deterministic on a defeat too, and different cycles can pick different wounds.
  const defeat = planArenaWounds(campaign, [report()], false);
  assert.deepEqual(planArenaWounds(campaign, [report()], false), defeat);
  const idsOverCycles = new Set<string>();
  for (let cycle = 1; cycle <= 12; cycle += 1) {
    const fresh = planArenaWounds(baseCampaign(cycle), [report()], true)[0];
    if (fresh) idsOverCycles.add(fresh.woundId);
  }
  assert.ok(idsOverCycles.size >= 2, 'the wound kind varies by cycle');
}],
  ['planArenaWounds caps active wounds and never re-wounds the same fighter in one cycle', () => {
  const campaign = baseCampaign(5);
  const one = planArenaWounds(campaign, [report()], true)[0];
  const withOne = applyArenaWounds(campaign, { victory: true, arenaFighters: [report()] } as never);
  assert.deepEqual(withOne.arenaWounds, [one]);
  assert.equal(planArenaWounds(withOne, [report()], true).length, 0, 'same cycle: idempotent');
  assert.equal(applyArenaWounds(withOne, { victory: true, arenaFighters: [report()] } as never), withOne);

  const twoActive: CampaignState = {
    ...campaign,
    arenaWounds: [
      wound({ woundId: 'split_brow' }),
      wound({ woundId: 'black_eye', healOnCycle: 7 }),
    ],
  };
  assert.equal(planArenaWounds(twoActive, [report()], true).length, 0, `cap of ${ARENA_WOUND_MAX_ACTIVE} active wounds`);
  // Once one heals, the next cycle can wound again, but avoids the still-active kind.
  const later = planArenaWounds({ ...twoActive, cycle: 7 }, [report()], true);
  assert.equal(later.length, 1);
  assert.notEqual(later[0].woundId, 'split_brow');
}],
  ['applyArenaWounds appends fresh wounds and ignores non-arena outcomes', () => {
  const campaign = baseCampaign(5);
  const next = applyArenaWounds(campaign, {
    victory: true,
    arenaFighters: [report(), report({ fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga', survived: true })],
  } as never);
  assert.ok((next.arenaWounds?.length ?? 0) >= 1);
  assert.ok(next.arenaWounds!.some((w) => w.fighterKey === PET_KEY));
  assert.equal(applyArenaWounds(campaign, { victory: true } as never), campaign, 'no fighter report: no wound');
  const odd = applyArenaWounds(campaign, {
    victory: true,
    arenaFighters: [report(), report({ fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga' })],
  } as never);
  assert.notEqual(odd, campaign);
}],
  ['the Medicus treats every active wound on one fighter for 30 DA each', () => {
  const campaign: CampaignState = {
    ...baseCampaign(5),
    dinarii: 100,
    arenaWounds: [
      wound({ woundId: 'split_brow' }),
      wound({ woundId: 'rib_wrap', healOnCycle: 10 }),
      wound({ woundId: 'black_eye', fighterKey: 'slave:s1', fighterName: 'Daga', healOnCycle: 7 }),
    ],
  };
  const treated = treatArenaWounds(campaign, PET_KEY);
  assert.equal(treated.ok, true);
  assert.equal(treated.cost, 60);
  assert.equal(treated.treated, 2);
  assert.equal(treated.state.dinarii, 40);
  assert.deepEqual(
    treated.state.arenaWounds?.map((w) => w.fighterKey),
    ['slave:s1'],
    'only the treated fighter loses wounds'
  );
  assert.equal(treatArenaWounds(campaign, 'beast:nobody').ok, false);
  const poorCampaign = { ...campaign, dinarii: 10 };
  const poor = treatArenaWounds(poorCampaign, PET_KEY);
  assert.equal(poor.ok, false);
  assert.equal(poor.state, poorCampaign, 'a refused treatment leaves the campaign untouched');
  assert.match(poor.message, /60 DA/);
}],
  ['wounds lower the fighter combat stats used by the arena and heal back', () => {
  const campaign = baseCampaign(5);
  const healthy = getFighterCombatStats(campaign, 'beast', PET)!;
  const wounded = { ...campaign, arenaWounds: [wound({ woundId: 'rib_wrap', healOnCycle: 10 })] };
  const hurt = getFighterCombatStats(wounded, 'beast', PET)!;
  // The rib wound costs −1 attack, but the Scarred byname grants +1 (Wave 35).
  assert.equal(hurt.attack, healthy.attack, 'the Scarred boon cancels the rib wound attack penalty');
  assert.equal(hurt.maxHp, healthy.maxHp - 6);
  assert.deepEqual(arenaWoundModifiersForFighter(wounded, 'hybrid', PET), { attack: -1, maxHp: -6 }, 'hybrid shares the beast key');
  const recovered = getFighterCombatStats({ ...wounded, cycle: 10 }, 'beast', PET)!;
  assert.deepEqual(recovered, healthy, 'an expired wound stops biting even before pruning');
}],
  ['a arena victory outcome carries the fighters and applyCombatOutcome leaves a wound', () => {
  const campaign = baseCampaign(3);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const won = { ...combat, phase: 'victory' as const };
  const full = applyCombatOutcome(campaign, {
    ...buildCombatOutcome(won, campaign),
    spectacle: 80,
  });
  const fresh = full.arenaWounds?.[0];
  assert.ok(fresh, 'the winning house fighter takes a wound home');
  assert.equal(fresh?.fighterKey, PET_KEY);
  assert.equal(fresh?.gainedCycle, 3);
  assert.ok((fresh?.healOnCycle ?? 0) > 3);

  // advanceGlobalCycle eventually tick-prunes the wound once its cycle arrives.
  let cycled = full;
  for (let i = 0; i < 8; i += 1) cycled = advanceGlobalCycle(cycled);
  assert.equal((cycled.arenaWounds ?? []).length, 0, 'the wound heals over the cycles');
}],
  ['normalizeArenaWounds validates before capping: corrupt leading rows never evict valid wounds', () => {
  const raw: unknown[] = [];
  for (let i = 0; i < 100; i += 1) raw.push(null, 42, { ...wound(), woundId: 'bogus' }, { ...wound(), fighterKey: '' });
  for (let i = 0; i < 70; i += 1) {
    raw.push(wound({ fighterKey: `slave:valid${i}`, fighterName: `Valid ${i}` }));
  }
  const normalized = normalizeArenaWounds(raw);
  assert.equal(normalized.length, 64);
  assert.equal(normalized[0].fighterKey, 'slave:valid0', 'the first valid wound survives corrupt leading rows');
  assert.equal(normalized[63].fighterKey, 'slave:valid63');
  assert.equal(normalized.some((entry) => entry.fighterKey === 'slave:valid64'), false);
}],
];










test('arenaWounds.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaWounds.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
