// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { makeExample } from './tortureEngine';
import { consumeSentient } from './beastLabEngine';
import {
  canTendTheDead,
  disposeAllRemains,
  disposeRemains,
  pendingRemains,
  recordRemains,
} from './undertakerEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const base = (): CampaignState => createInitialCampaign(PROFILE);

const slave = (state: CampaignState) => ({
  id: 'slave_ut',
  name: 'Dren',
  gender: 'male' as const,
  origin: 'Market',
  capturedCycle: 0,
  stats: state.characterStats,
  working: false,
  health: 80,
  workRate: 20,
  rations: 'full' as const,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Libitinarius office exists', () => {
  const office = DOCTRINAL_OFFICES.find((o) => o.id === 'libitinarius');
  assert.ok(office, 'the Undertaker office is registered');
  assert.match(office!.summary, /burn or bury/i);
}],
  ['recordRemains enqueues a corpse; the queue is capped', () => {
  let state = recordRemains(base(), { name: 'Marcus', kind: 'citizen', cause: 'slain at the games' });
  assert.equal(pendingRemains(state).length, 1);
  assert.equal(pendingRemains(state)[0].name, 'Marcus');
  for (let i = 0; i < 60; i += 1) state = recordRemains(state, { name: `Body ${i}`, kind: 'other', cause: 'x' });
  assert.equal(pendingRemains(state).length, 40, 'the marble only holds 40 bodies');
}],
  ['burn or bury both purge the body; each leaves its small rite', () => {
  const start = base();
  const withBurn = recordRemains(start, { name: 'Livia', kind: 'spouse', cause: 'murdered in the domus' });
  const burned = disposeRemains(withBurn, pendingRemains(withBurn)[0].id, 'burn');
  assert.equal(burned.ok, true);
  assert.equal(pendingRemains(burned.state).length, 0);
  assert.ok(burned.state.stateControl >= start.stateControl, 'burn cleanses the marble');

  const withBury = recordRemains(start, { name: 'Livia', kind: 'spouse', cause: 'x' });
  const buried = disposeRemains(withBury, pendingRemains(withBury)[0].id, 'bury');
  assert.equal(buried.ok, true);
  assert.equal(pendingRemains(buried.state).length, 0);
  assert.ok(buried.state.faithLevel >= start.faithLevel, 'bury is interred with rites');

  assert.equal(disposeRemains(start, 'nope', 'burn').ok, false, 'unknown id refuses');
}],
  ['disposeAllRemains purges every body at once', () => {
  let state = base();
  state = recordRemains(state, { name: 'A', kind: 'slave', cause: 'x' });
  state = recordRemains(state, { name: 'B', kind: 'slave', cause: 'x' });
  const res = disposeAllRemains(state, 'bury');
  assert.equal(res.ok, true);
  assert.equal(res.count, 2);
  assert.equal(pendingRemains(res.state).length, 0);
  assert.equal(disposeAllRemains(base(), 'burn').ok, false, 'nothing to purge');
}],
  ['only the Libitinarius or the Imperator may tend the dead', () => {
  assert.equal(canTendTheDead(base()), false);
  assert.equal(canTendTheDead({ ...base(), currentOfficeId: 'libitinarius' }), true);
  assert.equal(canTendTheDead({ ...base(), currentOfficeId: 'imperator' }), true);
}],
  ['a kill leaves remains; a sale does not', () => {
  const initial = base();
  const withSlave: CampaignState = { ...initial, slaves: [slave(initial)] };

  const killed = consumeSentient(withSlave, 'slave_ut', 'slave', 'slain in the games');
  assert.equal(pendingRemains(killed).length, 1, 'a killed slave leaves remains');
  assert.equal(pendingRemains(killed)[0].name, 'Dren');

  const sold = consumeSentient(withSlave, 'slave_ut', 'slave');
  assert.equal(pendingRemains(sold).length, 0, 'a sold slave leaves no corpse');
}],
  ['an execution leaves remains for the Undertaker', () => {
  const prisoner = {
    id: 'pr_ut',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europa',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 40,
    broken: false,
  };
  const res = makeExample({ ...base(), currentOfficeId: 'executioner', prisoners: [prisoner] }, 'pr_ut');
  assert.equal(res.ok, true);
  assert.ok(pendingRemains(res.state).some((r) => r.name === 'Vex'), 'the executed leave a body');
}],
];







test('undertakerEngine.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'undertakerEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
