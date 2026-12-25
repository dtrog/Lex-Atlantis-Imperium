// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 116 — the Jungen panels rendered to static markup (node:test + React SSR).
 *
 * These cases exercise the wiring a player actually meets: the ordered mind
 * rites with the next-rite button, the graduation hint, the gang and its
 * eligible brothers, the dosing tray, the mission board for a graduate, and
 * the Shadow Palette target detail (the engine emits kind, not detail).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  addJungenGangBrother,
  enrollInJungen,
  performJungenRite,
} from './jungenEngine';
import { doseJungeVice } from './jungenOperations';
import { ensureJungenMissionBoard, jungenMissionQueue, resolveJungenMission } from './jungenMissionBoard';
import { defaultJungenMissionMethods } from './jungenBoardUi';
import JungenOperationsPanel from '../components/JungenOperationsPanel';
import SchoolStrikePanel from '../components/SchoolStrikePanel';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};
const JUNGE = 'heir_j';
const FRESH = 'heir_b';
const CANDIDATE = 'heir_s';

const mk = (id: string, name: string): DynastyHeir => ({
  id,
  name,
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

/** heir_j a graduated Junge at 65 darkness, heir_b a fresh enrolled Junge, heir_s a candidate. */
const fixture = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = {
    ...base,
    cycle: 5,
    dinarii: 1000,
    dynasty: { ...base.dynasty, spouseName: 'Livia Vex', heirs: [mk(JUNGE, 'Octavius Vex'), mk(FRESH, 'Titus Vex'), mk(CANDIDATE, 'Gaius Vex')] },
    viceState: {
      heat: 0,
      dealers: 2,
      comfortDistrict: false,
      lastStepCycle: 0,
      substances: {
        soma: { stock: 5, price: 18, quality: 55 },
        nectar: { stock: 5, price: 35, quality: 65 },
        dust: { stock: 5, price: 70, quality: 75 },
      },
    },
  };
  let enrolled = enrollInJungen(state, JUNGE);
  assert.equal(enrolled.ok, true, enrolled.message);
  state = enrolled.state;
  enrolled = enrollInJungen(state, FRESH);
  assert.equal(enrolled.ok, true, enrolled.message);
  state = addJungenDarkness(enrolled.state, JUNGE, 65);
  for (const kind of ['zersetzung', 'torture', 'interrogation', 'splicing'] as const) {
    const rite = performJungenRite(state, JUNGE, kind);
    assert.equal(rite.ok, true, rite.message);
    state = rite.state;
  }
  state = {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.id === JUNGE ? { ...h, jungen: { ...h.jungen!, graduated: true, trainingCycles: 4 } } : h
      ),
    },
  };
  return state;
};

const handlers = () => ({
  onEnrollJungen: () => ({ ok: true, message: 'ok' }),
  onTreatJungen: () => ({ ok: true, message: 'ok' }),
  onPerformJungenRite: () => ({ ok: true, message: 'ok' }),
  onAddJungenGangBrother: () => ({ ok: true, message: 'ok' }),
  onDoseJungeVice: () => ({ ok: true, message: 'ok' }),
  onEnsureJungenMissionBoard: () => ({ ok: true, message: 'ok' }),
  onOutbidJungenMission: () => ({ ok: true, message: 'ok' }),
  onResolveJungenMission: () => ({ ok: true, message: 'ok' }),
  onRollJungeDarkness: () => undefined,
  onJungeStrike: () => ({ ok: true, message: 'ok' }),
});

const renderPanel = (state: CampaignState): string =>
  renderToStaticMarkup(React.createElement(JungenOperationsPanel, { campaign: state, ...handlers() }));

const tag = (html: string, testId: string): string =>
  html.match(new RegExp('<[a-z]+[^>]*data-testid="' + testId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*>'))?.[0] ?? '';

const textOf = (html: string, testId: string): string => {
  const start = html.indexOf('data-testid="' + testId + '"');
  assert.ok(start >= 0, 'missing testid ' + testId);
  const from = html.indexOf('>', start) + 1;
  const end = html.indexOf('</', from);
  return html.slice(from, end);
};
/** True only for the disabled attribute, not Tailwind's disabled: classes. */
const isDisabled = (openingTag: string): boolean => /\sdisabled(=""|\s|>)/.test(openingTag);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the panel renders four ordered rites with rise values and a next-rite button for the first one', () => {
    const html = renderPanel(fixture());
    for (const [index, kind] of ['zersetzung', 'torture', 'interrogation', 'splicing'].entries()) {
      const span = tag(html, 'jungen-mind-rite-' + kind + '-' + FRESH);
      assert.ok(span, 'rite span present for ' + kind);
      assert.match(span, /data-rite-state="unsealed"/);
      assert.match(span, new RegExp('data-rite-order="' + (index + 1) + '"'));
      assert.match(span, new RegExp('data-rite-rise="' + [18, 12, 15, 20][index] + '"'));
    }
    const next = tag(html, 'jungen-rite-next-' + FRESH);
    assert.match(next, /data-rite-kind="zersetzung"/);
    assert.match(textOf(html, 'jungen-rite-next-' + FRESH), /Seal the Zersetzung rite/);
    const hint = tag(html, 'jungen-graduation-hint-' + FRESH);
    assert.match(hint, /data-graduation-ready="false"/);
    assert.match(html, /Next rite: Zersetzung/);
    // the graduated Junge has no rite button and no graduation hint anymore
    assert.equal(html.includes('data-testid="jungen-rite-next-' + JUNGE + '"'), false);
    assert.equal(html.includes('data-testid="jungen-graduation-hint-' + JUNGE + '"'), false);
    assert.ok(html.includes('data-testid="jungen-graduated-' + JUNGE + '"'));
  }],

  ['sealing a rite flips its span to sealed and moves the next-rite button along', () => {
    const state = fixture();
    const res = performJungenRite(state, FRESH, 'zersetzung');
    assert.equal(res.ok, true, res.message);
    const html = renderPanel(res.state);
    const sealed = tag(html, 'jungen-mind-rite-zersetzung-' + FRESH);
    assert.match(sealed, /data-rite-state="sealed"/);
    assert.match(textOf(html, 'jungen-mind-rite-zersetzung-' + FRESH), /1\. Zersetzung · sealed · \+18/);
    assert.match(tag(html, 'jungen-mind-rite-torture-' + FRESH), /data-rite-state="unsealed"/);
    const next = tag(html, 'jungen-rite-next-' + FRESH);
    assert.match(next, /data-rite-kind="torture"/);
    assert.match(textOf(html, 'jungen-rite-next-' + FRESH), /Seal the Torture rite · darkness \+12/);
    assert.match(html, /Rites 1\/4 sealed/);
  }],

  ['a graduation-ready Junge is told so in the hint', () => {
    const state = fixture();
    let s = state;
    for (const kind of ['zersetzung', 'torture', 'interrogation', 'splicing'] as const) {
      const res = performJungenRite(s, FRESH, kind);
      assert.equal(res.ok, true, res.message);
      s = res.state;
    }
    s = {
      ...s,
      dynasty: {
        ...s.dynasty,
        heirs: s.dynasty.heirs.map((h) => (h.id === FRESH ? { ...h, jungen: { ...h.jungen!, trainingCycles: 4 } } : h)),
      },
    };
    const html = renderPanel(s);
    const hint = tag(html, 'jungen-graduation-hint-' + FRESH);
    assert.match(hint, /data-graduation-ready="true"/);
    assert.match(html, /ready for the Junge · Elite rank/);
    assert.equal(html.includes('data-testid="jungen-rite-next-' + FRESH + '"'), false);
  }],

  ['the gang block shows the current member count and adds an eligible enrolled brother', () => {
    const state = fixture();
    let html = renderPanel(state);
    assert.match(textOf(html, 'jungen-gang-count-' + FRESH), /^0\/4$/);
    const select = tag(html, 'jungen-gang-select-' + FRESH);
    assert.ok(select.length > 0, 'eligible brother select rendered');
    assert.ok(html.includes('data-testid="jungen-gang-add-' + FRESH + '"'));
    // heir_j is graduated, so his eligible select includes the fresh enrolled heir_b
    assert.ok(tag(html, 'jungen-gang-select-' + JUNGE).length > 0, 'a graduated Junge also sees the eligible-brother select');
    const added = addJungenGangBrother(state, FRESH, JUNGE);
    assert.equal(added.ok, true, added.message);
    html = renderPanel(added.state);
    assert.match(textOf(html, 'jungen-gang-count-' + FRESH), /^1\/4$/);
    assert.ok(html.includes('data-testid="jungen-gang-member-' + JUNGE + '"'));
    assert.match(textOf(html, 'jungen-gang-members-' + FRESH), /Octavius Vex · Junge · Elite/);
  }],

  ['the dosing tray renders three substances, their cost, and closes after a dose', () => {
    const state = fixture();
    let html = renderPanel(state);
    for (const [id, label] of [['nectar', 'Nectar'], ['soma', 'Soma'], ['dust', 'Dust']] as const) {
      const button = tag(html, 'jungen-dose-' + id + '-' + FRESH);
      assert.ok(button.length > 0, 'dose button for ' + id);
      assert.match(button, /data-dose-available="true"/);
      assert.equal(isDisabled(button), false, id + ' is not disabled when stocked');
      assert.match(textOf(html, 'jungen-dose-' + id + '-' + FRESH), new RegExp(label + ' · \\+'));
    }
    const res = doseJungeVice(state, FRESH, 'soma');
    assert.equal(res.ok, true, res.message);
    html = renderPanel(res.state);
    for (const id of ['nectar', 'soma', 'dust'] as const) {
      const button = tag(html, 'jungen-dose-' + id + '-' + FRESH);
      assert.match(button, /data-dose-available="false"/, id + ' is spent for the cycle');
      assert.ok(isDisabled(button), id + ' is disabled after the dose');
    }
    assert.ok(html.includes('has already been dosed this cycle'));
  }],

  ['the mission board renders for a graduate, locks the fresh Junge, and shows answered petitions', () => {
    const state = fixture();
    let html = renderPanel(state);
    assert.ok(html.includes('data-testid="jungen-mission-board"'));
    const queue = jungenMissionQueue(state, JUNGE);
    assert.ok(queue.length > 0);
    assert.equal((html.match(/data-testid="jungen-board-offer-/g) ?? []).length, queue.length);
    assert.ok(html.includes('data-testid="jungen-board-draw-' + JUNGE + '"'), 'the drawn button is offered');
    const lock = tag(html, 'jungen-board-lock-' + FRESH);
    assert.ok(lock.length > 0, 'fresh Junge sees the board lock');
    assert.ok(html.includes('has not yet earned the Junge · Elite rank'));
    assert.ok(html.includes('data-testid="jungen-board-heat-' + JUNGE + '"'));
    // per-target method selects for every offer target, defaulting to talk
    for (const offer of queue) {
      for (const target of offer.targets) {
        const select = tag(html, 'jungen-board-method-' + offer.id + '-' + target.id);
        assert.ok(select.length > 0, 'method select for ' + target.id);
      }
    }
    // ensure the board, then answer the leading petition
    const ensured = ensureJungenMissionBoard(state, JUNGE);
    assert.equal(ensured.created, true);
    html = renderPanel(ensured.state);
    assert.equal(html.includes('data-testid="jungen-board-draw-' + JUNGE + '"'), false);
    const leader = jungenMissionQueue(ensured.state, JUNGE)[0];
    assert.ok(html.includes('data-testid="jungen-board-resolve-' + leader.id + '"'));
    const resolved = resolveJungenMission(ensured.state, JUNGE, leader.id, defaultJungenMissionMethods(leader));
    assert.equal(resolved.ok, true, resolved.message);
    html = renderPanel(resolved.state);
    assert.ok(html.includes('data-testid="jungen-board-resolution-' + leader.id + '"'));
    assert.ok(html.includes('data-testid="jungen-board-history-' + JUNGE + '"'));
    assert.match(html, /already been answered/);
  }],

  ['the Shadow Palette lists readable target kinds, only the two Junge blades, and the dice stay open to any enrolled Junge', () => {
    const state = fixture();
    const html = renderToStaticMarkup(
      React.createElement(SchoolStrikePanel, {
        campaign: state,
        school: 'jungen',
        onStrike: () => ({ ok: true, message: 'ok' }),
        onRollDie: () => undefined,
      })
    );
    assert.ok(html.includes('data-testid="jungen-strike-panel"'));
    assert.equal(html.includes('undefined'), false, 'engine targets (kind, no detail) must not print undefined');
    assert.match(html, /<option value="agent_aurelia"[^>]*>Aurelia-VII · Citizen<\/option>/);
    assert.ok(html.includes('Family'), 'family targets get a readable kind label');
    assert.ok(html.includes('Consort'), 'spouse targets get a readable kind label');
    // only the two Jungen blades: no assassinate / humiliate button
    assert.equal(html.includes('data-testid="jungen-strike-assassinate-'), false);
    assert.equal(html.includes('data-testid="jungen-strike-humiliate-'), false);
    for (const heirId of [JUNGE, FRESH]) {
      assert.ok(html.includes('data-testid="jungen-strike-zersetzung-' + heirId + '"'));
      assert.ok(html.includes('data-testid="jungen-strike-torture-' + heirId + '"'));
    }
    // the fresh (not Elite) Junge: strike buttons disabled, darkness die enabled
    const freshStrike = tag(html, 'jungen-strike-zersetzung-' + FRESH);
    assert.ok(isDisabled(freshStrike), 'a Junge who is not Elite cannot strike');
    const freshRoll = tag(html, 'jungen-darkness-roll-' + FRESH);
    assert.equal(isDisabled(freshRoll), false, 'any enrolled Junge may roll the darkness die');
    assert.match(freshRoll, /jungen-darkness-roll-/);
  }],

  ['the stale Jungen copy is gone: five methods no longer promised, no psychiatrist “himself”, two blades per school', () => {
    const state = fixture();
    const panel = renderPanel(state);
    assert.equal(panel.includes('four methods'), false);
    assert.equal(panel.includes('four-method'), false);
    assert.equal(panel.includes('himself'), false);
    assert.match(panel, /Zersetzung and torture/);
    assert.match(panel, /four cycles|four drills/i);
    const junge = renderToStaticMarkup(
      React.createElement(SchoolStrikePanel, {
        campaign: state,
        school: 'jungen',
        onStrike: () => ({ ok: true, message: 'ok' }),
        onRollDie: () => undefined,
      })
    );
    assert.equal(junge.includes('assassinate, Zersetzung'), false);
    assert.match(junge, /Zersetzung and torture/);
    assert.equal(junge.includes('himself'), false);
    assert.match(junge, /the psychiatrist\b/);
  }],
];

test('jungenUi.test.ts — 8 cases', async () => {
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
    failures.length + ' of ' + CASES.length + " case(s) failed in jungenUi.test.ts:\n" + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
