// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import {
  doseCombatEffect,
  SPECTACLE_DOSE_CAP,
  SPECTACLE_DOSE_GAIN_MULTIPLIERS,
  SPECTACLE_INTERVENTION_COSTS,
  interventionEntry,
  interventionUsed,
  spectacleBuyMob,
  spectacleBeastUnleashed,
  spectacleDose,
  spectacleDoseCount,
  spectacleDoseRoll,
  spectacleInterventionAvailable,
  spectacleMercuriaWearerId,
  spectacleMobBought,
  spectacleRipClothes,
  spectacleSabotage,
  spectacleUnleashBeast,
  spectacleVerdict,
  createMadchenFamilicideCombat,
  madchenFamilicideBoutId,
  settleMadchenFamilicideSpectacle,
} from './spectacleInterventions';
import type { CampaignState, CombatState, DoctrinalOfficeId, DynastyHeir } from './types';
import { madchenNotoriety } from './madchenHell';
import {
  EMPTY_CUP_OBSERVANCE_ID,
  asceticStreak,
  asceticVowOf,
  emptyCupBrokenThisCycle,
  keepObservance,
} from './asceticEngine';
import {
  ARENA_SHOW_TEAM_BUFF_MS,
  advanceArenaShow,
  placeArenaShowLiveBet,
  startArenaShow,
} from './arenaShow';
import { ancillaModelForSlaveUnit as slaveCastFor } from '../components/world3d/livingCast';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function makeSpectacleCampaign(): CampaignState {
  const base = createInitialCampaign(defaultProfile);
  const heir = {
    id: 'heir_spectacle_intervention',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: true,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
  };
  return {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    // Wave 102 (A4) — arena dosing is gated to Hegemon (vice_economy) or the
    // Chemist office; this fixture is a household that has held rank 4, so the
    // existing 41 dose/sabotage/beast/mob cases still exercise a Hegemon sand.
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'chemist'] as DoctrinalOfficeId[],
    dynasty: { ...base.dynasty, heirs: [heir] },
    dinarii: 500,
    viceState: {
      ...base.viceState!,
      substances: {
        ...base.viceState!.substances,
        soma: { stock: 3, price: 10, quality: 1 },
      },
    },
  };
}

function makeSpectacleCombat(campaign: CampaignState) {
  const nation = campaign.nations[0];
  const heir = campaign.dynasty.heirs[0];
  return createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'child_ludus' as const,
      fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
    },
  });
}

/* Wave 103 (Lane C, E3) — a family-execution card: the Mädchen is Berserk
   (bloodlust 96), her keeper is absent (= failing), a hidden bastard and a
   legitimate heir sit in the house, and the consort is on the dynasty. */
function familyExecutionSeed(): CampaignState {
  const base = makeSpectacleCampaign();
  const template = base.dynasty.heirs[0];
  const girl: DynastyHeir = {
    ...template,
    id: 'heir_family_blade',
    name: 'Sexta Vex',
    isDesignatedHeir: false,
    madchen: {
      enrolled: true,
      trainingCycles: 4,
      graduated: true,
      firstBloodCycle: 1,
      bloodlust: 96,
      heat: 0,
      notoriety: 0,
      operations: [],
    },
  };
  const bastard: DynastyHeir = {
    ...template,
    id: 'heir_bastard_5_1',
    name: 'Bastard of Livia',
    isBastard: true,
    isDesignatedHeir: false,
    madchen: { enrolled: false, trainingCycles: 0, graduated: false },
  };
  const legit: DynastyHeir = {
    ...template,
    id: 'heir_legit_5_1',
    name: 'Primus Vex',
    gender: 'male',
    isBastard: false,
    isDesignatedHeir: true,
    madchen: { enrolled: false, trainingCycles: 0, graduated: false },
  };
  return {
    ...base,
    ethicalScore: 0,
    imperialSuspicion: 20,
    dinarii: 1000,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      fear: 0,
      heirs: [girl, bastard, legit],
    },
  };
}

const FAMILY_GIRL_ID = 'heir_family_blade';
const FAMILY_BASTARD_ID = 'heir_bastard_5_1';
const FAMILY_LEGIT_ID = 'heir_legit_5_1';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['spectacleDose buffs the fighter and drains vice stock with addiction', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const before = combat.units.find((u) => u.faction === 'player')!;
  const beforeStock = campaign.viceState!.substances.soma.stock;

  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, true, res.message);
  const after = res.combat.units.find((u) => u.faction === 'player')!;
  assert.ok(after.attack > before.attack, 'soma raises the fighter\u2019s attack');
  assert.equal(res.campaign.viceState!.substances.soma.stock, beforeStock - 1, 'soma is consumed');
  assert.ok(res.campaign.ethicalScore < campaign.ethicalScore, 'doping stains ethics');
  assert.ok(
    (res.campaign.dynasty.heirs[0].drugAddiction ?? 0) > 0,
    'the heir accrues dependence'
  );
  assert.ok(res.combat.logs[0].text.includes('soma'), 'the exchange is logged');
}],
  ['spectacleDose refuses when the vice supply is empty', () => {
  const campaign = makeSpectacleCampaign();
  const empty: CampaignState = {
    ...campaign,
    viceState: { ...campaign.viceState!, substances: { ...campaign.viceState!.substances, soma: { stock: 0, price: 10, quality: 1 } } },
  };
  const combat = makeSpectacleCombat(empty);
  const res = spectacleDose(empty, combat, 'soma');
  assert.equal(res.ok, false);
  assert.match(res.message, /No soma in the vice supply/i);
}],
  ['spectacleSabotage debuffs the opponent and costs DA and suspicion', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const before = combat.units.find((u) => u.faction === 'enemy')!;
  const beforeDinarii = campaign.dinarii;

  const res = spectacleSabotage(campaign, combat, 'chemical');
  assert.equal(res.ok, true, res.message);
  const after = res.combat.units.find((u) => u.faction === 'enemy')!;
  assert.ok(after.attack < before.attack, 'chemical sabotage weakens the opponent');
  assert.ok(after.hp < before.hp, 'chemical sabotage bloodies the opponent');
  assert.equal(res.campaign.dinarii, beforeDinarii - 120, 'sabotage costs 120 DA');
  assert.equal(res.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) + 3, 'sabotage raises suspicion');
  assert.ok(res.campaign.ethicalScore < campaign.ethicalScore, 'sabotage stains ethics');
  assert.match(res.combat.logs[0].text, /doctored water bucket/i, 'the sabotage is logged');
}],
  ['spectacleSabotage refuses the comfort method when the district is closed', () => {
  const campaign = makeSpectacleCampaign();
  const closed: CampaignState = {
    ...campaign,
    viceState: { ...campaign.viceState!, comfortDistrict: false, dealers: 0 },
  };
  const combat = makeSpectacleCombat(closed);
  const res = spectacleSabotage(closed, combat, 'comfort');
  assert.equal(res.ok, false);
  assert.match(res.message, /comfort district is closed/i);
}],
  ["dosing the player's Mädchen builds her dependence like any other heir", () => {
  const base = makeSpectacleCampaign();
  const heir = {
    ...base.dynasty.heirs[0],
    madchen: { enrolled: true as const, trainingCycles: 4, graduated: true },
  };
  const campaign: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [heir] },
  };
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: heir.id, name: heir.name, heirId: heir.id },
      victim: { kind: 'unterkind', id: 'unterkind_dose', name: 'Branded Child' },
    },
  });

  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, true, res.message);
  assert.ok(
    (res.campaign.dynasty.heirs[0].drugAddiction ?? 0) > 0,
    'the Mädchen accrues dependence like any child on the sand'
  );
}],
  ['a dose that fells the fighter settles the card immediately', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = {
    ...base,
    viceState: {
      ...base.viceState!,
      substances: {
        ...base.viceState!.substances,
        dust: { stock: 5, price: 12, quality: 1 },
      },
    },
  };
  let combat = makeSpectacleCombat(campaign);
  combat = {
    ...combat,
    units: combat.units.map((u) =>
      u.faction === 'player' ? { ...u, hp: 1, shield: 0 } : u
    ),
  };

  const res = spectacleDose(campaign, combat, 'dust');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.phase, 'defeat', 'the sand has settled when the fighter drops');
  assert.equal(res.combat.units.find((u) => u.faction === 'player')?.hp, 0);
}],
  ['spectacleSabotage with the comfort district costs 150 DA and weakens the opponent', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = {
    ...base,
    dinarii: 200,
    viceState: { ...base.viceState!, comfortDistrict: true },
  };
  const combat = makeSpectacleCombat(campaign);
  const enemy = combat.units.find((u) => u.faction === 'enemy')!;
  const res = spectacleSabotage(campaign, combat, 'comfort');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign.dinarii, 200 - 150, 'comfort sabotage costs 150 DA');
  assert.equal(res.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) + 2, 'comfort sabotage raises suspicion');
  const after = res.combat.units.find((u) => u.id === enemy.id)!;
  assert.ok(after.attack < enemy.attack, 'comfort distraction costs the opponent attack');
  assert.ok(after.hp < enemy.hp, 'and bloodies them');
}],
  ['spectacleDose with alcohol costs 25 DA and consumes tavern stock', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = {
    ...base,
    dinarii: 100,
    tavernState: { ...base.tavernState!, stock: 3 },
  };
  const combat = makeSpectacleCombat(campaign);
  const res = spectacleDose(campaign, combat, 'alcohol');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign.dinarii, 100 - 25, 'a round costs 25 DA');
  assert.equal(res.campaign.tavernState?.stock, 2, 'one drink is consumed');
}],
  ['spectacleDose refuses a dry tavern', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = { ...base, dinarii: 100, tavernState: { ...base.tavernState!, stock: 0 } };
  const combat = makeSpectacleCombat(campaign);
  const res = spectacleDose(campaign, combat, 'alcohol');
  assert.equal(res.ok, false);
  assert.match(res.message, /tavern is dry/i);
}],
  ['spectacleDose is refused once the bout has settled', () => {
  const campaign = makeSpectacleCampaign();
  let combat = makeSpectacleCombat(campaign);
  combat = { ...combat, phase: 'victory' as const };
  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, false);
  assert.match(res.message, /already settled/i);
}],
  ['spectacleSabotage is refused when no opponent remains on the sand', () => {
  const campaign = makeSpectacleCampaign();
  let combat = makeSpectacleCombat(campaign);
  combat = { ...combat, units: combat.units.filter((u) => u.faction === 'player') };
  const res = spectacleSabotage(campaign, combat, 'chemical');
  assert.equal(res.ok, false);
  assert.match(res.message, /No opponent/i);
}],
  ['spectacleUnleashBeast looses one wolf for 180 DA, +3 suspicion and −4 ethics (A-11)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const enemiesBefore = combat.units.filter((u) => u.faction === 'enemy').length;
  const player = combat.units.find((u) => u.faction === 'player')!;

  const res = spectacleUnleashBeast(campaign, combat, 'wolf');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign.dinarii, campaign.dinarii - SPECTACLE_INTERVENTION_COSTS.unleash_wolf);
  assert.equal(res.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) + 3, '+3 suspicion');
  assert.equal(res.campaign.ethicalScore, campaign.ethicalScore - 4, '−4 ethics');

  const enemiesAfter = res.combat.units.filter((u) => u.faction === 'enemy');
  assert.equal(enemiesAfter.length, enemiesBefore + 1, 'exactly one hostile unit is added');
  const beast = enemiesAfter.find((u) => u.id.startsWith('beast_unleashed_'))!;
  assert.ok(beast, 'the beast carries the beast_unleashed_ id');
  assert.ok(!/^enemy_/.test(beast.id), 'the id never collides with enemy_* ids');
  assert.equal(beast.faction, 'enemy');
  assert.deepEqual([beast.hp, beast.maxHp, beast.attack, beast.armor], [64, 64, 15, 2]);
  assert.equal(beast.beastArchetype, 'dire_wolf');
  const adjacent = Math.abs(beast.x - player.x) + Math.abs(beast.y - player.y) === 1;
  assert.equal(adjacent, false, 'the beast lands on a tile not orthogonally adjacent to a player');

  const twice = spectacleUnleashBeast(res.campaign, res.combat, 'lion');
  assert.equal(twice.ok, false, 'once per bout');
  assert.match(twice.message, /already been loosed/i);
  assert.deepEqual(twice.campaign, res.campaign, 'a refusal changes nothing');
  assert.deepEqual(twice.combat, res.combat);
}],
  ['spectacleUnleashBeast prices each beast and scales the chimera', () => {
  const campaign = { ...makeSpectacleCampaign(), dinarii: 1000 };
  const chimera = spectacleUnleashBeast(campaign, makeSpectacleCombat(campaign), 'chimera');
  assert.equal(chimera.ok, true, chimera.message);
  assert.equal(chimera.campaign.dinarii, 1000 - SPECTACLE_INTERVENTION_COSTS.unleash_chimera);
  const unit = chimera.combat.units.find((u) => u.faction === 'enemy' && u.id.startsWith('beast_unleashed_'))!;
  assert.deepEqual([unit.hp, unit.attack, unit.armor], [120, 23, 5]);
  assert.equal(unit.beastColors?.scale, 1.5, 'the chimera reuses the lion rig at 1.5 scale');
  assert.equal(unit.beastArchetype, 'arena_lion');

  const lion = spectacleUnleashBeast(campaign, makeSpectacleCombat(campaign), 'lion');
  assert.equal(lion.ok, true, lion.message);
  assert.equal(lion.campaign.dinarii, 1000 - SPECTACLE_INTERVENTION_COSTS.unleash_lion);
  const lionUnit = lion.combat.units.find((u) => u.faction === 'enemy' && u.id.startsWith('beast_unleashed_'))!;
  assert.deepEqual([lionUnit.hp, lionUnit.attack, lionUnit.armor], [88, 19, 3]);
}],
  ['spectacleUnleashBeast refuses without coin, after the card, or with no open sand (A-11)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);

  const poor = { ...campaign, dinarii: 10 };
  const broke = spectacleUnleashBeast(poor, combat, 'wolf');
  assert.equal(broke.ok, false);
  assert.match(broke.message, /costs 180 DA/i);
  assert.equal(broke.campaign.dinarii, 10, 'a refusal never spends');

  const settled = spectacleUnleashBeast(campaign, { ...combat, phase: 'defeat' as const }, 'wolf');
  assert.equal(settled.ok, false);
  assert.match(settled.message, /already settled/i);

  const player = combat.units.find((u) => u.faction === 'player')!;
  const cramped = {
    ...combat,
    units: [player],
    tiles: combat.tiles.filter((t) => Math.abs(t.x - player.x) + Math.abs(t.y - player.y) <= 1),
  };
  const full = spectacleUnleashBeast(campaign, cramped, 'wolf');
  assert.equal(full.ok, false);
  assert.match(full.message, /No open sand/i);
}],
  ['spectacleBuyMob: laurels cost 150 DA and warm ethics once per bout (A-11)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const first = spectacleBuyMob(campaign, combat, 'laurels');
  assert.equal(first.ok, true, first.message);
  assert.equal(first.campaign.dinarii, campaign.dinarii - SPECTACLE_INTERVENTION_COSTS.mob_laurels);
  assert.equal(first.campaign.ethicalScore, campaign.ethicalScore + 4, '+4 ethics for the crowd’s favour');
  assert.equal(spectacleMobBought(first.combat, 'laurels'), true);

  const second = spectacleBuyMob(first.campaign, first.combat, 'laurels');
  assert.equal(second.ok, false, 'laurels once per bout');
  assert.match(second.message, /already been wined/i);

  const chant = spectacleBuyMob(first.campaign, first.combat, 'chant');
  assert.equal(chant.ok, true, 'chant is a separate once-per-bout purchase');
  assert.equal(chant.campaign.dinarii, first.campaign.dinarii - SPECTACLE_INTERVENTION_COSTS.mob_chant);
}],
  ['spectacleBuyMob: chant costs 250 DA, +2 suspicion and +1 AP clamped at maxAp (A-11)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const fighter = combat.units.find((u) => u.faction === 'player')!;
  const drained = {
    ...combat,
    units: combat.units.map((u) => (u.id === fighter.id ? { ...u, ap: 0 } : u)),
  };

  const res = spectacleBuyMob(campaign, drained, 'chant');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign.dinarii, campaign.dinarii - SPECTACLE_INTERVENTION_COSTS.mob_chant);
  assert.equal(res.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) + 2, '+2 suspicion');
  const after = res.combat.units.find((u) => u.id === fighter.id)!;
  assert.equal(after.ap, 1, '+1 AP');

  const cappedCombat = {
    ...combat,
    units: combat.units.map((u) => (u.id === fighter.id ? { ...u, ap: u.maxAp } : u)),
  };
  const capped = spectacleBuyMob(campaign, cappedCombat, 'chant');
  assert.equal(capped.ok, true, capped.message);
  assert.equal(capped.combat.units.find((u) => u.id === fighter.id)!.ap, fighter.maxAp, 'AP clamps at maxAp');

  const twice = spectacleBuyMob(res.campaign, res.combat, 'chant');
  assert.equal(twice.ok, false);
  assert.match(twice.message, /already chanted/i);
}],
  ['F2: the buy_mob guard survives log eviction and a mid-bout save', () => {
  for (const kind of ['laurels', 'chant'] as const) {
    const campaign = makeSpectacleCampaign();
    const combat = makeSpectacleCombat(campaign);
    const first = spectacleBuyMob(campaign, combat, kind);
    assert.equal(first.ok, true, first.message);
    assert.deepEqual(first.combat.spectacleMobBought, [kind], 'the purchase is on the durable field');
    assert.equal(spectacleMobBought(first.combat, kind), true);

    // Twenty newer entries evict every `log_mob_*` marker from the 14-entry log.
    const flooded: CombatState = {
      ...first.combat,
      logs: [
        ...Array.from({ length: 20 }, (_, index) => ({
          id: `log_flood_${index}`,
          turn: 12,
          text: 'The sand shifts under the gate.',
          tone: 'neutral' as const,
        })),
        ...first.combat.logs,
      ].slice(0, 14),
    };
    assert.equal(
      flooded.logs.some((entry) => entry.id.startsWith(`log_mob_${kind}_`)),
      false,
      'the capped log no longer carries the marker'
    );
    assert.equal(spectacleMobBought(flooded, kind), true, 'the durable field still remembers');

    const second = spectacleBuyMob(first.campaign, flooded, kind);
    assert.equal(second.ok, false, 'the once-per-bout guard is durable');
    assert.equal(second.campaign.dinarii, first.campaign.dinarii, 'a refusal never spends');
    assert.deepEqual(second.combat, flooded, 'a refusal never changes the combat state');

    // A mid-bout save/load keeps the guard: the combat state round-trips through JSON.
    const reloaded = JSON.parse(JSON.stringify(first.combat)) as CombatState;
    assert.deepEqual(reloaded.spectacleMobBought, [kind]);
    assert.equal(spectacleMobBought(reloaded, kind), true);
    const afterReload = spectacleBuyMob(first.campaign, reloaded, kind);
    assert.equal(afterReload.ok, false, 'a reloaded mid-bout save cannot re-buy');

    if (kind === 'laurels') {
      // The other coin stays a separate purchase.
      assert.equal(spectacleMobBought(reloaded, 'chant'), false);
    }
  }
}],
  ['spectacleVerdict refuses before the victory and after the thumbs (A-12)', () => {
  const campaign = makeSpectacleCampaign();
  const live = makeSpectacleCombat(campaign);
  const early = spectacleVerdict(campaign, live, 'spare');
  assert.equal(early.ok, false);
  assert.match(early.message, /only at the victory/i);
  assert.equal(early.combat.phase, live.phase, 'a refusal never touches the phase');

  const won = victoryCombat(campaign);
  const first = spectacleVerdict(campaign, won, 'slay');
  assert.equal(first.ok, true, first.message);
  const second = spectacleVerdict(first.campaign, first.combat, 'spare');
  assert.equal(second.ok, false);
  assert.match(second.message, /already been given/i);
}],
  ['Wave 88 — a house-show dose charges the sovereign playerAddiction and feeds the overdose roll', () => {
  const campaign = makeSpectacleCampaign();
  const soma = doseCombatEffect('soma').addiction;
  assert.equal(soma, 10, 'the soma dose charges the Cursus 10-point addiction');
  const beforeHabit = campaign.viceState!.playerAddiction ?? 0;
  const combat = makeHouseShow(campaign);
  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, true, res.message);
  assert.equal(
    res.campaign.viceState!.playerAddiction,
    beforeHabit + soma,
    'the synthetic house fighter charges the sovereign ledger, not a household one'
  );
  assert.deepEqual(res.campaign.dynasty, campaign.dynasty, 'no heir is charged by a house-show dose');
  assert.deepEqual(res.campaign.slaves, campaign.slaves, 'no slave is charged by a house-show dose');
  assert.deepEqual(res.campaign.spouseState, campaign.spouseState, 'no spouse is charged by a house-show dose');

  // The same cycle/turn seed must resolve differently for a clean sovereign
  // and a saturated one: risk = 18 + habit*0.1, so a roll in [18, 28) is the
  // deterministic proof that fighterAddiction now reads playerAddiction.
  const clean = makeSpectacleCampaign();
  const hooked: CampaignState = {
    ...clean,
    viceState: { ...clean.viceState!, playerAddiction: 100 },
  };
  const seeded = makeHouseShow(clean);
  let flipped = false;
  for (let turn = 0; turn < 500 && !flipped; turn += 1) {
    const combatAtTurn: CombatState = { ...seeded, turn };
    const cleanRes = spectacleDose(clean, combatAtTurn, 'soma');
    const hookedRes = spectacleDose(hooked, combatAtTurn, 'soma');
    assert.equal(cleanRes.ok, true, cleanRes.message);
    assert.equal(hookedRes.ok, true, hookedRes.message);
    if (!cleanRes.message.includes('hot dose') && hookedRes.message.includes('hot dose')) {
      flipped = true;
      assert.ok(
        cleanRes.combat.units.find((u) => u.id === 'hero')!.hp >
          hookedRes.combat.units.find((u) => u.id === 'hero')!.hp,
        'the same seed is a normal dose for habit 0 and an overdose for habit 100'
      );
    }
  }
  assert.ok(flipped, 'some turn seed puts the roll in the 18–28 band the sovereign habit shifts');

  // Spectator-bout household doses are untouched by the sovereign ledger.
  const spectator = makeSpectacleCampaign();
  spectator.viceState = { ...spectator.viceState!, playerAddiction: 7 };
  const bout = makeSpectacleCombat(spectator);
  const boutRes = spectacleDose(spectator, bout, 'soma');
  assert.equal(boutRes.ok, true, boutRes.message);
  assert.equal(boutRes.campaign.viceState!.playerAddiction, 7, 'a spectator-bout dose leaves playerAddiction alone');
  assert.ok((boutRes.campaign.dynasty.heirs[0].drugAddiction ?? 0) > 0, 'the heir still accrues the dependence');
}],
  ['a slay verdict stains the throne and queues the body without changing combat.phase (A-12)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = victoryCombat(campaign);
  const fallen = combat.units.find((u) => u.faction === 'enemy' && u.hp <= 0)!;
  const remainsBefore = campaign.remains?.length ?? 0;

  const res = spectacleVerdict(campaign, combat, 'slay');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.phase, 'victory', 'the sand has already settled; phase is untouched');
  assert.equal(res.combat.spectacleVerdict, 'slay');
  assert.equal(res.campaign.ethicalScore, campaign.ethicalScore - 6, '−6 ethics');
  assert.equal(res.campaign.alignment.tyranny, campaign.alignment.tyranny + 3, '+3 tyranny');

  const remains = res.campaign.remains ?? [];
  assert.equal(remains.length, remainsBefore + 1, 'the body queues through the existing remains path');
  assert.equal(remains[remains.length - 1].name, fallen.name, 'it records the enemy the sand already killed');
  assert.match(remains[remains.length - 1].cause, /thumbs on the sand/i);
  assert.equal(fallen.hp <= 0, true, 'who died does not change');
}],
  ['a spare verdict under a pragmatic Imperator buys suspicion relief; a sadistic one refuses it (A-12)', () => {
  const campaign = { ...makeSpectacleCampaign(), imperatorWickedness: 0, imperialSuspicion: 20 };
  const pragmatic = spectacleVerdict(campaign, victoryCombat(campaign), 'spare');
  assert.equal(pragmatic.ok, true, pragmatic.message);
  assert.equal(pragmatic.campaign.ethicalScore, campaign.ethicalScore + 4, '+4 ethics');
  assert.equal(pragmatic.campaign.dominance, campaign.dominance - 2, '−2 dominance');
  assert.equal(pragmatic.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) - 4, '−4 suspicion');
  assert.equal(pragmatic.combat.spectacleVerdict, 'spare');
  assert.equal(pragmatic.combat.phase, 'victory');

  const sadisticCampaign = { ...makeSpectacleCampaign(), imperatorWickedness: 60, imperialSuspicion: 20 };
  const sadistic = spectacleVerdict(sadisticCampaign, victoryCombat(sadisticCampaign), 'spare');
  assert.equal(sadistic.ok, true, sadistic.message);
  assert.equal(
    sadistic.campaign.imperialSuspicion,
    sadisticCampaign.imperialSuspicion ?? 0,
    'no suspicion relief under a sadistic Imperator'
  );
  assert.match(sadistic.message, /lip curls/i);
}],
  ['spectacleInterventionAvailable reports cost, phase and once-per-bout with a reason', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeSpectacleCombat(campaign);
  const empty: ReturnType<typeof interventionEntry>[] = [];

  const unleash = spectacleInterventionAvailable(campaign, combat, empty, 'unleash_beast');
  assert.deepEqual([unleash.available, unleash.reason, unleash.cost], [true, null, 180]);

  const ledger = [interventionEntry('unleash_beast', combat.turn, 180, 'wolf')];
  const used = spectacleInterventionAvailable(campaign, combat, ledger, 'unleash_beast');
  assert.equal(used.available, false);
  assert.match(used.reason ?? '', /already been loosed/i);
  assert.equal(interventionUsed(ledger, 'unleash_beast'), true);
  assert.equal(interventionUsed(ledger, 'buy_mob'), false);

  const poor = spectacleInterventionAvailable({ ...campaign, dinarii: 10 }, combat, empty, 'buy_mob');
  assert.equal(poor.available, false);
  assert.match(poor.reason ?? '', /costs at least 150 DA/i);
  assert.equal(poor.cost, 150);

  const settled = spectacleInterventionAvailable(campaign, { ...combat, phase: 'victory' as const }, empty, 'dose_soma');
  assert.equal(settled.available, false);
  assert.match(settled.reason ?? '', /already settled/i);

  const noCard = spectacleInterventionAvailable(campaign, { ...combat, spectatorBout: undefined }, empty, 'buy_mob');
  assert.equal(noCard.available, false);
  assert.match(noCard.reason ?? '', /No spectacle fight/i);

  assert.equal(spectacleInterventionAvailable(campaign, combat, empty, 'dose_soma').cost, 0);
  assert.equal(spectacleInterventionAvailable(campaign, combat, empty, 'sabotage_chemical').cost, 120);
  assert.equal(spectacleInterventionAvailable(campaign, combat, empty, 'sabotage_comfort').cost, 150);
  assert.equal(spectacleBeastUnleashed(combat), false);
}],
  ['house arenaShow is a valid spectacle: dose prefers the living hero and uses a synthetic house identity', () => {
  const campaign = makeSpectacleCampaign();
  let combat = makeHouseShow(campaign);
  const heroBefore = combat.units.find((u) => u.id === 'hero')!;
  const companionBefore = combat.units.find((u) => u.id === 'companion')!;
  // Put the hero last so "first player unit" would pick the wrong fighter if preference were ignored.
  combat = {
    ...combat,
    units: [...combat.units.filter((u) => u.id !== 'hero'), heroBefore],
  };

  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.spectatorBout, undefined, 'still a house card');
  assert.ok(res.combat.arenaShow, 'the live runtime survives the dose');
  const afterHero = res.combat.units.find((u) => u.id === 'hero')!;
  const afterCompanion = res.combat.units.find((u) => u.id === 'companion')!;
  assert.notEqual(afterHero.attack, heroBefore.attack, 'the hero is the one dosed');
  assert.equal(afterCompanion.attack, companionBefore.attack, 'other house fighters are untouched');
  assert.equal(
    res.campaign.viceState!.substances.soma.stock,
    campaign.viceState!.substances.soma.stock - 1,
    'vice stock is still consumed'
  );
  assert.ok(res.campaign.ethicalScore < campaign.ethicalScore, 'doping still stains ethics');
  assert.deepEqual(res.campaign.dynasty, campaign.dynasty, 'synthetic house identity touches no heir');
  assert.match(res.combat.logs[0].text, /soma/);

  // With the hero dead, the first living player unit (the companion) is dosed.
  let withDeadHero: CombatState = {
    ...makeHouseShow(campaign),
    units: combat.units.map((unit) => (unit.id === 'hero' ? { ...unit, hp: 0 } : unit)),
  };
  const companionBefore2 = withDeadHero.units.find((u) => u.id === 'companion')!;
  const fallback = spectacleDose(campaign, withDeadHero, 'soma');
  assert.equal(fallback.ok, true, fallback.message);
  assert.equal(fallback.combat.units.find((u) => u.id === 'hero')!.hp, 0, 'the dead hero is not dosed');
  assert.notEqual(
    fallback.combat.units.find((u) => u.id === 'companion')!.attack,
    companionBefore2.attack,
    'the first living player unit is dosed'
  );

  // No living house fighter at all → refusal.
  const noHouse: CombatState = {
    ...makeHouseShow(campaign),
    units: combat.units.filter((unit) => unit.faction === 'enemy'),
  };
  const refused = spectacleDose(campaign, noHouse, 'soma');
  assert.equal(refused.ok, false);
  assert.match(refused.message, /Your fighter is not on the sand/i);
}],
  ['house arenaShow is a valid spectacle: alcohol still costs DA and consumes tavern stock', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = {
    ...base,
    dinarii: 100,
    tavernState: { ...base.tavernState!, stock: 2 },
  };
  const combat = makeHouseShow(campaign);
  const before = combat.units.find((u) => u.id === 'hero')!;
  const res = spectacleDose(campaign, combat, 'alcohol');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign.dinarii, 100 - 25);
  assert.equal(res.campaign.tavernState?.stock, 1);
  assert.notEqual(res.combat.units.find((u) => u.id === 'hero')!.attack, before.attack);
}],
  ['house arenaShow sabotage still targets the first living enemy and charges the usual costs', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeHouseShow(campaign);
  const targetBefore = combat.units.find((u) => u.faction === 'enemy' && u.hp > 0)!;
  const res = spectacleSabotage(campaign, combat, 'chemical');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.spectatorBout, undefined);
  const after = res.combat.units.find((u) => u.id === targetBefore.id)!;
  assert.equal(after.attack, Math.max(0, targetBefore.attack - 4));
  assert.equal(after.hp, targetBefore.hp - 6);
  assert.equal(res.campaign.dinarii, campaign.dinarii - 120);
  assert.equal(res.campaign.imperialSuspicion, (campaign.imperialSuspicion ?? 0) + 3);
  assert.ok(res.combat.arenaShow, 'the runtime is untouched by the stat change');
}],
  ['spectacleInterventionAvailable accepts a live arenaShow without spectatorBout (and still denies no-show cards)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeHouseShow(campaign);
  const ledger = [] as ReturnType<typeof interventionEntry>[];
  for (const kind of [
    'dose_soma',
    'sabotage_chemical',
    'buy_mob',
    'unleash_beast',
  ] as const) {
    const availability = spectacleInterventionAvailable(campaign, combat, ledger, kind);
    assert.equal(availability.available, true, `${kind}: ${availability.reason}`);
    assert.equal(availability.reason, null);
  }
  assert.equal(spectacleInterventionAvailable(campaign, combat, ledger, 'buy_mob').cost, 150);
  assert.equal(spectacleInterventionAvailable(campaign, combat, ledger, 'unleash_beast').cost, 180);

  // A plain house/cinematic card with neither bout nor arenaShow is still refused.
  const plain = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const denied = spectacleInterventionAvailable(campaign, plain, ledger, 'buy_mob');
  assert.equal(denied.available, false);
  assert.match(denied.reason ?? '', /No spectacle fight/i);
  const deniedDose = spectacleDose(campaign, plain, 'soma');
  assert.equal(deniedDose.ok, false);
  const deniedSabotage = spectacleSabotage(campaign, plain, 'chemical');
  assert.equal(deniedSabotage.ok, false);
  const deniedBeast = spectacleUnleashBeast(campaign, plain, 'wolf');
  assert.equal(deniedBeast.ok, false);
  const deniedMob = spectacleBuyMob(campaign, plain, 'laurels');
  assert.equal(deniedMob.ok, false);
}],
  ['spectacleBuyMob on a house show also stamps the 12 s teamBuff for both laurels and chant', () => {
  const campaign = makeSpectacleCampaign();
  const live = makeHouseShow(campaign);
  const played = advanceArenaShow(campaign, live, 500);
  assert.ok(played.combat.arenaShow, 'the show is still live');
  assert.equal(played.combat.arenaShow!.elapsedMs, 500);
  const playedCombat = played.combat;
  const playedCampaign = played.campaign;

  const laurels = spectacleBuyMob(playedCampaign, playedCombat, 'laurels');
  assert.equal(laurels.ok, true, laurels.message);
  assert.deepEqual(laurels.combat.arenaShow!.teamBuff, {
    kind: 'laurels',
    expiresAtMs: playedCombat.arenaShow!.elapsedMs + ARENA_SHOW_TEAM_BUFF_MS,
  });
  assert.equal(laurels.combat.arenaShow!.teamBuff!.expiresAtMs, 12500);
  assert.equal(playedCombat.arenaShow!.teamBuff, null, 'the input combat is not mutated');
  assert.equal(laurels.campaign.dinarii, playedCampaign.dinarii - 150);
  assert.equal(laurels.campaign.ethicalScore, playedCampaign.ethicalScore + 4);
  assert.equal(spectacleMobBought(laurels.combat, 'laurels'), true);

  const repeatLaurels = spectacleBuyMob(laurels.campaign, laurels.combat, 'laurels');
  assert.equal(repeatLaurels.ok, false);
  assert.equal(repeatLaurels.campaign, laurels.campaign);
  assert.equal(repeatLaurels.combat, laurels.combat);

  const chant = spectacleBuyMob(laurels.campaign, laurels.combat, 'chant');
  assert.equal(chant.ok, true, chant.message);
  assert.deepEqual(chant.combat.arenaShow!.teamBuff, {
    kind: 'chant',
    expiresAtMs: laurels.combat.arenaShow!.elapsedMs + ARENA_SHOW_TEAM_BUFF_MS,
  });
  assert.equal(chant.combat.arenaShow!.teamBuff!.expiresAtMs, 12500);
  assert.equal(chant.campaign.dinarii, laurels.campaign.dinarii - 250);
  assert.equal(chant.campaign.imperialSuspicion, (laurels.campaign.imperialSuspicion ?? 0) + 2);
  assert.equal(spectacleMobBought(chant.combat, 'chant'), true);
  const repeatChant = spectacleBuyMob(chant.campaign, chant.combat, 'chant');
  assert.equal(repeatChant.ok, false);
  assert.match(repeatChant.message, /already chanted/i);

  // An old card without arenaShow keeps working and gains no runtime.
  const old = makeSpectacleCombat(campaign);
  const oldMob = spectacleBuyMob(campaign, old, 'laurels');
  assert.equal(oldMob.ok, true, oldMob.message);
  assert.equal(oldMob.combat.arenaShow, undefined);
  assert.equal(oldMob.combat.spectacleMobBought?.includes('laurels'), true);
}],
  ['the mob teamBuff is consumed by the next advance and expires after 12 s', () => {
  const campaign = makeSpectacleCampaign();
  // Make the roster unkillable for 12 s so the show does not finish and clear the buff first.
  const live = {
    ...makeHouseShow(campaign),
    units: makeHouseShow(campaign).units.map((u) => ({
      ...u,
      hp: 100000,
      maxHp: 100000,
      attack: 1,
      armor: 1000,
    })),
  };
  const bought = spectacleBuyMob(campaign, live, 'laurels');
  assert.equal(bought.ok, true, bought.message);
  assert.equal(bought.combat.arenaShow!.elapsedMs, 0);
  assert.equal(bought.combat.arenaShow!.teamBuff!.expiresAtMs, 12000);

  let c = bought.campaign;
  let k = bought.combat;
  for (let i = 0; i < 5; i += 1) {
    const step = advanceArenaShow(c, k, 2000);
    c = step.campaign;
    k = step.combat;
  }
  const stillLive = advanceArenaShow(c, k, 1950);
  assert.equal(stillLive.combat.arenaShow!.elapsedMs, 11950);
  assert.ok(stillLive.combat.arenaShow!.teamBuff, 'the buff is alive just before 12 s');
  const atDeadline = advanceArenaShow(stillLive.campaign, stillLive.combat, 50);
  assert.equal(atDeadline.combat.arenaShow!.elapsedMs, 12000);
  assert.ok(atDeadline.combat.arenaShow!.teamBuff, 'now === expiresAt is still active');
  const expired = advanceArenaShow(atDeadline.campaign, atDeadline.combat, 50);
  assert.equal(expired.combat.arenaShow!.teamBuff, null, 'the buff expires once now > 12000');
}],
  ['spectacleUnleashBeast works on a house show and the engine lazily creates the new fighter', () => {
  const campaign = makeSpectacleCampaign();
  const live = makeHouseShow(campaign);
  const before = live.units.length;
  const res = spectacleUnleashBeast(campaign, live, 'wolf');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.units.length, before + 1);
  const beast = res.combat.units.find((u) => u.id.startsWith('beast_unleashed_'))!;
  assert.ok(beast);
  assert.equal(beast.faction, 'enemy');
  assert.equal(res.combat.arenaShow!.fighters[beast.id], undefined, 'not yet in the runtime');

  const next = advanceArenaShow(res.campaign, res.combat, 50);
  const fighter = next.combat.arenaShow!.fighters[beast.id];
  assert.ok(fighter, 'the engine lazily creates the beast fighter');
  assert.equal(fighter.attackStyle, 'claw');
  assert.equal(fighter.attackRange, 0.95);
  const unit = next.combat.units.find((u) => u.id === beast.id)!;
  assert.ok(unit.x >= 0.35 && unit.x <= 4.65 && unit.y >= 0.35 && unit.y <= 3.65, 'clamped to the float field');

  const twice = spectacleUnleashBeast(res.campaign, res.combat, 'lion');
  assert.equal(twice.ok, false, 'the once-per-bout guard is preserved');
  assert.match(twice.message, /already been loosed/i);
  const ledger = [interventionEntry('unleash_beast', 1, 180, 'wolf')];
  assert.equal(
    spectacleInterventionAvailable(res.campaign, res.combat, ledger, 'unleash_beast').available,
    false
  );
}],
  ['a lethal dose on a house show settles as a real fall: enemy tickets pay and the show ends in defeat', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = {
    ...base,
    viceState: {
      ...base.viceState!,
      substances: {
        ...base.viceState!.substances,
        dust: { stock: 5, price: 12, quality: 1 },
      },
    },
  };
  let live = makeHouseShow(campaign);
  // The hero is the last hope of the house: drop the companion/pet so the dose can end the show.
  live = {
    ...live,
    units: live.units.filter((u) => u.faction === 'enemy' || u.id === 'hero'),
  };
  live = {
    ...live,
    units: live.units.map((u) => (u.id === 'hero' ? { ...u, hp: 1, shield: 0 } : u)),
  };
  const placedHouse = placeArenaShowLiveBet(campaign, live, 'house', 25);
  assert.equal(placedHouse.ok, true, placedHouse.message);
  assert.equal(placedHouse.campaign.dinarii, campaign.dinarii - 25);
  const placedEnemy = placeArenaShowLiveBet(placedHouse.campaign, placedHouse.combat, 'enemy', 25);
  assert.equal(placedEnemy.ok, true, placedEnemy.message);
  assert.equal(placedEnemy.campaign.dinarii, campaign.dinarii - 50);
  const enemyPayout = Math.round(25 * placedEnemy.odds);

  const dosed = spectacleDose(placedEnemy.campaign, placedEnemy.combat, 'dust');
  assert.equal(dosed.ok, true, dosed.message);
  assert.equal(dosed.combat.units.find((u) => u.id === 'hero')!.hp, 0, 'the hero collapses');
  assert.equal(dosed.combat.phase, 'player', 'the arenaShow defers the ending to the engine');
  assert.equal(dosed.combat.arenaShow!.finished, false);

  const finished = advanceArenaShow(dosed.campaign, dosed.combat, 50);
  assert.equal(finished.combat.phase, 'defeat');
  assert.equal(finished.combat.arenaShow!.finished, true);
  assert.equal(
    finished.campaign.dinarii,
    placedEnemy.campaign.dinarii + enemyPayout,
    'the enemy ticket pays — the overdose is a real fall, not a refund'
  );
  const [houseBet, enemyBet] = finished.combat.arenaShow!.liveBets;
  assert.equal(houseBet.settled, true);
  assert.equal(houseBet.won, false);
  assert.equal(houseBet.payout, 0, 'the house ticket loses on the hero fall');
  assert.equal(enemyBet.settled, true);
  assert.equal(enemyBet.won, true);
  assert.equal(enemyBet.payout, enemyPayout);
  assert.equal(finished.combat.arenaShow!.liveWinnings, enemyPayout);
  assert.equal(finished.combat.arenaShow!.liveMarket.round, 1);
  assert.equal(finished.combat.arenaShow!.liveMarket.lastFallSide, 'enemy');
  assert.equal(finished.combat.arenaShow!.lastFall?.side, 'house');
  assert.equal(finished.combat.arenaShow!.lastFall?.victimId, 'hero');
  assert.ok(finished.combat.arenaShow!.handledDeaths?.includes('hero'));
  const defeat = finished.events.find((event) => event.kind === 'defeat');
  assert.ok(defeat, 'the overdose now emits a defeat event');
  assert.equal(defeat!.unitId, 'hero');
  assert.equal(defeat!.attackerId, undefined);
}],
  ['sabotage that fells the last enemy is a real fall: house tickets pay, then victory', () => {
  const campaign = makeSpectacleCampaign();
  let live = makeHouseShow(campaign);
  const enemyId = live.units.find((u) => u.faction === 'enemy')!.id;
  // Keep one enemy and the hero; set the enemy low enough that chemical sabotage fells it.
  live = {
    ...live,
    units: live.units
      .filter((u) => u.id === 'hero' || u.id === enemyId)
      .map((u) => (u.id === enemyId ? { ...u, hp: 4, maxHp: 60, shield: 0 } : u)),
  };
  const placed = placeArenaShowLiveBet(campaign, live, 'house', 25);
  assert.equal(placed.ok, true, placed.message);
  const payout = Math.round(25 * placed.odds);

  const sabotaged = spectacleSabotage(placed.campaign, placed.combat, 'chemical');
  assert.equal(sabotaged.ok, true, sabotaged.message);
  assert.equal(sabotaged.combat.units.find((u) => u.id === enemyId)!.hp, 0, 'the enemy falls');
  assert.equal(sabotaged.combat.phase, 'player', 'the engine owns the ending');

  const finished = advanceArenaShow(sabotaged.campaign, sabotaged.combat, 50);
  assert.equal(finished.combat.phase, 'victory');
  assert.equal(finished.combat.arenaShow!.finished, true);
  assert.equal(finished.combat.enemiesDefeated, 1);
  const bet = finished.combat.arenaShow!.liveBets[0];
  assert.equal(bet.settled, true);
  assert.equal(bet.won, true);
  assert.equal(bet.payout, payout);
  assert.equal(finished.campaign.dinarii, sabotaged.campaign.dinarii + payout);
  assert.equal(finished.combat.arenaShow!.liveMarket.round, 1);
  assert.equal(finished.combat.arenaShow!.lastFall?.side, 'enemy');
  assert.equal(finished.combat.arenaShow!.lastFall?.victimId, enemyId);
  assert.ok(finished.combat.arenaShow!.handledDeaths?.includes(enemyId));
  assert.ok(finished.events.some((event) => event.kind === 'defeat' && event.unitId === enemyId));
}],
  ['the thumbs work on a finished house show with no spectatorBout (and still need victory)', () => {
  const campaign = makeSpectacleCampaign();
  const live = makeHouseShow(campaign);
  const early = spectacleVerdict(campaign, live, 'spare');
  assert.equal(early.ok, false);
  assert.match(early.message, /only at the victory/i);

  const won: CombatState = {
    ...live,
    phase: 'victory',
    arenaShow: { ...live.arenaShow!, finished: true },
    units: live.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  assert.equal(won.spectatorBout, undefined);
  const spared = spectacleVerdict(campaign, won, 'spare');
  assert.equal(spared.ok, true, spared.message);
  assert.equal(spared.combat.spectacleVerdict, 'spare');
  assert.equal(spared.combat.phase, 'victory');
  assert.ok(spared.campaign.ethicalScore > campaign.ethicalScore);

  // A verdict on a card with neither bout nor arenaShow is still refused.
  const plain = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const denied = spectacleVerdict({ ...campaign }, { ...plain, phase: 'victory' }, 'slay');
  assert.equal(denied.ok, false);
  assert.match(denied.message, /No spectacle fight/i);
}],
  ['arenaShow beast spawn uses Euclidean clearance from players and enemies, deterministically', () => {
  const campaign = makeSpectacleCampaign();
  const base = makeHouseShow(campaign);
  // Keep only one player (the hero) so the clearance geometry is unambiguous.
  let live: CombatState = {
    ...base,
    units: base.units
      .filter((u) => u.id === 'hero' || u.faction === 'enemy')
      .map((u) => (u.id === 'hero' ? { ...u, x: 0.8, y: 0.8 } : u)),
  };
  // (0,0) is the first tile in y,x order. The old integer rule would allow it:
  // the hero is not on the exact tile and its Manhattan distance is 1.6, not 1.
  assert.equal(live.tiles.some((t) => t.x === 0 && t.y === 0), true);
  const livePlayers = live.units.filter((u) => u.faction === 'player' && u.hp > 0);
  const liveEnemies = live.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  const expected = [...live.tiles]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .find(
      (tile) =>
        livePlayers.every((p) => Math.hypot(p.x - tile.x, p.y - tile.y) >= 1.25) &&
        liveEnemies.every((e) => Math.hypot(e.x - tile.x, e.y - tile.y) > 0.4)
    );
  assert.ok(expected, 'some tile is clear');
  assert.notDeepEqual([expected!.x, expected!.y], [0, 0], 'the nearby tile is refused by Euclidean clearance');
  assert.ok(Math.hypot(0.8 - 0, 0.8 - 0) < 1.25);

  const res = spectacleUnleashBeast(campaign, live, 'wolf');
  assert.equal(res.ok, true, res.message);
  const beast = res.combat.units.find((u) => u.id.startsWith('beast_unleashed_'))!;
  assert.deepEqual([beast.x, beast.y], [expected!.x, expected!.y]);
  for (const p of livePlayers) {
    assert.ok(Math.hypot(p.x - beast.x, p.y - beast.y) >= 1.25, 'at least 1.25 from every living player');
  }
  for (const e of liveEnemies) {
    assert.ok(Math.hypot(e.x - beast.x, e.y - beast.y) > 0.4, 'strictly > 0.4 from every living enemy');
  }

  // Deterministic: the same state and same beast pick the same tile.
  const again = spectacleUnleashBeast(campaign, live, 'wolf');
  assert.equal(again.ok, true, again.message);
  const beastAgain = again.combat.units.find((u) => u.id.startsWith('beast_unleashed_'))!;
  assert.deepEqual([beastAgain.x, beastAgain.y], [beast.x, beast.y]);

  // If the player clearance blocks every tile, the arenaShow path refuses — it
  // does not fall back to the legacy integer-occupancy rule.
  const blocked: CombatState = {
    ...live,
    tiles: [{ x: 0, y: 0, terrain: 'stone' }],
  };
  const none = spectacleUnleashBeast(campaign, blocked, 'wolf');
  assert.equal(none.ok, false);
  assert.match(none.message, /No open sand/i);
}],
  ['a humiliate verdict dresses every fallen opponent with a random prop and records no body (m06832)', () => {
  const campaign = makeSpectacleCampaign();
  const combat = victoryCombat(campaign);
  const fallen = combat.units.filter((unit) => unit.faction === 'enemy' && unit.hp <= 0);
  const remainsBefore = campaign.remains?.length ?? 0;
  const res = spectacleVerdict(campaign, combat, 'humiliate');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.phase, 'victory', 'the victory stays intact');
  assert.equal(res.combat.spectacleVerdict, 'humiliate');
  assert.equal(res.campaign.ethicalScore, campaign.ethicalScore - 2, '−2 ethics');
  assert.equal(res.campaign.dominance, campaign.dominance + 2, '+2 dominance');
  assert.equal(res.campaign.alignment.tyranny, campaign.alignment.tyranny + 1, '+1 tyranny');
  assert.equal(res.campaign.remains?.length ?? 0, remainsBefore, 'no Libitinarius remains entry: the opponent is mocked, not executed');
  const assignments = res.combat.spectacleHumiliations ?? [];
  assert.deepEqual(assignments.map((entry) => entry.name), fallen.map((unit) => unit.name), 'one prop per fallen opponent');
  if (fallen.length <= 5) assert.equal(new Set(assignments.map((entry) => entry.propId)).size, fallen.length, 'distinct props until the deck cycles');
  for (const entry of assignments) assert.ok(entry.propLabel.length > 0);
  assert.match(res.message, /laugh|mockery/i);
  assert.equal(res.combat.units.filter((unit) => unit.faction === 'enemy').every((unit) => unit.hp <= 0), true, 'HP is untouched by the mockery');
  assert.equal(res.campaign.arenaDestabilisation?.attack, 2, 'the shock is queued against the rivals, not the player roster');
  assert.equal(res.campaign.arenaDestabilisation?.armor, 1);
  assert.match(res.message, /rivals' side/i);
  assert.equal(/every fighter/i.test(res.message), false, 'the verdict copy no longer threatens the player own fighters');

  const second = spectacleVerdict(res.campaign, res.combat, 'slay');
  assert.equal(second.ok, false);
  assert.match(second.message, /already been given/i);
}],
  ['Wave 94 — same-turn doses climb 0→1→2→3 and the fourth is refused at the per-bout cap', () => {
  const campaign = makeSpectacleCampaign();
  // Turn 4 of a fresh show: none of the three soma doses is an overdose, so
  // the ladder itself is what the stats show.
  const show: CombatState = { ...makeHouseShow(campaign), turn: 4 };
  const heroBefore = heroOf(show);
  assert.equal(SPECTACLE_DOSE_CAP, 3);
  assert.equal(spectacleDoseCount(show, 'hero', 'soma'), 0, 'a fresh show reads zero doses');
  assert.equal(spectacleDoseCount(show, 'companion', 'soma'), 0, 'another fighter has its own counter');
  assert.equal(spectacleDoseCount(show, 'hero', 'nectar'), 0, 'another substance has its own counter');

  const first = spectacleDose(campaign, show, 'soma');
  assert.equal(first.ok, true, first.message);
  assert.equal(spectacleDoseCount(first.combat, 'hero', 'soma'), 1);
  assert.equal(heroOf(first.combat).attack, heroBefore.attack + 3, 'dose 1 takes the full rung');
  assert.equal(heroOf(first.combat).maxHp, heroBefore.maxHp + 4);
  assert.equal(
    first.campaign.viceState!.substances.soma.stock,
    campaign.viceState!.substances.soma.stock - 1
  );

  const second = spectacleDose(first.campaign, first.combat, 'soma');
  assert.equal(second.ok, true, second.message);
  assert.equal(spectacleDoseCount(second.combat, 'hero', 'soma'), 2);
  assert.equal(heroOf(second.combat).attack, heroBefore.attack + 5, 'dose 2 rounds +3 × 0.5 to +2');
  assert.equal(heroOf(second.combat).maxHp, heroBefore.maxHp + 6, 'dose 2 rounds +4 × 0.5 to +2');
  assert.equal(heroOf(second.combat).hp, heroOf(second.combat).maxHp, 'HP stays clamped to maxHp');

  const third = spectacleDose(second.campaign, second.combat, 'soma');
  assert.equal(third.ok, true, third.message);
  assert.equal(spectacleDoseCount(third.combat, 'hero', 'soma'), 3);
  assert.equal(heroOf(third.combat).attack, heroBefore.attack + 6, 'dose 3 rounds +3 × 0.25 to +1');
  assert.equal(heroOf(third.combat).maxHp, heroBefore.maxHp + 7, 'dose 3 rounds +4 × 0.25 to +1');
  assert.equal(heroOf(third.combat).hp, heroOf(third.combat).maxHp);
  assert.equal(third.campaign.viceState!.playerAddiction, 30, 'habit charges the full 10 on every accepted dose');
  assert.equal(
    third.campaign.viceState!.substances.soma.stock,
    campaign.viceState!.substances.soma.stock - 3
  );
  assert.equal(third.combat.arenaShow!.finished, false, 'three tolerated doses do not settle the show');
  assert.equal(third.combat.phase, show.phase, 'a non-lethal ladder leaves the phase alone');

  const refused = spectacleDose(third.campaign, third.combat, 'soma');
  assert.equal(refused.ok, false);
  assert.match(refused.message, /reached the soma dose cap \(3\/3 this bout\)/);
  assert.equal(refused.campaign, third.campaign, 'a refusal never touches the stock or the habit');
  assert.equal(refused.combat, third.combat, 'a refusal leaves the runtime untouched');
  assert.equal(spectacleDoseCount(refused.combat, 'hero', 'soma'), 3);
  assert.deepEqual(heroOf(refused.combat), heroOf(third.combat));
}],
  ['Wave 94 — the pure dose roll changes with the prior-dose count on identical fixed inputs', () => {
  const campaign = makeSpectacleCampaign();
  const combat: CombatState = { ...makeHouseShow(campaign), turn: 4 };
  const fighter = { kind: 'player', id: 'hero' };
  const r1 = spectacleDoseRoll(campaign, combat, fighter, 'soma', 0);
  const r2 = spectacleDoseRoll(campaign, combat, fighter, 'soma', 1);
  const r3 = spectacleDoseRoll(campaign, combat, fighter, 'soma', 2);
  assert.notEqual(r1.seed, r2.seed);
  assert.notEqual(r2.seed, r3.seed);
  assert.notEqual(r1.roll, r2.roll, 'same turn and inputs: dose 2 must not replay the dose-1 roll');
  assert.notEqual(r2.roll, r3.roll);
  assert.equal(r1.risk, 18);
  assert.equal(r2.risk, 26, '+8 risk per prior dose of the same compound');
  assert.equal(r3.risk, 34);
  assert.deepEqual(spectacleDoseRoll(campaign, combat, fighter, 'soma', 0), r1, 'deterministic for the same inputs');
  assert.equal(r1.overdosed, false);
  assert.equal(r3.overdosed, false);
  // The default priorDoses argument reads the runtime count.
  const stored: CombatState = {
    ...combat,
    arenaShow: { ...combat.arenaShow!, spectacleDoseCounts: { 'hero::soma': 1 } },
  };
  assert.deepEqual(spectacleDoseRoll(campaign, stored, fighter, 'soma'), r2);
  // Turn 1's second soma rung is a hot dose at 27% — the widened ladder can flip the roll.
  const turnOneSecond = spectacleDoseRoll(campaign, { ...combat, turn: 1 }, fighter, 'soma', 1);
  assert.equal(turnOneSecond.overdosed, true);
}],
  ['Wave 94 — tolerance ladder: dose gains halve per rung (1, 0.5, 0.25) while habit, ethics and negatives stay full', () => {
  const campaign = makeSpectacleCampaign();
  const show: CombatState = { ...makeHouseShow(campaign), turn: 4 };
  assert.deepEqual([...SPECTACLE_DOSE_GAIN_MULTIPLIERS], [1, 0.5, 0.25]);
  const start = heroOf(show);
  const ethicsBefore = campaign.ethicalScore;

  const d1 = spectacleDose(campaign, show, 'soma');
  assert.equal(d1.ok, true, d1.message);
  assert.equal(heroOf(d1.combat).attack, start.attack + 3);
  assert.equal(heroOf(d1.combat).maxHp, start.maxHp + 4);
  assert.equal(heroOf(d1.combat).hp, start.hp + 4);
  assert.equal(d1.campaign.viceState!.playerAddiction, 10);
  assert.equal(d1.campaign.ethicalScore, ethicsBefore - 3);

  const d2 = spectacleDose(d1.campaign, d1.combat, 'soma');
  assert.equal(d2.ok, true, d2.message);
  assert.equal(heroOf(d2.combat).attack, start.attack + 5);
  assert.equal(heroOf(d2.combat).maxHp, start.maxHp + 6);
  assert.equal(heroOf(d2.combat).hp, start.hp + 6);
  assert.equal(d2.campaign.viceState!.playerAddiction, 20, 'full +10 habit on dose 2');
  assert.equal(d2.campaign.ethicalScore, ethicsBefore - 6, 'full ethics penalty on dose 2');

  const d3 = spectacleDose(d2.campaign, d2.combat, 'soma');
  assert.equal(d3.ok, true, d3.message);
  assert.equal(heroOf(d3.combat).attack, start.attack + 6);
  assert.equal(heroOf(d3.combat).maxHp, start.maxHp + 7);
  assert.equal(heroOf(d3.combat).hp, start.hp + 7);
  assert.equal(d3.campaign.viceState!.playerAddiction, 30, 'full +10 habit on dose 3');
  assert.equal(d3.campaign.ethicalScore, ethicsBefore - 9, 'full ethics penalty on dose 3');

  // A negative stat gain is never softened: dust's −6 maxHp applies in full on
  // both the first and the second rung (turn 3: neither dose overdoses).
  const dustCampaign: CampaignState = {
    ...makeSpectacleCampaign(),
    viceState: {
      ...campaign.viceState!,
      substances: {
        ...campaign.viceState!.substances,
        dust: { ...campaign.viceState!.substances.dust, stock: 3 },
      },
    },
  };
  const dustStart = heroOf(makeHouseShow(dustCampaign));
  const dust1 = spectacleDose(dustCampaign, { ...makeHouseShow(dustCampaign), turn: 3 }, 'dust');
  assert.equal(dust1.ok, true, dust1.message);
  assert.equal(heroOf(dust1.combat).attack, dustStart.attack + 5);
  assert.equal(heroOf(dust1.combat).maxHp, dustStart.maxHp - 6);
  const dust2 = spectacleDose(dust1.campaign, dust1.combat, 'dust');
  assert.equal(dust2.ok, true, dust2.message);
  assert.equal(heroOf(dust2.combat).attack, dustStart.attack + 8, 'dose 2 attack gain rounds +5 × 0.5 to +3');
  assert.equal(heroOf(dust2.combat).maxHp, dustStart.maxHp - 12, 'the −6 maxHp is not halved');
  assert.equal(dust2.campaign.viceState!.playerAddiction, 28, 'full 14 habit per dust dose');
}],
  ['Wave 94 — an overdose in the ladder keeps its full −6 attack / −12 HP hit and clamps HP at 0', () => {
  const campaign = makeSpectacleCampaign();
  const show: CombatState = { ...makeHouseShow(campaign), turn: 1 };
  const start = heroOf(show);
  const d1 = spectacleDose(campaign, show, 'soma');
  assert.equal(d1.ok, true, d1.message);
  assert.equal(/hot dose/.test(d1.message), false, 'turn 1, dose 1 is tolerated');
  const h1 = heroOf(d1.combat);
  assert.equal(h1.attack, start.attack + 3);
  assert.equal(h1.maxHp, start.maxHp + 4);

  const d2 = spectacleDose(d1.campaign, d1.combat, 'soma');
  assert.equal(d2.ok, true, d2.message);
  assert.match(d2.message, /hot dose and collapses/);
  const h2 = heroOf(d2.combat);
  assert.equal(h2.attack, h1.attack - 6, 'the overdose attack penalty is not halved');
  assert.equal(h2.maxHp, h1.maxHp, 'an overdosed dose grants no maxHp gain at all');
  assert.equal(h2.hp, h1.hp - 12, 'the full −12 HP lands');
  assert.equal(d2.campaign.viceState!.playerAddiction, 20, 'habit still charges the full 10 on an overdose');
  assert.equal(d2.combat.arenaShow!.finished, false);
  assert.equal(d2.combat.phase, show.phase);

  // HP floor: the hero is on the brink before the second, hot dose.
  const brink: CombatState = {
    ...d1.combat,
    units: d1.combat.units.map((u) => (u.id === 'hero' ? { ...u, hp: 5 } : u)),
  };
  const down = spectacleDose(d1.campaign, brink, 'soma');
  assert.equal(down.ok, true, down.message);
  assert.match(down.message, /hot dose and collapses/);
  const hDown = heroOf(down.combat);
  assert.equal(hDown.hp, 0, 'HP clamps to 0, never negative');
  assert.equal(hDown.attack, h1.attack - 6);
  assert.equal(hDown.maxHp, h1.maxHp);
  assert.equal(
    down.combat.arenaShow!.finished,
    false,
    'a house-show overdose stays for the next engine tick to settle through handledDeaths'
  );
}],
  ['Wave 94 — dose counts live on the arena runtime: sanitised on advance, capped, and reset on a new show', () => {
  const campaign = makeSpectacleCampaign();
  const fresh = makeHouseShow(campaign);
  assert.deepEqual(fresh.arenaShow!.spectacleDoseCounts, {}, 'a new show starts with an empty dose map');
  assert.equal(spectacleDoseCount(fresh, 'hero', 'soma'), 0);

  // A charge made through the engine survives an engine tick.
  const dosed = spectacleDose(campaign, fresh, 'nectar');
  assert.equal(dosed.ok, true, dosed.message);
  const ticked = advanceArenaShow(dosed.campaign, dosed.combat, 50);
  assert.equal(ticked.combat.arenaShow!.spectacleDoseCounts!['hero::nectar'], 1);
  assert.equal(spectacleDoseCount(ticked.combat, 'hero', 'nectar'), 1);
  const again = spectacleDose(ticked.campaign, ticked.combat, 'nectar');
  assert.equal(again.ok, true, again.message);
  assert.equal(spectacleDoseCount(again.combat, 'hero', 'nectar'), 2, 'the count survives the tick and keeps climbing');

  // A tampered save is sanitised by the same advance that rebuilds the runtime.
  const tampered: CombatState = {
    ...fresh,
    arenaShow: {
      ...fresh.arenaShow!,
      spectacleDoseCounts: {
        'hero::soma': 99,
        'hero::alcohol': 1.9,
        'hero::nectar': -4,
        'hero::dust': Number.NaN,
        'hero::alcohol!': '2' as unknown as number,
        'ghost::soma': 2,
        constructor: 5,
      },
    },
  };
  assert.equal(spectacleDoseCount(tampered, 'hero', 'soma'), 3, 'reads clamp a past-cap count to the cap');
  assert.equal(spectacleDoseCount(tampered, 'hero', 'alcohol'), 1, 'reads floor a fractional count');
  assert.equal(spectacleDoseCount(tampered, 'hero', 'nectar'), 0, 'reads drop a negative count');
  assert.equal(spectacleDoseCount(tampered, 'hero', 'dust'), 0, 'reads drop a non-finite count');

  const stepped = advanceArenaShow(campaign, tampered, 50);
  assert.deepEqual(
    stepped.combat.arenaShow!.spectacleDoseCounts,
    { 'hero::soma': 3, 'hero::alcohol': 1, 'ghost::soma': 2 },
    'advance drops garbage and prototype keys, floors fractions and caps at 3'
  );
  const capped = spectacleDose(stepped.campaign, stepped.combat, 'soma');
  assert.equal(capped.ok, false);
  assert.match(capped.message, /reached the soma dose cap \(3\/3 this bout\)/);

  const nextShow = makeHouseShow(campaign);
  assert.deepEqual(nextShow.arenaShow!.spectacleDoseCounts, {}, 'a new show resets every dose count');
  assert.equal(spectacleDoseCount(nextShow, 'hero', 'soma'), 0);
}],
  ['W2-CHEM-EMPTY-CUP-98: a sand dose on your own house-show fighter voids the kept Empty Cup — the vow message reaches both the result and the combat log', () => {
    const base = makeSpectacleCampaign();
    const clean: CampaignState = {
      ...base,
      dominance: 50,
      cycle: 4,
      auctoritas: 20,
      ethicalScore: 0,
      asceticVow: { streak: 0, total: 0, lastCycle: -1 },
    };
    const kept = keepObservance(clean, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(kept.ok, true, kept.message);
    assert.equal(kept.state.auctoritas, 25);
    assert.equal(asceticStreak(kept.state), 1);
    const beforeHabit = kept.state.viceState!.playerAddiction ?? 0;
    const combat = makeHouseShow(kept.state);

    const res = spectacleDose(kept.state, combat, 'soma');
    assert.equal(res.ok, true, res.message);
    assert.match(res.message, /Vow of the Empty Cup/);
    assert.match(res.message, /void/);
    assert.equal(res.campaign.auctoritas, 20, 'the Empty Cup +5 is undone');
    assert.equal(asceticStreak(res.campaign), 0, 'the streak step is undone');
    assert.equal(asceticVowOf(res.campaign).total, 0);
    assert.equal(asceticVowOf(res.campaign).emptyCupKeep, undefined);
    assert.equal(emptyCupBrokenThisCycle(res.campaign), false);
    assert.equal(res.campaign.ethicalScore, -3, 'the cup draw had paid no ethics; the dose\'s own -3 ethics stays');
    assert.equal(res.campaign.viceState!.lastPlayerDoseCycle, 4, 'the dose still stamps the cycle');
    assert.ok(
      (res.campaign.viceState!.playerAddiction ?? 0) > beforeHabit,
      'the high still lands on the sovereign ledger'
    );
    assert.match(res.message, /The crowd smells the fix\./);
    const log = res.combat.logs[0];
    assert.ok(log, 'the dose writes a combat log entry');
    assert.match(log.text, /Vow of the Empty Cup/);
    assert.match(log.text, /dosed with soma/);
    assert.equal(log.tone, 'combo', 'the overdose tone is untouched');
  }],
  ['W2-CHEM-EMPTY-CUP-98: sand alcohol does not void the Empty Cup, and dosing another household fighter never touches the sovereign vow', () => {
    const base = makeSpectacleCampaign();
    const clean: CampaignState = {
      ...base,
      dominance: 50,
      cycle: 4,
      auctoritas: 20,
      ethicalScore: 0,
      asceticVow: { streak: 0, total: 0, lastCycle: -1 },
    };
    const kept = keepObservance(clean, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(kept.ok, true, kept.message);

    // Alcohol on your own fighter: a real dose effect, but not a dose for the ledger or the vow.
    const house = spectacleDose(kept.state, makeHouseShow(kept.state), 'alcohol');
    assert.equal(house.ok, true, house.message);
    assert.doesNotMatch(house.message, /Vow of the Empty Cup/);
    assert.equal(house.campaign.auctoritas, 25, 'the kept cup stands');
    assert.equal(asceticStreak(house.campaign), 1);
    assert.equal(asceticVowOf(house.campaign).emptyCupKeep?.cycle, 4);
    assert.notEqual(house.campaign.viceState!.lastPlayerDoseCycle, 4, 'alcohol is not a dose for the cycle stamp');
    assert.equal(house.campaign.ethicalScore, -1, 'the existing alcohol ethics effect still lands');

    // Dosing the heir in a spectator bout is not the sovereign's dose: the cup stands.
    const spectator = makeSpectacleCombat(kept.state);
    const res = spectacleDose(kept.state, spectator, 'soma');
    assert.equal(res.ok, true, res.message);
    assert.doesNotMatch(res.message, /Vow of the Empty Cup/);
    assert.equal(res.campaign.auctoritas, 25);
    assert.equal(asceticStreak(res.campaign), 1);
    assert.equal(asceticVowOf(res.campaign).emptyCupKeep?.cycle, 4);
    assert.equal(emptyCupBrokenThisCycle(res.campaign), false);
    assert.notEqual(res.campaign.viceState!.lastPlayerDoseCycle, 4);
  }],
  ['Wave 102 — arena dosing is gated to Hegemon or the Chemist office; a vetting trial refuses all four substances untouched', () => {
    // (1) A fresh Trial of the Thumb is a real spectacle at the Vetting stage:
    // the shared predicate must refuse every dose before any cost is paid.
    const fresh = createInitialCampaign(defaultProfile);
    assert.equal(fresh.vetting.completed, false, 'fresh campaign is still in Vetting');
    const trial = startArenaShow(createCombatEncounter(fresh.nations[0], 'arena_trial', fresh), fresh);
    assert.equal(trial.spectacle, true, 'the trial is a real arena show');
    assert.equal(trial.phase, 'player');
    const viceBefore = fresh.viceState;
    const viceJson = JSON.stringify(viceBefore);
    const dinariiBefore = fresh.dinarii;
    const lead = trial.units.find((u) => u.faction === 'player' && u.hp > 0 && u.id === 'hero')
      ?? trial.units.find((u) => u.faction === 'player' && u.hp > 0);
    for (const substance of ['alcohol', 'soma', 'nectar', 'dust'] as const) {
      const res = spectacleDose(fresh, trial, substance);
      assert.equal(res.ok, false, `the vetting trial refuses ${substance}`);
      assert.equal(res.campaign, fresh, 'refusal returns the campaign reference untouched');
      assert.equal(res.combat, trial, 'refusal returns the combat reference untouched');
      assert.match(res.message, /Hegemon stage or to the Chemist office/);
      assert.equal(spectacleDoseCount(trial, lead?.id ?? '', substance), 0, 'no dose was stamped');
    }
    assert.equal(JSON.stringify(fresh.viceState), viceJson, 'no stock, habit, tolerance or last-dose stamp moved');
    assert.equal(fresh.dinarii, dinariiBefore, 'no DA was charged');
    const availability = spectacleInterventionAvailable(fresh, trial, [], 'dose_soma');
    assert.equal(availability.available, false);
    assert.match(availability.reason ?? '', /Hegemon stage or to the Chemist office/);
    assert.equal(spectacleInterventionAvailable(fresh, trial, [], 'dose_alcohol').available, false);

    // (2) A Hegemon sand (rank 4 held → vice_economy) and the Chemist office
    // both keep dosing open exactly as before.
    const hegemon = makeSpectacleCampaign();
    const hegemonDose = spectacleDose(hegemon, makeSpectacleCombat(hegemon), 'soma');
    assert.equal(hegemonDose.ok, true, hegemonDose.message);
    const chemist = { ...makeSpectacleCampaign(), currentOfficeId: 'chemist' as const };
    const chemistDose = spectacleDose(chemist, makeSpectacleCombat(chemist), 'soma');
    assert.equal(chemistDose.ok, true, chemistDose.message);
  }],
  ['the Humiliations clothes-rip strips the mercuria slave once and gates repeat + phase', () => {
  const campaign = makeSpectacleCampaign();
  const combat = makeHouseShow(campaign);
  // Deterministic probe: find the synthetic slave id whose FNV-1a slot is mercuria.
  let probeId: string | null = null;
  for (let i = 0; i < 200; i += 1) {
    const id = `slave_rip_probe_${i}`;
    if (slaveCastFor(id) === 'mercuria') {
      probeId = id;
      break;
    }
  }
  assert.ok(probeId, 'some probe id wears mercuria in the slave pool');
  // Give that id a living female slave on the sand by cloning a house fighter.
  const donor = combat.units[combat.units.length - 1];
  const slave = {
    ...donor,
    id: probeId!,
    faction: 'player' as const,
    name: 'Mercuria · Test Slave',
    gender: 'female' as const,
    roleTag: 'Slave · Enlisted',
    hp: 8,
    maxHp: 8,
  };
  const withSlave = { ...combat, units: [...combat.units, slave] };
  assert.equal(spectacleMercuriaWearerId(withSlave), probeId, 'wearer lookup finds the mercuria slave');

  // Victory phase gates the rip before anything else touches state.
  const settled = spectacleRipClothes(campaign, { ...withSlave, phase: 'victory' as CombatState['phase'] });
  assert.equal(settled.ok, false);
  assert.match(settled.message, /already settled/i);

  const res = spectacleRipClothes(campaign, withSlave);
  assert.equal(res.ok, true, res.message);
  assert.match(res.combat.logs[0].text, /stripped before the tiers/);
  assert.deepEqual(res.combat.spectacleRippedUnitIds, [probeId], 'the rip is recorded durably');

  // Idempotent: a second tear finds nothing left to strip.
  const again = spectacleRipClothes(campaign, res.combat);
  assert.equal(again.ok, false);
  assert.match(again.message, /nothing left to tear/i);
  assert.deepEqual(again.combat.spectacleRippedUnitIds, [probeId], 'no duplicate rip entries');
}],
  ['E3 spectacle: createMadchenFamilicideCombat stages the family target behind the same gate (Berserk + failing keeper)', () => {
  const seed = familyExecutionSeed();
  // bloodlust 94: not Berserk — the card is refused before anything is built.
  const low = {
    ...seed,
    dynasty: {
      ...seed.dynasty,
      heirs: seed.dynasty.heirs.map((h) =>
        h.id === FAMILY_GIRL_ID ? { ...h, madchen: { ...h.madchen!, bloodlust: 94 } } : h
      ),
    },
  };
  const lowRes = createMadchenFamilicideCombat(low, FAMILY_GIRL_ID, FAMILY_BASTARD_ID);
  assert.equal(lowRes.ok, false);
  assert.match(lowRes.reason, /Berserk/);
  assert.equal(lowRes.combat, undefined);
  // a staffed quality-3 keeper (full-time, never failing) closes the gate.
  const held = {
    ...seed,
    dynasty: {
      ...seed.dynasty,
      heirs: seed.dynasty.heirs.map((h) =>
        h.id === FAMILY_GIRL_ID
          ? { ...h, madchen: { ...h.madchen!, keeper: { staffed: true, quality: 3, cycles: 1 } } }
          : h
      ),
    },
  };
  const heldRes = createMadchenFamilicideCombat(held, FAMILY_GIRL_ID, FAMILY_BASTARD_ID);
  assert.equal(heldRes.ok, false);
  assert.match(heldRes.reason, /keeper/i);
  // the legitimate heir and the Imperator are refused.
  const legitRes = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, FAMILY_LEGIT_ID);
  assert.equal(legitRes.ok, false);
  assert.match(legitRes.reason, /bastard child or the spouse/i);
  const imperatorRes = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, 'imperium');
  assert.equal(imperatorRes.ok, false);
  assert.match(imperatorRes.reason, /Imperator/);
  assert.equal(createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, FAMILY_GIRL_ID).ok, false, 'not herself');
  // gate open: the bout carries the familicide card and the family-target opponent.
  const staged = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, FAMILY_BASTARD_ID);
  assert.equal(staged.ok, true, staged.reason);
  const combat = staged.combat!;
  const bout = combat.spectatorBout!;
  assert.equal(bout.category, 'cruelty_match');
  assert.equal(bout.fighter.kind, 'madchen');
  assert.equal(bout.fighter.heirId, FAMILY_GIRL_ID);
  assert.equal(bout.victim?.kind, 'bastard');
  assert.equal(bout.victim?.name, 'Bastard of Livia');
  assert.equal(bout.familicide?.targetId, FAMILY_BASTARD_ID);
  assert.equal(bout.familicide?.targetKind, 'bastard');
  assert.equal(bout.familicide?.settled, undefined);
  assert.equal(bout.boutId, madchenFamilicideBoutId(seed, FAMILY_GIRL_ID, FAMILY_BASTARD_ID));
  const enemy = combat.units.find((u) => u.faction === 'enemy')!;
  assert.equal(enemy.name, 'Bastard of Livia', 'the enemy slot is the family target');
  assert.match(enemy.roleTag ?? '', /Family Execution/);
  assert.equal(
    combat.units.some((u) => /unterkind/i.test(u.roleTag ?? '')),
    false,
    'no Unterkind role remains on the family-execution card'
  );
  assert.equal(seed.dynasty.heirs.length, 3, 'staging changes nothing until the thumbs');
  // the consort is a valid victim on the same card.
  const spouseRes = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, 'spouse');
  assert.equal(spouseRes.ok, true, spouseRes.reason);
  assert.equal(spouseRes.combat!.spectatorBout!.victim?.kind, 'spouse');
  assert.equal(spouseRes.combat!.spectatorBout!.familicide?.targetKind, 'spouse');
  assert.match(spouseRes.combat!.units.find((u) => u.faction === 'enemy')!.roleTag ?? '', /Consort/);
}],
  ['E3 spectacle: the thumbs-down publicly executes the family target — notoriety, heat, ethics, standing, fear, blood rite, deed + Acta headline', () => {
  const seed = familyExecutionSeed();
  const staged = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, FAMILY_BASTARD_ID);
  assert.equal(staged.ok, true, staged.reason);
  const victory: CombatState = {
    ...staged.combat!,
    phase: 'victory',
    units: staged.combat!.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  const res = spectacleVerdict(seed, victory, 'slay');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.combat.spectacleVerdict, 'slay');
  assert.equal(res.combat.spectatorBout?.familicide?.settled, true);
  const s = res.campaign;
  // (d) the card resolves to the public execution: the target is dead.
  assert.equal(s.dynasty.heirs.some((h) => h.id === FAMILY_BASTARD_ID), false, 'the bastard is publicly executed');
  assert.equal(s.dynasty.heirs.length, 2);
  const girl = s.dynasty.heirs.find((h) => h.id === FAMILY_GIRL_ID)!;
  assert.equal(madchenNotoriety(girl), 25);
  assert.equal(girl.madchen?.heat, 20);
  assert.equal(s.ethicalScore, -26, 'the thumb −6 plus the family execution −20');
  assert.equal(s.imperialSuspicion, 30, '20 + 10: −10 dynasty standing rides imperialSuspicion');
  assert.equal(s.dynasty.fear, 10);
  assert.equal(girl.madchen?.bloodRites?.fatalities, 1, 'the slay feeds the blood rite');
  assert.equal(girl.madchen?.familicides?.length, 1);
  assert.equal(girl.madchen?.familicides?.[0].mode, 'spectacle');
  assert.equal(girl.madchen?.familicides?.[0].boutId, madchenFamilicideBoutId(seed, FAMILY_GIRL_ID, FAMILY_BASTARD_ID));
  assert.ok(
    s.deeds.some((d) => d.kind === 'familicide' && /publicly executed/.test(d.note)),
    'a familicide deed is recorded'
  );
  const acta = s.polityChronicle[0];
  assert.match(acta.headline, /Public execution/);
  assert.ok(acta.headline.includes('Sexta Vex') && acta.headline.includes('Bastard of Livia'));
  assert.equal(acta.kind, 'arena');
  // idempotent: settling the same bout twice changes nothing.
  const again = settleMadchenFamilicideSpectacle(res.campaign, res.combat);
  assert.equal(again.settled, false);
  assert.equal(again.state, res.campaign);
  // a spare leaves the target alive: only the thumbs-down executes.
  const sparedStaged = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, FAMILY_BASTARD_ID);
  const sparedVictory: CombatState = {
    ...sparedStaged.combat!,
    phase: 'victory',
    units: sparedStaged.combat!.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  const spared = spectacleVerdict(seed, sparedVictory, 'spare');
  assert.equal(spared.ok, true, spared.message);
  assert.equal(spared.campaign.dynasty.heirs.some((h) => h.id === FAMILY_BASTARD_ID), true, 'mercy leaves the target alive');
  assert.equal(madchenNotoriety(spared.campaign.dynasty.heirs.find((h) => h.id === FAMILY_GIRL_ID)!), 0);
  assert.equal(spared.combat.spectatorBout?.familicide?.settled, undefined);
  assert.equal(spared.campaign.deeds.some((d) => d.kind === 'familicide'), false);
  assert.equal(/Public execution/.test(spared.campaign.polityChronicle[0].headline), false);
  // the consort: a public execution through the same verdict removes the spouse.
  const spouseStaged = createMadchenFamilicideCombat(seed, FAMILY_GIRL_ID, 'spouse');
  const spouseVictory: CombatState = {
    ...spouseStaged.combat!,
    phase: 'victory',
    units: spouseStaged.combat!.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  const spoused = spectacleVerdict(seed, spouseVictory, 'slay');
  assert.equal(spoused.ok, true, spoused.message);
  assert.equal(spoused.campaign.dynasty.spouseName, null);
  assert.equal(spoused.campaign.dynasty.spouseAgentId, null);
  assert.equal(spoused.campaign.dynasty.heirs.length, 3, 'killing the consort does not touch the heirs');
  assert.match(spoused.campaign.polityChronicle[0].headline, /Public execution/);
  assert.equal(madchenNotoriety(spoused.campaign.dynasty.heirs.find((h) => h.id === FAMILY_GIRL_ID)!), 25);
}],
];











// ---------------------------------------------------------------------------
// The sovereign's showman verbs (A-11, A-12)
// ---------------------------------------------------------------------------

function victoryCombat(campaign: CampaignState) {
  const combat = makeSpectacleCombat(campaign);
  return {
    ...combat,
    phase: 'victory' as const,
    units: combat.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
}












// ---------------------------------------------------------------------------
// Wave 7 — house cards with a live arenaShow and no spectatorBout
// ---------------------------------------------------------------------------

function makeHouseShow(campaign: CampaignState): CombatState {
  const ready = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const started = startArenaShow(ready, campaign);
  assert.ok(started.arenaShow, 'the house card starts a real-time show');
  assert.equal(started.spectatorBout, undefined, 'a house card has no spectatorBout');
  return started;
}













// ---------------------------------------------------------------------------
// Wave 94 — W2-CHEM-ARENA-TOLERANCE-91: per-dose seed, tolerance ladder,
// per-bout arena dose cap
// ---------------------------------------------------------------------------

function heroOf(combat: CombatState) {
  return combat.units.find((u) => u.id === 'hero')!;
}

test('spectacleInterventions.test.ts — 45 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'spectacleInterventions.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
