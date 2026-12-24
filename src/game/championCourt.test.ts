// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  brandChallengerChampion,
  challengeStakeEffect,
  challengeStakeLabel,
  challengeTargetLabel,
  challengerChampionOf,
  type ChallengeStakes,
} from './championCourt';
import { settleArenaChallenge, createEmptyLivingWorld } from './livingWorld/model';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, CombatState, CombatUnit, WorldDispatch } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function unit(overrides: Partial<CombatUnit> & Pick<CombatUnit, 'id' | 'faction'>): CombatUnit {
  return {
    name: overrides.id,
    roleTag: 'unit',
    x: 0,
    y: 0,
    hp: 40,
    maxHp: 40,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 10,
    armor: 2,
    moveRange: 2,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'right',
    ...overrides,
  };
}

function combatWith(units: CombatUnit[]): CombatState {
  return {
    width: 6,
    height: 5,
    turn: 1,
    phase: 'player',
    nationId: 'europa',
    nationName: 'Europa',
    missionType: 'gladiator_games',
    tiles: [],
    units,
    selectedUnitId: null,
    selectedAbilityId: null,
    combosTriggered: 0,
    enemiesDefeated: 0,
    regulatorsAssassinated: 0,
    logs: [],
    lastComboBanner: null,
    floatingEffects: [],
    advice: null,
    showAdviceHighlight: false,
    companionBuffActive: false,
    companionBuffCooldown: 0,
    exposedEnemyIds: [],
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['challengerChampionOf picks the strongest living enemy and ignores the dead', () => {
  const combat = combatWith([
    unit({ id: 'p1', faction: 'player', attack: 30 }),
    unit({ id: 'e1', faction: 'enemy', hp: 30, maxHp: 30, attack: 8, armor: 2 }),
    unit({ id: 'e2', faction: 'enemy', hp: 70, maxHp: 70, attack: 14, armor: 3 }),
    unit({ id: 'e3', faction: 'enemy', hp: 0, maxHp: 90, attack: 99, armor: 9 }),
  ]);
  assert.equal(challengerChampionOf(combat)?.id, 'e2');
  assert.equal(challengerChampionOf(combatWith([])), null);
  assert.equal(challengerChampionOf(null), null);
}],
  ['brandChallengerChampion renames and boosts the strongest enemy exactly once', () => {
  const combat = combatWith([
    unit({ id: 'p1', faction: 'player' }),
    unit({ id: 'e1', faction: 'enemy', hp: 30, maxHp: 30, attack: 8, armor: 2 }),
    unit({ id: 'e2', faction: 'enemy', name: 'Murmillo', hp: 70, maxHp: 70, attack: 14, armor: 3 }),
  ]);
  const branded = brandChallengerChampion(combat, 'Aulus Blandus');
  assert.notEqual(branded, combat);
  const champion = branded.units.find((u) => u.id === 'e2')!;
  assert.equal(champion.name, 'Aulus Blandus');
  assert.equal(champion.maxHp, Math.ceil(70 * 1.2));
  assert.equal(champion.hp, Math.ceil(70 * 1.2));
  assert.equal(champion.attack, 16);
  assert.equal(champion.armor, 4);
  assert.match(champion.roleTag, /\bchampion\b/);
  assert.equal(champion.id, 'e2', 'the unit id is preserved');
  assert.equal(branded.units.find((u) => u.id === 'e1')?.name, 'e1', 'other enemies untouched');
  assert.equal(branded.units.find((u) => u.id === 'p1')?.name, 'p1', 'player units untouched');

  const again = brandChallengerChampion(branded, 'Someone Else');
  assert.equal(again, branded, 'branding is idempotent');
}],
  ['brandChallengerChampion is a safe no-op without a name or a living enemy', () => {
  const combat = combatWith([unit({ id: 'p1', faction: 'player' })]);
  assert.equal(brandChallengerChampion(combat, 'Champion'), combat);
  const withEnemy = combatWith([
    unit({ id: 'e1', faction: 'enemy', hp: 20, maxHp: 20 }),
  ]);
  assert.equal(brandChallengerChampion(withEnemy, '   '), withEnemy);
  assert.equal(brandChallengerChampion(withEnemy, 'Champion').units[0].name, 'Champion');
}],
  ['challengeStakeEffect covers purse, crowd favour and honour, win and loss', () => {
  const expected: Record<ChallengeStakes, [ReturnType<typeof challengeStakeEffect>, ReturnType<typeof challengeStakeEffect>]> = {
    purse: [
      { dinarii: 150, fervor: 0, dominance: 0 },
      { dinarii: -50, fervor: 0, dominance: 0 },
    ],
    crowd_favour: [
      { dinarii: 0, fervor: 8, dominance: 0 },
      { dinarii: 0, fervor: -6, dominance: 0 },
    ],
    honour: [
      { dinarii: 0, fervor: 0, dominance: 4 },
      { dinarii: 0, fervor: 0, dominance: -3 },
    ],
  };
  for (const stakes of Object.keys(expected) as ChallengeStakes[]) {
    assert.deepEqual(challengeStakeEffect(stakes, true), expected[stakes][0]);
    assert.deepEqual(challengeStakeEffect(stakes, false), expected[stakes][1]);
  }
  assert.equal(challengeTargetLabel('heir'), 'your heir');
  assert.equal(challengeTargetLabel('spouse'), 'your consort');
  assert.equal(challengeTargetLabel('player'), 'the sovereign');
  assert.match(challengeStakeLabel('purse'), /150 DA/);
}],
  ['settleArenaChallenge adds the stake swing to the base win and loss effects', () => {
  for (const stakes of ['purse', 'crowd_favour', 'honour'] as ChallengeStakes[]) {
    const base = campaignWithAcceptedChallenge(stakes);
    const stakeWin = challengeStakeEffect(stakes, true);
    const won = settleArenaChallenge(base, 'wd_test_challenge', { won: true, spectacle: 80 });
    assert.equal(won.dominance, 50 + 2 + stakeWin.dominance, `${stakes} win dominance`);
    assert.equal(won.dinarii, 500 + stakeWin.dinarii, `${stakes} win dinarii`);
    assert.equal(won.arenaRecord?.crowdFervor, 40 + 6 + stakeWin.fervor, `${stakes} win fervor`);
    assert.equal(won.arenaRecord?.crowdFervor, won.arenaRecord?.crowdFervor, 'finite fervor');
    // Settlement applies exactly once.
    const again = settleArenaChallenge(won, 'wd_test_challenge', { won: true, spectacle: 80 });
    assert.equal(again, won);

    const baseLoss = campaignWithAcceptedChallenge(stakes);
    const stakeLoss = challengeStakeEffect(stakes, false);
    const lost = settleArenaChallenge(baseLoss, 'wd_test_challenge', { won: false, spectacle: 30 });
    assert.equal(lost.dominance, 50 - 2 + stakeLoss.dominance, `${stakes} loss dominance`);
    assert.equal(lost.dinarii, 500 + stakeLoss.dinarii, `${stakes} loss dinarii`);
    assert.equal(lost.arenaRecord?.crowdFervor, 40 - 4 + stakeLoss.fervor, `${stakes} loss fervor`);
  }
}],
  ['a purse stake loss can never drive dinarii below zero', () => {
  const base = { ...campaignWithAcceptedChallenge('purse'), dinarii: 10 };
  const lost = settleArenaChallenge(base, 'wd_test_challenge', { won: false, spectacle: 30 });
  assert.equal(lost.dinarii, 0);
}],
];




function campaignWithAcceptedChallenge(stakes: ChallengeStakes): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const dispatch: WorldDispatch = {
    id: 'wd_test_challenge',
    cycle: 5,
    expiresCycle: 7,
    seq: 1,
    source: 'character',
    actorId: 'a1',
    actorName: 'Aulus Blandus',
    title: 'A challenge',
    body: 'A champion calls.',
    participants: [{ kind: 'agent', id: 'a1', name: 'Aulus Blandus', role: 'actor' }],
    responses: [
      {
        id: 'accept',
        label: 'Enter the sand',
        hint: '',
        requiresDinarii: 0,
        effects: {},
        outcomeText: '',
      },
      {
        id: 'refuse',
        label: 'Refuse',
        hint: '',
        requiresDinarii: 0,
        effects: {},
        outcomeText: '',
      },
    ],
    status: 'accepted',
    chosenResponseId: 'accept',
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 1,
    kind: 'arena_challenge',
    payload: {
      challengerAgentId: 'a1',
      challengerName: 'Aulus Blandus',
      target: 'player',
      stakes,
      category: 'beast_venatio',
    },
  };
  return {
    ...base,
    cycle: 5,
    dinarii: 500,
    dominance: 50,
    arenaRecord: {
      tournamentsHeld: 4,
      tournamentsWon: 2,
      spectacleHigh: 60,
      crowdFervor: 40,
      lastBouts: [],
    },
    livingWorld: { ...createEmptyLivingWorld(), dispatches: [dispatch] },
  };
}



test('championCourt.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'championCourt.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
