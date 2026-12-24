// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createWorldRitesMachineState,
  isConfirmRite,
  riteActionControlId,
  riteFocusTargets,
  riteHeadingId,
  worldRitesMachineReducer as reduce,
  type WorldRitesMachineEvent,
  type WorldRitesMachineState,
} from './worldRitesMachine';

/** The panel's first-render keys: Executioner selected, captive p1, rival r1 at 78 influence. */
const initial = (): WorldRitesMachineState =>
  createWorldRitesMachineState({
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p1',
    whisperKey: 'r1:78',
  });

const run = (
  events: WorldRitesMachineEvent[],
  start: WorldRitesMachineState = initial()
): WorldRitesMachineState => events.reduce(reduce, start);

const sameKeys = (state: WorldRitesMachineState): WorldRitesMachineEvent => ({
  type: 'sync',
  selectionKey: state.selectionKey,
  sentenceKey: state.sentenceKey,
  whisperKey: state.whisperKey,
});

// ---------------------------------------------------------------------------
// idle → armed → confirm
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['idle → armed → confirm: the matching confirm resets to idle and requests focus', () => {
  const idle = initial();
  assert.equal(idle.armed, null);
  assert.equal(idle.focus, null);

  const armed = reduce(idle, { type: 'arm', rite: 'sentence', key: 'p1' });
  assert.deepEqual(armed.armed, { rite: 'sentence', key: 'p1' });
  assert.equal(armed.focus, null, 'arming never requests focus restore');

  // A confirm only lands on the exact armed rite + key: stale/mismatched
  // confirms are ignored and must never fire the engine.
  const wrongKey = reduce(armed, { type: 'confirm', rite: 'sentence', key: 'p2' });
  assert.equal(wrongKey, armed, 'a different subject does not confirm');
  const wrongRite = reduce(armed, { type: 'confirm', rite: 'whisper', key: 'r1:78' });
  assert.equal(wrongRite, armed, 'a different rite does not confirm');
  assert.equal(armed.armed?.key, 'p1', 'the confirm is still armed after a mismatched click');

  // Success reset: confirm → idle, with a focus request for the action control.
  const confirmed = reduce(armed, { type: 'confirm', rite: 'sentence', key: 'p1' });
  assert.equal(confirmed.armed, null);
  assert.deepEqual(confirmed.focus, { rite: 'sentence', nonce: 1 });

  // A second confirm after the success reset is a no-op (cannot double-fire).
  const twice = reduce(confirmed, { type: 'confirm', rite: 'sentence', key: 'p1' });
  assert.equal(twice, confirmed);

  // The post-success sync (sentenceKey became null) must not re-arm or bump focus.
  const afterSync = reduce(confirmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: null,
    whisperKey: 'r1:78',
  });
  assert.equal(afterSync.armed, null);
  assert.deepEqual(afterSync.focus, { rite: 'sentence', nonce: 1 });
  assert.equal(afterSync.sentenceKey, null);
}],
  ['only Sentence and Whisper arm — Gutter is one click and an empty key is ignored', () => {
  const idle = initial();
  assert.equal(isConfirmRite('sentence'), true);
  assert.equal(isConfirmRite('whisper'), true);
  assert.equal(isConfirmRite('gutter'), false);
  assert.equal(isConfirmRite('something-else'), false);

  const gutter = reduce(idle, { type: 'arm', rite: 'gutter', key: 'citizen-water-rota' });
  assert.equal(gutter, idle, 'Gutter can never arm a confirm');
  assert.equal(reduce(gutter, { type: 'confirm', rite: 'gutter', key: 'x' }), idle);

  assert.equal(reduce(idle, { type: 'arm', rite: 'sentence', key: '' }), idle);
  assert.equal(reduce(idle, { type: 'arm', rite: 'whisper', key: '' }), idle);

  // Whisper arms; re-arming the identical target is a no-op (same state ref).
  const whisper = reduce(idle, { type: 'arm', rite: 'whisper', key: 'r1:78' });
  assert.deepEqual(whisper.armed, { rite: 'whisper', key: 'r1:78' });
  assert.equal(reduce(whisper, { type: 'arm', rite: 'whisper', key: 'r1:78' }), whisper);

  // Arming another rite replaces the target without a focus request.
  const switched = reduce(whisper, { type: 'arm', rite: 'sentence', key: 'p1' });
  assert.deepEqual(switched.armed, { rite: 'sentence', key: 'p1' });
  assert.equal(switched.focus, null);
}],
  ['cancel disarms, requests focus for the armed rite, and is a no-op while idle', () => {
  const idle = initial();
  assert.equal(reduce(idle, { type: 'cancel' }), idle, 'cancel while idle changes nothing');

  const armed = reduce(idle, { type: 'arm', rite: 'sentence', key: 'p1' });
  const cancelled = reduce(armed, { type: 'cancel' });
  assert.equal(cancelled.armed, null);
  assert.deepEqual(cancelled.focus, { rite: 'sentence', nonce: 1 });
  assert.equal(reduce(cancelled, { type: 'cancel' }), cancelled, 'a second cancel does not bump focus');

  const whisperArmed = reduce(idle, { type: 'arm', rite: 'whisper', key: 'r1:78' });
  const whisperCancelled = reduce(whisperArmed, { type: 'cancel' });
  assert.deepEqual(whisperCancelled.focus, { rite: 'whisper', nonce: 1 });
}],
  ['Escape disarms only when armed; every request bumps the nonce so the same control refocuses', () => {
  const idle = initial();
  assert.equal(reduce(idle, { type: 'escape' }), idle, 'Escape while idle is inert');
  assert.equal(idle.focus, null);

  const first = run([
    { type: 'arm', rite: 'sentence', key: 'p1' },
    { type: 'escape' },
  ]);
  assert.equal(first.armed, null);
  assert.deepEqual(first.focus, { rite: 'sentence', nonce: 1 });

  // Arm → Escape again: the nonce moves, so the panel effect re-runs even
  // though the focus target (sentence action) is the same control.
  const second = run(
    [
      { type: 'arm', rite: 'sentence', key: 'p1' },
      { type: 'escape' },
    ],
    first
  );
  assert.equal(second.armed, null);
  assert.deepEqual(second.focus, { rite: 'sentence', nonce: 2 });

  // Escape after cancel already disarmed: inert.
  assert.equal(reduce(second, { type: 'escape' }), second);
}],
  ['a selection change auto-disarms an armed confirm and returns focus to the action control', () => {
  const armed = reduce(initial(), { type: 'arm', rite: 'sentence', key: 'p1' });
  const moved = reduce(armed, {
    type: 'sync',
    selectionKey: 'entity_rival_r1',
    // The whisper offer for the new selection; the old sentence key is unchanged
    // on purpose — the selection move alone must disarm.
    sentenceKey: 'p1',
    whisperKey: 'r1:78',
  });
  assert.equal(moved.armed, null, 'selection change disarms');
  assert.equal(moved.selectionKey, 'entity_rival_r1');
  assert.deepEqual(moved.focus, { rite: 'sentence', nonce: 1 });

  // No armed confirm → a selection change only tracks the key, no focus request.
  const idleMove = reduce(initial(), {
    type: 'sync',
    selectionKey: 'entity_brokers_scale',
    sentenceKey: 'p1',
    whisperKey: 'r1:78',
  });
  assert.equal(idleMove.armed, null);
  assert.equal(idleMove.focus, null);
  assert.equal(idleMove.selectionKey, 'entity_brokers_scale');
}],
  ['a changed subject / rival-influence key auto-disarms the armed rite and requests focus', () => {
  // Sentence: the captive changed.
  const sentenceArmed = reduce(initial(), { type: 'arm', rite: 'sentence', key: 'p1' });
  const subjectMoved = reduce(sentenceArmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p2',
    whisperKey: 'r1:78',
  });
  assert.equal(subjectMoved.armed, null);
  assert.deepEqual(subjectMoved.focus, { rite: 'sentence', nonce: 1 });
  assert.equal(subjectMoved.sentenceKey, 'p2');

  // Sentence: the captive is gone (offer sealed / spent / no subject).
  const gone = reduce(sentenceArmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: null,
    whisperKey: 'r1:78',
  });
  assert.equal(gone.armed, null);
  assert.deepEqual(gone.focus, { rite: 'sentence', nonce: 1 });

  // Whisper: the rival's influence moved under the armed confirm.
  const whisperArmed = reduce(initial(), { type: 'arm', rite: 'whisper', key: 'r1:78' });
  const influenceMoved = reduce(whisperArmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p1',
    whisperKey: 'r1:69',
  });
  assert.equal(influenceMoved.armed, null);
  assert.deepEqual(influenceMoved.focus, { rite: 'whisper', nonce: 1 });
  assert.equal(influenceMoved.whisperKey, 'r1:69');

  // The other rite's offer moving does NOT disarm this armed rite.
  const otherRiteMoved = reduce(sentenceArmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p1',
    whisperKey: 'r1:69',
  });
  assert.deepEqual(otherRiteMoved.armed, { rite: 'sentence', key: 'p1' });
  assert.equal(otherRiteMoved.focus, null, 'no focus request when the armed confirm survives');
  assert.equal(otherRiteMoved.whisperKey, 'r1:69', 'the new offer key is still tracked');

  const whisperOtherRiteMoved = reduce(whisperArmed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: null,
    whisperKey: 'r1:78',
  });
  assert.deepEqual(whisperOtherRiteMoved.armed, { rite: 'whisper', key: 'r1:78' });
  assert.equal(whisperOtherRiteMoved.focus, null);
}],
  ['a campaign move that leaves the armed key intact keeps the confirm; an unchanged sync is free', () => {
  const armed = reduce(initial(), { type: 'arm', rite: 'whisper', key: 'r1:78' });
  // Same keys (e.g. an unrelated campaign field changed): the reducer bails out
  // with the same state object so React performs no work.
  assert.equal(reduce(armed, sameKeys(armed)), armed);

  // Whisper armed; the Sentence key changes but the whisper key is intact.
  const sentenceMoved = reduce(armed, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p9',
    whisperKey: 'r1:78',
  });
  assert.deepEqual(sentenceMoved.armed, { rite: 'whisper', key: 'r1:78' });
  assert.equal(sentenceMoved.focus, null);
  assert.equal(sentenceMoved.sentenceKey, 'p9');

  // Idle + unchanged sync is also the same exact state object.
  const idle = initial();
  assert.equal(reduce(idle, sameKeys(idle)), idle);

  // Idle + changed key tracks it without requesting focus.
  const tracking = reduce(idle, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p2',
    whisperKey: 'r1:78',
  });
  assert.equal(tracking.armed, null);
  assert.equal(tracking.focus, null);
  assert.equal(tracking.sentenceKey, 'p2');
}],
  ['after an auto-disarm the old key coming back does not silently re-arm', () => {
  let state = reduce(initial(), { type: 'arm', rite: 'sentence', key: 'p1' });
  state = reduce(state, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p2',
    whisperKey: 'r1:78',
  });
  assert.equal(state.armed, null);

  // The pawn p1 returns (e.g. campaign reload): still idle, no confirm.
  state = reduce(state, {
    type: 'sync',
    selectionKey: 'entity_office_executioner',
    sentenceKey: 'p1',
    whisperKey: 'r1:78',
  });
  assert.equal(state.armed, null, 'returning to the old key does not re-arm');
  assert.equal(state.focus?.nonce, 1, 'no extra focus request');
  // The player must explicitly arm again.
  assert.deepEqual(reduce(state, { type: 'arm', rite: 'sentence', key: 'p1' }).armed, {
    rite: 'sentence',
    key: 'p1',
  });
}],
  ['focus helpers name the action control (and the heading fallback) with the panel uid convention', () => {
  assert.equal(riteActionControlId('u1', 'sentence'), 'u1-sentence-action');
  assert.equal(riteActionControlId('u1', 'whisper'), 'u1-whisper-action');
  assert.equal(riteActionControlId('u1', 'gutter'), 'u1-gutter-action');
  assert.equal(riteHeadingId('u1', 'sentence'), 'u1-sentence-title');
  assert.equal(riteHeadingId('u1', 'whisper'), 'u1-whisper-title');

  // Same-rite flow (cancel / Escape / confirm / same-rite campaign move):
  // the action control first, then its article as the post-success fallback.
  assert.deepEqual(riteFocusTargets('u1', 'sentence', 'sentence'), [
    { kind: 'action', id: 'u1-sentence-action' },
    { kind: 'article', id: 'u1-sentence-title' },
  ]);
  assert.deepEqual(riteFocusTargets('u1', 'whisper', null), [
    { kind: 'action', id: 'u1-whisper-action' },
    { kind: 'article', id: 'u1-whisper-title' },
  ]);

  // Selection moved to another rite while armed: the old rite's action is no
  // longer rendered, so the NEW selected rite's action control comes next.
  assert.deepEqual(riteFocusTargets('u1', 'sentence', 'whisper'), [
    { kind: 'action', id: 'u1-sentence-action' },
    { kind: 'action', id: 'u1-whisper-action' },
    { kind: 'article', id: 'u1-sentence-title' },
    { kind: 'article', id: 'u1-whisper-title' },
  ]);
  // A selection move onto the one-click Gutter still lands on its action.
  assert.deepEqual(riteFocusTargets('u1', 'sentence', 'gutter'), [
    { kind: 'action', id: 'u1-sentence-action' },
    { kind: 'action', id: 'u1-gutter-action' },
    { kind: 'article', id: 'u1-sentence-title' },
    { kind: 'article', id: 'u1-gutter-title' },
  ]);
}],
];


// ---------------------------------------------------------------------------
// cancel / Escape
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// selection change / campaign-key change
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Focus helper ids
// ---------------------------------------------------------------------------


test('worldRitesMachine.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldRitesMachine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
