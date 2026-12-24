// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  appendEnvoyLetter,
  applyArenaDiplomacy,
  arenaEnvoys,
  planEnvoyLetter,
  type ArenaDiplomacyResult,
} from './arenaDiplomacy';
import { respondToWorldDispatch } from './livingWorld/model';
import {
  DEFAULT_LIVING_WORLD_DEPS,
  ensureLivingWorld,
  normalizeLivingWorld,
  worldPairKey,
} from './livingWorld/model';
import { stepLivingWorld } from './livingWorld/step';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, EnvoyLetterTone, NationRelation, WorldDispatch } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const PLAYER = 'imperium';

function baseCampaign(): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle: 6 };
}

function relationFor(nationId: string, value: number, cycle: number): NationRelation {
  return {
    pairKey: worldPairKey(PLAYER, nationId),
    value,
    casusBelli: null,
    atWarWith: null,
    warSinceCycle: null,
    lastEventCycle: cycle,
  };
}

function withStandings(
  campaign: CampaignState,
  standings: Partial<Record<string, number>>
): CampaignState {
  const state = ensureLivingWorld(campaign);
  const relations = Object.entries(standings)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
    .map(([nationId, value]) => relationFor(nationId, value, campaign.cycle));
  return { ...campaign, livingWorld: { ...state, relations } };
}

function arenaCampaign(): CampaignState {
  return withStandings(baseCampaign(), {
    europa: 40,
    north_atlantic: -60,
    eurasia: 25,
    mediterranean: 5,
  });
}

function standing(campaign: CampaignState, nationId: string): number {
  const state = ensureLivingWorld(campaign);
  return state.relations.find((r) => r.pairKey === worldPairKey(PLAYER, nationId))?.value ?? 0;
}

function pendingTribute(id: string): WorldDispatch {
  return {
    id,
    cycle: 6,
    expiresCycle: 8,
    seq: 100,
    source: 'nation',
    actorId: 'europa',
    actorName: 'Envoy',
    title: 'A demand',
    body: 'Pay.',
    participants: [],
    responses: [
      { id: 'pay', label: 'Pay', hint: '', requiresDinarii: 0, effects: {}, outcomeText: '' },
      { id: 'refuse', label: 'Refuse', hint: '', requiresDinarii: 0, effects: {}, outcomeText: '' },
    ],
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 11,
    kind: 'tribute_demand',
    payload: { nationId: 'europa', amountDinarii: 10 },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a triumph sends a letter from the most admiring attending envoy', () => {
  const campaign = arenaCampaign();
  const letter = planEnvoyLetter(campaign, { victory: true, spectacle: 90 });
  assert.ok(letter && letter.kind === 'envoy_letter');
  assert.equal(letter.payload.tone, 'triumph');
  assert.equal(letter.payload.spectacle, 90);
  assert.equal(letter.payload.nationId, 'europa', 'the highest-standing attendee writes');
  assert.equal(letter.actorId, 'europa');
  assert.equal(letter.status, 'pending');
  assert.equal(letter.source, 'nation');
  assert.equal(letter.id, 'wd_6_1_envoy_letter');
  assert.equal(letter.expiresCycle, 8, 'two-cycle TTL');
  assert.equal(letter.responses.length, 3);
  assert.ok(letter.responses.some((response) => response.requiresDinarii === 0), 'at least one free answer');
  assert.equal(new Set(letter.responses.map((response) => response.id)).size, 3);
  assert.deepEqual(planEnvoyLetter(campaign, { victory: true, spectacle: 90 }), letter, 'deterministic');
  assert.equal(letter.title.includes('Europan'), true, 'the letter names the court');
}],
  ['a disgrace sends a letter from the most scornful attending envoy', () => {
  const letter = planEnvoyLetter(arenaCampaign(), { victory: false, spectacle: 10 });
  assert.ok(letter && letter.kind === 'envoy_letter');
  assert.equal(letter.payload.tone, 'disgrace');
  assert.equal(letter.payload.nationId, 'north_atlantic', 'the lowest-standing attendee writes');
  assert.equal(letter.source, 'nation');
  assert.equal(letter.responses.length, 3);
}],
  ['all five tones compose a valid letter with three responses', () => {
  const cases: Array<[ArenaDiplomacyResult, EnvoyLetterTone]> = [
    [{ victory: true, spectacle: 80 }, 'triumph'],
    [{ victory: true, spectacle: 50 }, 'win'],
    [{ victory: true, spectacle: 20 }, 'dull_win'],
    [{ victory: false, spectacle: 50 }, 'brave_loss'],
    [{ victory: false, spectacle: 20 }, 'disgrace'],
  ];
  for (const [result, tone] of cases) {
    const letter = planEnvoyLetter(arenaCampaign(), result);
    assert.ok(letter && letter.kind === 'envoy_letter', `a letter for ${tone}`);
    assert.equal(letter.payload.tone, tone);
    assert.equal(letter.responses.length, 3, `${tone} has three answers`);
    assert.ok(letter.title.length > 0 && letter.body.length > 0, `${tone} has copy`);
    assert.ok(
      letter.responses.every((response) => response.label.length > 0 && response.outcomeText.length > 0),
      `${tone} answers are readable`
    );
    // The record survives the living-world normalizer and a JSON round-trip.
    const normalized = normalizeLivingWorld({ ...ensureLivingWorld(arenaCampaign()), dispatches: [letter] });
    assert.equal(normalized.dispatches.length, 1, `${tone} normalizes`);
    assert.deepEqual(JSON.parse(JSON.stringify(letter)), letter, `${tone} round-trips`);
  }
}],
  ['a malformed envoy_letter is dropped by the normalizer', () => {
  const good = planEnvoyLetter(arenaCampaign(), { victory: true, spectacle: 90 })!;
  const badTone = { ...good, payload: { ...good.payload, tone: 'bogus' } };
  const badNation = { ...good, payload: { ...good.payload, nationId: '' } };
  const base = ensureLivingWorld(arenaCampaign());
  assert.equal(normalizeLivingWorld({ ...base, dispatches: [badTone] }).dispatches.length, 0);
  assert.equal(normalizeLivingWorld({ ...base, dispatches: [badNation] }).dispatches.length, 0);
}],
  ['no second letter while one is pending and none past the pending cap', () => {
  const campaign = arenaCampaign();
  const letter = planEnvoyLetter(campaign, { victory: true, spectacle: 90 })!;
  const withLetter = appendEnvoyLetter(campaign, letter);
  assert.equal(planEnvoyLetter(withLetter, { victory: true, spectacle: 90 }), null, 'one letter at a time');
  assert.equal(appendEnvoyLetter(withLetter, letter), withLetter, 'appending the same id is a no-op');

  const state = ensureLivingWorld(campaign);
  const threePending = {
    ...campaign,
    livingWorld: {
      ...state,
      dispatches: [pendingTribute('p1'), pendingTribute('p2'), pendingTribute('p3')],
    },
  };
  assert.equal(planEnvoyLetter(threePending, { victory: true, spectacle: 90 }), null, 'pending cap');
}],
  ['applyArenaDiplomacy appends the letter and bumps seq alongside the relation shifts', () => {
  const campaign = arenaCampaign();
  const beforeSeq = ensureLivingWorld(campaign).seq;
  const next = applyArenaDiplomacy(campaign, { victory: true, spectacle: 90 });
  const state = ensureLivingWorld(next);
  const letter = state.dispatches.find((dispatch) => dispatch.kind === 'envoy_letter');
  assert.ok(letter, 'the letter is pending in the drawer');
  assert.equal(state.seq, beforeSeq + 1);
  assert.equal(standing(next, 'europa'), 46, 'the attendance shift still applies (+6)');
  assert.equal(standing(next, 'north_atlantic'), -54);

  // A second settlement with a letter still pending does not spawn another.
  const after = applyArenaDiplomacy(next, { victory: true, spectacle: 90 });
  const letters = ensureLivingWorld(after).dispatches.filter((d) => d.kind === 'envoy_letter');
  assert.equal(letters.length, 1, 'no second letter while the first is pending');
}],
  ['accepting the homage applies the letter effects once and resolves the dispatch', () => {
  const campaign = arenaCampaign();
  const next = applyArenaDiplomacy(campaign, { victory: true, spectacle: 90 });
  const state = ensureLivingWorld(next);
  const letter = state.dispatches.find((d) => d.kind === 'envoy_letter')!;
  const dinariiBefore = next.dinarii;
  const standingBefore = standing(next, 'europa');

  const result = respondToWorldDispatch(next, letter.id, 'accept_homage', DEFAULT_LIVING_WORLD_DEPS);
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.dinarii, dinariiBefore + 60, 'the gift pays +60 DA');
  assert.equal(standing(result.state, 'europa'), standingBefore + 4, 'and nudges standing +4');
  assert.equal(
    ensureLivingWorld(result.state).dispatches.some((d) => d.id === letter.id),
    false,
    'the answered letter leaves the live list'
  );
  const again = respondToWorldDispatch(result.state, letter.id, 'accept_homage', DEFAULT_LIVING_WORLD_DEPS);
  assert.equal(again.ok, false, 'an answered letter cannot be answered twice');
  assert.equal(again.state, result.state);
}],
  ['a costly answer is refused when the purse is short', () => {
  const campaign = { ...arenaCampaign(), dinarii: 10 };
  const next = applyArenaDiplomacy(campaign, { victory: false, spectacle: 10 });
  const letter = ensureLivingWorld(next).dispatches.find((d) => d.kind === 'envoy_letter')!;
  const result = respondToWorldDispatch(next, letter.id, 'appease', DEFAULT_LIVING_WORLD_DEPS);
  assert.equal(result.ok, false);
  assert.equal(result.state, next, 'a refused answer leaves the campaign untouched');
}],
  ['an unanswered envoy letter lapses at its expiry and costs relation once', () => {
  const campaign = arenaCampaign();
  const next = applyArenaDiplomacy(campaign, { victory: true, spectacle: 90 });
  const state = ensureLivingWorld(next);
  const letter = state.dispatches.find((d) => d.kind === 'envoy_letter')!;
  // Control: the same campaign stepped identically but without the letter, so
  // the ordinary relation drift cancels and only the lapse swing is compared.
  const control: CampaignState = {
    ...next,
    livingWorld: {
      ...state,
      dispatches: state.dispatches.filter((d) => d.id !== letter.id),
    },
  };
  const expired = stepLivingWorld({ ...next, cycle: 9 }, DEFAULT_LIVING_WORLD_DEPS);
  const controlled = stepLivingWorld({ ...control, cycle: 9 }, DEFAULT_LIVING_WORLD_DEPS);
  const history = ensureLivingWorld(expired).history;
  const record = history.find((d) => d.id === letter.id);
  assert.ok(record, 'the letter is history');
  assert.equal(record?.status, 'lapsed');
  assert.equal(
    standing(expired, letter.payload.nationId),
    standing(controlled, letter.payload.nationId) - 3,
    'lapse costs -3 standing beyond the ordinary drift'
  );
  // Stepping again does not lapse (or record) the same letter twice.
  const again = stepLivingWorld(expired, DEFAULT_LIVING_WORLD_DEPS);
  assert.equal(
    ensureLivingWorld(again).history.filter((d) => d.id === letter.id).length,
    1,
    'one lapsed record'
  );
}],
  ['only an attending envoy can write: no attendees means no letter', () => {
  const campaign = {
    ...baseCampaign(),
    nations: baseCampaign().nations.map((nation) => ({ ...nation, stance: 'subjugated' as const })),
  };
  assert.deepEqual(arenaEnvoys(campaign), []);
  assert.equal(planEnvoyLetter(campaign, { victory: true, spectacle: 90 }), null);
}],
];










test('envoyLetter.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'envoyLetter.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
