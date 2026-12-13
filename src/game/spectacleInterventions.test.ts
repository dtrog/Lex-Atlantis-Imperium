import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import {
  SPECTACLE_INTERVENTION_COSTS,
  interventionEntry,
  interventionUsed,
  spectacleBuyMob,
  spectacleBeastUnleashed,
  spectacleDose,
  spectacleInterventionAvailable,
  spectacleMobBought,
  spectacleSabotage,
  spectacleUnleashBeast,
  spectacleVerdict,
} from './spectacleInterventions';
import type { CampaignState, CombatState, DoctrinalOfficeId } from './types';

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
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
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

test('spectacleDose buffs the fighter and drains vice stock with addiction', () => {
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
});

test('spectacleDose refuses when the vice supply is empty', () => {
  const campaign = makeSpectacleCampaign();
  const empty: CampaignState = {
    ...campaign,
    viceState: { ...campaign.viceState!, substances: { ...campaign.viceState!.substances, soma: { stock: 0, price: 10, quality: 1 } } },
  };
  const combat = makeSpectacleCombat(empty);
  const res = spectacleDose(empty, combat, 'soma');
  assert.equal(res.ok, false);
  assert.match(res.message, /No soma in the vice supply/i);
});

test('spectacleSabotage debuffs the opponent and costs DA and suspicion', () => {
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
});

test('spectacleSabotage refuses the comfort method when the district is closed', () => {
  const campaign = makeSpectacleCampaign();
  const closed: CampaignState = {
    ...campaign,
    viceState: { ...campaign.viceState!, comfortDistrict: false, dealers: 0 },
  };
  const combat = makeSpectacleCombat(closed);
  const res = spectacleSabotage(closed, combat, 'comfort');
  assert.equal(res.ok, false);
  assert.match(res.message, /comfort district is closed/i);
});

test("dosing the player's Mädchen builds her dependence like any other heir", () => {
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
});

test('a dose that fells the fighter settles the card immediately', () => {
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
});

test('spectacleSabotage with the comfort district costs 150 DA and weakens the opponent', () => {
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
});

test('spectacleDose with alcohol costs 25 DA and consumes tavern stock', () => {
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
});

test('spectacleDose refuses a dry tavern', () => {
  const base = makeSpectacleCampaign();
  const campaign: CampaignState = { ...base, dinarii: 100, tavernState: { ...base.tavernState!, stock: 0 } };
  const combat = makeSpectacleCombat(campaign);
  const res = spectacleDose(campaign, combat, 'alcohol');
  assert.equal(res.ok, false);
  assert.match(res.message, /tavern is dry/i);
});

test('spectacleDose is refused once the bout has settled', () => {
  const campaign = makeSpectacleCampaign();
  let combat = makeSpectacleCombat(campaign);
  combat = { ...combat, phase: 'victory' as const };
  const res = spectacleDose(campaign, combat, 'soma');
  assert.equal(res.ok, false);
  assert.match(res.message, /already settled/i);
});

test('spectacleSabotage is refused when no opponent remains on the sand', () => {
  const campaign = makeSpectacleCampaign();
  let combat = makeSpectacleCombat(campaign);
  combat = { ...combat, units: combat.units.filter((u) => u.faction === 'player') };
  const res = spectacleSabotage(campaign, combat, 'chemical');
  assert.equal(res.ok, false);
  assert.match(res.message, /No opponent/i);
});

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

test('spectacleUnleashBeast looses one wolf for 180 DA, +3 suspicion and −4 ethics (A-11)', () => {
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
});

test('spectacleUnleashBeast prices each beast and scales the chimera', () => {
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
});

test('spectacleUnleashBeast refuses without coin, after the card, or with no open sand (A-11)', () => {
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
});

test('spectacleBuyMob: laurels cost 150 DA and warm ethics once per bout (A-11)', () => {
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
});

test('spectacleBuyMob: chant costs 250 DA, +2 suspicion and +1 AP clamped at maxAp (A-11)', () => {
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
});

test('F2: the buy_mob guard survives log eviction and a mid-bout save', () => {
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
});

test('spectacleVerdict refuses before the victory and after the thumbs (A-12)', () => {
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
});

test('a slay verdict stains the throne and queues the body without changing combat.phase (A-12)', () => {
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
});

test('a spare verdict under a pragmatic Imperator buys suspicion relief; a sadistic one refuses it (A-12)', () => {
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
});

test('spectacleInterventionAvailable reports cost, phase and once-per-bout with a reason', () => {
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
});
