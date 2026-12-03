import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CATEGORIES,
  ARENA_WEAPONS,
  buyArenaWeapon,
  characterPower,
  equipArenaWeapon,
  getArenaRecord,
  isHybridBeast,
  listEligibleFighters,
  ownsArenaWeapon,
  resolveTournament,
  snapshotFighter,
  startTournament,
} from './arenaTournamentEngine';
import type { CampaignState, CharacterStats, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const STATS: CharacterStats = { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 };

function withChild(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_test_augustus',
    name: 'Augustus Minor',
    gender: 'male',
    stats: STATS,
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 50,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: 'agent_spouse_livia',
      spouseName: 'Livia',
      heirs: [heir],
    },
  };
}

function withHybrid(campaign: CampaignState): CampaignState {
  // Tame a second beast and splice it, leaving the first tamed beast unhybrid.
  const second = campaign.pets.find((b) => !b.tamed);
  if (!second) return campaign;
  return {
    ...campaign,
    pets: campaign.pets.map((b) =>
      b.id === second.id ? { ...b, tamed: true, generation: 2, mutations: ['cross_species'] } : b
    ),
  };
}

test('characterPower scales with might, agility, resilience and cunning', () => {
  const weak: CharacterStats = { might: 3, agility: 3, intellect: 5, charisma: 5, cunning: 3, resilience: 3 };
  const strong: CharacterStats = { might: 9, agility: 8, intellect: 5, charisma: 5, cunning: 8, resilience: 9 };
  assert.ok(characterPower(strong) > characterPower(weak));
  assert.equal(characterPower(STATS), 6 * 3 + 6 * 2 + 6 * 2 + 5);
});

test('snapshotFighter reads beasts, children, spouses and slaves', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const beastSnap = snapshotFighter(base, 'beast', beast.id);
  assert.ok(beastSnap);
  assert.equal(beastSnap!.kind, 'beast');
  assert.ok(beastSnap!.power > 0);

  const family = withChild(base);
  const childSnap = snapshotFighter(family, 'child', 'heir_test_augustus');
  assert.ok(childSnap);
  assert.equal(childSnap!.kind, 'child');
  assert.equal(childSnap!.name, 'Augustus Minor');
  assert.ok(childSnap!.spectacleTags.includes('child'));

  const spouseSnap = snapshotFighter(family, 'spouse', 'agent_spouse_livia');
  assert.ok(spouseSnap);
  assert.equal(spouseSnap!.name, 'Livia');
});

test('isHybridBeast detects spliced and cross-bred beasts', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(isHybridBeast(base.pets[0]), false, 'wild beast is not a hybrid');
  const hybrid = withHybrid(base);
  const mutated = hybrid.pets.find((b) => (b.mutations ?? []).includes('cross_species'))!;
  assert.equal(isHybridBeast(mutated), true);
});

test('listEligibleFighters separates beasts from hybrids', () => {
  const base = withHybrid(createInitialCampaign(PROFILE));
  const venatio = listEligibleFighters(base, 'beast_venatio');
  const spectaculum = listEligibleFighters(base, 'hybrid_spectacle');
  assert.ok(venatio.length >= 1);
  assert.ok(spectaculum.length >= 1);
  for (const f of venatio) assert.equal(f.kind, 'beast');
  for (const f of spectaculum) assert.equal(f.kind, 'hybrid');
});

test('weapons are bought once and equipped for a combat/spectacle effect', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(ownsArenaWeapon(base, 'rubber_chicken'), false);

  const bought = buyArenaWeapon(base, 'rubber_chicken');
  assert.ok(bought.ok);
  assert.ok(ownsArenaWeapon(bought.state, 'rubber_chicken'));
  assert.equal(bought.state.dinarii, base.dinarii - 40);

  const dup = buyArenaWeapon(bought.state, 'rubber_chicken');
  assert.equal(dup.ok, false, 'cannot buy the same weapon twice');

  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const equipped = equipArenaWeapon(bought.state, key, 'rubber_chicken');
  assert.ok(equipped.ok);
  const snap = snapshotFighter(equipped.state, 'beast', beast.id);
  assert.ok(snap!.spectacleTags.includes('comical'), 'comical weapon tags the fighter');
});

test('startTournament collects fee + wager and builds a 4-fighter bracket', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const res = startTournament(base, 'beast_venatio', key, 200);
  assert.ok(res.ok, res.message);
  assert.ok(res.tournament);
  assert.equal(res.tournament!.fighters.length, 4);
  assert.equal(res.tournament!.status, 'running');
  assert.equal(res.state.dinarii, base.dinarii - ARENA_CATEGORIES.beast_venatio.entryFee - 200);
});

test('cruelty_match is gated behind an evil sovereign and needs a child', () => {
  const base = createInitialCampaign(PROFILE);
  const good = withChild(base);
  const beast = good.pets.find((b) => b.tamed)!;
  const childKey = 'child:heir_test_augustus';
  const blocked = startTournament(good, 'cruelty_match', childKey, 100);
  assert.equal(blocked.ok, false, 'a good sovereign cannot stage a Supplicium Cruentum');

  const evil = { ...withChild(base), ethicalScore: -60 };
  const allowed = startTournament(evil, 'cruelty_match', childKey, 100);
  assert.ok(allowed.ok);
  assert.equal(allowed.tournament!.lethal, true);

  const noChild = { ...base, ethicalScore: -60 };
  assert.equal(listEligibleFighters(noChild, 'cruelty_match').length, 0);
});

test('resolveTournament is deterministic and settles the ledger exactly', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const started = startTournament(base, 'beast_venatio', key, 150);
  assert.ok(started.ok);

  const a = resolveTournament(started.state);
  const b = resolveTournament(started.state);
  assert.ok(a.ok && b.ok);
  assert.equal(a.state.arenaTournament!.status, 'resolved');
  assert.equal(a.state.dinarii, b.state.dinarii, 'deterministic resolution');
  assert.equal(a.state.arenaTournament!.winnerName, b.state.arenaTournament!.winnerName);
  assert.ok((a.state.arenaTournament!.winnerName?.length ?? 0) > 0);

  const t = a.state.arenaTournament!;
  // Dinarii: start minus fee+wager, then prize paid back.
  const expected = base.dinarii - t.entryFee - t.wager + t.prizePaid;
  assert.equal(a.state.dinarii, expected);

  const playerWon = t.winnerName === beast.name;
  assert.equal(a.state.gladiatorWins, base.gladiatorWins + (playerWon ? 1 : 0));
  assert.equal(getArenaRecord(a.state).tournamentsHeld, 1);
});

test('a losing child in the Supplicium Cruentum is devoured and recorded', () => {
  const base = { ...withChild(createInitialCampaign(PROFILE)), ethicalScore: -60 };
  const childKey = 'child:heir_test_augustus';
  const started = startTournament(base, 'cruelty_match', childKey, 100);
  assert.ok(started.ok);

  const res = resolveTournament(started.state);
  const t = res.state.arenaTournament!;
  const childLost = t.winnerName !== 'Augustus Minor';

  if (childLost) {
    assert.equal(res.state.dynasty.heirs.length, 0, 'the devoured child is removed from the dynasty');
    assert.ok(res.state.deeds.some((d) => d.kind === 'infanticide'));
  } else {
    assert.equal(res.state.dynasty.heirs.length, 1, 'a surviving child stays in the dynasty');
  }
});

test('enslaved citizens and barbarians are fighters in the Ludi Serviles', () => {
  const base = createInitialCampaign(PROFILE);
  const withSlave: CampaignState = {
    ...base,
    slaves: [
      {
        id: 'slave_test_draven',
        name: 'Draven the Pit-Fighter',
        gender: 'male',
        origin: 'Barbarian Raid',
        capturedCycle: base.cycle,
        stats: { might: 7, agility: 6, intellect: 4, charisma: 3, cunning: 4, resilience: 8 },
        working: false,
        health: 80,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
  const eligible = listEligibleFighters(withSlave, 'slave_ludus');
  assert.equal(eligible.length, 1);
  assert.equal(eligible[0].kind, 'slave');
  assert.equal(eligible[0].name, 'Draven the Pit-Fighter');
  assert.ok(eligible[0].power > 0);
});

test('arena weapons expose a full comical + martial range', () => {
  const ids = ARENA_WEAPONS.map((w) => w.id);
  assert.ok(ids.includes('rubber_chicken') && ids.includes('man_dress'));
  assert.ok(ids.includes('gladius') && ids.includes('falx'));
  const comical = ARENA_WEAPONS.filter((w) => w.comical);
  assert.ok(comical.length >= 2);
});
