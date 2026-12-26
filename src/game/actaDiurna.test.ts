// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isOnPalaceAcropolis, isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import {
  ACTA_DIURNA_CATEGORY,
  ACTA_DIURNA_ENTITY_ID,
  ACTA_DIURNA_FOOTPRINT,
  ACTA_DIURNA_HEADLINE_MAX,
  ACTA_DIURNA_NAME,
  ACTA_DIURNA_NO_CHRONICLE_LINE,
  ACTA_DIURNA_NO_DISPATCH_LINE,
  ACTA_DIURNA_SITE,
  ACTA_FACE_LINE_MAX,
  ACTA_VERDICT_ACT_MAX,
  actaDiurnaBlurb,
  actaDiurnaBoard,
  actaDiurnaCrierLine,
  actaDiurnaInscription,
  actaDiurnaVeteranBlurb,
  clipActaHeadline,
  newestActaChronicle,
  newestPendingActaDispatch,
  verdictActa,
  verdictActaFace,
  verdictFromActId,
} from './actaDiurna';
import { cityMoodLine, cityWarFooting, NO_HOSTILE_WAR_LINE } from './cityChronicle';
import { jungenActaFaceFor, madchenActaLine, newestMadchenDeed } from './jungenStory';
import { verdictBeliefLine } from './propagandaEngine';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, DynastyHeir, PolityChronicleEntry, WorldDispatch } from './types';

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const base = createInitialCampaign(PROFILE);

/** The same save with no power in Hostile War. */
const peace: CampaignState = {
  ...base,
  nations: base.nations.map((nation) => ({ ...nation, stance: 'neutral' as const })),
};

const withChronicle = (campaign: CampaignState, entries: unknown[]): CampaignState => ({
  ...campaign,
  polityChronicle: entries as PolityChronicleEntry[],
});

const withDispatches = (campaign: CampaignState, entries: unknown[]): CampaignState => ({
  ...campaign,
  livingWorld: {
    ...(campaign.livingWorld ?? {
      version: 1 as const,
      seq: 0,
      history: [],
      relations: [],
      bonds: [],
      lastStepCycle: 0,
    }),
    dispatches: entries as WorldDispatch[],
  },
});

const chronicleEntry = (over: Record<string, unknown>) => ({
  id: 'chron_test',
  cycle: 9,
  tick: 1,
  speakers: ['Test'],
  kind: 'civic_life',
  headline: 'A clean act',
  body: 'body',
  ...over,
});

const dispatch = (over: Record<string, unknown>) => ({
  id: 'wd_test',
  cycle: 5,
  expiresCycle: 7,
  seq: 1,
  source: 'nation',
  actorId: 'actor_test',
  actorName: 'Consul Test',
  title: 'A test dispatch',
  body: 'SECRET_BODY_TOKEN',
  participants: [],
  responses: [],
  status: 'pending',
  chosenResponseId: null,
  resolvedCycle: null,
  consequenceNote: null,
  chainId: null,
  linkedMissionId: null,
  linkedRouteIds: [],
  seed: 1,
  ...over,
});

/** A 300-char headline built of act00, act01 … words (same shape as the E2E seed). */
function longHeadline(): string {
  const words: string[] = [];
  let length = 0;
  let n = 0;
  while (length < 300) {
    const word = `act${String(n).padStart(2, '0')}`;
    const next = length + (words.length ? 1 : 0) + word.length;
    if (next > 300) break;
    words.push(word);
    length = next;
    n += 1;
  }
  return `${words.join(' ')}${'x'.repeat(300 - length)}`;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the board repeats cityMoodLine and cityWarFooting().line verbatim', () => {
  const board = actaDiurnaBoard(base);
  assert.equal(board.moodLine, cityMoodLine(base));
  assert.equal(board.warLine, cityWarFooting(base).line);
  assert.equal(board.warCount, cityWarFooting(base).count);
  assert.equal(board.warCount, 3, 'the fresh campaign opens with three hostile powers');
  assert.equal(board.lines[0], cityMoodLine(base));
  assert.equal(board.lines[1], cityWarFooting(base).line);
  assert.match(board.warLine, /^3 powers stand in Hostile War: /);
  assert.equal(board.statsLine, `Forum bulletin · Hostile War: ${board.warCount}`);

  const quiet = actaDiurnaBoard(peace);
  assert.equal(quiet.warCount, 0);
  assert.equal(quiet.warLine, NO_HOSTILE_WAR_LINE);
  assert.equal(quiet.lines[1], NO_HOSTILE_WAR_LINE);
  assert.equal(quiet.statsLine, 'Forum bulletin · Hostile War: 0');

  const oneHostile: CampaignState = {
    ...peace,
    nations: peace.nations.map((nation, index) =>
      index === 0 ? { ...nation, stance: 'hostile' as const } : nation,
    ),
  };
  const warBoard = actaDiurnaBoard(oneHostile);
  assert.equal(warBoard.warCount, 1);
  assert.equal(warBoard.warLine, cityWarFooting(oneHostile).line);
  assert.match(warBoard.warLine, /^1 power stands in Hostile War: /);
  assert.equal(warBoard.statsLine, 'Forum bulletin · Hostile War: 1');
  assert.equal(warBoard.lines[1], cityWarFooting(oneHostile).line);
}],
  ['the newest non-empty chronicle headline is posted with its cycle', () => {
  const initial = actaDiurnaBoard(base);
  assert.equal(initial.chronicle?.cycle, 1);
  assert.equal(initial.chronicle?.headline, 'Trial of Spirit Summons Issued (§9999.9999)');
  assert.match(initial.chronicleLine, /cycle 1/);
  assert.ok(initial.chronicleLine.includes('Trial of Spirit Summons Issued (§9999.9999)'));

  const seeded = withChronicle(base, [
    chronicleEntry({ id: 'new', cycle: 12, headline: 'The newer act of the Senate' }),
    chronicleEntry({ id: 'old', cycle: 11, headline: 'The older act' }),
  ]);
  const board = actaDiurnaBoard(seeded);
  assert.deepEqual(board.chronicle, {
    cycle: 12,
    headline: 'The newer act of the Senate',
    clipped: false,
  });
  assert.ok(board.chronicleLine.includes('cycle 12'));
  assert.ok(board.chronicleLine.includes('The newer act of the Senate'));
  assert.equal(board.chronicleLine.includes('The older act'), false);
  assert.equal(board.chronicleLine.includes('undefined'), false);
  assert.equal(board.lines[2], board.chronicleLine);
}],
  ['a blank newest headline falls through to the next usable act', () => {
  const seeded = withChronicle(base, [
    chronicleEntry({ id: 'blank', cycle: 20, headline: '   \n\t  ' }),
    chronicleEntry({ id: 'usable', cycle: 19, headline: 'The next posted act' }),
  ]);
  const board = actaDiurnaBoard(seeded);
  assert.equal(board.chronicle?.cycle, 19);
  assert.equal(board.chronicle?.headline, 'The next posted act');
}],
  ['no chronicle returns authored fallback copy with no undefined or null', () => {
  const empty = withChronicle(peace, []);
  const board = actaDiurnaBoard(empty);
  assert.equal(board.chronicle, null);
  assert.equal(board.chronicleLine, ACTA_DIURNA_NO_CHRONICLE_LINE);
  assert.match(board.chronicleLine, /No act is posted/);
  assert.equal(board.warLine, NO_HOSTILE_WAR_LINE);
  assert.equal(board.lines[1], NO_HOSTILE_WAR_LINE);
  assert.equal(board.lines[2], ACTA_DIURNA_NO_CHRONICLE_LINE);
  assert.equal(board.lines.length, 4);
  for (const text of [board.chronicleLine, board.dispatchLine, board.statsLine, ...board.lines]) {
    assert.doesNotMatch(text, /undefined|null|NaN|Infinity/);
  }

  // A save that predates the field (or carries a corrupt non-array) is the
  // same silence, not a crash.
  const missing = { ...base, polityChronicle: undefined } as unknown as CampaignState;
  assert.equal(newestActaChronicle(missing), null);
  assert.equal(actaDiurnaBoard(missing).chronicleLine, ACTA_DIURNA_NO_CHRONICLE_LINE);
  const corrupt = { ...base, polityChronicle: 'not-an-array' } as unknown as CampaignState;
  assert.equal(actaDiurnaBoard(corrupt).chronicleLine, ACTA_DIURNA_NO_CHRONICLE_LINE);
  assert.equal(actaDiurnaBlurb().includes('undefined'), false);
}],
  ['a 300-char headline is clipped at a word boundary to <= 140 chars ending with an ellipsis', () => {
  const words: string[] = [];
  let length = 0;
  let n = 0;
  while (length < 300) {
    const word = `act${String(n).padStart(2, '0')}`;
    const next = length + (words.length ? 1 : 0) + word.length;
    if (next > 300) break;
    words.push(word);
    length = next;
    n += 1;
  }
  // Pad the last word so the headline is exactly 300 characters.
  const headline = `${words.join(' ')}${'x'.repeat(300 - length)}`;
  assert.equal(headline.length, 300);

  const board = actaDiurnaBoard(
    withChronicle(base, [chronicleEntry({ id: 'long', cycle: 30, headline })]),
  );
  assert.ok(board.chronicle);
  assert.equal(board.chronicle?.clipped, true);
  assert.ok(board.chronicle.headline.length <= ACTA_DIURNA_HEADLINE_MAX, 'fits in 140 chars');
  assert.ok(
    board.chronicle.headline.length > 100,
    `clipped headline keeps most of the 140-char budget (was ${board.chronicle.headline.length})`,
  );
  assert.ok(board.chronicle.headline.endsWith('…'));
  const stem = board.chronicle.headline.slice(0, -1);
  assert.ok(headline.startsWith(stem), 'clipped headline is a prefix of the original');
  assert.equal(headline.charAt(stem.length), ' ', 'the cut lands on a word boundary');
  assert.equal(stem.includes('act0'), true);
  assert.ok(board.chronicleLine.length > board.chronicle.headline.length);
  assert.ok(board.chronicleLine.includes('…'));
  assert.ok(board.chronicleLine.length < headline.length, 'the posted line is shorter than the raw 300-char act');

  // Text that already fits is left whole.
  assert.deepEqual(clipActaHeadline('A short act.', 140), { text: 'A short act.', clipped: false });
  assert.deepEqual(clipActaHeadline('  A   short\nact.  '), { text: 'A short act.', clipped: false });
  // A single token with no space in the limit is cut hard, never overflowing.
  const unbroken = clipActaHeadline('x'.repeat(300));
  assert.equal(unbroken.clipped, true);
  assert.equal(unbroken.text.length, 140);
  assert.ok(unbroken.text.endsWith('…'));
}],
  ['corrupt chronicle entries are skipped rather than printed', () => {
  const corrupted = withChronicle(base, [
    null,
    'not an entry',
    42,
    { id: 'null-headline', cycle: 8, headline: null, body: 'x' },
    { id: 'number-headline', cycle: 7, headline: 12345, body: 'x' },
    { id: 'blank-headline', cycle: 6, headline: '  \n ', body: 'x' },
    chronicleEntry({ id: 'clean', cycle: 5, headline: 'A clean act survives' }),
    chronicleEntry({ id: 'older', cycle: 4, headline: 'Older still' }),
  ]);
  const board = actaDiurnaBoard(corrupted);
  assert.deepEqual(board.chronicle, {
    cycle: 5,
    headline: 'A clean act survives',
    clipped: false,
  });
  for (const text of board.lines) assert.doesNotMatch(text, /undefined|null|NaN/);

  // Every entry corrupt -> authored silence, never a blank interpolation.
  const allBad = withChronicle(base, [null, { headline: null }, { headline: '' }]);
  const silent = actaDiurnaBoard(allBad);
  assert.equal(silent.chronicle, null);
  assert.equal(silent.chronicleLine, ACTA_DIURNA_NO_CHRONICLE_LINE);

  // A usable headline with a missing cycle still posts — cycle is omitted, not "undefined".
  const noCycle = withChronicle(base, [
    { id: 'no-cycle', cycle: null, headline: 'An undated act', body: 'x' },
  ]);
  const undated = actaDiurnaBoard(noCycle);
  assert.equal(undated.chronicle?.cycle, null);
  assert.equal(undated.chronicle?.headline, 'An undated act');
  assert.ok(undated.chronicleLine.includes('An undated act'));
  assert.doesNotMatch(undated.chronicleLine, /undefined|null|NaN|cycle/);
}],
  ['the newest pending dispatch prints its title and actorName only', () => {
  const seeded = withDispatches(base, [
    dispatch({
      id: 'old',
      cycle: 4,
      seq: 10,
      title: 'The older demand',
      actorName: 'Old Consul',
      body: 'OLDER_BODY_TOKEN',
    }),
    dispatch({
      id: 'new',
      cycle: 5,
      seq: 11,
      title: 'The newer demand',
      actorName: 'Nyx of the Harbour',
      body: 'SECRET_BODY_TOKEN',
      consequenceNote: 'SECRET_OUTCOME_TOKEN',
      chosenResponseId: 'resp_secret',
      responses: [{ id: 'resp_secret', label: 'HIDDEN_RESPONSE_TOKEN' }],
    }),
    // A resolved dispatch is newer still — it must not be posted as pending.
    dispatch({
      id: 'resolved',
      cycle: 6,
      seq: 12,
      title: 'RESOLVED_TITLE_TOKEN',
      actorName: 'Resolved Actor',
      status: 'resolved',
    }),
  ]);

  const board = actaDiurnaBoard(seeded);
  assert.deepEqual(board.dispatch, {
    title: 'The newer demand',
    actorName: 'Nyx of the Harbour',
    cycle: 5,
  });
  assert.ok(board.dispatchLine.includes('The newer demand'));
  assert.ok(board.dispatchLine.includes('Nyx of the Harbour'));
  assert.equal(board.lines[3], board.dispatchLine);
  for (const hidden of [
    'SECRET_BODY_TOKEN',
    'SECRET_OUTCOME_TOKEN',
    'HIDDEN_RESPONSE_TOKEN',
    'OLDER_BODY_TOKEN',
    'RESOLVED_TITLE_TOKEN',
    'Old Consul',
    'Resolved Actor',
    'The older demand',
  ]) {
    assert.equal(board.dispatchLine.includes(hidden), false, `dispatch line leaks ${hidden}`);
    assert.equal(board.lines.join(' ').includes(hidden), false, `board leaks ${hidden}`);
  }

  // Order is by cycle/seq, not array position: a newer pending placed first still wins.
  const reordered = withDispatches(base, [
    dispatch({ id: 'newer', cycle: 8, seq: 3, title: 'Newest by cycle', actorName: 'Late Actor' }),
    dispatch({ id: 'older', cycle: 7, seq: 9, title: 'Older by cycle', actorName: 'Early Actor' }),
  ]);
  assert.equal(actaDiurnaBoard(reordered).dispatch?.title, 'Newest by cycle');
  assert.equal(actaDiurnaBoard(reordered).dispatch?.actorName, 'Late Actor');

  // Pending corrupt entries (no title / no actorName) are skipped.
  const withCorrupt = withDispatches(base, [
    dispatch({ id: 'no-actor', cycle: 9, title: 'Corrupt actor', actorName: '' }),
    dispatch({ id: 'no-title', cycle: 9, title: null, actorName: 'Corrupt title' }),
    dispatch({ id: 'valid', cycle: 3, title: 'Survivor', actorName: 'Valid Actor' }),
  ]);
  assert.equal(actaDiurnaBoard(withCorrupt).dispatch?.title, 'Survivor');
  assert.equal(newestPendingActaDispatch(withCorrupt)?.actorName, 'Valid Actor');
}],
  ['no pending dispatch falls back to authored copy; resolved ones never print', () => {
  const none = withDispatches(base, [
    dispatch({ id: 'resolved', cycle: 9, title: 'RESOLVED_TITLE_TOKEN', status: 'resolved' }),
    dispatch({ id: 'lapsed', cycle: 8, title: 'LAPSED_TITLE_TOKEN', status: 'lapsed' }),
    dispatch({ id: 'accepted', cycle: 7, title: 'ACCEPTED_TITLE_TOKEN', status: 'accepted' }),
  ]);
  const board = actaDiurnaBoard(none);
  assert.equal(board.dispatch, null);
  assert.equal(board.dispatchLine, ACTA_DIURNA_NO_DISPATCH_LINE);
  assert.doesNotMatch(board.dispatchLine, /undefined|null|NaN/);
  for (const token of ['RESOLVED_TITLE_TOKEN', 'LAPSED_TITLE_TOKEN', 'ACCEPTED_TITLE_TOKEN']) {
    assert.equal(board.lines.join(' ').includes(token), false);
  }

  const noWorld = { ...base, livingWorld: undefined } as unknown as CampaignState;
  assert.equal(newestPendingActaDispatch(noWorld), null);
  assert.equal(actaDiurnaBoard(noWorld).dispatchLine, ACTA_DIURNA_NO_DISPATCH_LINE);
  const corruptWorld = { ...base, livingWorld: { dispatches: 'nope' } } as unknown as CampaignState;
  assert.equal(newestPendingActaDispatch(corruptWorld), null);
}],
  ['deterministic: identical campaigns give identical output and nothing is mutated', () => {
  const seeded = withDispatches(
    withChronicle(base, [
      chronicleEntry({ id: 'det', cycle: 14, headline: 'A deterministic act' }),
    ]),
    [dispatch({ id: 'det-d', cycle: 14, seq: 2, title: 'A deterministic demand', actorName: 'Deterministic Actor' })],
  );
  const before = JSON.stringify(seeded);
  const first = actaDiurnaBoard(seeded);
  const second = actaDiurnaBoard(seeded);
  assert.deepEqual(first, second);
  assert.deepEqual(actaDiurnaBoard(seeded), actaDiurnaBoard({ ...seeded }));
  assert.equal(JSON.stringify(seeded), before, 'reading the board never writes state');
  assert.equal(actaDiurnaCrierLine(seeded), actaDiurnaCrierLine(seeded));

  // Different state -> different copy (the board really reads the campaign).
  const other = withChronicle(base, [
    chronicleEntry({ id: 'other', cycle: 2, headline: 'Another act entirely' }),
  ]);
  assert.notEqual(actaDiurnaBoard(other).chronicleLine, first.chronicleLine);
}],
  ['the Veteran Citizen crier line is the same board in the city’s voice', () => {
  const board = actaDiurnaBoard(base);
  const crier = actaDiurnaCrierLine(base);
  assert.ok(crier.includes(board.moodLine));
  assert.ok(crier.includes(board.warLine));
  assert.ok(crier.includes(board.chronicleLine));
  assert.ok(crier.includes(board.dispatchLine));
  assert.doesNotMatch(crier, /undefined|null|NaN/);
  assert.ok(actaDiurnaVeteranBlurb(base).includes(crier));

  // The line follows live state: a different mood / chronicle / war changes it.
  const atWar: CampaignState = {
    ...withChronicle(peace, [
      chronicleEntry({ id: 'x', cycle: 5, headline: 'The war budget passes' }),
    ]),
    nations: peace.nations.map((nation, index) =>
      index === 0 ? { ...nation, stance: 'hostile' as const } : nation,
    ),
  };
  const warCrier = actaDiurnaCrierLine(atWar);
  assert.notEqual(warCrier, crier);
  assert.ok(warCrier.includes('1 power stands in Hostile War:'));
  assert.ok(warCrier.includes('The war budget passes'));
  assert.ok(warCrier.includes(actaDiurnaBoard(atWar).moodLine));
}],
  ['the bronze face sets cycle + headline, war footing and the pending dispatch', () => {
  const face = actaDiurnaInscription(base);
  assert.equal(face.lines.length, 3);
  assert.equal(face.lines[0], 'CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”');
  assert.equal(face.lines[1], 'HOSTILE WAR · 3 POWERS');
  assert.equal(face.lines[2], ACTA_DIURNA_NO_DISPATCH_LINE);
  assert.equal(face.key, face.lines.join('\n'));
  assert.equal(new Set(face.lines).size, 3, 'three distinct lines');

  // PAX when nobody stands hostile; the singular when one power does.
  assert.equal(actaDiurnaInscription(peace).lines[1], 'PAX');
  const oneHostile: CampaignState = {
    ...peace,
    nations: peace.nations.map((nation, index) =>
      index === 0 ? { ...nation, stance: 'hostile' as const } : nation,
    ),
  };
  assert.equal(actaDiurnaInscription(oneHostile).lines[1], 'HOSTILE WAR · 1 POWER');

  // Seeded save: cycle 37, a 300-char act and the harbour tithe pending.
  const headline = longHeadline();
  const seeded = withDispatches(
    withChronicle(base, [
      chronicleEntry({ id: 'blank', cycle: 41, headline: '   \n ' }),
      chronicleEntry({ id: 'long', cycle: 37, headline }),
      chronicleEntry({ id: 'old', cycle: 12, headline: 'An older act that must not print' }),
    ]),
    [
      dispatch({ id: 'old', cycle: 30, seq: 1, title: 'OLD_DEMAND', actorName: 'OLD_ACTOR' }),
      dispatch({
        id: 'pending',
        cycle: 37,
        seq: 5,
        title: 'The harbour tithe',
        actorName: 'Nyx of the Harbour',
        body: 'E2E_HIDDEN_BODY',
      }),
      dispatch({ id: 'resolved', cycle: 38, seq: 6, title: 'RESOLVED_TITLE_E2E', status: 'resolved' }),
    ],
  );
  const inscribed = actaDiurnaInscription(seeded);
  assert.equal(inscribed.lines.length, 3);
  assert.ok(inscribed.lines[0].startsWith('CYCLE 37 — “'));
  assert.ok(inscribed.lines[0].endsWith('…”'));
  assert.ok(inscribed.lines[0].length <= ACTA_FACE_LINE_MAX);
  const quoted = inscribed.lines[0].slice('CYCLE 37 — “'.length, -1);
  assert.equal(quoted.endsWith('…'), true);
  const stem = quoted.slice(0, -1);
  assert.ok(headline.startsWith(stem), 'the face quotes a prefix of the real act');
  assert.equal(headline.charAt(stem.length), ' ', 'clipped on a word boundary');
  assert.equal(inscribed.lines[0].includes('older act'), false);
  assert.equal(inscribed.lines[1], 'HOSTILE WAR · 3 POWERS');
  assert.equal(inscribed.lines[2], 'UNANSWERED — “The harbour tithe” — Nyx of the Harbour');
  assert.equal(inscribed.lines[2].length, 53, 'the seeded dispatch is set in full');
  for (const hidden of ['E2E_HIDDEN_BODY', 'RESOLVED_TITLE_E2E', 'OLD_DEMAND', 'OLD_ACTOR']) {
    assert.equal(inscribed.key.includes(hidden), false, `face leaks ${hidden}`);
  }
}],
  ['every face line fits ACTA_FACE_LINE_MAX and clips at a word boundary', () => {
  assert.equal(ACTA_FACE_LINE_MAX, 56);
  const state = withDispatches(
    withChronicle(base, [chronicleEntry({ id: 'long', cycle: 37, headline: longHeadline() })]),
    [
      dispatch({
        id: 'long',
        cycle: 37,
        seq: 5,
        title: 'The extraordinary levy upon the harbour guilds',
        actorName: 'Nyx of the Harbour and the Outer Wharves',
      }),
    ],
  );
  const face = actaDiurnaInscription(state);
  for (const line of face.lines) {
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `line of ${line.length} fits: ${line}`);
    assert.doesNotMatch(line, /undefined|null|NaN|Infinity/);
  }
  assert.equal(face.lines[2], 'UNANSWERED — “The extraordinary levy…” — Nyx of the…');

  // Unbroken tokens are cut hard rather than overflowing the face.
  const unbroken = withDispatches(base, [
    dispatch({ id: 'u', cycle: 3, seq: 1, title: 'T'.repeat(120), actorName: 'A'.repeat(120) }),
  ]);
  const cut = actaDiurnaInscription(unbroken);
  assert.equal(cut.lines[2].length, ACTA_FACE_LINE_MAX);
  assert.ok(cut.lines[2].includes('…'));
  assert.doesNotMatch(cut.lines[2], /T{30}|A{20}/);

  // Silent chronicle, undated chronicle, missing arrays and odd cycle numbers.
  const silentFace = actaDiurnaInscription(withChronicle(peace, []));
  assert.equal(silentFace.lines[0], `CYCLE ${base.cycle} — NO ACT IS POSTED`);
  assert.equal(silentFace.lines[1], 'PAX');
  assert.equal(silentFace.lines[2], ACTA_DIURNA_NO_DISPATCH_LINE);

  const undated = withChronicle(base, [
    chronicleEntry({ id: 'u', cycle: null, headline: 'An undated act' }),
  ]);
  assert.equal(actaDiurnaInscription(undated).lines[0], 'CYCLE — “An undated act”');

  const missing = {
    ...base,
    polityChronicle: undefined,
    livingWorld: undefined,
  } as unknown as CampaignState;
  const missingFace = actaDiurnaInscription(missing);
  assert.equal(missingFace.lines[0], `CYCLE ${base.cycle} — NO ACT IS POSTED`);
  assert.equal(missingFace.lines[2], ACTA_DIURNA_NO_DISPATCH_LINE);
  for (const line of missingFace.lines) assert.doesNotMatch(line, /undefined|null|NaN/);

  const corrupt = {
    ...base,
    polityChronicle: 'nope',
    livingWorld: { dispatches: 'nope' },
  } as unknown as CampaignState;
  for (const line of actaDiurnaInscription(corrupt).lines) {
    assert.ok(line.length <= ACTA_FACE_LINE_MAX);
    assert.doesNotMatch(line, /undefined|null|NaN/);
  }

  const hugeCycle = withChronicle({ ...base, cycle: 123456789 }, [
    chronicleEntry({ id: 'h', cycle: 123456789, headline: 'A long-numbered act of the Senate' }),
  ]);
  for (const line of actaDiurnaInscription(hugeCycle).lines) {
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `line fits: ${line}`);
  }
  const absurd = withChronicle({ ...base, cycle: 1e300 }, []);
  for (const line of actaDiurnaInscription(absurd).lines) {
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `line fits: ${line}`);
  }
}],
  ['the face key changes iff a line changes, and reading the face never writes state', () => {
  const headline = 'The harbour tithe is called';
  const state = withDispatches(
    withChronicle(base, [chronicleEntry({ id: 'k', cycle: 37, headline })]),
    [
      dispatch({
        id: 'd',
        cycle: 37,
        seq: 5,
        title: 'The harbour tithe',
        actorName: 'Nyx of the Harbour',
        body: 'E2E_HIDDEN_BODY',
      }),
    ],
  );
  const face = actaDiurnaInscription(state);
  assert.equal(face.lines[0], 'CYCLE 37 — “The harbour tithe is called”');
  assert.equal(face.lines[1], 'HOSTILE WAR · 3 POWERS');
  assert.equal(face.lines[2], 'UNANSWERED — “The harbour tithe” — Nyx of the Harbour');
  assert.equal(face.key, face.lines.join('\n'));
  assert.deepEqual(actaDiurnaInscription(state), face);
  assert.deepEqual(actaDiurnaInscription({ ...state }), face, 'a copy with the same data has the same key');
  const before = JSON.stringify(state);
  actaDiurnaInscription(state);
  assert.equal(JSON.stringify(state), before, 'reading the inscription never writes state');

  const pendingOther = [
    dispatch({
      id: 'd',
      cycle: 37,
      seq: 5,
      title: 'The harbour tithe',
      actorName: 'Nyx of the Harbour',
      body: 'ANOTHER_HIDDEN_BODY',
      consequenceNote: 'HIDDEN_OUTCOME',
      responses: [{ id: 'resp_secret', label: 'HIDDEN_RESPONSE' }],
    }),
  ];
  // Hidden copy the face never prints does not re-etch the bronze.
  assert.equal(
    actaDiurnaInscription(
      withDispatches(
        withChronicle(base, [chronicleEntry({ id: 'k', cycle: 37, headline, body: 'another body' })]),
        pendingOther,
      ),
    ).key,
    face.key,
    'hidden body/outcome never moves the key',
  );
  // A newer RESOLVED dispatch is not posted at all.
  assert.equal(
    actaDiurnaInscription(
      withDispatches(state, [
        ...pendingOther,
        dispatch({ id: 'r', cycle: 40, seq: 9, title: 'RESOLVED_TITLE', status: 'resolved' }),
      ]),
    ).key,
    face.key,
    'a newer resolved dispatch does not move the key',
  );

  // Each of the three lines moves the key when it moves.
  assert.notEqual(
    actaDiurnaInscription(withChronicle(state, [chronicleEntry({ id: 'k', cycle: 38, headline })])).key,
    face.key,
  );
  assert.notEqual(
    actaDiurnaInscription(
      withChronicle(state, [chronicleEntry({ id: 'k', cycle: 37, headline: 'Another act entirely' })]),
    ).key,
    face.key,
  );
  const atPeace: CampaignState = {
    ...state,
    nations: state.nations.map((nation) => ({ ...nation, stance: 'neutral' as const })),
  };
  const peaceFace = actaDiurnaInscription(atPeace);
  assert.equal(peaceFace.lines[1], 'PAX');
  assert.notEqual(peaceFace.key, face.key);
  assert.notEqual(
    actaDiurnaInscription(
      withDispatches(state, [
        dispatch({
          id: 'd',
          cycle: 37,
          seq: 5,
          title: 'Another demand entirely',
          actorName: 'Nyx of the Harbour',
        }),
      ]),
    ).key,
    face.key,
  );
  assert.notEqual(
    actaDiurnaInscription(
      withDispatches(state, [
        dispatch({ id: 'd', cycle: 37, seq: 5, title: 'The harbour tithe', actorName: 'Another actor' }),
      ]),
    ).key,
    face.key,
  );
  assert.equal(
    actaDiurnaInscription(withDispatches(state, [])).lines[2],
    ACTA_DIURNA_NO_DISPATCH_LINE,
  );
  assert.notEqual(actaDiurnaInscription(withDispatches(state, [])).key, face.key);

  // key is exactly the joined lines, so equal keys <=> equal lines.
  for (const other of [atPeace, state, withDispatches(state, []), withChronicle(state, [])]) {
    const next = actaDiurnaInscription(other);
    assert.equal(next.key, next.lines.join('\n'));
    assert.equal(next.key === face.key, next.lines.join('\n') === face.lines.join('\n'));
  }
}],
  ['paste the numbers: the board’s stat line and name are the dossier’s', () => {
  assert.equal(ACTA_DIURNA_NAME, 'Acta Diurna');
  assert.equal(ACTA_DIURNA_ENTITY_ID, 'entity_acta_diurna');
  assert.equal(ACTA_DIURNA_CATEGORY, 'Forum Gazette');
  const board = actaDiurnaBoard(base);
  assert.equal(ACTA_DIURNA_HEADLINE_MAX, 140);
  assert.equal(board.statsLine, `Forum bulletin · Hostile War: ${cityWarFooting(base).count}`);
}],
  ['the Acta Diurna slab stays inside the walk mask with >= 0.6 m margin', () => {
  assert.deepEqual(ACTA_DIURNA_SITE, { x: 2.9, z: 8.95, width: 2.2, depth: 0.5 });
  for (const [actual, expected] of [
    [ACTA_DIURNA_FOOTPRINT.minX, 1.8],
    [ACTA_DIURNA_FOOTPRINT.maxX, 4.0],
    [ACTA_DIURNA_FOOTPRINT.minZ, 8.7],
    [ACTA_DIURNA_FOOTPRINT.maxZ, 9.2],
  ] as const) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `footprint edge ${actual} ≈ ${expected}`);
  }

  // Sample the whole slab against the main-island walk mask (centre (0, 1), radius 15.2).
  let minMaskMargin = Infinity;
  for (let x = ACTA_DIURNA_FOOTPRINT.minX; x <= ACTA_DIURNA_FOOTPRINT.maxX + 1e-9; x += 0.2) {
    for (let z = ACTA_DIURNA_FOOTPRINT.minZ; z <= ACTA_DIURNA_FOOTPRINT.maxZ + 1e-9; z += 0.2) {
      assert.equal(isWalkableWorldPoint(x, z), true, `slab (${x.toFixed(1)}, ${z.toFixed(1)}) is on land`);
      minMaskMargin = Math.min(minMaskMargin, 15.2 - Math.hypot(x, z - 1));
    }
  }
  assert.ok(
    minMaskMargin >= 0.6,
    `slab keeps a ${minMaskMargin.toFixed(2)} m margin inside the walk mask (need >= 0.6 m)`,
  );

  // Not on the palace acropolis; pedestrians have a walkable apron on both
  // sides of the slab (its reading face was turned north into the Forum by
  // W2-LORE-91-01, the footprint is unchanged).
  assert.equal(isOnPalaceAcropolis(ACTA_DIURNA_SITE.x, ACTA_DIURNA_SITE.z), false);
  for (const [x, z] of [
    [ACTA_DIURNA_SITE.x, ACTA_DIURNA_FOOTPRINT.maxZ + 0.7],
    [ACTA_DIURNA_SITE.x - 0.9, ACTA_DIURNA_FOOTPRINT.maxZ + 0.7],
    [ACTA_DIURNA_SITE.x + 0.9, ACTA_DIURNA_FOOTPRINT.maxZ + 0.7],
  ] as const) {
    assert.equal(isWalkableWorldPoint(x, z), true, `apron point (${x.toFixed(2)}, ${z.toFixed(2)}) is on land`);
  }
}],
  ['the Acta Diurna slab clears the civic posts, Chancery and Aetherium', () => {
  const site: Box = { name: 'Acta Diurna slab', ...ACTA_DIURNA_FOOTPRINT };

  let nearestPost = Infinity;
  for (const post of CIVIC_POST_BASES) {
    const gap = pointBoxDistance(post.x, post.z, site) - post.r;
    assert.ok(gap >= 0.6, `${post.name} is ${gap.toFixed(2)} m clear (need >= 0.6 m)`);
    nearestPost = Math.min(nearestPost, gap);
  }
  assert.ok(nearestPost >= 0.6 && nearestPost < 2, `nearest civic post gap ${nearestPost.toFixed(2)} m`);

  const gaps: Record<string, number> = {};
  for (const box of KEEP_CLEAR) {
    assert.equal(overlaps(site, box), false, `Acta Diurna slab overlaps ${box.name}`);
    gaps[box.name] = axisGap(site, box);
  }
  assert.ok(gaps['Chancery of the Veil'] >= 1, 'clears the Chancery by >= 1 m');
  assert.ok(gaps['Sanctuarium Aetheris'] >= 0.6, 'clears the Aetherium by >= 0.6 m');
  assert.ok(gaps['The Marble court'] >= 0.6, 'clears the Marble court by >= 0.6 m');
  assert.ok(gaps['Amphitheatrum bowl'] >= 0.6, 'clears the arena bowl by >= 0.6 m');
  assert.ok(gaps["Broker's Scale"] >= 0.6, 'clears the Broker’s Scale by >= 0.6 m');
  assert.ok(gaps['The Nocturne'] >= 0.6, 'clears the Nocturne by >= 0.6 m');
}],
  ['the world view mounts exactly one new Acta Diurna pickable and the veteran reads it', async () => {
  const world = await readFile(
    new URL('../components/ImperiumWorld3DView.tsx', import.meta.url),
    'utf8',
  );
  const e2e = await readFile(new URL('../../tests/e2e/city-story-truth.mjs', import.meta.url), 'utf8');

  // One new pickable: 44 -> 45, and the new entity is attached to the raycast list.
  assert.ok(e2e.includes('const EXPECTED_PICKABLES = 45;'), 'city-story-truth pins 45 pickables');
  assert.ok(world.includes("attachPickableTo(staticPickables, actaDiurnaGroup, 'entity_acta_diurna')"));
  assert.equal(world.includes("entity_acta_diurna"), true);
  assert.ok(world.includes("data-testid=\"world3d-acta-diurna\""), 'the dossier block has its own testid');

  // The board is a WorldEntity with the pure module's name, category and site.
  assert.ok(world.includes('id: ACTA_DIURNA_ENTITY_ID'));
  assert.ok(world.includes('category: ACTA_DIURNA_CATEGORY'));
  assert.ok(world.includes('position: [ACTA_DIURNA_SITE.x, 0, ACTA_DIURNA_SITE.z]'));
  assert.ok(world.includes("from '../game/actaDiurna'"), 'the view imports the pure view model');
  assert.ok(world.includes('actaDiurnaBoard(campaign)'));
  assert.ok(world.includes('actaDiurnaVeteranBlurb(campaign)'), 'the veteran speaks the crier line');

  // The label sprite path is reused; ACTA DIURNA is a venue plate (not one of the
  // six pinned overview district plates, which the label gate asserts).
  assert.ok(world.includes("addStaticLabel(actaDiurnaGroup, 'ACTA DIURNA'"));
  const districtFn = world.slice(
    world.indexOf('function isDistrictLabel'),
    world.indexOf('function isVenueLabel'),
  );
  assert.equal(/ACTA/i.test(districtFn), false, 'ACTA DIURNA must not become a seventh district plate');
  const venueFn = world.slice(
    world.indexOf('function isVenueLabel'),
    world.indexOf('function isVenueLabel') + 400,
  );
  assert.equal(/ACTA DIURNA/.test(venueFn), true, 'ACTA DIURNA is readable at venue range');

  // The veteran citizen now carries the crier line from live state.
  const veteranStart = world.indexOf("id: 'entity_veteran_citizen'");
  const veteranBlock = world.slice(veteranStart, veteranStart + 1400);
  assert.ok(veteranBlock.includes('actaDiurnaVeteranBlurb(campaign)'));

  // W2-LORE-91-01 wiring: the face is a live CanvasTexture cut from the pure
  // actaDiurnaInscription, turned to face the Forum, and the dossier no longer
  // stamps every chronicle act as "Posted this cycle" (F-04).
  assert.ok(world.includes('actaDiurnaInscription(campaignRef.current)'), 'the face starts from the pure inscription');
  assert.ok(world.includes('new THREE.CanvasTexture(actaFaceCanvas)'), 'the bronze face is a CanvasTexture');
  assert.ok(world.includes('actaDiurnaGroup.rotation.y = Math.PI'), 'the reading face looks north into the Forum');
  assert.ok(world.includes('data-acta-face-lines'), 'the face exposes its last cut lines');
  assert.equal(world.includes('Acta Diurna · Posted this cycle'), false, 'F-04: no “this cycle” stamp over an older act');
  assert.ok(world.includes("`Acta Diurna · Cycle ${acta.chronicle.cycle}`"), 'F-04: the header prints the act’s cycle');
  assert.equal(world.includes('The board writes nothing.'), false, 'F-04: the dossier footer stays in-world');
}],
  ['Wave 99/102 — the Acta face carries the arena verdict, prints the victim whole once and stays ≤ 56 chars', () => {
  const input = { fighter: 'Cassia Vex', victim: 'Brutus of the Sand', propLabel: 'Rubber Chicken', others: 1 };
  // Wave 102 (W2-PROP-101A): a seven-letter budget is no longer spent on the
  // first word. Spare and humiliate keep the whole name and drop the tail;
  // slay never had a tail.
  const expected = {
    slay: 'The arena claims Brutus of the Sand',
    spare: 'The sands spare Brutus of the Sand',
    humiliate: 'The sands mock Brutus of the Sand',
  } as const;
  for (const verdict of ['slay', 'spare', 'humiliate'] as const) {
    assert.equal(verdictActaFace(verdict, input), expected[verdict]);
    const entry: PolityChronicleEntry = {
      id: `arena_verdict_7_3_${verdict}`,
      cycle: 7,
      tick: 3,
      speakers: ['The Amphitheatrum'],
      kind: 'arena',
      headline: verdictActa(verdict, input)!,
      body: '',
      clauseRef: '§7.4',
    };
    const withVerdict: CampaignState = { ...base, cycle: 7, polityChronicle: [entry, ...base.polityChronicle] };
    const line = actaDiurnaInscription(withVerdict).lines[0]!;
    assert.equal(line, `CYCLE 7 — “${expected[verdict]}”`);
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `${verdict} face ${line.length} ≤ ${ACTA_FACE_LINE_MAX}`);
    assert.ok(line.endsWith('”'));
    assert.ok(!line.includes('…'));
    assert.ok(line.includes('Brutus of the Sand'), 'the whole victim name is on the face');
    assert.ok(!line.includes('Rubber Chicken'), 'the prop is not named');
    assert.ok(!line.includes('(+1 more)'), 'the others count is not named');
    assert.equal((line.match(/Brutus/g) ?? []).length, 1, 'the victim is named once');
    assert.equal(verdictFromActId(entry.id), verdict);
    const oldBlurb = actaDiurnaVeteranBlurb(base);
    const newBlurb = actaDiurnaVeteranBlurb(withVerdict);
    const belief = verdictBeliefLine(verdict)!;
    assert.ok(newBlurb.includes(belief), 'the veteran repeats the verdict belief line');
    assert.ok(!oldBlurb.includes(belief), 'no belief line without a verdict');
    for (const other of ['slay', 'spare', 'humiliate'] as const) {
      if (other !== verdict) assert.ok(!newBlurb.includes(verdictBeliefLine(other)!), 'only the verdict that landed is quoted');
    }
  }
  assert.deepEqual(
    (['slay', 'spare', 'humiliate'] as const).map((v) => [...verdictActa(v, input)!].length),
    [67, 70, 94],
    'verdictActa keeps its full-text length'
  );
}],
  ['Wave 102 — the Acta face never prints a fragment of a victim name: whole once or none at all', () => {
  const longVictim = 'Quintus Fabius Maximus Verrucosus Cunctator the Elder of Rome'.slice(0, 60);
  assert.equal(longVictim.length, 60);
  const victims = [
    'Decimus Varro',
    'Wild Caspian Lion',
    'Murmillo Arena Champion',
    'Brutus of the Sand',
    longVictim,
  ];
  const faces = new Map<string, string>();
  for (const victim of victims) {
    const input = { fighter: 'Cassia Vex', victim, propLabel: 'Rubber Chicken', others: 1 };
    for (const verdict of ['slay', 'spare', 'humiliate'] as const) {
      const face = verdictActaFace(verdict, input);
      assert.ok(face, `${verdict} ${victim}: a face act exists`);
      assert.ok([...face].length <= ACTA_VERDICT_ACT_MAX, `${verdict}: face is ${[...face].length} ≤ ${ACTA_VERDICT_ACT_MAX}`);
      assert.ok(!face.includes('…'), `${verdict}: no ellipsis`);
      const whole = face.includes(victim);
      for (const word of victim.split(/\s+/).filter((part) => part.length >= 2)) {
        const printedAsWholeWord = face.toLowerCase().split(/[^\p{L}\p{N}]+/u).includes(word.toLowerCase());
        if (whole) break;
        assert.ok(!face.includes(word), `${verdict} "${face}" borrows the name word "${word}" without printing the whole victim`);
        assert.ok(!printedAsWholeWord, `${verdict} "${face}" repeats the name word "${word}" without printing the whole victim`);
      }
      if (whole) assert.equal((face.match(new RegExp(victim.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length, 1, `${verdict}: whole victim once`);
      if (!whole) {
        const first = victim.split(' ')[0]!;
        assert.ok(!face.includes(first), `${verdict} "${face}" never prints a lone first name "${first}"`);
      }
      faces.set(`${verdict}:${victim}`, face);
      const entry: PolityChronicleEntry = {
        id: `arena_verdict_7_4_${verdict}`,
        cycle: 7,
        tick: 4,
        speakers: ['The Amphitheatrum'],
        kind: 'arena',
        headline: verdictActa(verdict, input)!,
        body: '',
        clauseRef: '§7.4',
      };
      const withVerdict: CampaignState = { ...base, cycle: 7, polityChronicle: [entry, ...base.polityChronicle] };
      const line = actaDiurnaInscription(withVerdict).lines[0]!;
      assert.equal(line, `CYCLE 7 — “${face}”`);
      assert.ok(line.length <= ACTA_FACE_LINE_MAX, `${verdict} face with "${victim}" is ${line.length}`);
      assert.ok(line.endsWith('”'));
    }
  }
  // A short two-word name keeps the tail where it fits; the whole name stays.
  assert.equal(
    verdictActaFace('spare', { victim: 'Brutus' }),
    'The sands spare Brutus — the thumbs turn up',
    'a short whole name still earns the spare tail',
  );
  // A 60-char victim loses the whole name (never a lone first name); each
  // verdict still gets its own complete sentence.
  const longFaces = (['slay', 'spare', 'humiliate'] as const).map((v) => faces.get(`${v}:${longVictim}`)!);
  assert.equal(new Set(longFaces).size, 3, 'the three verdicts keep distinct generic acts');
  for (const face of longFaces) {
    assert.ok(!face.includes('Quintus'), 'the long victim is neither printed nor reduced to a first name');
    assert.ok(!face.includes('…'), 'no ellipsis stands in for the name');
    assert.match(face, /\p{L}{3,}/u, 'a generic act is still words');
  }
  // The long chronicle headline (the board act) keeps the whole name.
  assert.ok(verdictActa('spare', { victim: longVictim })!.includes(longVictim), 'verdictActa keeps the whole-name headline');
  // A newer non-verdict arena entry drops the belief line again.
  const later: CampaignState = {
    ...base,
    cycle: 8,
    polityChronicle: [
      {
        id: 'arena_crowd_8_2',
        cycle: 8,
        tick: 2,
        speakers: ['The crowd'],
        kind: 'arena',
        headline: 'The crowd bays for a name it already knows.',
        body: '',
        clauseRef: '§7.4',
      },
      ...base.polityChronicle,
    ],
  };
  for (const v of ['slay', 'spare', 'humiliate'] as const) {
    assert.ok(!actaDiurnaVeteranBlurb(later).includes(verdictBeliefLine(v)!));
  }
}],
  ['a landed Jungen strike posts a whispered fifth Acta line naming the target', () => {
    const clean = actaDiurnaBoard(base);
    assert.equal(clean.jungenWhisper, null);
    assert.equal(clean.lines.length, 4);
    const before = JSON.stringify(base);
    const struck = withShadowOps(base, [landedStrike()]);
    const board = actaDiurnaBoard(struck);
    const whisper = 'A whisper in the Civic Quarter: Marcus the baker is said to have turned on their friends.';
    assert.equal(board.jungenWhisper, whisper);
    assert.ok(board.jungenWhisper!.includes('Marcus the baker'), 'the whisper names the target');
    assert.equal(board.lines.length, 5);
    assert.equal(board.lines[4], whisper);
    assert.equal(board.lines[0], clean.lines[0]);
    assert.equal(board.lines[1], clean.lines[1]);
    assert.equal(board.lines[3], clean.lines[3]);
    assert.ok(board.chronicleLine.includes('Marcus the baker'), board.chronicleLine);
    assert.deepEqual(board.chronicle, { cycle: 12, headline: whisper, clipped: false });
    assert.ok(board.chronicleLine.includes('cycle 12'));
    assert.ok(actaDiurnaCrierLine(struck).includes(whisper), 'the crier reads the whisper');
    assert.equal(actaDiurnaInscription(struck).lines.length, 3, 'the bronze face stays three lines');
    assert.deepEqual(actaDiurnaBoard(struck), board, 'the board is deterministic');
    assert.equal(JSON.stringify(base), before, 'the base campaign was not mutated');
    // A torture whisper has its own voice.
    const tortured = withShadowOps(base, [
      landedStrike({
        id: 'op_torture',
        targetId: 'pet_p',
        targetName: 'Brutus',
        detail: 'Torture: landed against Brutus (pet).',
      }),
    ]);
    assert.equal(
      actaDiurnaBoard(tortured).jungenWhisper,
      'A whisper in the Civic Quarter: Brutus is said to have fallen silent.'
    );
  }],
  ['a failed Jungen roll adds no Acta line: the board keeps exactly the four lines it had', () => {
    const clean = actaDiurnaBoard(base);
    const failed = withShadowOps(base, [
      landedStrike({ success: false, detail: 'Zersetzung: slipped against Marcus the baker (citizen).' }),
    ]);
    const board = actaDiurnaBoard(failed);
    assert.equal(board.jungenWhisper, null);
    assert.equal(board.lines.length, 4);
    assert.deepEqual(board.lines, clean.lines);
    assert.deepEqual(board.chronicle, newestActaChronicle(base));
    assert.deepEqual(newestActaChronicle(failed), newestActaChronicle(base));
    assert.equal(actaDiurnaCrierLine(failed), actaDiurnaCrierLine(base));
    // Even a failed roll stamped with a newer cycle adds nothing.
    assert.deepEqual(actaDiurnaBoard(withShadowOps(base, [landedStrike({ success: false, cycle: 40 })])), clean);
  }],
  ['with no Junge record the board is exactly today’s four lines', () => {
    const civilian = {
      ...base,
      dynasty: { ...base.dynasty, heirs: [{ id: 'heir_civ', name: 'Civilian Son' } as unknown as DynastyHeir] },
    };
    for (const state of [base, civilian]) {
      const board = actaDiurnaBoard(state);
      assert.equal(board.jungenWhisper, null);
      assert.equal(board.lines.length, 4);
      assert.deepEqual(board.lines, [board.moodLine, board.warLine, board.chronicleLine, board.dispatchLine]);
      assert.equal(board.lines.some((line) => /whisper/i.test(line)), false);
    }
    assert.deepEqual(actaDiurnaBoard(civilian), actaDiurnaBoard(base));
  }],
  ['the Junge’s own chronicle act stands when it names the target; a newer act still leads', () => {
    const struck = withShadowOps(base, [landedStrike()]);
    const whisper = 'A whisper in the Civic Quarter: Marcus the baker is said to have turned on their friends.';
    const targetNamed = withChronicle(struck, [
      chronicleEntry({
        id: 'jungen_strike_12',
        cycle: 12,
        headline: 'The shadow moved in the Civic Quarter: Marcus the baker turned on his friends',
        body: '',
      }),
      ...base.polityChronicle,
    ]);
    const board = actaDiurnaBoard(targetNamed);
    assert.equal(
      board.chronicle?.headline,
      'The shadow moved in the Civic Quarter: Marcus the baker turned on his friends',
      'the richer city chronicle entry is kept'
    );
    assert.equal(board.chronicle?.cycle, 12);
    assert.equal(board.jungenWhisper, whisper);
    assert.equal(board.lines.length, 5);
    assert.equal(board.lines[4], board.jungenWhisper);
    // A strictly newer chronicle act beats the whisper as the newest headline; the whisper still posts.
    const newer = withChronicle(struck, [
      chronicleEntry({ id: 'newer_act', cycle: 13, headline: 'The Senate sits late again' }),
      ...base.polityChronicle,
    ]);
    const newerBoard = actaDiurnaBoard(newer);
    assert.equal(newerBoard.chronicle?.headline, 'The Senate sits late again');
    assert.equal(newerBoard.chronicle?.cycle, 13);
    assert.equal(newerBoard.jungenWhisper, whisper);
    assert.equal(newerBoard.lines.length, 5);
    // Same cycle and the chronicle does not name the target: the whisper becomes the newest act.
    assert.equal(newestActaChronicle(withShadowOps(base, [landedStrike({ cycle: 1 })]))?.headline, whisper);
    // An undated whisper never displaces a dated chronicle act.
    const undated = withChronicle(
      withShadowOps(base, [landedStrike({ id: 'op_undated', cycle: null as unknown as number })]),
      [chronicleEntry({ id: 'dated', cycle: 3, headline: 'A dated act' })]
    );
    assert.equal(actaDiurnaBoard(undated).chronicle?.headline, 'A dated act');
  }],
  ['Wave 118 — Acta face carries the Jungen charge inside 56 chars and drops the 32-char prefix', () => {
    const struck = withShadowOps(base, [landedStrike()]);
    const line = actaDiurnaInscription(struck).lines[0]!;
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `face line ${line.length} <= ${ACTA_FACE_LINE_MAX}: ${line}`);
    assert.equal(line, 'CYCLE 12 — “Marcus the baker turned on their friends”');
    assert.ok(!line.includes('A whisper in the Civic Quarter:'), 'the 32-char prefix is dropped on the bronze face');
    assert.ok(!line.includes('…'), 'the charge survives without clipping');
    // Torture whisper keeps victim + charge.
    const tortured = withShadowOps(base, [
      landedStrike({ id: 'op_torture', targetName: 'Brutus', detail: 'Torture: landed against Brutus (pet).' }),
    ]);
    assert.equal(actaDiurnaInscription(tortured).lines[0], 'CYCLE 12 — “Brutus fell silent”');
    // Long target name falls back cleanly without clipping or leaking a fragment.
    const longName = 'Quintus Fabius Maximus Verrucosus Cunctator';
    const longFace = jungenActaFaceFor(longName, 'zersetzung', 43);
    assert.ok(longFace && longFace.length <= 43 && !longFace.includes('…'));
    assert.ok(!longFace!.includes('Quintus'), 'no lone first name fragment');
    // A newer Jungen whisper beats an older arena verdict on the bronze face.
    const olderVerdict: PolityChronicleEntry = {
      id: 'arena_verdict_7_3_slay',
      cycle: 7,
      tick: 3,
      speakers: ['The Amphitheatrum'],
      kind: 'arena',
      headline: verdictActa('slay', { victim: 'Brutus of the Sand' })!,
      body: '',
      clauseRef: '§7.4',
    };
    const displaced = withChronicle(struck, [olderVerdict, ...base.polityChronicle]);
    assert.equal(
      actaDiurnaInscription(displaced).lines[0],
      'CYCLE 12 — “Marcus the baker turned on their friends”',
      'newer whisper replaces older arena verdict on the bronze face'
    );
  }],
  ['Wave 118 — kind:mission board ops earn the whisper and landed Mädchen deeds leave an Acta line', () => {
    const missionOps = withShadowOps(base, [
      {
        id: 'jungen_mission_agent_baker_destroy_character',
        kind: 'mission',
        targetId: 'agent_baker',
        targetName: 'Marcus the baker',
        cycle: 14,
        success: true,
        detail: 'Destroy character: Citizen — broken; belief erosion 36, resolve 30 → 0.',
      },
    ]);
    const missionBoard = actaDiurnaBoard(missionOps);
    assert.equal(
      missionBoard.jungenWhisper,
      'A whisper in the Civic Quarter: Marcus the baker is said to have turned on their friends.'
    );
    assert.equal(missionBoard.lines.length, 5);
    // Failed mission op leaves no whisper.
    const failedMission = withShadowOps(base, [
      {
        id: 'jungen_mission_agent_baker_extort',
        kind: 'mission',
        targetId: 'agent_baker',
        targetName: 'Marcus the baker',
        cycle: 14,
        success: false,
        detail: 'Extort: Citizen — slipped; belief erosion 0, resolve 30 → 30.',
      },
    ]);
    assert.equal(actaDiurnaBoard(failedMission).jungenWhisper, null);
    // Landed Mädchen deed leaves an authored line on the Acta without disturbing no-deed campaigns.
    assert.equal(madchenActaLine(base), null);
    assert.equal(actaDiurnaBoard(base).madchenLine, null);
    const withMadchen: CampaignState = {
      ...base,
      dynasty: {
        ...base.dynasty,
        heirs: [
          {
            id: 'heir_m',
            name: 'Flavia Vex',
            madchen: { enrolled: true, trainingCycles: 2, graduated: false, bloodlust: 32 },
          } as unknown as DynastyHeir,
        ],
      },
      deeds: [
        {
          id: 'deed_11_arena_humiliation_0',
          kind: 'arena_humiliation',
          label: 'Arena Humiliation',
          epithet: 'Mocking Sovereign',
          ethical: -4,
          cycle: 11,
          note: 'Flavia Vex humiliated Cassius — a citizen of the forum.',
        },
      ],
    };
    assert.equal(newestMadchenDeed(withMadchen)?.heirName, 'Flavia Vex');
    const mBoard = actaDiurnaBoard(withMadchen);
    assert.equal(mBoard.madchenLine, 'The city does not look away: Flavia Vex humiliated Cassius — a citizen of the forum.');
    assert.equal(mBoard.lines.length, 5);
    assert.equal(mBoard.lines[4], mBoard.madchenLine);
    assert.ok(actaDiurnaCrierLine(withMadchen).includes('Flavia Vex humiliated Cassius'));
  }],
];

type ShadowOp = {
  id: string;
  kind: string;
  targetId: string;
  targetName: string;
  cycle: number;
  success: boolean;
  detail?: string;
};

/** A campaign whose one heir carries a Junge record with the given operations. */
const withShadowOps = (campaign: CampaignState, operations: ShadowOp[]): CampaignState => ({
  ...campaign,
  dynasty: {
    ...campaign.dynasty,
    heirs: [
      {
        id: 'heir_shadow',
        name: 'Octavius Vex',
        jungen: { enrolled: true, trainingCycles: 4, graduated: true, darkness: 40, operations },
      } as unknown as DynastyHeir,
    ],
  },
});

/** A landed shadow strike operation, shaped as jungeStrike records it. */
const landedStrike = (over: Partial<ShadowOp> = {}): ShadowOp => ({
  id: 'jungen_strike_12_heir_shadow_agent_baker_zersetzung_0',
  kind: 'strike',
  targetId: 'agent_baker',
  targetName: 'Marcus the baker',
  cycle: 12,
  success: true,
  detail: 'Zersetzung: landed against Marcus the baker (citizen).',
  ...over,
});










// ---------------------------------------------------------------------------
// The three-line bronze face (W2-LORE-91-01): the pure inscription.
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Geometry — the slab is proved against the walk mask and its neighbours.
// ---------------------------------------------------------------------------

type Box = { name: string; minX: number; maxX: number; minZ: number; maxZ: number };

const overlaps = (a: Box, b: Box): boolean =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Axis gap between two boxes (negative means they overlap on that axis). */
const axisGap = (a: Box, b: Box): number =>
  Math.max(b.minX - a.maxX, a.minX - b.maxX, b.minZ - a.maxZ, a.minZ - b.maxZ);

/** Distance from a point to an axis-aligned box (0 when inside). */
const pointBoxDistance = (x: number, z: number, box: Box): number => {
  const dx = Math.max(box.minX - x, 0, x - box.maxX);
  const dz = Math.max(box.minZ - z, 0, z - box.maxZ);
  return Math.hypot(dx, dz);
};

/** The three civic posts' daises: 0.56 m base radius at these world XZ. */
const CIVIC_POST_BASES = [
  { name: 'Civic Post I', x: -1.9, z: 7.1, r: 0.56 },
  { name: 'Civic Post II', x: 0, z: 7.9, r: 0.56 },
  { name: 'Civic Post III', x: 1.9, z: 7.1, r: 0.56 },
];

/**
 * The buildings that already occupy the Forum's south promenade (world XZ from
 * `ImperiumWorld3DView.tsx` / the sibling story modules):
 * - the Chancery of the Veil: CHANCERY_SITE (-6.0, -9.9) 3.4 × 2.4,
 * - the Aetherium: AETHER_SITE (-0.8, 13.1) 2.8 × 2.4,
 * - the Marble court: (4.0, 11.8) 5.2 × 3.4,
 * - the Amphitheatrum bowl: 5.3..15.1 × 1.3..11.1,
 * - the Broker's Scale and the Nocturne (fountain, domus and the rest are far).
 */
const KEEP_CLEAR: Box[] = [
  { name: 'Chancery of the Veil', minX: -7.7, maxX: -4.3, minZ: -11.1, maxZ: -8.7 },
  { name: 'Sanctuarium Aetheris', minX: -2.2, maxX: 0.6, minZ: 11.9, maxZ: 14.3 },
  { name: 'The Marble court', minX: 1.4, maxX: 6.6, minZ: 10.1, maxZ: 13.5 },
  { name: 'Amphitheatrum bowl', minX: 5.3, maxX: 15.1, minZ: 1.3, maxZ: 11.1 },
  { name: "Broker's Scale", minX: -4.1, maxX: -2.15, minZ: 8.65, maxZ: 9.35 },
  { name: 'The Nocturne', minX: -7.6, maxX: -3.8, minZ: 10.6, maxZ: 13.4 },

];



// ---------------------------------------------------------------------------
// Wiring pins: one new pickable, one new dossier block, the veteran reads it.
// ---------------------------------------------------------------------------


test('actaDiurna.test.ts — 25 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'actaDiurna.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
