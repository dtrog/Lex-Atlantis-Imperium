import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  courtLedgerForNation,
  courtStandingBand,
  ensureLivingWorld,
  worldPairKey,
} from './livingWorld/model';
import type { CampaignState, LivingWorldState, WorldDispatch } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function worldWith(campaign: CampaignState, patch: Partial<LivingWorldState>): CampaignState {
  const state = ensureLivingWorld(campaign);
  return { ...campaign, livingWorld: { ...state, ...patch } };
}

function relation(pairKey: string, overrides: Record<string, unknown> = {}) {
  return {
    pairKey,
    value: 0,
    casusBelli: null,
    atWarWith: null,
    warSinceCycle: null,
    lastEventCycle: 0,
    ...overrides,
  };
}

function historyEntry(overrides: Record<string, unknown> = {}): WorldDispatch {
  return {
    id: 'wd_test',
    cycle: 4,
    expiresCycle: 6,
    seq: 1,
    source: 'nation',
    actorId: 'nobody',
    actorName: 'Nobody',
    title: 'Test dispatch',
    body: 'Test body',
    participants: [],
    responses: [],
    status: 'resolved',
    chosenResponseId: null,
    resolvedCycle: 5,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 1,
    kind: 'tribute_demand',
    payload: { nationId: 'none', amountDinarii: 10 },
    ...overrides,
  } as unknown as WorldDispatch;
}

test('courtStandingBand covers the five bands and their edges', () => {
  assert.equal(courtStandingBand(-100), 'hostile');
  assert.equal(courtStandingBand(-60), 'hostile');
  assert.equal(courtStandingBand(-59), 'cold');
  assert.equal(courtStandingBand(-20), 'cold');
  assert.equal(courtStandingBand(-19), 'neutral');
  assert.equal(courtStandingBand(19), 'neutral');
  assert.equal(courtStandingBand(20), 'warm');
  assert.equal(courtStandingBand(59), 'warm');
  assert.equal(courtStandingBand(60), 'devoted');
  assert.equal(courtStandingBand(Number.NaN), 'neutral');
});

test('courtLedgerForNation is neutral and empty when no living world exists', () => {
  const campaign = createInitialCampaign(PROFILE);
  const nationId = campaign.nations[0].id;
  const ledger = courtLedgerForNation(campaign, nationId);
  assert.equal(ledger.hasRecord, false);
  assert.equal(ledger.standing, 0);
  assert.equal(ledger.band, 'neutral');
  assert.equal(ledger.casusBelli, null);
  assert.deepEqual(ledger.foreignWars, []);
  assert.equal(ledger.lastNote, null);
  assert.equal(ledger.lastNoteCycle, null);
});

test('courtLedgerForNation reads standing, casus belli and last event', () => {
  const base = createInitialCampaign(PROFILE);
  const nationId = base.nations[0].id;
  const campaign = worldWith(base, {
    relations: [
      relation(worldPairKey(nationId, 'imperium'), {
        value: 42,
        casusBelli: 'border_incident',
        lastEventCycle: 7,
      }),
    ],
  });
  const ledger = courtLedgerForNation(campaign, nationId);
  assert.equal(ledger.hasRecord, true);
  assert.equal(ledger.standing, 42);
  assert.equal(ledger.band, 'warm');
  assert.equal(ledger.casusBelli, 'border_incident');
  assert.equal(ledger.lastEventCycle, 7);
});

test('courtLedgerForNation clamps corrupt standings', () => {
  const base = createInitialCampaign(PROFILE);
  const nationId = base.nations[0].id;
  const campaign = worldWith(base, {
    relations: [relation(worldPairKey(nationId, 'imperium'), { value: 250 })],
  });
  const ledger = courtLedgerForNation(campaign, nationId);
  assert.equal(ledger.standing, 100);
  assert.equal(ledger.band, 'devoted');
});

test('courtLedgerForNation lists foreign wars from pair atWarWith, never the player', () => {
  const base = createInitialCampaign(PROFILE);
  const [a, b, c] = base.nations.map((n) => n.id);
  const campaign = worldWith(base, {
    relations: [
      relation(worldPairKey(a, 'imperium'), { value: 10, atWarWith: 'imperium' }),
      relation(worldPairKey(a, b), { atWarWith: b, warSinceCycle: 3 }),
      relation(worldPairKey(a, c), { atWarWith: c, warSinceCycle: 9 }),
    ],
  });
  const ledger = courtLedgerForNation(campaign, a);
  assert.equal(ledger.foreignWars.length, 2, 'player war is not a foreign war');
  assert.deepEqual(
    ledger.foreignWars.map((w) => w.nationId).sort(),
    [b, c].sort()
  );
  assert.equal(ledger.foreignWars.find((w) => w.nationId === b)!.sinceCycle, 3);
});

test('courtLedgerForNation finds the newest consequence note touching the nation', () => {
  const base = createInitialCampaign(PROFILE);
  const nationId = base.nations[0].id;
  const campaign = worldWith(base, {
    history: [
      historyEntry({ id: 'newer-unrelated', actorId: 'someone_else', consequenceNote: 'Not about this court.' }),
      historyEntry({
        id: 'about-via-payload',
        actorId: 'someone_else',
        consequenceNote: 'An envoy spoke of this court.',
        resolvedCycle: 12,
        payload: { nationId, amountDinarii: 10 },
      }),
      historyEntry({ id: 'older-about', actorId: nationId, consequenceNote: 'Older note.', resolvedCycle: 4 }),
      historyEntry({ id: 'no-note', actorId: nationId, consequenceNote: null }),
    ],
  });
  const ledger = courtLedgerForNation(campaign, nationId);
  assert.equal(ledger.lastNote, 'An envoy spoke of this court.');
  assert.equal(ledger.lastNoteCycle, 12);
});

test('courtLedgerForNation resolves actor and participant touches, and empty ids safely', () => {
  const base = createInitialCampaign(PROFILE);
  const nationId = base.nations[0].id;
  const byActor = worldWith(base, {
    history: [historyEntry({ actorId: nationId, consequenceNote: 'Actor note.', resolvedCycle: 8 })],
  });
  assert.equal(courtLedgerForNation(byActor, nationId).lastNote, 'Actor note.');

  const byParticipant = worldWith(base, {
    history: [
      historyEntry({
        actorId: 'someone_else',
        participants: [{ kind: 'nation', id: nationId, name: 'x', role: 'target' }],
        consequenceNote: 'Participant note.',
        resolvedCycle: 9,
      }),
    ],
  });
  assert.equal(courtLedgerForNation(byParticipant, nationId).lastNote, 'Participant note.');

  const empty = courtLedgerForNation(base, '');
  assert.equal(empty.hasRecord, false);
  assert.equal(empty.standing, 0);
  assert.equal(empty.lastNote, null);
});
