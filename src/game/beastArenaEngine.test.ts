// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  beastPower,
  breedBeasts,
  trainBeast,
} from './beastArenaEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['beasts are trained for loyalty and strength', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const before = { ...hound.stats, loyalty: hound.loyalty };
  const res = trainBeast(state, hound.id);
  assert.equal(res.ok, true);
  const after = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(after.loyalty > before.loyalty, 'loyalty rises');
  assert.ok(after.stats.attack > before.attack, 'attack rises');
}],
  ['two tamed beasts breed a superior progeny', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)),
  };
  const res = breedBeasts(tamed, hound.id, panther.id);
  assert.equal(res.ok, true);
  assert.equal(res.state.pets.length, state.pets.length + 1);
  const progeny = res.state.pets[res.state.pets.length - 1];
  assert.equal(progeny.tamed, true);
  assert.ok(beastPower(progeny) > 0);
}],
  ['training never claws back spliced stats already above the breeding caps', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const spliced = {
    ...hound,
    stats: { ...hound.stats, attack: 40, maxHp: 170 },
  };
  const campaign: CampaignState = {
    ...state,
    pets: state.pets.map((b) => (b.id === hound.id ? spliced : b)),
  };

  const res = trainBeast(campaign, hound.id);
  assert.equal(res.ok, true, res.message);
  const after = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(after.stats.attack >= 40, `attack fell to ${after.stats.attack}`);
  assert.ok(after.stats.maxHp >= 170, `max HP fell to ${after.stats.maxHp}`);
  assert.equal(after.loyalty, Math.min(100, spliced.loyalty + 6));
}],
  ['progeny ids stay unique when pets are removed between breedings', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)),
  };

  const first = breedBeasts(tamed, hound.id, panther.id);
  assert.equal(first.ok, true);
  // Remove an unrelated pet so the next breed sees the same pets.length again.
  const trimmed: CampaignState = {
    ...first.state,
    pets: first.state.pets.filter((b) => b.id !== 'beast_alpine_wolf'),
  };
  const second = breedBeasts(trimmed, hound.id, panther.id);
  assert.equal(second.ok, true);
  const progenyIds = second.state.pets
    .filter((b) => b.id.startsWith('beast_progeny_'))
    .map((b) => b.id);
  assert.equal(new Set(progenyIds).size, progenyIds.length, `duplicate ids: ${progenyIds.join(', ')}`);
}],
  ['selective breeding averages armour without flattening it at 10', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const armoured: CampaignState = {
    ...state,
    pets: state.pets.map((b) => {
      if (b.id === hound.id) return { ...b, stats: { ...b.stats, armor: 13 } };
      if (b.id === panther.id) return { ...b, tamed: true, stats: { ...b.stats, armor: 11 } };
      return b;
    }),
  };

  const res = breedBeasts(armoured, hound.id, panther.id);
  assert.equal(res.ok, true, res.message);
  const progeny = res.state.pets[res.state.pets.length - 1];
  assert.equal(progeny.stats.armor, 12, 'armour is the average of the parents');
}],
  ['training costs 50 DA and grants exactly +1 ATK, +2 max HP, +6 loyalty', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = trainBeast(state, hound.id);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.dinarii, state.dinarii - 50);
  const after = res.state.pets.find((b) => b.id === hound.id)!;
  assert.equal(after.stats.attack, hound.stats.attack + 1);
  assert.equal(after.stats.maxHp, hound.stats.maxHp + 2);
  assert.equal(after.loyalty, hound.loyalty + 6);
}],
  ['training refuses an untamed beast and an empty treasury', () => {
  const state = rich();
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  assert.equal(state.pets.find((b) => b.id === 'beast_caspian_panther')!.tamed, false, 'fixture: panther starts untamed');
  assert.equal(trainBeast(state, panther.id).ok, false, 'untamed beasts cannot be trained');
  const poor: CampaignState = { ...state, dinarii: 0 };
  assert.equal(trainBeast(poor, 'beast_molossian_hound').ok, false, 'training costs 50 DA');
}],
  ['training stops at the 32 ATK / 130 max HP caps without clawing back', () => {
  const state = rich();
  const houndId = 'beast_molossian_hound';
  let campaign = state;
  for (let i = 0; i < 200; i += 1) {
    const res = trainBeast(campaign, houndId);
    if (!res.ok) break;
    campaign = res.state;
  }
  const final = campaign.pets.find((b) => b.id === houndId)!;
  assert.ok(final.stats.attack <= 32, `attack ${final.stats.attack} above the 32 cap`);
  assert.ok(final.stats.maxHp <= 130, `max HP ${final.stats.maxHp} above the 130 cap`);
}],
  ['breeding begets exact stats: maxHp avg+4, ATK avg+2, ARM avg, MOV max, loyalty 70, generation +1', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = { ...state.pets.find((b) => b.id === 'beast_caspian_panther')!, tamed: true };
  const campaign: CampaignState = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? panther : b)),
  };
  const res = breedBeasts(campaign, hound.id, panther.id);
  assert.equal(res.ok, true, res.message);
  const progeny = res.state.pets.find((p) => p.id.startsWith('beast_progeny_'))!;
  assert.equal(progeny.tamed, true);
  assert.equal(progeny.loyalty, 70);
  assert.equal(progeny.generation, (hound.generation ?? 0) + 1);
  assert.equal(progeny.abilityId, hound.abilityId, 'progeny inherits a parent ability');
  assert.equal(progeny.stats.maxHp, Math.round((hound.stats.maxHp + panther.stats.maxHp) / 2) + 4);
  assert.equal(progeny.stats.attack, Math.round((hound.stats.attack + panther.stats.attack) / 2) + 2);
  assert.equal(progeny.stats.armor, Math.round((hound.stats.armor + panther.stats.armor) / 2));
  assert.equal(progeny.stats.moveRange, Math.max(hound.stats.moveRange, panther.stats.moveRange));
  assert.ok(res.state.pets.find((b) => b.id === hound.id), 'parent A not consumed');
  assert.ok(res.state.pets.find((b) => b.id === panther.id), 'parent B not consumed');
  assert.equal(res.state.dinarii, state.dinarii - 250);
}],
  ['breeding armour is the uncapped parental average', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = { ...state.pets.find((b) => b.id === 'beast_caspian_panther')!, tamed: true };
  const campaign: CampaignState = {
    ...state,
    pets: state.pets.map((b) =>
      b.id === hound.id
        ? { ...b, stats: { ...b.stats, armor: 22 } }
        : b.id === panther.id
          ? { ...b, tamed: true, stats: { ...b.stats, armor: 18 } }
          : b
    ),
  };
  const res = breedBeasts(campaign, hound.id, panther.id);
  assert.equal(res.ok, true, res.message);
  const progeny = res.state.pets.find((p) => p.id.startsWith('beast_progeny_'))!;
  assert.equal(progeny.stats.armor, 20, 'armour averages 22 and 18 to 20 rather than being flattened at 14');
}],
  ['breeding refuses the same beast twice and an empty treasury', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = { ...state.pets.find((b) => b.id === 'beast_caspian_panther')!, tamed: true };
  const tamed: CampaignState = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? panther : b)),
  };
  assert.equal(breedBeasts(state, hound.id, panther.id).ok, false, 'an untamed beast cannot breed');
  assert.equal(breedBeasts(state, hound.id, hound.id).ok, false, 'a beast cannot breed with itself');
  assert.equal(breedBeasts(tamed, hound.id, panther.id).ok, true);
  const poor: CampaignState = { ...tamed, dinarii: 0 };
  assert.equal(breedBeasts(poor, hound.id, panther.id).ok, false, 'breeding costs 250 DA');
}],
];











test('beastArenaEngine.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'beastArenaEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
