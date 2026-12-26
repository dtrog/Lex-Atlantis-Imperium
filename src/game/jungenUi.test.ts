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
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  addJungenGangBrother,
  enrollInJungen,
  heirJungenDarkness,
  performJungenRite,
} from './jungenEngine';
import { doseJungeVice } from './jungenOperations';
import { ensureJungenMissionBoard, jungenMissionQueue, resolveJungenMission } from './jungenMissionBoard';
import { defaultJungenMissionMethods } from './jungenBoardUi';
import JungenOperationsPanel from '../components/JungenOperationsPanel';
import SchoolStrikePanel, {
  chosenZersetzungTechnique,
  schoolStrikeOptions,
  zersetzungTechniqueLine,
  zersetzungTechniqueOptionLabel,
  zersetzungTechniqueOptions,
} from '../components/SchoolStrikePanel';
import { ZERSETZUNG_ROUND_TECHNIQUES } from './zersetzungResolver';
import { stageGhostLine, stageRequest } from './worldStageDirector';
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

/**
 * Wave 118 — the four mind rites each demand a real proof from the live
 * campaign. The fixture supplies the same proof set the engine tests use.
 */
const RITE_PROOFS: Record<
  'zersetzung' | 'torture' | 'interrogation' | 'splicing',
  Parameters<typeof performJungenRite>[3]
> = {
  zersetzung: { targetId: 'agent_aurelia' },
  torture: { victimId: 'beast_molossian_hound' },
  interrogation: { prisonerId: 'prisoner_ui_rite', infoYield: 40 },
  splicing: { beastId: 'wolf', subjectId: 'slave_ui_junge', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
};
const freshProof = (kind: 'zersetzung' | 'torture' | 'interrogation' | 'splicing') =>
  kind === 'splicing'
    ? { ...RITE_PROOFS.splicing, subjectId: 'slave_ui_fresh' }
    : RITE_PROOFS[kind];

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
    currentOfficeId: 'aspirans',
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
    prisoners: [
      {
        id: 'prisoner_ui_rite',
        name: 'Crixus',
        originNationId: 'carthage',
        originNationName: 'Carthage',
        source: 'siege',
        capturedCycle: 5,
        infoValue: 40,
        broken: false,
      } as unknown as CampaignState['prisoners'][number],
    ],
    slaves: [
      {
        id: 'slave_ui_junge',
        name: 'Drusa',
        gender: 'female',
        origin: 'Test',
        capturedCycle: 5,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: false,
        health: 80,
        workRate: 40,
        rations: 'full',
      } as unknown as CampaignState['slaves'][number],
      {
        id: 'slave_ui_fresh',
        name: 'Sexta',
        gender: 'female',
        origin: 'Test',
        capturedCycle: 5,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: false,
        health: 80,
        workRate: 40,
        rations: 'full',
      } as unknown as CampaignState['slaves'][number],
    ],
  };
  let enrolled = enrollInJungen(state, JUNGE);
  assert.equal(enrolled.ok, true, enrolled.message);
  state = enrolled.state;
  enrolled = enrollInJungen(state, FRESH);
  assert.equal(enrolled.ok, true, enrolled.message);
  state = addJungenDarkness(enrolled.state, JUNGE, 65);
  for (const kind of ['zersetzung', 'torture', 'interrogation', 'splicing'] as const) {
    const rite = performJungenRite(state, JUNGE, kind, RITE_PROOFS[kind]);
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
/** The inner markup of a <select> found by its data-testid (SSR renders the default as a selected option). */
const selectInner = (html: string, testId: string): string => {
  const start = html.indexOf('data-testid="' + testId + '"');
  assert.ok(start >= 0, 'missing select ' + testId);
  const from = html.indexOf('>', start) + 1;
  const end = html.indexOf('</select>', from);
  assert.ok(end > from, 'unterminated select ' + testId);
  return html.slice(from, end);
};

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
    const res = performJungenRite(state, FRESH, 'zersetzung', freshProof('zersetzung'));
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
      const res = performJungenRite(s, FRESH, kind, freshProof(kind));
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

  ['the Zersetzung select lists all eleven techniques with cost, chance, psyche and humiliation, defaulting to simple_sabotage, and the gang call lists only the heir’s own gang', () => {
    let state = fixture();
    const renderJungen = (s: CampaignState) =>
      renderToStaticMarkup(
        React.createElement(SchoolStrikePanel, {
          campaign: s,
          school: 'jungen',
          onStrike: () => ({ ok: true, message: 'ok' }),
          onRollDie: () => undefined,
        })
      );
    let html = renderJungen(state);
    assert.equal(ZERSETZUNG_ROUND_TECHNIQUES.length, 11);
    assert.equal(zersetzungTechniqueOptions().length, 11);
    for (const heirId of [JUNGE, FRESH]) {
      const select = tag(html, 'jungen-zersetzung-technique-' + heirId);
      assert.ok(select.length > 0, 'technique select rendered for ' + heirId);
      assert.match(select, /data-technique-id="simple_sabotage"/, 'simple_sabotage is the default');
      const inner = selectInner(html, 'jungen-zersetzung-technique-' + heirId);
      const options = inner.match(/<option\b[^>]*>/g) ?? [];
      assert.equal(options.length, 11, 'all eleven techniques are offered');
      for (const t of ZERSETZUNG_ROUND_TECHNIQUES) {
        assert.ok(options.some((o) => o.includes('value="' + t.id + '"')), 'option for ' + t.id);
        assert.ok(
          html.includes(zersetzungTechniqueOptionLabel(t)),
          'option names technique, cost, chance, psyche and humiliation for ' + t.id
        );
      }
      assert.equal(options.filter((o) => o.includes('selected=""')).length, 1, 'exactly one default selected');
      const defaultOption = options.find((o) => o.includes('value="simple_sabotage"')) ?? '';
      assert.match(defaultOption, /selected=""/, 'simple_sabotage is selected by default');
      // Wave 129 — the line reads this Junge's darkness: JUNGE is at 100 after the
      // four rites (65 + 18 + 12 + 15 + 20), FRESH at 0. The pinned strings and
      // the helper agree, so the scale cannot drift from the UI it describes.
      const dark = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));
      assert.equal(dark, heirId === JUNGE ? 100 : 0, 'fixture darkness for ' + heirId);
      assert.equal(
        textOf(html, 'jungen-zersetzung-choice-' + heirId),
        heirId === JUNGE
          ? '45 DA · 74% · psyche −8 · humiliation +6 · erosion 10 (×1.270) · belief trust −2'
          : '45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1'
      );
      assert.equal(
        textOf(html, 'jungen-zersetzung-choice-' + heirId),
        zersetzungTechniqueLine(chosenZersetzungTechnique('simple_sabotage'), dark)
      );
      assert.ok(html.includes('Zersetzung is an eleven-technique duel on a citizen or another heir'));
      assert.equal(html.includes('data-testid="jungen-gang-call-' + heirId + '"'), false, 'no gang, no gang-call select');
    }
    // Only the heir’s own gang is offered: give JUNGE one brother and re-render.
    const withGang = addJungenGangBrother(state, JUNGE, FRESH);
    assert.equal(withGang.ok, true, withGang.message);
    state = withGang.state;
    html = renderJungen(state);
    assert.ok(tag(html, 'jungen-gang-call-' + JUNGE).length > 0, 'the gang-call select appears once he has a gang');
    const gangOptions = selectInner(html, 'jungen-gang-call-' + JUNGE).match(/<option\b[^>]*>[^<]*<\/option>/g) ?? [];
    assert.equal(gangOptions.length, 2, 'alone plus the one brother in his gang');
    assert.match(gangOptions[0], /^<option value="" selected="">Alone — call no brother<\/option>$/);
    assert.match(gangOptions[1], /^<option value="heir_b">Titus Vex<\/option>$/);
    assert.equal(html.includes('data-testid="jungen-gang-call-' + FRESH + '"'), false, 'an heir without a gang gets no gang-call select');
  }],

  ['a Zersetzung click carries the chosen technique and gang brother, other blades carry nothing, and App gives both to jungeStrike', () => {
    assert.deepEqual(schoolStrikeOptions('jungen', 'zersetzung', 'dead_bird', 'heir_b'), {
      techniqueId: 'dead_bird',
      gangBrotherId: 'heir_b',
    });
    assert.deepEqual(schoolStrikeOptions('jungen', 'zersetzung', 'simple_sabotage', ''), {
      techniqueId: 'simple_sabotage',
      gangBrotherId: null,
    });
    assert.deepEqual(schoolStrikeOptions('jungen', 'zersetzung', 'no_such_technique', ''), {
      techniqueId: 'simple_sabotage',
      gangBrotherId: null,
    });
    assert.equal(schoolStrikeOptions('jungen', 'torture', 'dead_bird', 'heir_b'), undefined);
    assert.equal(schoolStrikeOptions('madchen', 'assassinate', 'dead_bird', 'heir_b'), undefined);
    assert.equal(schoolStrikeOptions('madchen', 'humiliate', 'dead_bird', ''), undefined);
    assert.equal(chosenZersetzungTechnique('dead_bird').name, 'The Dead Bird');
    assert.equal(chosenZersetzungTechnique('no_such_technique').id, 'simple_sabotage');
    // The palette’s click path (SSR cannot click): the handler is read from source and must hand the helper’s options to onStrike.
    const panel = readFileSync(join(process.cwd(), 'src/components/SchoolStrikePanel.tsx'), 'utf8');
    assert.ok(panel.includes('const options = schoolStrikeOptions(school, m.id, technique.id, gangChoice);'));
    assert.ok(panel.includes('? onStrike(heir.id, chosen, m.id, options)'));
    assert.ok(panel.includes(': onStrike(heir.id, chosen, m.id);'));
    // App: only Zersetzung passes the technique and the gang brother; torture keeps its four-argument call.
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.match(app, /method === 'zersetzung'\s*\?\s*jungeStrike\(/);
    assert.match(app, /jungeStrike\([\s\S]{0,260}options\?\.techniqueId \?\? 'simple_sabotage',\s*options\?\.gangBrotherId \?\? null/);
    assert.ok(app.includes(': jungeStrike(campaign, heirId, targetId, method);'));
  }],

  ['the Zersetzung duel labels its stage: App passes the resolver’s technique and the dynasty’s gang name, and the banner hooks are conditional', () => {
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    const start = app.indexOf('onJungeStrike={(');
    const end = app.indexOf('onPerformJungenRite=', start);
    assert.ok(start > 0 && end > start, 'the onJungeStrike handler is found');
    const handler = app.slice(start, end);
    assert.ok(handler.includes("const duel = outcome.method === 'zersetzung' ? outcome.zersetzung : undefined;"));
    assert.ok(handler.includes('const gangBrotherName = duel?.gangBrotherId'));
    assert.ok(handler.includes('campaign.dynasty.heirs.find((h) => h.id === duel.gangBrotherId)?.name'));
    assert.ok(handler.includes('...(duel'));
    assert.ok(handler.includes('techniqueName: duel.techniqueName,'));
    assert.ok(handler.includes('gangBrotherName,'));
    // Only the one Zersetzung stage gets the duel labels: no Mädchen or torture stage passes them.
    const stages = app.split('openWorldStage({').slice(1);
    const labelled = stages.filter((s) => s.slice(0, s.indexOf('});')).includes('techniqueName'));
    assert.equal(labelled.length, 1, 'exactly one stage call carries techniqueName');
    assert.ok(labelled[0].slice(0, labelled[0].indexOf('});')).includes("method: outcome.method"));

    // The banner: both hooks exist, read the resolved request fields, and are conditional.
    const view = readFileSync(join(process.cwd(), 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
    assert.ok(view.includes('data-testid="world-stage-technique"'));
    assert.ok(view.includes('data-testid="world-stage-gang"'));
    assert.ok(view.includes('data-stage-technique={stageUi.request.techniqueName}'));
    assert.ok(view.includes('data-stage-gang={stageUi.request.gangBrotherName}'));
    assert.ok(view.includes('{stageUi.request.techniqueName} · {stageUi.request.targetName}'));
    assert.ok(view.includes('{stageUi.request.gangBrotherName} stands with him'));
    assert.ok(view.includes('{stageUi.request.techniqueName ? ('));
    assert.ok(view.includes('{stageUi.request.gangBrotherName ? ('));
    const techAt = view.indexOf('data-testid="world-stage-technique"');
    const between = view.slice(view.lastIndexOf('{stageUi.request.techniqueName ? (', techAt), techAt);
    assert.ok(between.includes('{stageUi.request.techniqueName ? ('), 'the technique chip is guarded by its own field');
  }],
  ['the walking-ghost ending reaches the stage: App passes ghost and humiliationAfter from the duel, and the banner chip is guarded', () => {
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    const start = app.indexOf('onJungeStrike={(');
    const end = app.indexOf('onPerformJungenRite=', start);
    assert.ok(start > 0 && end > start, 'the onJungeStrike handler is found');
    const handler = app.slice(start, end);
    const spreadStart = handler.indexOf('...(duel');
    assert.ok(spreadStart > 0, 'the duel spread is found');
    const spread = handler.slice(spreadStart, handler.indexOf(': {}),', spreadStart));
    assert.ok(spread.includes('ghost: duel.ghost === true,'), 'the duel outcome’s ghost flag rides the duel spread');
    assert.ok(spread.includes('humiliationAfter: duel.humiliationAfter,'), 'the humiliation number rides with it');

    // Only the one Zersetzung stage carries ghost; no other openWorldStage call does.
    const stages = app.split('openWorldStage({').slice(1);
    const ghostStages = stages.filter((s) => s.slice(0, s.indexOf('});')).includes('ghost:'));
    assert.equal(ghostStages.length, 1, 'exactly one stage call carries ghost');
    assert.ok(ghostStages[0].slice(0, ghostStages[0].indexOf('});')).includes('method: outcome.method'));

    // The banner: one chip, guarded by stageUi.request.ghost itself, printing the director's line.
    const view = readFileSync(join(process.cwd(), 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
    assert.equal(view.split('data-testid="world-stage-ghost"').length - 1, 1);
    assert.ok(view.includes('data-stage-ghost="true"'));
    assert.ok(view.includes("data-stage-ghost={stageUi.request.ghost ? 'true' : undefined}"));
    assert.ok(view.includes('{stageUi.request.ghost ? ('));
    assert.ok(view.includes('{stageGhostLine(stageUi.request)}'));
    const ghostAt = view.indexOf('data-testid="world-stage-ghost"');
    const guardAt = view.lastIndexOf('{stageUi.request.ghost ? (', ghostAt);
    assert.ok(guardAt > 0, 'the chip sits after its own ghost guard');

    // The visible line is the director's pure helper: named with the outcome's
    // number, plain when the number is absent, null when the flag is absent.
    const base = {
      nonce: 1,
      actorId: JUNGE,
      targetId: 'agent_aurelia',
      targetName: 'Aurelia-VII',
      school: 'jungen' as const,
      method: 'zersetzung' as const,
      success: true,
    };
    assert.equal(stageGhostLine(stageRequest({ ...base, ghost: true, humiliationAfter: 100 })), 'walking ghost · humiliation 100');
    assert.equal(stageGhostLine(stageRequest({ ...base, ghost: true })), 'walking ghost');
    assert.equal(stageGhostLine(stageRequest(base)), null);
    assert.equal(stageGhostLine(stageRequest({ ...base, ghost: false, humiliationAfter: 100 })), null);
    assert.equal(stageGhostLine(stageRequest({ ...base, school: 'madchen' as const, method: 'assassinate' as const, ghost: true, humiliationAfter: 100 })), null);
    assert.equal(stageGhostLine(stageRequest({ ...base, method: 'torture' as const, ghost: true, humiliationAfter: 100 })), null);
  }],
  ['the next rite asks for live proof: the picker names a target and gates the button; splicing adds donor, subject and mutagen', () => {
    let state = fixture();
    let html = renderPanel(state);
    assert.match(tag(html, 'jungen-rite-picker-' + FRESH), /data-rite-kind="zersetzung"/);
    assert.ok(tag(html, 'jungen-rite-target-' + FRESH).length > 0);
    assert.match(html, /<option value="citizen:agent_aurelia">Aurelia-VII · Citizen<\/option>/);
    assert.ok(isDisabled(tag(html, 'jungen-rite-next-' + FRESH)), 'no proof, no seal');
    const zers = performJungenRite(state, FRESH, 'zersetzung', freshProof('zersetzung'));
    assert.equal(zers.ok, true, zers.message);
    state = zers.state;
    html = renderPanel(state);
    assert.match(tag(html, 'jungen-rite-picker-' + FRESH), /data-rite-kind="torture"/);
    assert.ok(isDisabled(tag(html, 'jungen-rite-next-' + FRESH)));
    const tort = performJungenRite(state, FRESH, 'torture', freshProof('torture'));
    assert.equal(tort.ok, true, tort.message);
    state = tort.state;
    html = renderPanel(state);
    assert.match(tag(html, 'jungen-rite-picker-' + FRESH), /data-rite-kind="interrogation"/);
    // Wave 131 — the option prints the yield this Junge's darkness books (30 → ×1.030 → 41), not the base 40.
    assert.match(html, /Crixus · Prisoner · yields 41 intelligence \(base 40, darkness ×1\.030\)/);
    assert.match(
      html,
      /data-testid="jungen-interrogation-yield-heir_b"[^>]*>Darkness 30 scales the yield ×1\.030/
    );
    assert.ok(isDisabled(tag(html, 'jungen-rite-next-' + FRESH)));
    const inter = performJungenRite(state, FRESH, 'interrogation', freshProof('interrogation'));
    assert.equal(inter.ok, true, inter.message);
    state = inter.state;
    html = renderPanel(state);
    assert.match(tag(html, 'jungen-rite-picker-' + FRESH), /data-rite-kind="splicing"/);
    assert.ok(tag(html, 'jungen-rite-donor-' + FRESH).length > 0);
    assert.ok(tag(html, 'jungen-rite-subject-' + FRESH).length > 0);
    assert.ok(tag(html, 'jungen-rite-mutagen-' + FRESH).length > 0);
    assert.match(html, /<option value="slave:slave_ui_fresh">Sexta · Slave<\/option>/);
    assert.match(html, /<option value="prisoner:prisoner_ui_rite">Crixus · Prisoner<\/option>/);
    assert.ok(isDisabled(tag(html, 'jungen-rite-next-' + FRESH)));
  }],
];

test('jungenUi.test.ts — 13 cases', async () => {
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
