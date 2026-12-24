// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { courtLedgerFor } from './courtLedger';
import {
  ensureLivingWorld,
  nationRelationValue,
  worldPairKey,
  WORLD_PLAYER_ACTOR_ID,
} from './livingWorld/model';
import type {
  CampaignState,
  LivingWorldState,
  NationRelation,
  NationState,
  WorldDispatch,
} from './types';

const NATIONS = [
  { id: 'n1', name: 'Nation One' },
  { id: 'n2', name: 'Nation Two' },
] as unknown as NationState[];

const PAIR_N1 = worldPairKey('n1', WORLD_PLAYER_ACTOR_ID);

function world(overrides: Partial<LivingWorldState> = {}): LivingWorldState {
  return {
    version: 1,
    seq: 1,
    dispatches: [],
    history: [],
    relations: [],
    bonds: [],
    lastStepCycle: 0,
    ...overrides,
  };
}

function campaign(livingWorld?: unknown): CampaignState {
  return {
    nations: NATIONS,
    ...(livingWorld === undefined ? {} : { livingWorld }),
  } as unknown as CampaignState;
}

function relation(overrides: Partial<NationRelation> = {}): NationRelation {
  return {
    pairKey: PAIR_N1,
    value: 0,
    casusBelli: null,
    atWarWith: null,
    warSinceCycle: null,
    lastEventCycle: 0,
    ...overrides,
  };
}

function dispatch(partial: Record<string, unknown>): WorldDispatch {
  return {
    id: 'wd_1',
    cycle: 1,
    title: 'A dispatch',
    actorName: 'Actor',
    participants: [],
    payload: {},
    consequenceNote: null,
    ...partial,
  } as unknown as WorldDispatch;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as object)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['courtLedgerFor reads a missing living world, absent pair and legacy save as empty Neutral', () => {
  for (const source of [
    campaign(undefined),
    campaign('not-a-world'),
    campaign(null),
    { nations: NATIONS } as unknown as CampaignState,
    {} as CampaignState,
  ]) {
    const ledger = courtLedgerFor(source, 'n1');
    assert.equal(ledger.nationId, 'n1');
    assert.equal(ledger.hasPair, false);
    assert.equal(ledger.standing, 0);
    assert.equal(ledger.mood, 'neutral');
    assert.equal(ledger.moodLabel, 'Neutral');
    assert.equal(ledger.casusBelli, null);
    assert.equal(ledger.atWarWith, null);
    assert.equal(ledger.atWarWithName, null);
    assert.equal(ledger.warSinceCycle, null);
    assert.equal(ledger.lastEventCycle, 0);
    assert.equal(ledger.lastConsequence, null);
  }
  assert.equal(courtLedgerFor(campaign(), 'n1').nationName, 'Nation One');
  // A nation missing from campaign.nations still resolves without throwing.
  const missing = courtLedgerFor(campaign(), 'ghost');
  assert.equal(missing.nationName, 'ghost');
  assert.equal(missing.hasPair, false);
  assert.equal(missing.standing, 0);
  assert.equal(missing.moodLabel, 'Neutral');
  // Corrupt non-string id is total too.
  const corruptId = courtLedgerFor(campaign(), 42 as unknown as string);
  assert.equal(corruptId.nationId, '');
  assert.equal(corruptId.standing, 0);
}],
  ['courtLedgerFor ignores other pairs and matches nationRelationValue', () => {
  const source = campaign(
    world({
      relations: [
        relation({ pairKey: worldPairKey('n2', WORLD_PLAYER_ACTOR_ID), value: 80 }),
      ],
    })
  );
  const ledger = courtLedgerFor(source, 'n1');
  assert.equal(ledger.hasPair, false);
  assert.equal(ledger.standing, 0);
  assert.equal(ledger.moodLabel, 'Neutral');

  const paired = campaign(world({ relations: [relation({ value: 42 })] }));
  assert.equal(courtLedgerFor(paired, 'n1').standing, 42);
  assert.equal(
    courtLedgerFor(paired, 'n1').standing,
    nationRelationValue(ensureLivingWorld(paired), WORLD_PLAYER_ACTOR_ID, 'n1')
  );
  assert.equal(courtLedgerFor(paired, 'n1').hasPair, true);
}],
  ['courtLedgerFor clamps finite standing and sanitizes corrupt values', () => {
  const high = courtLedgerFor(campaign(world({ relations: [relation({ value: 250 })] })), 'n1');
  assert.equal(high.standing, 100);
  assert.equal(high.mood, 'admiring');

  const low = courtLedgerFor(campaign(world({ relations: [relation({ value: -250 })] })), 'n1');
  assert.equal(low.standing, -100);
  assert.equal(low.mood, 'scornful');

  for (const bad of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    '50',
    null,
    undefined,
    {} as unknown as number,
  ]) {
    const ledger = courtLedgerFor(
      campaign(world({ relations: [relation({ value: bad as number })] })),
      'n1'
    );
    assert.equal(ledger.hasPair, true);
    assert.equal(ledger.standing, 0);
    assert.equal(ledger.mood, 'neutral');
    assert.equal(ledger.moodLabel, 'Neutral');
  }

  const corrupt = courtLedgerFor(
    campaign(
      world({
        relations: [
          relation({
            value: 12,
            casusBelli: 7 as unknown as string,
            atWarWith: { id: 'n2' } as unknown as string,
            warSinceCycle: Number.NaN,
            lastEventCycle: '99' as unknown as number,
          }),
        ],
      })
    ),
    'n1'
  );
  assert.equal(corrupt.casusBelli, null);
  assert.equal(corrupt.atWarWith, null);
  assert.equal(corrupt.atWarWithName, null);
  assert.equal(corrupt.warSinceCycle, null);
  assert.equal(corrupt.lastEventCycle, 0);
}],
  ['courtLedgerFor mood bands match the envoy bands at every boundary', () => {
  const cases: Array<[number, string, string]> = [
    [100, 'admiring', 'Admiring'],
    [35, 'admiring', 'Admiring'],
    [34.99, 'warm', 'Warm'],
    [10, 'warm', 'Warm'],
    [9.99, 'neutral', 'Neutral'],
    [0, 'neutral', 'Neutral'],
    [-10, 'neutral', 'Neutral'],
    [-10.01, 'wary', 'Wary'],
    [-35, 'wary', 'Wary'],
    [-35.01, 'scornful', 'Scornful'],
    [-100, 'scornful', 'Scornful'],
  ];
  for (const [value, mood, moodLabel] of cases) {
    const ledger = courtLedgerFor(
      campaign(world({ relations: [relation({ value })] })),
      'n1'
    );
    assert.equal(ledger.mood, mood, `mood at ${value}`);
    assert.equal(ledger.moodLabel, moodLabel, `label at ${value}`);
  }
}],
  ['courtLedgerFor exposes casus belli, foreign war and pair cycles', () => {
  const ledger = courtLedgerFor(
    campaign(
      world({
        relations: [
          relation({
            value: 18,
            casusBelli: 'A broken treaty',
            atWarWith: 'n2',
            warSinceCycle: 12,
            lastEventCycle: 19,
          }),
        ],
      })
    ),
    'n1'
  );
  assert.equal(ledger.casusBelli, 'A broken treaty');
  assert.equal(ledger.atWarWith, 'n2');
  assert.equal(ledger.atWarWithName, 'Nation Two');
  assert.equal(ledger.warSinceCycle, 12);
  assert.equal(ledger.lastEventCycle, 19);
  assert.equal(ledger.moodLabel, 'Warm');

  const unknownEnemy = courtLedgerFor(
    campaign(world({ relations: [relation({ atWarWith: 'n9', warSinceCycle: 4 })] })),
    'n1'
  );
  assert.equal(unknownEnemy.atWarWith, 'n9');
  assert.equal(unknownEnemy.atWarWithName, null);
  assert.equal(unknownEnemy.warSinceCycle, 4);

  const blank = courtLedgerFor(
    campaign(
      world({
        relations: [relation({ casusBelli: '   ', atWarWith: '' })],
      })
    ),
    'n1'
  );
  assert.equal(blank.casusBelli, null);
  assert.equal(blank.atWarWith, null);
  assert.equal(blank.atWarWithName, null);
}],
  ['lastConsequence picks the newest touching history entry via nation participants', () => {
  const source = campaign(
    world({
      history: [
        // Newest-first, as the living-world ledger stores history.
        dispatch({
          id: 'other_nation',
          cycle: 9,
          title: 'Other court',
          consequenceNote: 'Should be ignored',
          participants: [{ kind: 'nation', id: 'n2', name: 'Nation Two', role: 'actor' }],
        }),
        dispatch({
          id: 'no_note',
          cycle: 8,
          title: 'Silent',
          consequenceNote: null,
          participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
        }),
        dispatch({
          id: 'newest',
          cycle: 7,
          title: 'Envoy answers',
          actorName: 'Envoy of Nation One',
          consequenceNote: 'Standing rose by 3.',
          participants: [
            { kind: 'agent', id: 'n1', name: 'Not a nation', role: 'actor' },
            { kind: 'nation', id: 'n1', name: 'Nation One', role: 'target' },
          ],
        }),
        dispatch({
          id: 'older',
          cycle: 4,
          title: 'Older event',
          consequenceNote: 'Older note.',
          participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
        }),
      ],
    })
  );
  const ledger = courtLedgerFor(source, 'n1');
  assert.deepEqual(ledger.lastConsequence, {
    id: 'newest',
    title: 'Envoy answers',
    note: 'Standing rose by 3.',
    cycle: 7,
    actorName: 'Envoy of Nation One',
  });

  // Oldest-first arrays still resolve to the newest cycle.
  const reversed = courtLedgerFor(
    campaign(
      world({
        history: [
          dispatch({
            id: 'older',
            cycle: 4,
            title: 'Older event',
            consequenceNote: 'Older note.',
            participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
          }),
          dispatch({
            id: 'newest',
            cycle: 7,
            title: 'Envoy answers',
            consequenceNote: 'Standing rose by 3.',
            participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'target' }],
          }),
        ],
      })
    ),
    'n1'
  );
  assert.equal(reversed.lastConsequence?.id, 'newest');
}],
  ['lastConsequence resolves payload nation ids and ignores unrelated entries', () => {
  const payloads: Array<[Record<string, unknown>, string]> = [
    [{ nationId: 'n1' }, 'tribute'],
    [{ aggressorId: 'n1', defenderId: 'n2' }, 'aggressor'],
    [{ aggressorId: 'n2', defenderId: 'n1' }, 'defender'],
    [{ nationIds: ['n2', 'n1'] }, 'nationIds'],
  ];
  for (const [payload, id] of payloads) {
    const ledger = courtLedgerFor(
      campaign(
        world({
          history: [
            dispatch({
              id,
              cycle: 6,
              title: 'Payload event',
              consequenceNote: 'Payload consequence.',
              participants: [],
              payload,
            }),
          ],
        })
      ),
      'n1'
    );
    assert.deepEqual(ledger.lastConsequence, {
      id,
      title: 'Payload event',
      note: 'Payload consequence.',
      cycle: 6,
      actorName: 'Actor',
    });
  }

  // Agent participants, other-nation payloads and blank notes never match.
  const ignored = courtLedgerFor(
    campaign(
      world({
        history: [
          dispatch({
            id: 'agent_only',
            cycle: 9,
            consequenceNote: 'Agent id equals nation id',
            participants: [{ kind: 'agent', id: 'n1', name: 'Agent', role: 'actor' }],
            payload: { agentId: 'n1' },
          }),
          dispatch({
            id: 'other_payload',
            cycle: 8,
            consequenceNote: 'Another nation',
            payload: { aggressorId: 'n2', defenderId: 'n3' },
          }),
          dispatch({
            id: 'blank_note',
            cycle: 7,
            consequenceNote: '   ',
            payload: { nationId: 'n1' },
          }),
          dispatch({
            id: 'empty',
            cycle: 6,
            consequenceNote: '',
            participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
          }),
        ],
      })
    ),
    'n1'
  );
  assert.equal(ignored.lastConsequence, null);

  // Empty history and history with only note-less entries yield null.
  assert.equal(
    courtLedgerFor(campaign(world({ history: [] })), 'n1').lastConsequence,
    null
  );
  assert.equal(
    courtLedgerFor(
      campaign(
        world({
          history: [
            dispatch({
              consequenceNote: null,
              participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
            }),
          ],
        })
      ),
      'n1'
    ).lastConsequence,
    null
  );
}],
  ['courtLedgerFor is pure, never mutates its input and tolerates frozen saves', () => {
  const source = campaign(
    world({
      relations: [
        relation({
          value: 23,
          casusBelli: 'Border raid',
          atWarWith: 'n2',
          warSinceCycle: 3,
          lastEventCycle: 11,
        }),
      ],
      history: [
        dispatch({
          id: 'wd_1',
          cycle: 11,
          title: 'Border raid',
          consequenceNote: 'A border raid was answered.',
          participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
        }),
      ],
    })
  );
  const snapshot = JSON.stringify(source);
  deepFreeze(source);
  const first = courtLedgerFor(source, 'n1');
  const second = courtLedgerFor(source, 'n1');
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(source), snapshot);
}],
  ['WarTableView composes the Court Ledger selector as a read-only dossier strip', () => {
  const root = process.cwd();
  const view = readFileSync(join(root, 'src/components/WarTableView.tsx'), 'utf8');
  const selector = readFileSync(join(root, 'src/game/courtLedger.ts'), 'utf8');

  assert.match(view, /import \{ courtLedgerFor \} from '\.\.\/game\/courtLedger';/);
  assert.match(view, /const courtLedger = courtLedgerFor\(campaign, selectedNation\?\.id \?\? selectedNationId\);/);
  assert.match(view, /data-testid="war-table-pair-standing"/);
  assert.match(view, /data-standing=\{courtLedger\.standing\}/);
  assert.match(view, /data-mood=\{courtLedger\.mood\}/);
  assert.match(view, /data-casus-belli=\{courtLedger\.casusBelli \?\? ''\}/);
  assert.match(view, /data-at-war-with=\{courtLedger\.atWarWith \?\? ''\}/);
  assert.match(view, /data-last-consequence=\{courtLedger\.lastConsequence\?\.note \?\? ''\}/);
  assert.match(view, /Court Ledger/);
  assert.match(view, /Standing \{courtLedger\.standing\} · \{courtLedger\.moodLabel\}/);
  assert.match(view, /Casus belli: /);
  assert.match(view, /courtLedger\.casusBelli \?\? 'No casus belli recorded'/);
  assert.match(view, /Foreign war: /);
  assert.match(view, /courtLedger\.atWarWithName/);
  assert.match(view, /'No foreign war'/);
  assert.match(view, /Last consequence: /);
  assert.match(view, /courtLedger\.lastConsequence\.title/);
  assert.match(view, /courtLedger\.lastConsequence\.note/);
  assert.match(view, /Cycle \$\{courtLedger\.lastConsequence\.cycle\}/);
  assert.match(view, /'No consequence recorded'/);

  // The strip is read-only: no buttons or handlers inside it.
  const start = view.indexOf('data-testid="war-table-pair-standing"');
  const end = view.indexOf('{/* Nation Telemetry Bars */}', start);
  assert.ok(start > 0 && end > start);
  const strip = view.slice(start, end);
  assert.doesNotMatch(strip, /onClick|onChange|onSubmit|<button|<input|<form/);

  // The selector itself is engine-only and free of React / persistence hooks.
  assert.doesNotMatch(selector, /from 'react'|localStorage|fetch\(|addEventListener/);
  assert.match(selector, /export function courtLedgerFor\(/);
}],
];









test('wave42CourtLedger.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave42CourtLedger.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
