import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { spectacleDose, spectacleSabotage } from './spectacleInterventions';
import type { CampaignState, DoctrinalOfficeId } from './types';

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
