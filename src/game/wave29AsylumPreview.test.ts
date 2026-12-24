// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  applySubjectPsychologyToEncounter,
  previewPsychArenaStats,
  psychStateLabel,
  stateOf,
} from './officePractices';
import { createCombatEncounter, LUDI_ASYLI_FIGHTER_BASE } from './combatEngine';
import type {
  AsylumInmate,
  CampaignState,
  CombatState,
  PsychState,
  Slave,
} from './types';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const STATES: readonly PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];

const inmate = (overrides: Partial<AsylumInmate> = {}): AsylumInmate => ({
  id: 'inmate_29',
  name: 'Mad Livia',
  originKind: 'citizen',
  originId: 'cit_29',
  psyche: 50,
  disorder: 'Asylum Melancholy',
  criminalRecord: 30,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 1,
  ...overrides,
});

const campaignWithState = (state: PsychState): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    asylumInmates: [inmate({ psychState: state })],
  };
};

type UnitSeed = Partial<CombatState['units'][number]> & { id: string };

const playerUnit = (seed: UnitSeed): CombatState['units'][number] =>
  ({
    faction: 'player',
    hp: 34,
    maxHp: 34,
    attack: 9,
    shield: 0,
    ...seed,
  }) as CombatState['units'][number];

const combatWith = (units: CombatState['units'][number][]): CombatState =>
  ({ units }) as unknown as CombatState;

const statlineOf = (unit: CombatState['units'][number]) => ({
  maxHp: unit.maxHp,
  hp: unit.hp,
  attack: unit.attack,
  shield: unit.shield,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 29 — previewPsychArenaStats pins the Ludi Asyli statline for every state on base 34/9/0', () => {
  assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 });
  const base = LUDI_ASYLI_FIGHTER_BASE;
  assert.deepEqual(previewPsychArenaStats('steady', base), {
    maxHp: 34,
    hp: 34,
    attack: 9,
    shield: 0,
  });
  assert.deepEqual(previewPsychArenaStats('serene', base), {
    maxHp: 34,
    hp: 34,
    attack: 9,
    shield: 8,
  });
  assert.deepEqual(previewPsychArenaStats('devout', base), {
    maxHp: 39,
    hp: 39,
    attack: 8,
    shield: 4,
  });
  assert.deepEqual(previewPsychArenaStats('feral', base), {
    maxHp: 31,
    hp: 31,
    attack: 11,
    shield: 0,
  });
  assert.deepEqual(previewPsychArenaStats('lucid', base), {
    maxHp: 34,
    hp: 34,
    attack: 10,
    shield: 4,
  });
  // The preview never mutates the constant base it is handed.
  assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 });
}],
  ['Wave 29 — previewPsychArenaStats matches applySubjectPsychologyToEncounter for every state on a matching full-health unit', () => {
  const base = LUDI_ASYLI_FIGHTER_BASE;
  for (const state of STATES) {
    const campaign = campaignWithState(state);
    const unit = playerUnit({ id: 'ally_bout_inmate_29', ...base });
    const input = combatWith([unit]);
    const out = applySubjectPsychologyToEncounter(input, campaign, 'inmate_29');
    assert.deepEqual(
      statlineOf(out.units[0]),
      previewPsychArenaStats(state, base),
      `${state}: applied unit statline equals the preview`
    );
    assert.deepEqual(statlineOf(input.units[0]), { maxHp: 34, hp: 34, attack: 9, shield: 0 }, `${state}: input is untouched`);
  }
}],
  ['Wave 29 — the helper and the live application agree on corrupt/non-finite stats and unknown states', () => {
  // Non-finite base values are floored to 0, exactly like corrupt unit stats.
  assert.deepEqual(previewPsychArenaStats('steady', { hp: NaN, attack: Infinity, shield: NaN }), {
    maxHp: 0,
    hp: 0,
    attack: 0,
    shield: 0,
  });
  assert.deepEqual(previewPsychArenaStats('serene', { hp: NaN, attack: Infinity, shield: NaN }), {
    maxHp: 0,
    hp: 0,
    attack: 0,
    shield: 8,
  });
  assert.deepEqual(previewPsychArenaStats('devout', { hp: NaN, attack: NaN, shield: Infinity }), {
    maxHp: 2,
    hp: 2,
    attack: 1,
    shield: 4,
  });
  assert.deepEqual(previewPsychArenaStats('lucid', { hp: NaN, attack: NaN, shield: NaN }), {
    maxHp: 0,
    hp: 0,
    attack: 0,
    shield: 4,
  });

  // Unknown/non-enumerated states behave like Steady rather than throwing.
  assert.deepEqual(
    previewPsychArenaStats('bogus' as unknown as PsychState, LUDI_ASYLI_FIGHTER_BASE),
    previewPsychArenaStats('steady', LUDI_ASYLI_FIGHTER_BASE)
  );
  assert.deepEqual(
    previewPsychArenaStats(undefined as unknown as PsychState, LUDI_ASYLI_FIGHTER_BASE),
    previewPsychArenaStats('steady', LUDI_ASYLI_FIGHTER_BASE)
  );

  // Feral on a missing maxHp floors the cap at current health (never kills).
  const feral = previewPsychArenaStats('feral', { hp: 34, attack: NaN, shield: NaN });
  const corruptUnit = playerUnit({
    id: 'ally_bout_inmate_29',
    hp: 34,
    maxHp: NaN,
    attack: NaN,
    shield: NaN,
  });
  const corruptOut = applySubjectPsychologyToEncounter(
    combatWith([corruptUnit]),
    campaignWithState('feral'),
    'inmate_29'
  );
  assert.deepEqual(feral, { maxHp: 31, hp: 31, attack: 2, shield: 0 });
  assert.deepEqual(statlineOf(corruptOut.units[0]), feral, 'corrupt unit stats follow the same helper');

  // Dead/corrupt-health units stay untouched, as before the refactor.
  const dead = playerUnit({ id: 'ally_bout_inmate_29', hp: 0, maxHp: 34 });
  const deadInput = combatWith([dead]);
  const deadOut = applySubjectPsychologyToEncounter(deadInput, campaignWithState('serene'), 'inmate_29');
  assert.equal(deadOut, deadInput);
  assert.equal(deadOut.units[0], dead);
  const corruptHealth = playerUnit({ id: 'ally_bout_inmate_29', hp: NaN, maxHp: 34 });
  const corruptHealthOut = applySubjectPsychologyToEncounter(
    combatWith([corruptHealth]),
    campaignWithState('serene'),
    'inmate_29'
  );
  assert.equal(corruptHealthOut.units[0], corruptHealth, 'non-finite hp counts as dead and stays untouched');
}],
  ['Wave 29 — the refactor preserves partial-health application for every state', () => {
  const partial = (state: PsychState) =>
    applySubjectPsychologyToEncounter(
      combatWith([
        playerUnit({ id: 'ally_bout_inmate_29', hp: 20, maxHp: 34, attack: 9, shield: 0 }),
      ]),
      campaignWithState(state),
      'inmate_29'
    ).units[0];
  assert.deepEqual(statlineOf(partial('steady')), { maxHp: 34, hp: 20, attack: 9, shield: 0 });
  assert.deepEqual(statlineOf(partial('serene')), { maxHp: 34, hp: 20, attack: 9, shield: 8 });
  assert.deepEqual(statlineOf(partial('devout')), { maxHp: 39, hp: 25, attack: 8, shield: 4 });
  assert.deepEqual(statlineOf(partial('feral')), { maxHp: 31, hp: 20, attack: 11, shield: 0 });
  assert.deepEqual(statlineOf(partial('lucid')), { maxHp: 34, hp: 20, attack: 10, shield: 4 });
  // The Devout attack floor at 1 is unchanged by the shared helper.
  const floor = applySubjectPsychologyToEncounter(
    combatWith([
      playerUnit({ id: 'ally_bout_inmate_29', hp: 20, maxHp: 34, attack: 1, shield: 0 }),
    ]),
    campaignWithState('devout'),
    'inmate_29'
  ).units[0];
  assert.equal(floor.attack, 1);
}],
  ['Wave 29 — Ludi Asyli fields the exported base template and keeps the generated shield at 0', () => {
  const base = createInitialCampaign(PROFILE);
  const state = createCombatEncounter(base.nations[0], 'gladiator_games', base, {
    spectator: true,
    spectatorBout: {
      category: 'ludi_asyli',
      fighter: { kind: 'asylum', id: 'inmate_29', name: 'Mad Livia' },
    },
  });
  const ally = state.units.find((u) => u.id === 'ally_bout_inmate_29');
  assert.ok(ally, 'the asylum inmate is fielded under ally_bout_<id>');
  assert.equal(ally!.faction, 'player');
  assert.equal(ally!.hp, LUDI_ASYLI_FIGHTER_BASE.hp);
  assert.equal(ally!.maxHp, LUDI_ASYLI_FIGHTER_BASE.hp);
  assert.equal(ally!.attack, LUDI_ASYLI_FIGHTER_BASE.attack);
  assert.equal(ally!.shield, 0);
  assert.equal(LUDI_ASYLI_FIGHTER_BASE.shield, 0);
  // The Steady preview is the unit actually fielded; applied states build on it.
  assert.deepEqual(
    {
      maxHp: ally!.maxHp,
      hp: ally!.hp,
      attack: ally!.attack,
      shield: ally!.shield,
    },
    previewPsychArenaStats('steady', LUDI_ASYLI_FIGHTER_BASE)
  );
}],
  ['Wave 29 — stateOf follows an enslaved inmate’s twin, which is what the Polity line shows', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'i_twin', enslaved: true, psychState: 'steady' })],
    slaves: [
      { id: 'slave_asylum_i_twin', name: 'Mad Livia', psychState: 'feral' } as unknown as Slave,
    ],
  };
  assert.equal(stateOf(campaign, 'i_twin'), 'feral');
  assert.equal(psychStateLabel(stateOf(campaign, 'i_twin')), 'Feral — +15% attack (min +2), −10% max HP');
}],
  ['Wave 29 — OfficePracticesPanel renders the Psychiatrist live Ludi Asyli preview inside the collapsible body', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  assert.ok(
    panel.includes("import { LUDI_ASYLI_FIGHTER_BASE } from '../game/combatEngine';"),
    'the preview base is the combat engine template'
  );
  for (const token of [
    'previewPsychArenaStats,',
    'stateOf,',
    'function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string {',
    'const stats = previewPsychArenaStats(state, base);',
    'const nowState = stateOf(campaign, subjectId);',
    "const nowLabel = PSYCH_STATE_LABELS[nowState].split(' — ')[0];",
    '`On the sand, before calling boons (Ludi Asyli ${base.hp} HP · ${base.attack} ATK · ${base.shield} shield): ` +',
    "`now ${nowLabel} ${statline(nowState)} · Serene ${statline('serene')} · Devout ${statline('devout')} · Feral ${statline('feral')}`",
    "view.id === 'psychiatrist' && selectedSubject && (",
    'data-testid="office-psych-arena-preview"',
    '{psychArenaPreviewCopy(campaign, selectedSubject.id)}',
  ]) {
    assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
  }

  // The preview sits in the psychiatrist's body after the subject box and
  // before the protocol grid, so collapsing the office hides it with the body.
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  assert.ok(bodyStart >= 0 && bodyEnd > bodyStart, 'the preview sits inside the office body');
  const body = panel.slice(bodyStart, bodyEnd);
  const targetBox = body.indexOf('{view.targetLabel}');
  const preview = body.indexOf('data-testid="office-psych-arena-preview"');
  const protocolGrid = body.indexOf('<div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">');
  assert.ok(targetBox >= 0 && preview > targetBox, 'preview renders after the subject box');
  assert.ok(protocolGrid > preview, 'preview renders before the protocol grid');
  const previewBlock = body.slice(body.indexOf("view.id === 'psychiatrist' && selectedSubject && ("), protocolGrid);
  assert.ok(previewBlock.includes('office-psych-arena-preview'), 'preview is gated on the Psychiatrist view');
  assert.equal(body.split('data-testid="office-psych-arena-preview"').length - 1, 1);
  assert.ok(panel.includes('hidden={!open}'), 'the body stays hidden when the card is collapsed');
}],
  ['Wave 29 — PolityView’s asylum list shows the effective psych state with a per-inmate test id', async () => {
  const polity = await read('src/components/PolityView.tsx');
  assert.ok(
    polity.includes("import { psychStateLabel, stateOf } from '../game/officePractices';"),
    'PolityView reads the shared psych helpers'
  );
  for (const token of [
    'const psychState = stateOf(campaign, inmate.id);',
    'data-testid={`inmate-psych-state-${inmate.id}`}',
    'data-psych-state={psychState}',
    'psyche {inmate.psyche} · {psychStateLabel(psychState)}',
  ]) {
    assert.ok(polity.includes(token), `PolityView must contain ${JSON.stringify(token)}`);
  }
  // The line follows the effective state (the enslaved twin), never the raw
  // inmate record's own psychState.
  const lineStart = polity.indexOf('psyche {inmate.psyche}');
  const lineBlock = polity.slice(
    polity.lastIndexOf('<div', lineStart),
    polity.indexOf('</div>', lineStart)
  );
  assert.ok(lineBlock.includes('data-testid={`inmate-psych-state-${inmate.id}`}'));
  assert.ok(lineBlock.includes('psychStateLabel(psychState)'));
  assert.equal(lineBlock.includes('inmate.psychState'), false, 'no raw inmate psychState on the display line');
  const listStart = polity.indexOf('{campaign.asylumInmates.map((inmate) => {');
  const stateCall = polity.indexOf('const psychState = stateOf(campaign, inmate.id);');
  const testId = polity.indexOf('data-testid={`inmate-psych-state-${inmate.id}`}');
  assert.ok(listStart >= 0 && stateCall > listStart && testId > stateCall, 'state is computed inside the asylum list');
}],
];








test('wave29AsylumPreview.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave29AsylumPreview.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
