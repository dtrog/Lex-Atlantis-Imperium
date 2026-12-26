// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 131 — the yield on the prisoner's line.
 *
 * Wave 129 scaled the interrogation yield by darkness in the engine. This
 * suite pins where the player meets it: the prisoner option in the rite
 * picker prints the scaled yield with its base and factor, and the sealed
 * Junge dossier shows what was booked (never recomputed from later darkness).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  enrollInJungen,
  heirJungenDarkness,
  jungenInterrogationBookedLabel,
  jungenInterrogationYieldLabel,
  jungenInterrogationYieldScale,
  performJungenRite,
} from './jungenEngine';
import { normalizeCampaign } from './saveSystem';
import JungenOperationsPanel from '../components/JungenOperationsPanel';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const HEIR = 'heir_131';
const PRISONER = 'prisoner_131';

const mk = (): DynastyHeir => ({
  id: HEIR,
  name: 'Quintus Vex',
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
});

/** One enrolled-age son, one live prisoner from the cells, nothing else. */
const bare = (): CampaignState => {
  const initial = createInitialCampaign(PROFILE);
  return {
    ...initial,
    cycle: 5,
    dinarii: 1000,
    dynasty: { ...initial.dynasty, spouseName: 'Livia Vex', heirs: [mk()] },
    prisoners: [
      {
        id: PRISONER,
        name: 'Crixus',
        originNationId: 'carthage',
        originNationName: 'Carthage',
        source: 'siege',
        capturedCycle: 5,
        infoValue: 40,
        broken: false,
      } as unknown as CampaignState['prisoners'][number],
    ],
  };
};

const enrolled = (): CampaignState => {
  const e = enrollInJungen(bare(), HEIR);
  assert.equal(e.ok, true, e.message);
  return e.state;
};

const heirOf = (state: CampaignState): DynastyHeir => {
  const heir = state.dynasty.heirs.find((h) => h.id === HEIR);
  assert.ok(heir, 'the Junge stands');
  return heir;
};

/** Seals zersetzung (+18) and torture (+12): darkness 30, interrogation is next in order. */
const withFirstTwoRites = (): CampaignState => {
  let state = enrolled();
  const z = performJungenRite(state, HEIR, 'zersetzung', { targetId: 'agent_aurelia' });
  assert.equal(z.ok, true, z.message);
  state = z.state;
  const t = performJungenRite(state, HEIR, 'torture', { victimId: 'beast_molossian_hound' });
  assert.equal(t.ok, true, t.message);
  state = t.state;
  assert.equal(heirJungenDarkness(heirOf(state)), 30, '18 + 12 after the first two rites');
  return state;
};

const renderPanel = (state: CampaignState): string =>
  renderToStaticMarkup(
    React.createElement(JungenOperationsPanel, {
      campaign: state,
      onPerformJungenRite: () => ({ ok: true, message: 'ok' }),
    })
  );

const textOf = (html: string, testId: string): string => {
  const m = html.match(new RegExp('data-testid="' + testId + '"[^>]*>(.*?)</'));
  return m ? m[1].replace(/<[^>]+>/g, '') : '';
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the picker label prints the scaled yield with its base and darkness factor', () => {
    assert.equal(jungenInterrogationYieldLabel(40, 0), '40 intelligence');
    assert.equal(jungenInterrogationYieldLabel(40, 10), '40 intelligence');
    assert.equal(jungenInterrogationYieldLabel(40, 30), '41 intelligence (base 40, darkness ×1.030)');
    assert.equal(jungenInterrogationYieldLabel(40, 65), '43 intelligence (base 40, darkness ×1.083)');
    assert.equal(jungenInterrogationYieldLabel(40, 100), '45 intelligence (base 40, darkness ×1.135)');
    assert.equal(jungenInterrogationYieldLabel(10, 65), '11 intelligence (base 10, darkness ×1.083)');
    assert.equal(jungenInterrogationYieldLabel(40, 11), '40 intelligence (base 40, darkness ×1.002)');
    assert.equal(jungenInterrogationYieldLabel(40, Number.NaN), '40 intelligence');
    assert.equal(jungenInterrogationYieldLabel(40, 250), '45 intelligence (base 40, darkness ×1.135)');
  }],

  ['the booked label reads the sealed record, never the Junge\'s current darkness', () => {
    assert.equal(
      jungenInterrogationBookedLabel({ infoYield: 41, baseInfoYield: 40, yieldScale: 1.03 }),
      '41 intelligence (base 40, darkness ×1.030)'
    );
    assert.equal(jungenInterrogationBookedLabel({ infoYield: 43, baseInfoYield: 40, yieldScale: 1.0825 }), '43 intelligence (base 40, darkness ×1.083)');
    assert.equal(jungenInterrogationBookedLabel({ infoYield: 40, baseInfoYield: 40, yieldScale: 1 }), '40 intelligence (base 40, darkness ×1.000)');
    assert.equal(jungenInterrogationBookedLabel({ infoYield: 43 }), '43 intelligence', 'a legacy record has no audit fields to show');
    assert.equal(jungenInterrogationBookedLabel({ infoYield: 43, baseInfoYield: 40 }), '43 intelligence');
    assert.equal(jungenInterrogationBookedLabel({ infoYield: Number.NaN }), '0 intelligence');
    let state = withFirstTwoRites();
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    state = addJungenDarkness(r.state, HEIR, 25);
    assert.equal(heirJungenDarkness(heirOf(state)), 70, '45 after the rite + 25');
    const rec = heirOf(state).jungen!.mindRites!.interrogation!;
    assert.equal(jungenInterrogationBookedLabel(rec), '41 intelligence (base 40, darkness ×1.030)');
  }],

  ['the interrogation prisoner option prints the scaled yield this Junge books', () => {
    const state = withFirstTwoRites();
    const html = renderPanel(state);
    assert.match(html, /Crixus · Prisoner · yields 41 intelligence \(base 40, darkness ×1\.030\)/);
    assert.ok(!html.includes('yields 40 intelligence'), 'the unscaled base is not offered as the yield');
    assert.match(textOf(html, 'jungen-interrogation-yield-' + HEIR), /^Darkness 30 scales the yield ×1\.030/);
    assert.match(textOf(html, 'jungen-interrogation-yield-' + HEIR), /each point above 10 adds 1\.5\/1000/);
  }],

  ['the sealed interrogation books 41 at darkness 30 and the dossier shows yield, base and factor', () => {
    let state = withFirstTwoRites();
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    state = r.state;
    const rec = heirOf(state).jungen!.mindRites!.interrogation!;
    assert.equal(rec.sealed, true);
    assert.equal(rec.infoYield, 41);
    assert.equal(rec.baseInfoYield, 40);
    assert.equal(rec.yieldScale, 1.03);
    const html = renderPanel(state);
    assert.equal(
      textOf(html, 'jungen-interrogation-booked-' + HEIR),
      'Interrogation booked: 41 intelligence (base 40, darkness ×1.030)'
    );
    // The booked line is the record, not a live recomputation: another 25 darkness leaves it untouched.
    const later = addJungenDarkness(state, HEIR, 25);
    assert.equal(heirJungenDarkness(heirOf(later)), 70);
    assert.equal(
      textOf(renderPanel(later), 'jungen-interrogation-booked-' + HEIR),
      'Interrogation booked: 41 intelligence (base 40, darkness ×1.030)'
    );
  }],

  ['darkness ten leaves the prisoner option plain and the yield line shows a factor of one', () => {
    let state = withFirstTwoRites();
    state = addJungenDarkness(state, HEIR, -20);
    assert.equal(heirJungenDarkness(heirOf(state)), 10);
    const html = renderPanel(state);
    assert.match(html, /Crixus · Prisoner · yields 40 intelligence<\/option>/);
    assert.ok(!html.includes('yields 40 intelligence (base'), 'no factor line at the floor');
    assert.match(textOf(html, 'jungen-interrogation-yield-' + HEIR), /^Darkness 10 scales the yield ×1\.000/);
    assert.equal(jungenInterrogationYieldScale(10), 1);
  }],

  ['a legacy interrogation record without audit fields still shows the booked yield on the dossier', () => {
    let state = withFirstTwoRites();
    const r = performJungenRite(state, HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    state = r.state;
    const heirs = state.dynasty.heirs.map((h) => {
      if (h.id !== HEIR || !h.jungen?.mindRites?.interrogation) return h;
      const interrogation = { ...h.jungen.mindRites.interrogation };
      delete interrogation.baseInfoYield;
      delete interrogation.yieldScale;
      return { ...h, jungen: { ...h.jungen, mindRites: { ...h.jungen.mindRites, interrogation } } };
    });
    state = { ...state, dynasty: { ...state.dynasty, heirs } };
    assert.equal(
      textOf(renderPanel(state), 'jungen-interrogation-booked-' + HEIR),
      'Interrogation booked: 41 intelligence'
    );
  }],

  ['the booked yield, its base and factor survive the save round-trip', () => {
    const r = performJungenRite(withFirstTwoRites(), HEIR, 'interrogation', { prisonerId: PRISONER, infoYield: 40 });
    assert.equal(r.ok, true, r.message);
    const normalized = normalizeCampaign(r.state);
    const rec = heirOf(normalized).jungen!.mindRites!.interrogation!;
    assert.equal(rec.infoYield, 41);
    assert.equal(rec.baseInfoYield, 40);
    assert.equal(rec.yieldScale, 1.03);
    assert.equal(
      textOf(renderPanel(normalized), 'jungen-interrogation-booked-' + HEIR),
      'Interrogation booked: 41 intelligence (base 40, darkness ×1.030)'
    );
  }],

  ['the Jungen panel wires both labels at the option, the yield line and the dossier', () => {
    const src = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');
    assert.ok(src.includes('jungenInterrogationYieldLabel(t.infoValue ?? 0, darkness)'), 'the option calls the scaled label');
    assert.ok(src.includes("data-testid={'jungen-interrogation-yield-' + heir.id}"));
    assert.ok(src.includes('jungenInterrogationBookedLabel(interrogationBooked)'), 'the dossier calls the booked label');
    assert.ok(src.includes('data-testid={`jungen-interrogation-booked-${heir.id}`}'));
    assert.ok(src.includes('const interrogationBooked = heir.jungen?.mindRites?.interrogation;'));
    assert.ok(src.includes('const darkness = heirJungenDarkness(heir);'));
  }],
];

test('jungenInterrogation131.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenInterrogation131.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
