// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arenaLedger, arenaLedgerEntry } from './arenaLedger';
import { arenaTrainingOptions } from './arenaTraining';
import { ARENA_BOON_ZERO } from './arenaHonour';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState } from './types';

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
const SLAVE_KEY = 'slave:slave_live';
const DEAD_SLAVE_KEY = 'slave:slave_dead';
const HEIR_KEY = 'child:heir_a';
const SPOUSE_KEY = 'spouse:agent_spouse';

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle, dinarii: 500 };
}

function withRoster(campaign: CampaignState, options: { deadSlave?: boolean } = {}): CampaignState {
  const slave = {
    id: 'slave_live',
    name: 'Daga',
    health: options.deadSlave ? 0 : 60,
    combatXp: 0,
    combatLevel: 1,
  } as unknown as CampaignState['slaves'][number];
  const extraSlave = {
    id: 'slave_dead',
    name: 'Ghost',
    health: 0,
    combatXp: 0,
    combatLevel: 1,
  } as unknown as CampaignState['slaves'][number];
  const heir = {
    id: 'heir_a',
    name: 'Tullia',
    ageCycles: 10,
  } as unknown as CampaignState['dynasty']['heirs'][number];
  return {
    ...campaign,
    slaves: [...(campaign.slaves ?? []), slave, extraSlave],
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: 'agent_spouse',
      spouseName: 'Livia',
      heirs: [...(campaign.dynasty.heirs ?? []), heir],
    },
    autonomousAgents: campaign.autonomousAgents.map((agent, index) =>
      index === 0 ? { ...agent, id: 'agent_spouse', name: 'Livia' } : agent
    ),
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['arenaLedger returns one entry per living roster fighter in arenaTrainingOptions order', () => {
  const campaign = withRoster(baseCampaign());
  const options = arenaTrainingOptions(campaign).map((option) => option.fighterKey);
  const ledger = arenaLedger(campaign);
  assert.deepEqual(
    ledger.map((entry) => entry.fighterKey),
    options,
    'roll-call order is the Training Yard roster order'
  );
  assert.deepEqual(options, [PET_KEY, SPOUSE_KEY, HEIR_KEY, SLAVE_KEY]);
  assert.equal(ledger.some((entry) => entry.fighterKey === DEAD_SLAVE_KEY), false, 'a dead slave is not on the roll-call');
}],
  ['a full entry carries career, byname boon, weapon, active wounds, level and training marker', () => {
  const roster = withRoster(baseCampaign(5));
  const campaign: CampaignState = {
    ...roster,
    arenaArmory: ['rubber_chicken'],
    arenaWeaponLoadouts: { [PET_KEY]: 'rubber_chicken' },
    arenaCareers: {
      [PET_KEY]: {
        fighterKey: PET_KEY,
        name: 'Brutus',
        bouts: 6,
        wins: 5,
        currentStreak: 2,
        bestStreak: 2,
        lastBoutCycle: 4,
      },
    },
    arenaWounds: [
      {
        woundId: 'rib_wrap',
        fighterKey: PET_KEY,
        fighterName: 'Brutus',
        gainedCycle: 4,
        healOnCycle: 9,
      },
      {
        // Expired at cycle 5 — never listed as an active wound.
        woundId: 'black_eye',
        fighterKey: PET_KEY,
        fighterName: 'Brutus',
        gainedCycle: 1,
        healOnCycle: 3,
      },
    ],
    arenaTraining: { [PET_KEY]: 5 },
    pets: roster.pets.map((pet) =>
      pet.id === PET ? { ...pet, combatXp: 130, combatLevel: 2 } : pet
    ),
  };
  const entry = arenaLedgerEntry(campaign, PET_KEY);
  assert.ok(entry);
  assert.equal(entry.fighterKey, PET_KEY);
  assert.equal(entry.kind, 'beast');
  assert.equal(entry.id, PET);
  assert.equal(entry.name, campaign.pets.find((pet) => pet.id === PET)?.name);
  assert.equal(entry.level, 2);
  assert.equal(entry.xp, 130);
  assert.equal(entry.nextLevelXp, 200);
  assert.equal(entry.trainedThisCycle, true);
  assert.equal(entry.title?.id, 'crowd_own');
  assert.equal(entry.title?.label, "the Crowd's Own");
  assert.deepEqual(entry.boon, { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 });
  assert.equal(entry.weapon?.id, 'rubber_chicken');
  assert.equal(entry.weapon?.name, 'Ceremonial Rubber Chicken');
  assert.deepEqual(entry.wounds.map((wound) => wound.woundId), ['rib_wrap'], 'active wounds only, save order');
  assert.equal(entry.career?.wins, 5);
  assert.equal(entry.career?.bouts, 6);
  assert.equal(entry.career?.bestStreak, 2);
  assert.equal(entry.career?.name, 'Brutus');
}],
  ['a fighter with no career has no byname, the zero boon and no weapon or wounds', () => {
  const campaign = withRoster(baseCampaign(5));
  const entry = arenaLedgerEntry(campaign, HEIR_KEY);
  assert.ok(entry);
  assert.equal(entry.kind, 'child');
  assert.equal(entry.name, 'Tullia');
  assert.equal(entry.career, null);
  assert.equal(entry.title, null);
  assert.deepEqual(entry.boon, ARENA_BOON_ZERO);
  assert.deepEqual(entry.boon, { attack: 0, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 });
  assert.equal(entry.weapon, null);
  assert.deepEqual(entry.wounds, []);
  assert.equal(entry.level, 1);
  assert.equal(entry.xp, 0);
  assert.equal(entry.nextLevelXp, 100);
  assert.equal(entry.trainedThisCycle, false);
}],
  ['a career with bouts: 0 reads as no career, no byname and the zero boon', () => {
  const roster = withRoster(baseCampaign(5));
  const campaign: CampaignState = {
    ...roster,
    arenaCareers: {
      [SLAVE_KEY]: {
        fighterKey: SLAVE_KEY,
        name: 'Daga',
        bouts: 0,
        wins: 0,
        currentStreak: 0,
        bestStreak: 0,
        lastBoutCycle: 0,
      },
    },
  };
  const entry = arenaLedgerEntry(campaign, SLAVE_KEY);
  assert.ok(entry);
  assert.equal(entry.career, null, 'zero bouts is treated as no career');
  assert.equal(entry.title, null, 'no byname without a real career');
  assert.deepEqual(entry.boon, ARENA_BOON_ZERO);
}],
  ['dead slaves, missing consorts, fallen keys and unknown keys are absent from the ledger', () => {
  const roster = withRoster(baseCampaign());
  assert.equal(arenaLedgerEntry(roster, DEAD_SLAVE_KEY), null, 'dead slave absent');

  const missingSpouse: CampaignState = {
    ...roster,
    dynasty: { ...roster.dynasty, spouseAgentId: 'not_an_agent' },
  };
  assert.equal(arenaLedgerEntry(missingSpouse, SPOUSE_KEY), null, 'missing consort absent');

  // A key on the Wall of Names is never in the ledger, even if the roster still
  // carries that id (legacy corrupt save / reused id): the wall wins.
  const walled: CampaignState = {
    ...roster,
    arenaFallen: [
      {
        fighterKey: SLAVE_KEY,
        name: 'Daga',
        byname: 'the Shamed',
        wins: 1,
        bouts: 3,
        bestStreak: 1,
        fellCycle: 4,
      },
    ],
  };
  assert.equal(arenaLedgerEntry(walled, SLAVE_KEY), null);
  assert.equal(arenaLedger(walled).some((entry) => entry.fighterKey === SLAVE_KEY), false);
  assert.equal(
    arenaTrainingOptions(walled).some((option) => option.fighterKey === SLAVE_KEY),
    true,
    'the wall only hides the key from the ledger'
  );

  assert.equal(arenaLedgerEntry(roster, 'beast:nope'), null);
  assert.equal(arenaLedgerEntry(roster, ''), null);
}],
  ['arenaLedger is pure: it does not mutate the campaign and repeated calls deep-equal', () => {
  const roster = withRoster(baseCampaign());
  const campaign: CampaignState = {
    ...roster,
    arenaWeaponLoadouts: { [PET_KEY]: 'gladius', [SLAVE_KEY]: 'rubber_chicken' },
    arenaWounds: [
      { woundId: 'rib_wrap', fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 4, healOnCycle: 9 },
    ],
    arenaCareers: {
      [PET_KEY]: {
        fighterKey: PET_KEY,
        name: 'Brutus',
        bouts: 1,
        wins: 1,
        currentStreak: 1,
        bestStreak: 1,
        lastBoutCycle: 4,
      },
    },
    arenaTraining: { [PET_KEY]: 5 },
  };
  const before = JSON.stringify(campaign);
  const first = arenaLedger(campaign);
  const second = arenaLedger(campaign);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(campaign), before, 'the input campaign is never mutated');
  assert.equal(arenaLedgerEntry(campaign, SLAVE_KEY)?.weapon?.id, 'rubber_chicken');
  assert.equal(JSON.stringify(campaign), before, 'entry lookup is pure too');
}],
];






test('arenaLedger.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaLedger.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
