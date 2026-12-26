#!/usr/bin/env node
/**
 * Wave 116 Lane E / Wave 120 — browser proof for the Jungen (shadow school) path.
 *
 * Wave 120 re-derivation: the Elite's Zersetzung is now the eleven-technique
 * duel (src/game/zersetzungResolver.ts). The proof picks a technique and a
 * gang brother from the shared School Strike palette, predicts the seeded coin
 * (cycle|heir|target|zersetzung|technique|attemptsBefore — resolver :479),
 * and asserts the resolver's own ledger: darkness 10, heat 8, gang share 3,
 * psyche/humiliation record and witness line. The young Junge's Zersetzung
 * rite is sealed on a named target from the proof picker
 * (src/components/JungenOperationsPanel.tsx:287-300) — never on himself — and
 * the autosave must keep operation.method through the normalizer.
 *
 * A seeded autosave carries two enrolled sons of the Concilium Umbrae:
 *   - Cassian Umbra: Junge, 2/4 drills, no rite sealed — takes the die, the
 *     cycle's drill, the next mind rite (Zersetzung) and its darkness;
 *   - Draco Umbra: Junge · Elite with all four rites sealed — takes a landed
 *     strike on a real target (the deterministic coin is found through the
 *     same FNV-1a hash the engine uses) and writes the Acta Diurna whisper.
 *
 * Everything is asserted against the real autosave the app persists plus the
 * rendered DOM, then the page is reloaded through the title screen's Quick
 * Resume and the answered state must still be there.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs
 * Optional: CIVIC_E2E_BUILD=1 (vite build first), SWIFTSHADER=1 (software GL).
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'jungen-shadow-proof-live.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const JUNGE = 'heir_e2e_jungen';
const ELITE = 'heir_e2e_jungen_elite';
const GANG = 'heir_e2e_jungen_gang';
const JUNGE_NAME = 'Cassian Umbra';
const ELITE_NAME = 'Draco Umbra';
const GANG_NAME = 'Titus Umbra';
const RITE_ORDER = ['zersetzung', 'torture', 'interrogation', 'splicing'];
const RITE_RISE = { zersetzung: 18, torture: 12, interrogation: 15, splicing: 20 };
// The eleven rows of ZERSETZUNG_ROUND_TABLE (names and cost from
// src/game/propagandaEngine.ts:119-146, round shape from
// src/game/zersetzungResolver.ts:105-117; merged by buildRoundTable :130-146).
const ZERSETZUNG = [
  { id: 'character_assassination', name: 'Character Assassination', cost: 90, chance: 0.5, humiliation: 30, influence: 14, erosion: 24, psycheHit: 18 },
  { id: 'social_isolation', name: 'Social Isolation', cost: 70, chance: 0.58, humiliation: 16, influence: 10, erosion: 16, psycheHit: 16 },
  { id: 'rumor_seeding', name: 'Rumor Seeding', cost: 60, chance: 0.64, humiliation: 10, influence: 6, erosion: 12, psycheHit: 12 },
  { id: 'relationship_sabotage', name: 'Relationship Sabotage', cost: 80, chance: 0.56, humiliation: 24, influence: 12, erosion: 20, psycheHit: 20 },
  { id: 'intimidation', name: 'Intimidation', cost: 50, chance: 0.72, humiliation: 8, influence: 8, erosion: 10, psycheHit: 10 },
  { id: 'discrediting', name: 'Discrediting', cost: 75, chance: 0.6, humiliation: 26, influence: 14, erosion: 18, psycheHit: 14 },
  { id: 'dead_bird', name: 'The Dead Bird', cost: 55, chance: 0.68, humiliation: 20, influence: 4, erosion: 14, psycheHit: 16 },
  { id: 'pebble_counters', name: 'Pebble Counters', cost: 65, chance: 0.6, humiliation: 22, influence: 6, erosion: 16, psycheHit: 22 },
  { id: 'time_is_a_circle', name: 'Time Is a Circle', cost: 85, chance: 0.52, humiliation: 28, influence: 12, erosion: 24, psycheHit: 30 },
  { id: 'hiring_actors', name: 'Hiring Actors', cost: 95, chance: 0.48, humiliation: 26, influence: 16, erosion: 22, psycheHit: 26 },
  { id: 'simple_sabotage', name: 'Simple Sabotage', cost: 45, chance: 0.74, humiliation: 6, influence: 6, erosion: 8, psycheHit: 8 },
];
const ZERSETZUNG_BY_ID = Object.fromEntries(ZERSETZUNG.map((t) => [t.id, t]));
const DEFAULT_TECHNIQUE = 'simple_sabotage';
const ZERSETZUNG_REWARD = { darkness: 10, heat: 8, gangShare: 0.25 };
const WHISPER_PREFIX = 'A whisper in the Civic Quarter: ';
const WHISPER_MAX = 140;

let driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});
let cdp = driver.cdp;
let phase = 'boot';
const say = (label, value) => {
  console.log('[jungen] ' + label + (value === undefined ? '' : ' ' + (typeof value === 'string' ? value : JSON.stringify(value))));
};

// The engine's unit hash (src/game/madchenKeeper.ts hashUnit): FNV-1a. Used only
// to pick, before clicking, a target the coin says will land; the test still
// asserts the real outcome the engine booked and falls back to other targets
// if the engine's roll ever drifts away from this pick.
function hashUnit(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function clipWhisper(value) {
  if (value.length <= WHISPER_MAX) return value;
  const cut = value.slice(0, WHISPER_MAX - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const body = lastSpace > 0 ? cut.slice(0, lastSpace).trimEnd() : cut;
  return body + '…';
}

async function clickTestId(selector) {
  return cdp.evaluate((s) => {
    const b = document.querySelector(s);
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, selector);
}

async function readSave() {
  return cdp.evaluate(({ key, ids }) => {
    try {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
      if (!c) return { missing: true };
      const pick = (id) => {
        const h = (c.dynasty && c.dynasty.heirs || []).find((x) => x.id === id);
        if (!h) return null;
        const j = h.jungen || {};
        return {
          id,
          name: h.name,
          enrolled: Boolean(j.enrolled),
          graduated: Boolean(j.graduated),
          trainingCycles: j.trainingCycles,
          darkness: j.darkness == null ? 0 : j.darkness,
          heat: j.heat == null ? 0 : j.heat,
          darknessRollCycle: j.darknessRollCycle == null ? null : j.darknessRollCycle,
          darknessRollCount: j.darknessRollCount == null ? null : j.darknessRollCount,
          mindRites: j.mindRites || {},
          operations: Array.isArray(j.operations) ? j.operations : [],
          lastStrikeCycle: j.lastStrikeCycle || {},
        };
      };
      return {
        missing: false,
        cycle: c.cycle,
        dinarii: c.dinarii,
        junge: pick(ids[0]),
        elite: pick(ids[1]),
        gang: pick(ids[2]),
        heirs: ((c.dynasty && c.dynasty.heirs) || []).map((h) => ({ id: h.id, name: h.name, psyche: h.psyche == null ? 100 : h.psyche })),
        minds: (Array.isArray(c.autonomousAgents) ? c.autonomousAgents : []).map((a) => ({ id: a.id, name: a.name, psyche: a.psyche == null ? 100 : a.psyche, loyalty: a.loyalty })),
        zersetzungRecords: (Array.isArray(c.zersetzungRecords) ? c.zersetzungRecords : []).map((r) => ({ id: r.id, techniqueId: r.techniqueId, techniqueName: r.techniqueName, targetId: r.targetId, targetKind: r.targetKind, targetName: r.targetName, cycle: r.cycle, summary: r.summary })),
      };
    } catch (err) {
      return { error: String(err) };
    }
  }, { key: KEY, ids: [JUNGE, ELITE, GANG] });
}

async function readDom() {
  return cdp.evaluate(({ ids, order }) => {
    const q = (t) => document.querySelector('[data-testid="' + t + '"]');
    const text = (el) => (el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null);
    const card = (id) => {
      const root = q('jungen-heir-' + id);
      if (!root) return null;
      const rites = {};
      for (const kind of order) {
        const r = q('jungen-mind-rite-' + kind + '-' + id);
        rites[kind] = r ? r.getAttribute('data-rite-state') : null;
      }
      const next = q('jungen-rite-next-' + id);
      const bar = q('jungen-darkness-bar-' + id);
      const tierEl = q('jungen-darkness-tier-' + id);
      return {
        id,
        state: root.getAttribute('data-jungen-state'),
        text: text(root),
        rank: text(q('jungen-rank-' + id)),
        training: text(q('jungen-training-' + id)),
        darknessText: text(q('jungen-darkness-' + id)),
        darknessNow: bar ? bar.getAttribute('aria-valuenow') : null,
        tier: tierEl ? tierEl.getAttribute('data-tier') : null,
        rites,
        nextRite: next ? {
          kind: next.getAttribute('data-rite-kind'),
          text: text(next),
          disabled: Boolean(next.disabled),
        } : null,
        graduatedNote: text(q('jungen-graduated-' + id)),
      };
    };
    const select = q('jungen-strike-target-' + ids[1]);
    const targets = select ? Array.from(select.options).map((o) => ({ value: o.value, text: (o.textContent || '').replace(/\s+/g, ' ').trim() })) : [];
    const disabled = (t) => { const b = q(t); return b ? Boolean(b.disabled) : null; };
    const title = (t) => { const b = q(t); return b ? b.getAttribute('title') : null; };
    const options = (t) => { const el = q(t); return el ? Array.from(el.options).map((o) => ({ value: o.value, text: (o.textContent || '').replace(/\s+/g, ' ').trim() })) : []; };
    const value = (t) => { const el = q(t); return el ? el.value : null; };
    return {
      panel: Boolean(q('jungen-panel')),
      strikePanel: Boolean(q('jungen-strike-panel')),
      panelNotice: text(q('jungen-panel-notice')),
      strikeNotice: text(q('jungen-strike-notice')),
      junge: card(ids[0]),
      elite: card(ids[1]),
      rollDisabled: { junge: disabled('jungen-darkness-roll-' + ids[0]), elite: disabled('jungen-darkness-roll-' + ids[1]) },
      rollTitle: { junge: title('jungen-darkness-roll-' + ids[0]), elite: title('jungen-darkness-roll-' + ids[1]) },
      strikeDisabled: {
        junge: { torture: disabled('jungen-strike-torture-' + ids[0]), zersetzung: disabled('jungen-strike-zersetzung-' + ids[0]) },
        elite: { torture: disabled('jungen-strike-torture-' + ids[1]), zersetzung: disabled('jungen-strike-zersetzung-' + ids[1]) },
      },
      eliteTargets: targets,
      techniqueOptions: options('jungen-zersetzung-technique-' + ids[1]),
      techniqueValue: value('jungen-zersetzung-technique-' + ids[1]),
      techniqueLine: text(q('jungen-zersetzung-choice-' + ids[1])),
      gangOptions: options('jungen-gang-call-' + ids[1]),
      gangValue: value('jungen-gang-call-' + ids[1]),
      riteTargetOptions: options('jungen-rite-target-' + ids[0]),
      ritePickDisabled: disabled('jungen-rite-next-' + ids[0]),
      jungeTargetOptions: options('jungen-strike-target-' + ids[0]),
    };
  }, { ids: [JUNGE, ELITE], order: RITE_ORDER });
}

async function openPanel(label) {
  const hasPanel = () => cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!(await hasPanel())) {
    // After Quick Resume the campaign returns to the Polity theater already
    // (nav-tab-polity is aria-current=page); clicking the active tab again is
    // a redundant pointer round-trip, so only click it when it is not current.
    const onPolity = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
    if (!onPolity) {
      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await sleep(350);
    }
  }
  if (!(await hasPanel())) {
    await cdp.evaluate(() => { const el = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (el) el.click(); });
    await sleep(450);
  }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount (' + label + ')');
  await cdp.evaluate(() => { const d = document.querySelector('[data-testid="jungen-shadow-work"]'); if (d) d.open = true; });
  await driver.waitFor(({ ids }) => {
    const a = document.querySelector('[data-testid="jungen-heir-' + ids[0] + '"]');
    const b = document.querySelector('[data-testid="jungen-heir-' + ids[1] + '"]');
    return Boolean(a && b && a.getBoundingClientRect().width > 0 && b.getBoundingClientRect().width > 0);
  }, 8000, 80, 'Jungen cards not visible (' + label + ')', [{ ids: [JUNGE, ELITE] }]);
  return readDom();
}

async function setSelect(testId, value) {
  const sel = '[data-testid="' + testId + '"]';
  const res = await cdp.evaluate(({ s, v }) => {
    const el = document.querySelector(s);
    if (!el) return 'missing';
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return 'set';
  }, { s: sel, v: value });
  assert.equal(res, 'set', 'select missing or refused value: ' + testId + ' = ' + value);
  await driver.waitFor(({ s, v }) => {
    const el = document.querySelector(s);
    return Boolean(el && el.value === v);
  }, 3000, 50, testId + ' did not select ' + value, [{ s: sel, v: value }]);
}

async function setStrikeTarget(value) {
  await setSelect('jungen-strike-target-' + ELITE, value);
}

/**
 * A cycle stacks overlays: a Chancery preflight, the Censor's ledger digest,
 * and the Imperial Briefing (z-78) that auto-opens the first time a new
 * assigned mission is offered. The briefing is a fixed inset-0 overlay and
 * blocks pointer clicks on the theater nav until it is answered. Settle them
 * with DOM clicks (the real buttons, React handlers) in the order they open.
 */
async function settleCycleOverlays() {
  const clicked = [];
  for (let round = 0; round < 8; round += 1) {
    const step = await cdp.evaluate(() => {
      const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const buttons = Array.from(document.querySelectorAll('button')).filter(visible);
      const wanted = [
        ['accept-briefing', /^Accept the Assignment$/i],
        ['return-from-briefing', /^Return to the Imperium$/i],
        ['seal-ledger', /^Seal the Ledger$/i],
        ['cross-cycle', /^Cross the Cycle$/i],
      ];
      for (const [label, re] of wanted) {
        const b = buttons.find((x) => re.test((x.textContent || '').trim()) && !x.disabled);
        if (b) { b.click(); return label; }
      }
      return null;
    });
    if (!step) break;
    clicked.push(step);
    await sleep(step === 'accept-briefing' ? 450 : 300);
  }
  return clicked;
}

// Accepting the new mission awards a deed, which opens the Censor's Ledger
// (DeedCinematic3D, a full-screen canvas). It is skip-able after one beat:
// Escape closes the brand and flushes any queued deed behind it.
async function dismissDeedCinematics() {
  let skipped = 0;
  for (let i = 0; i < 6; i += 1) {
    if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]'))))) {
      await sleep(400);
      if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]'))))) break;
    }
    await driver.waitFor(() => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true', 6000, 60, 'the deed cinematic never became skippable');
    await driver.cdp.keyTap('Escape');
    await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'Escape did not close the deed cinematic');
    skipped += 1;
    await sleep(250);
  }
  return skipped;
}

try {
  // -------------------------------------------------------------------------
  // 0) Fresh autostart boot, seed through the real Save dialog.
  // -------------------------------------------------------------------------
  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, jungeId, eliteId, gangId, jungeName, eliteName, gangName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    const heirBase = { generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: false, tutoringLevel: 4, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false };
    const stats = { might: 30, agility: 30, intellect: 22, charisma: 24, cunning: 22, resilience: 30 };
    const junge = { ...heirBase, id: jungeId, name: jungeName, gender: 'male', ageCycles: 19, stats, combatLevel: 1, jungen: { enrolled: true, trainingCycles: 2, graduated: false, darkness: 0, heat: 0, psychiatristSessions: 0, mindRites: {}, operations: [], gang: [], viceDoses: [] } };
    const elite = { ...heirBase, id: eliteId, name: eliteName, gender: 'male', ageCycles: 22, stats, combatLevel: 3, jungen: { enrolled: true, trainingCycles: 4, graduated: true, darkness: 0, heat: 0, psychiatristSessions: 0, mindRites: { zersetzung: { sealed: true, cycle: 1, targetId: 'seed_target_z', beliefErosion: 4 }, torture: { sealed: true, cycle: 1, victimId: 'seed_target_t', techniqueId: 'graded_act' }, interrogation: { sealed: true, cycle: 1, prisonerId: 'seed_target_i', infoYield: 2 }, splicing: { sealed: true, cycle: 1, beastId: 'seed_target_s', subjectId: eliteId, mutagenId: 'jungen_rite' } }, operations: [], gang: [], viceDoses: [] } };
    const gang = { ...heirBase, id: gangId, name: gangName, gender: 'male', ageCycles: 20, stats, combatLevel: 2, jungen: { enrolled: true, trainingCycles: 1, graduated: false, darkness: 0, heat: 0, psychiatristSessions: 0, mindRites: {}, operations: [], gang: [], viceDoses: [] } };
    elite.jungen.gang = [gangId];
    c.dynasty = { ...c.dynasty, spouseName: (c.dynasty && c.dynasty.spouseName) || 'Livia Corvus', heirs: [junge, elite, gang] };
    c.dinarii = Math.max(Number(c.dinarii) || 0, 5000);
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, jungeId: JUNGE, eliteId: ELITE, gangId: GANG, jungeName: JUNGE_NAME, eliteName: ELITE_NAME, gangName: GANG_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked');
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  // -------------------------------------------------------------------------
  // 1) The seeded school: two enrolled sons, one Elite with all four rites.
  // -------------------------------------------------------------------------
  phase = 'initial-state';
  let dom = await openPanel('after load');
  let save = await readSave();
  assert.ok(!save.missing && save.junge && save.elite, 'autosave is missing the seeded heirs');
  const cycle0 = save.cycle;
  assert.ok(Number.isInteger(cycle0) && cycle0 >= 1, 'unexpected cycle ' + cycle0);
  assert.equal(save.junge.enrolled, true);
  assert.equal(save.junge.graduated, false);
  assert.equal(save.junge.trainingCycles, 2);
  assert.equal(save.junge.darkness, 0);
  assert.equal(save.junge.operations.length, 0);
  assert.deepEqual(save.junge.mindRites, {});
  assert.equal(save.elite.enrolled, true);
  assert.equal(save.elite.graduated, true);
  for (const kind of RITE_ORDER) assert.equal(save.elite.mindRites[kind] && save.elite.mindRites[kind].sealed, true, 'seeded elite rite ' + kind);

  assert.equal(dom.panel, true, 'jungen-panel is not in the DOM');
  assert.equal(dom.strikePanel, true, 'jungen-strike-panel is not in the DOM');
  assert.equal(dom.junge.state, 'enrolled');
  assert.equal(dom.junge.rank, 'Junge');
  assert.equal(dom.junge.training, 'Drills 2/4');
  assert.equal(dom.junge.darknessText, '0/100');
  assert.equal(dom.junge.darknessNow, '0');
  assert.deepEqual(dom.junge.rites, { zersetzung: 'unsealed', torture: 'unsealed', interrogation: 'unsealed', splicing: 'unsealed' });
  assert.equal(dom.junge.nextRite && dom.junge.nextRite.kind, 'zersetzung');
  assert.match((dom.junge.nextRite && dom.junge.nextRite.text) || '', /Seal the Zersetzung rite · darkness \+18/);
  assert.equal(dom.elite.state, 'elite');
  assert.equal(dom.elite.rank, 'Junge · Elite');
  assert.equal(dom.elite.training, 'Drills 4/4');
  assert.deepEqual(dom.elite.rites, { zersetzung: 'sealed', torture: 'sealed', interrogation: 'sealed', splicing: 'sealed' });
  assert.equal(dom.elite.nextRite, null, 'a graduated Junge must have no next-rite button');
  assert.ok(dom.elite.graduatedNote, 'the elite card must carry its graduated note');
  assert.equal(dom.rollDisabled.junge, false);
  assert.equal(dom.rollDisabled.elite, false);
  assert.deepEqual(dom.strikeDisabled.junge, { torture: true, zersetzung: true }, 'a Junge who has not graduated cannot strike');
  assert.deepEqual(dom.strikeDisabled.elite, { torture: false, zersetzung: false }, 'the Elite can strike');
  assert.ok(dom.eliteTargets.length > 0, 'fresh campaign has no strike targets');
  for (const t of dom.eliteTargets) assert.ok(t.value && t.text, 'target option missing value/text');
  // Wave 120: the shared palette now offers the eleven-technique duel and the
  // seeded gang brother. The picker line is the technique's own numbers.
  assert.deepEqual(dom.techniqueOptions.map((o) => o.value), ZERSETZUNG.map((t) => t.id), 'the Zersetzung picker must list the eleven round-table techniques');
  assert.equal(dom.techniqueValue, DEFAULT_TECHNIQUE, 'the technique select starts on simple_sabotage');
  assert.equal(dom.techniqueOptions.find((o) => o.value === 'simple_sabotage').text, 'Simple Sabotage · 45 DA · 74% · psyche −8 · humiliation +6', 'technique option label');
  // Wave 129: the picker line now also names the scaled belief move; the seeded
  // Elite starts at darkness 0, where the scale is exactly 1 and nothing changes.
  assert.equal(dom.techniqueLine, '45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1', 'technique line at darkness 0');
  assert.deepEqual(dom.gangOptions.map((o) => o.value), ['', GANG], 'the gang call lists the seeded enrolled brother beside Alone');
  assert.equal(dom.gangOptions[1].text, GANG_NAME);
  assert.match(dom.gangOptions[0].text, /Alone/i);
  assert.equal(dom.gangValue, '', 'the gang call starts on Alone');
  assert.doesNotMatch((dom.junge.text || '') + ' ' + (dom.elite.text || ''), /undefined|NaN|\[object Object\]/);
  say('initial', { cycle: cycle0, targets: dom.eliteTargets.length, junge: dom.junge.state, elite: dom.elite.state });

  // -------------------------------------------------------------------------
  // 1b) Wave 121 - seed the victim the first landed strike will leave a walking
  //     ghost. The rule is humiliation 100 AND psyche 0 on the same landed
  //     Zersetzung (src/game/zersetzungResolver.ts:448-535). A cycle lets a
  //     target be worked twice (ZERSETZUNG_TARGET_CYCLE_CAP = 2, :67), so the
  //     proof writes the older humiliation ledger for the target the
  //     deterministic coin already picks (30+24+16 = 70): three whole records
  //     of the round table (propagandaEngine.ts:119-146) and psyche 4. It then
  //     reloads through Quick Resume and only then clicks the strike; the
  //     victim is the same real citizen the proof would have struck anyway.
  // -------------------------------------------------------------------------
  phase = 'ghost-seed';
  const mindIds0 = new Set(save.minds.map((m) => m.id));
  const riteFirstOption = dom.riteTargetOptions.find((o) => o.value.startsWith('citizen:') && mindIds0.has(o.value.slice('citizen:'.length)));
  const riteFirstId = riteFirstOption ? riteFirstOption.value.slice('citizen:'.length) : null;
  // The order the strike phase builds: the rite target is pushed to the end.
  const targetsFirst = dom.eliteTargets
    .filter((t) => mindIds0.has(t.value))
    .sort((a, b) => (a.value === riteFirstId ? 1 : 0) - (b.value === riteFirstId ? 1 : 0));
  const techs0 = dom.techniqueOptions.map((o) => ZERSETZUNG_BY_ID[o.value]).filter(Boolean);
  const predictedFirst = [];
  for (const techOption of techs0) {
    for (const t of targetsFirst) {
      if (hashUnit((cycle0 + 1) + '|' + ELITE + '|' + t.value + '|zersetzung|' + techOption.id + '|0') < techOption.chance) predictedFirst.push({ tech: techOption, target: t });
    }
  }
  predictedFirst.sort((a, b) => (a.tech.id === DEFAULT_TECHNIQUE ? 1 : 0) - (b.tech.id === DEFAULT_TECHNIQUE ? 1 : 0));
  assert.ok(predictedFirst.length > 0, 'the proof can predict no landing strike for the next cycle');
  assert.notEqual(predictedFirst[0].tech.id, DEFAULT_TECHNIQUE, 'the first landed strike must be a non-default technique');
  const ghostVictimId = predictedFirst[0].target.value;
  const ghostVictimName = predictedFirst[0].target.text.split(' · ')[0];
  assert.notEqual(ghostVictimId, JUNGE, 'a Junge cannot strike himself');
  // Same door as step 0: open the real Save dialog, patch the autosave, click
  // Load Autosave in the same evaluate so the debounced autosave cannot
  // overwrite the patched archive before the app reads it back.
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open for the ghost seed');
  const ghostSeed = await cdp.evaluate(({ key, victimId, dialog }) => {
    try {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
      const v = c && Array.isArray(c.autonomousAgents) ? c.autonomousAgents.find((a) => a.id === victimId) : null;
      if (!v) return { error: 'no-victim' };
      v.psyche = 4;
      const names = { character_assassination: 'Character Assassination', relationship_sabotage: 'Relationship Sabotage', social_isolation: 'Social Isolation' };
      const seeded = Object.keys(names).map((techniqueId, i) => ({ id: 'e2e_ghost_seed_' + (i + 1), techniqueId, techniqueName: names[techniqueId], targetId: victimId, targetKind: 'agent', targetName: v.name, cycle: c.cycle, summary: 'e2e ghost seed' }));
      c.zersetzungRecords = [...(Array.isArray(c.zersetzungRecords) ? c.zersetzungRecords : []), ...seeded];
      archive.autosave.payload.theater = 'polity';
      localStorage.setItem(key, JSON.stringify(archive));
      const dlg = document.querySelector(dialog);
      const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
      if (!btn) return { error: 'nobtn' };
      if (btn.disabled) return { error: 'disabled' };
      btn.click();
      return { name: v.name };
    } catch (err) {
      return { error: String(err) };
    }
  }, { key: KEY, victimId: ghostVictimId, dialog: DIALOG });
  assert.ok(ghostSeed && ghostSeed.name, 'the walking-ghost seed could not be written: ' + JSON.stringify(ghostSeed));
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after the ghost seed load');
  await sleep(600);
  dom = await openPanel('after ghost seed');
  save = await readSave();
  assert.equal(save.cycle, cycle0, 'the ghost seed load must not move the cycle');
  const ghostVictimSeed = save.minds.find((m) => m.id === ghostVictimId);
  assert.ok(ghostVictimSeed, 'the ghost victim must still be a living mind before the strike');
  assert.equal(ghostVictimSeed.psyche, 4, 'the seeded ghost victim psyche is 4');
  const ghostHumSeed = Math.min(100, save.zersetzungRecords.filter((r) => r.targetId === ghostVictimId).reduce((n, r) => n + ((ZERSETZUNG_BY_ID[r.techniqueId] || {}).humiliation || 0), 0));
  assert.equal(ghostHumSeed, 70, 'the seeded humiliation ledger for the ghost victim is 70 (30+24+16)');
  say('ghost seed', { victimId: ghostVictimId, victimName: ghostVictimSeed.name, psyche: ghostVictimSeed.psyche, humiliation: ghostHumSeed });

  // -------------------------------------------------------------------------
  // 1c) Wave 121 - reload into a page that has NEVER mounted the 3D world.
  //     The 12:34 run (log /tmp/jungen-shadow-proof-121c.log) died at
  //     stage-open: clicking "3D Imperium" in the same page that had already
  //     mounted and unmounted the world at boot closed the CDP socket (1006).
  //     Quick Resume restores theater 'polity' from the autosave payload, so
  //     this page's one click on 3D Imperium after the strike is its first
  //     WebGL context. If Chrome still drops, that is the finding, not a pass.
  // -------------------------------------------------------------------------
  phase = 'polity-reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await sleep(500);
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the polity reload');
  await driver.clickButton(/^Quick Resume$/i);
  await sleep(1600);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the polity reload');
  await sleep(400);
  const worldMountedBeforeStrike = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]')));
  assert.equal(worldMountedBeforeStrike, false, 'the reloaded page must resume on Polity, not the 3D world');
  dom = await openPanel('after polity reload');
  save = await readSave();
  assert.equal(save.cycle, cycle0, 'the polity reload must not move the cycle');
  const ghostVictimReloaded = save.minds.find((m) => m.id === ghostVictimId);
  assert.ok(ghostVictimReloaded && ghostVictimReloaded.psyche === 4, 'the seeded ghost victim psyche 4 survives the reload');
  const ghostHumReloaded = Math.min(100, save.zersetzungRecords.filter((r) => r.targetId === ghostVictimId).reduce((n, r) => n + ((ZERSETZUNG_BY_ID[r.techniqueId] || {}).humiliation || 0), 0));
  assert.equal(ghostHumReloaded, 70, 'the seeded humiliation ledger survives the reload');
  say('polity reload', { worldMounted: worldMountedBeforeStrike, psyche: ghostVictimReloaded.psyche, humiliation: ghostHumReloaded });

  // -------------------------------------------------------------------------
  // 2) Roll the darkness die twice (6-12 each; the counter moves the seed on).
  // -------------------------------------------------------------------------
  phase = 'darkness-roll';
  const rollClick = await clickTestId('[data-testid="jungen-darkness-roll-' + JUNGE + '"]');
  assert.equal(rollClick, 'clicked', 'the darkness die button was not clickable');
  await driver.waitFor((id) => {
    const bar = document.querySelector('[data-testid="jungen-darkness-bar-' + id + '"]');
    return Boolean(bar && Number(bar.getAttribute('aria-valuenow')) > 0);
  }, 5000, 60, 'darkness did not rise after the roll', [JUNGE]);
  // The die roll reports through the App toast (role=status, auto-dismiss 4.2 s);
  // the strike palette's own notice only carries strike results. Read it at once.
  const rollToast = await cdp.evaluate(() => Array.from(document.querySelectorAll('[role="status"]')).map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim()).join(' | '));
  await sleep(1400); // autosave is debounced (~700 ms)
  const afterRoll = await readSave();
  const roll = afterRoll.junge.darkness;
  assert.ok(Number.isInteger(roll) && roll >= 6 && roll <= 12, 'darkness die must be 6..12, got ' + roll);
  assert.equal(afterRoll.junge.darknessRollCycle, cycle0, 'the roll is recorded for the current cycle');
  assert.equal(afterRoll.junge.darknessRollCount, 1, 'the first roll of the cycle records count 1');
  assert.equal(afterRoll.junge.operations.length, 0, 'the die roll writes no operations entry');
  assert.equal(afterRoll.dinarii, save.dinarii, 'the die roll costs nothing');
  assert.ok(rollToast.includes('rolls the darkness die: +' + roll + ' → ' + roll + '/100.'), 'roll toast: ' + rollToast);
  dom = await readDom();
  assert.equal(dom.junge.darknessNow, String(roll));
  assert.equal(dom.junge.darknessText, roll + '/100');
  // Current rule (jungeTargetOps.rollJungeDarkness): the die may be rolled
  // again in the same cycle; the per-cycle counter moves the seed on, so the
  // second roll is the next take off hashUnit(`${cycle}|${heirId}|junge-darkness-roll|1`).
  assert.equal(dom.rollDisabled.junge, false, 'the die stays open within the cycle');
  const secondRoll = 6 + Math.floor(hashUnit(cycle0 + '|' + JUNGE + '|junge-darkness-roll|1') * 7);
  const secondClick = await clickTestId('[data-testid="jungen-darkness-roll-' + JUNGE + '"]');
  assert.equal(secondClick, 'clicked', 'a second roll in the same cycle must be allowed');
  await driver.waitFor(({ id, before }) => {
    const bar = document.querySelector('[data-testid="jungen-darkness-bar-' + id + '"]');
    return Boolean(bar && Number(bar.getAttribute('aria-valuenow')) > before);
  }, 5000, 60, 'darkness did not rise after the second roll', [{ id: JUNGE, before: roll }]);
  await sleep(1400);
  const afterSecond = await readSave();
  const darkAfterRolls = afterSecond.junge.darkness;
  assert.equal(darkAfterRolls, roll + secondRoll, 'the second roll takes the next seed off the counter');
  assert.equal(afterSecond.junge.darknessRollCount, 2, 'the per-cycle roll counter advances');
  assert.equal(afterSecond.junge.darknessRollCycle, cycle0);
  assert.equal(afterSecond.junge.operations.length, 0);
  assert.equal(afterSecond.dinarii, save.dinarii);
  assert.equal((await readDom()).junge.darknessNow, String(darkAfterRolls));
  say('roll', { roll, secondRoll, darkAfterRolls, cycle: cycle0, toast: rollToast.slice(0, 120) });
  // -------------------------------------------------------------------------
  // 3) Advance the cycle through the HUD button + the real ledger digest.
  //    The school drills the Junge once; the rolled darkness persists.
  // -------------------------------------------------------------------------
  phase = 'advance-cycle';
  const hud = await clickTestId('[data-testid="hud-advance-cycle-btn"]');
  assert.equal(hud, 'clicked', 'hud-advance-cycle-btn missing/disabled');
  await sleep(400);
  const hadPreflight = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight) {
    const crossed = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (!b) return 'nobtn';
      b.click();
      return 'clicked';
    });
    assert.equal(crossed, 'clicked', 'preflight listed but no Cross the Cycle button');
    await sleep(300);
  }
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'Cycle ledger digest did not appear');
  const sealedLedger = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    const b = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Seal the Ledger$/i.test((x.textContent || '').trim()));
    if (!b) return 'nobtn';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(sealedLedger, 'clicked', 'Seal the Ledger button unavailable');
  await driver.waitFor(({ key, c0 }) => {
    try {
      const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
      return Number(c && c.cycle) > c0;
    } catch (e) { return false; }
  }, 12000, 100, 'autosave cycle did not advance after Seal the Ledger', [{ key: KEY, c0: cycle0 }]);
  await sleep(500);
  const afterCycle = await readSave();
  const cycle1 = afterCycle.cycle;
  assert.equal(cycle1, cycle0 + 1, 'exactly one cycle should pass');
  assert.equal(afterCycle.junge.trainingCycles, 3, 'the cycle drills the Junge once (2 -> 3)');
  assert.equal(afterCycle.junge.darkness, darkAfterRolls, 'cycle settle keeps the rolled darkness');
  assert.equal(afterCycle.junge.operations.length, 0);
  assert.equal(afterCycle.junge.darknessRollCycle, cycle0, 'the roll cycle stays last cycle until the next die is thrown');
  // The fresh cycle offers a new Imperial mission: its Briefing modal (fixed inset-0,
  // z-78) opens over the page and blocks pointer clicks on the theater nav. Answer
  // it as a player must (Accept -> Return), then prove the nav is really clickable.
  const settledOverlays = await settleCycleOverlays();
  assert.ok(settledOverlays.includes('accept-briefing'), 'cycle settle never offered the Imperial Briefing: ' + JSON.stringify(settledOverlays));
  assert.ok(settledOverlays.includes('return-from-briefing'), 'accepted briefing never offered Return to the Imperium: ' + JSON.stringify(settledOverlays));
  // Accepting the commission earns a deed: its Censor's Ledger cinematic covers the
  // screen with a canvas until it is dismissed (Skip / Escape after the first beat).
  const deedsSkipped = await dismissDeedCinematics();
  assert.ok(deedsSkipped >= 1, 'accepting the Imperial commission should open the Censor\'s Ledger deed cinematic');
  const navHit = await cdp.evaluate(() => {
    const tab = document.querySelector('[data-testid="nav-tab-world3d"]');
    if (!tab) return 'no-tab';
    const r = tab.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && tab.contains(hit) ? 'clear' : 'blocked by ' + (hit ? hit.tagName + ' ' + (hit.textContent || '').slice(0, 60) : 'null');
  });
  assert.equal(navHit, 'clear', 'an overlay still covers the theater nav: ' + navHit);
  const afterBriefing = await readSave();
  assert.equal(afterBriefing.cycle, cycle1, 'answering the briefing does not move the cycle again');
  assert.equal(afterBriefing.junge.trainingCycles, 3, 'answering the briefing does not drill the Junge');
  assert.equal(afterBriefing.junge.darkness, darkAfterRolls, 'answering the briefing does not touch darkness');
  say('cycle overlays', { settledOverlays, deedsSkipped });
  dom = await openPanel('after cycle');
  assert.equal(dom.junge.training, 'Drills 3/4');
  assert.equal(dom.junge.darknessNow, String(darkAfterRolls));
  assert.equal(dom.rollDisabled.junge, false, 'the die is available again in the new cycle');
  say('cycle', { cycle: cycle1, drills: afterCycle.junge.trainingCycles });

  // -------------------------------------------------------------------------
  // 4) Seal the next rite (Zersetzung): provenance, operation, darkness +18.
  // -------------------------------------------------------------------------
  phase = 'rite';
  assert.equal(dom.junge.nextRite && dom.junge.nextRite.kind, 'zersetzung');
  assert.match((dom.junge.nextRite && dom.junge.nextRite.text) || '', /Seal the Zersetzung rite · darkness \+18/);
  // Wave 120: a rite is sealed on a named target from the proof picker
  // (JungenOperationsPanel.tsx:287-300 — option value kind:id), never on the
  // Junge himself; until a target is named the button stays disabled.
  assert.equal(dom.ritePickDisabled, true, 'the rite button must wait for a named target');
  const mindIds = new Set(save.minds.map((m) => m.id));
  const riteChoices = dom.riteTargetOptions.filter((o) => o.value.startsWith('citizen:') && mindIds.has(o.value.slice('citizen:'.length)));
  assert.ok(riteChoices.length > 0, 'no citizen in the Zersetzung rite picker: ' + JSON.stringify(dom.riteTargetOptions.slice(0, 8)));
  const riteChoice = riteChoices[0];
  const riteTargetId = riteChoice.value.slice('citizen:'.length);
  const riteTargetName = riteChoice.text.split(' · ')[0];
  assert.notEqual(riteTargetId, JUNGE, 'a Junge cannot work a rite upon himself');
  await setSelect('jungen-rite-target-' + JUNGE, riteChoice.value);
  dom = await readDom();
  assert.equal(dom.ritePickDisabled, false, 'naming a target enables the rite button');
  const riteClick = await clickTestId('[data-testid="jungen-rite-next-' + JUNGE + '"]');
  assert.equal(riteClick, 'clicked', 'jungen-rite-next was not clickable with a named target');
  await driver.waitFor((id) => {
    const el = document.querySelector('[data-testid="jungen-mind-rite-zersetzung-' + id + '"]');
    return Boolean(el && el.getAttribute('data-rite-state') === 'sealed');
  }, 5000, 60, 'the Zersetzung rite did not seal in the DOM', [JUNGE]);
  await sleep(1400);
  const afterRite = await readSave();
  const darkAfterRite = darkAfterRolls + RITE_RISE.zersetzung;
  const z = afterRite.junge.mindRites.zersetzung;
  assert.ok(z, 'mindRites.zersetzung missing');
  assert.equal(z.sealed, true, 'mindRites.zersetzung.sealed');
  assert.equal(z.cycle, cycle1, 'the rite was sealed in the current cycle');
  assert.equal(z.targetId, riteTargetId, 'the sealed rite names the chosen target, not the Junge');
  assert.notEqual(z.targetId, JUNGE, 'the Wave 116 mirror-drill target is gone');
  assert.equal(z.beliefErosion, 0, 'the picker proof carries no beliefErosion (JungenOperationsPanel.tsx:239); the strike duel is where erosion is earned');
  for (const kind of ['torture', 'interrogation', 'splicing']) assert.equal(afterRite.junge.mindRites[kind], undefined, kind + ' must stay unsealed');
  assert.equal(afterRite.junge.operations.length, 1);
  const riteOp = afterRite.junge.operations[0];
  assert.equal(riteOp.kind, 'zersetzung');
  assert.equal(riteOp.success, true);
  assert.equal(riteOp.darknessDelta, RITE_RISE.zersetzung);
  assert.equal(riteOp.cycle, cycle1);
  assert.equal(riteOp.targetId, riteTargetId, 'the rite operation records the chosen target id');
  assert.equal(riteOp.targetName, riteTargetName, 'the rite operation records the chosen target name');
  assert.equal(riteOp.detail, 'Sealed the zersetzung rite.');
  assert.match(riteOp.id, /^jungen_rite_zersetzung_/);
  assert.equal(afterRite.junge.darkness, darkAfterRite);
  assert.equal(afterRite.junge.trainingCycles, 3, 'sealing a rite is not a drill cycle');
  dom = await readDom();
  assert.deepEqual(dom.junge.rites, { zersetzung: 'sealed', torture: 'unsealed', interrogation: 'unsealed', splicing: 'unsealed' });
  assert.equal(dom.junge.nextRite && dom.junge.nextRite.kind, 'torture');
  assert.match((dom.junge.nextRite && dom.junge.nextRite.text) || '', /Seal the .*Torture.* rite/i);
  assert.match((dom.junge.nextRite && dom.junge.nextRite.text) || '', /darkness \+12/);
  assert.equal(dom.junge.darknessNow, String(darkAfterRite));
  assert.equal(dom.junge.darknessText, darkAfterRite + '/100');
  assert.ok((dom.panelNotice || '').includes('seals the zersetzung rite. Darkness +18 → ' + darkAfterRite + '/100.'), 'panel notice: ' + dom.panelNotice);
  assert.match(dom.junge.text || '', /Ops: zersetzung ✓ /);
  assert.ok(afterRite.minds.some((m) => m.id === riteTargetId), 'the named rite target is a live campaign mind');
  say('rite', { zersetzung: { targetId: z.targetId, targetName: riteOp.targetName, cycle: z.cycle, beliefErosion: z.beliefErosion }, darkness: darkAfterRite });

  // -------------------------------------------------------------------------
  // 5) The Elite lands a strike on a real target: coin, cost, heat, ledger.
  // -------------------------------------------------------------------------
  phase = 'strike';
  const preStrike = await readSave();
  const dd0 = await readDom();
  assert.ok(preStrike.gang, 'seeded gang brother missing from the autosave');
  const mindIds2 = new Set(preStrike.minds.map((m) => m.id));
  const mindName = new Map(preStrike.minds.map((m) => [m.id, m.name]));
  // Only campaign minds (citizen agents) are Zersetzung targets for this proof;
  // other heirs are also valid targets in the engine, but the gang brother must
  // not be both witness and victim here. Targets the rite already named go last.
  const citizenTargets = dd0.eliteTargets
    .filter((t) => mindIds2.has(t.value))
    .sort((a, b) => (a.value === riteTargetId ? 1 : 0) - (b.value === riteTargetId ? 1 : 0));
  assert.ok(citizenTargets.length > 0, 'the Zersetzung palette lists no citizen target: ' + JSON.stringify(dd0.eliteTargets.slice(0, 6)));
  const techs = dd0.techniqueOptions.map((o) => ZERSETZUNG_BY_ID[o.value]).filter(Boolean);
  assert.equal(techs.length, 11, 'technique select options must map to the round table');
  // Predict the seeded coin up front (the same hashUnit the resolver uses):
  // cycle|heirId|targetId|zersetzung|techniqueId|attemptsBefore, fresh → 0.
  const predicted = [];
  for (const tech of techs) {
    for (const t of citizenTargets) {
      if (hashUnit(cycle1 + '|' + ELITE + '|' + t.value + '|zersetzung|' + tech.id + '|0') < tech.chance) predicted.push({ tech, target: t });
    }
  }
  predicted.sort((a, b) => (a.tech.id === DEFAULT_TECHNIQUE ? 1 : 0) - (b.tech.id === DEFAULT_TECHNIQUE ? 1 : 0));
  const plan = predicted.slice();
  for (const tech of techs) for (const t of citizenTargets) plan.push({ tech, target: t });
  const tried = [];
  let landed = null;
  for (const cand of plan) {
    const before = await readSave();
    const spent = before.elite.operations.filter((o) => o.kind === 'strike' && o.method === 'zersetzung' && o.cycle === cycle1 && o.targetId === cand.target.value).length;
    if (spent >= 2) continue; // ZERSETZUNG_TARGET_CYCLE_CAP = 2 per target per cycle, counted across all heirs
    if (before.dinarii < cand.tech.cost) { tried.push({ skipped: 'no-dinarii', technique: cand.tech.id, target: cand.target.value }); continue; }
    await setSelect('jungen-zersetzung-technique-' + ELITE, cand.tech.id);
    await setStrikeTarget(cand.target.value);
    await setSelect('jungen-gang-call-' + ELITE, GANG);
    const opsBefore = before.elite.operations.length;
    const strikeClick = await clickTestId('[data-testid="jungen-strike-zersetzung-' + ELITE + '"]');
    assert.equal(strikeClick, 'clicked', 'jungen-strike-zersetzung not clickable for ' + cand.tech.id + ' -> ' + cand.target.value);
    await driver.waitFor(({ key, id, n }) => {
      try {
        const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        const h = ((c && c.dynasty && c.dynasty.heirs) || []).find((x) => x.id === id);
        return (((h && h.jungen && h.jungen.operations) || []).length) > n;
      } catch (e) { return false; }
    }, 6000, 80, 'strike operation did not reach the autosave (' + cand.tech.id + ' -> ' + cand.target.value + ')', [{ key: KEY, id: ELITE, n: opsBefore }]);
    await sleep(200);
    const s = await readSave();
    const op = s.elite.operations[s.elite.operations.length - 1];
    tried.push({ technique: cand.tech.id, target: cand.target.value, success: op.success });
    if (op.success) { landed = { op, tech: cand.tech, target: cand.target, before, after: s }; break; }
  }
  assert.ok(landed, 'no Zersetzung landed on any target: ' + JSON.stringify(tried));
  const strikeOp = landed.op;
  const tech = landed.tech;
  const sAfter = landed.after;
  const targetName = strikeOp.targetName;
  assert.equal(targetName, mindName.get(strikeOp.targetId), 'the operation names the campaign mind');
  assert.equal(strikeOp.kind, 'strike');
  assert.equal(strikeOp.method, 'zersetzung', 'the resolved duel keeps method "zersetzung" through normalizeCampaign (saveSystem.ts:1662)');
  assert.equal(strikeOp.success, true);
  assert.equal(strikeOp.targetId, landed.target.value);
  assert.equal(strikeOp.cycle, cycle1);
  assert.equal(strikeOp.targetId, ghostVictimId, 'the landed strike is the predicted walking-ghost victim');
  assert.equal(strikeOp.darknessDelta, ZERSETZUNG_REWARD.darkness, 'a sealed Elite seals no extra rite: the strike adds exactly 10 darkness');
  assert.equal(strikeOp.heatDelta, ZERSETZUNG_REWARD.heat);
  assert.equal(strikeOp.detail, tech.name + ': landed against ' + targetName + ' (citizen).');
  const eliteBefore = landed.before.elite;
  assert.equal(sAfter.elite.darkness, eliteBefore.darkness + ZERSETZUNG_REWARD.darkness, 'elite darkness = before + 10');
  assert.equal(sAfter.elite.heat, (eliteBefore.heat || 0) + ZERSETZUNG_REWARD.heat, 'elite heat = before + 8');
  assert.equal(sAfter.gang.darkness, landed.before.gang.darkness + Math.round(ZERSETZUNG_REWARD.darkness * ZERSETZUNG_REWARD.gangShare), 'the gang brother takes a quarter of the strike darkness: round(10*0.25)=3');
  assert.equal(sAfter.dinarii, landed.before.dinarii - tech.cost, 'the purse pays the technique cost');
  assert.equal(sAfter.elite.operations.length, eliteBefore.operations.length + 1);
  for (const kind of RITE_ORDER) assert.deepEqual(sAfter.elite.mindRites[kind], eliteBefore.mindRites[kind], 'elite rite ' + kind + ' unchanged by the strike');
  assert.equal(sAfter.junge.operations.length, 1, 'the strike belongs to the elite, not the Junge');
  assert.equal(sAfter.junge.darkness, darkAfterRite);
  assert.equal(sAfter.elite.lastStrikeCycle[strikeOp.targetId], cycle1, 'the strike is recorded against the target this cycle');
  // The target's mind (psyche, humiliation) comes from the resolver's record.
  const victimBefore = landed.before.minds.find((m) => m.id === strikeOp.targetId);
  const victimAfter = sAfter.minds.find((m) => m.id === strikeOp.targetId);
  const psycheAfter = Math.max(0, victimBefore.psyche - tech.psycheHit);
  if (victimAfter) assert.equal(victimAfter.psyche, psycheAfter, 'target psyche = before - technique psycheHit');
  else assert.ok(victimBefore.psyche <= tech.psycheHit, 'a target can only leave the register when the technique takes the last of the psyche');
  const humBefore = Math.min(100, landed.before.zersetzungRecords.filter((r) => r.targetId === strikeOp.targetId).reduce((n, r) => n + ((ZERSETZUNG_BY_ID[r.techniqueId] || {}).humiliation || 0), 0));
  const humAfter = Math.min(100, humBefore + tech.humiliation);
  const ghost = psycheAfter <= 0 && humAfter >= 100;
  const removed = psycheAfter <= 0 && humAfter < 100;
  assert.equal(ghost, true, 'the seeded victim (psyche 4, humiliation 70) must end as a walking ghost');
  assert.equal(removed, false, 'a walking ghost stays in the register');
  const rec = sAfter.zersetzungRecords[0];
  assert.ok(rec, 'a landed Zersetzung writes a ZersetzungRecord');
  assert.equal(rec.techniqueId, tech.id, 'record keeps the chosen technique id');
  assert.equal(rec.techniqueName, tech.name);
  assert.equal(rec.targetId, strikeOp.targetId);
  assert.equal(rec.targetName, targetName);
  assert.equal(rec.cycle, cycle1);
  assert.equal(rec.summary, ghost ? tech.name + ' broke ' + targetName + ' into a walking ghost.' : removed ? tech.name + ' broke ' + targetName + '; the Asylum received the husk.' : tech.name + ' landed on ' + targetName + ': psyche ' + psycheAfter + '/100, humiliation ' + humAfter + '/100.');
  await driver.waitFor(() => (document.querySelector('[data-testid="jungen-strike-notice"]')?.textContent || '').includes(' lands '), 4000, 60, 'the strike notice did not report the landing');
  dom = await readDom();
  const strikeNotice = dom.strikeNotice || '';
  assert.ok(strikeNotice.includes(ELITE_NAME + ' lands ' + tech.name + ' upon ' + targetName + ': psyche ' + psycheAfter + '/100, humiliation ' + humAfter + '/100'), 'strike notice: ' + strikeNotice);
  assert.ok(strikeNotice.includes(GANG_NAME + ' stood with him (+2 turns, +25% erosion)'), 'gang witness line: ' + strikeNotice);
  assert.ok(strikeNotice.includes('a walking ghost, left in the street'), 'walking-ghost line in the strike notice: ' + strikeNotice);
  assert.ok(strikeNotice.includes('Darkness ' + sAfter.elite.darkness + '/100, heat ' + sAfter.elite.heat + '/100.'), 'strike notice tail: ' + strikeNotice);
  assert.ok((dom.elite.text || '').includes('Ops:') && (dom.elite.text || '').includes('strike ✓ ' + targetName), 'elite ledger line: ' + dom.elite.text);
  say('strike', { technique: tech.id, target: targetName, kind: rec.targetKind, psycheAfter, humAfter, ghost, removed, darkness: sAfter.elite.darkness, heat: sAfter.elite.heat, gangDarkness: sAfter.gang.darkness, tried });

  // The landed Zersetzung records a deed (recordDeed(next, 'zersetzung', ...),
  // zersetzungResolver.ts:665) and opens the Censor's Ledger deed cinematic
  // above Polity. Dismiss it the way a
  // player would before reading the panel, screenshotting or leaving the theater.
  phase = 'strike-deed';
  const strikeDeedSkipped = await dismissDeedCinematics();
  assert.ok(strikeDeedSkipped >= 1, 'a landed strike should open the deed cinematic for the brand it earns');
  const navHitAfterStrike = await cdp.evaluate(() => {
    const tab = document.querySelector('[data-testid="nav-tab-world3d"]');
    if (!tab) return 'no-tab';
    const r = tab.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && tab.contains(hit) ? 'clear' : 'blocked by ' + (hit ? hit.tagName + ' ' + (hit.textContent || '').slice(0, 60) : 'null');
  });
  assert.equal(navHitAfterStrike, 'clear', 'an overlay still covers the theater nav after the strike deed: ' + navHitAfterStrike);
  say('strike deed', { skipped: strikeDeedSkipped, nav: navHitAfterStrike });

  // -------------------------------------------------------------------------
  // 5b) Wave 121 - read the landed non-default strike with the called brother
  //      from the RENDERED citadel stage. onJungeStrike armed a one-shot stage
  //      request (src/App.tsx:4024-4042 -> openWorldStage :1260-1269); the
  //      world view exists only in the 3D theater (:4590-4591), so the
  //      player's click on "3D Imperium" is what lets animate() consume it
  //      (ImperiumWorld3DView.tsx:8814-8822). Every selector below is a
  //      data-testid that matches exactly one node - [data-stage-technique]
  //      would match two (banner root and chip). The victim seeded in 1b)
  //      had psyche 4 and humiliation 70, so the landed character_assassination
  //      left humiliation 100 and psyche 0 and the ghost chip must say so
  //      while the stage is at impact/hold (missionAudio.ts:32-40).
  // -------------------------------------------------------------------------
  phase = 'stage-open';
  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world-stage"]')), 25000, 80, 'the citadel stage did not open after the landed strike');
  await driver.waitFor(() => {
    const p = document.querySelector('[data-testid="world-stage"]')?.getAttribute('data-stage-phase');
    return p === 'impact' || p === 'hold';
  }, 9000, 16, 'the citadel stage never reached its impact/hold beat');
  const stageMid = await cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world-stage"]');
    if (!root) return null;
    const chip = (t) => {
      const el = document.querySelector('[data-testid="' + t + '"]');
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { text: (el.textContent || '').replace(/\s+/g, ' ').trim(), opacity: Number(cs.opacity), display: cs.display, visibility: cs.visibility, width: r.width, height: r.height };
    };
    const rr = root.getBoundingClientRect();
    return {
      phase: root.getAttribute('data-stage-phase'),
      school: root.getAttribute('data-stage-school'),
      method: root.getAttribute('data-stage-method'),
      target: root.getAttribute('data-stage-target'),
      targetName: root.getAttribute('data-stage-target-name'),
      rootOpacity: Number(getComputedStyle(root).opacity),
      rootWidth: rr.width,
      rootHeight: rr.height,
      technique: chip('world-stage-technique'),
      gang: chip('world-stage-gang'),
      ghost: chip('world-stage-ghost'),
      skip: Boolean(document.querySelector('[data-testid="world-stage-skip"]')),
      legacyRoom: Boolean(document.querySelector('[data-testid="madchen-strike-cinematic"]')),
      worldView: Boolean(document.querySelector('[data-testid="world3d-view"]')),
      qa: typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null,
    };
  });
  assert.ok(stageMid, 'world-stage is gone after the impact/hold wait');
  assert.ok(stageMid.phase === 'impact' || stageMid.phase === 'hold', 'stage must be read at impact/hold, got ' + stageMid.phase);
  assert.equal(stageMid.school, 'jungen');
  assert.equal(stageMid.method, 'zersetzung');
  assert.equal(stageMid.target, ghostVictimId);
  assert.equal(stageMid.targetName, ghostVictimName);
  assert.ok(stageMid.worldView, 'the stage must sit in the world view');
  assert.equal(stageMid.legacyRoom, false, 'no legacy private-room stage may open for a Junge Zersetzung');
  assert.ok(stageMid.rootWidth > 0 && stageMid.rootHeight > 0 && stageMid.rootOpacity > 0.5, 'world-stage banner is not visible: ' + JSON.stringify({ opacity: stageMid.rootOpacity, width: stageMid.rootWidth, height: stageMid.rootHeight }));
  const isVisible = (c) => Boolean(c && c.width > 0 && c.height > 0 && c.opacity > 0.5 && c.visibility !== 'hidden' && c.display !== 'none');
  assert.ok(isVisible(stageMid.technique), 'world-stage-technique is not visible: ' + JSON.stringify(stageMid.technique));
  assert.ok(isVisible(stageMid.gang), 'world-stage-gang is not visible: ' + JSON.stringify(stageMid.gang));
  assert.ok(isVisible(stageMid.ghost), 'world-stage-ghost is not visible: ' + JSON.stringify(stageMid.ghost));
  assert.ok(stageMid.technique.text.includes(tech.name) && stageMid.technique.text.includes(ghostVictimName), 'technique chip text: ' + stageMid.technique.text);
  assert.equal(stageMid.technique.text, tech.name + ' · ' + ghostVictimName);
  assert.ok(stageMid.gang.text.includes(GANG_NAME) && stageMid.gang.text.includes('stands with him'), 'gang chip text: ' + stageMid.gang.text);
  assert.equal(stageMid.gang.text, GANG_NAME + ' stands with him');
  assert.match(stageMid.ghost.text, /walking ghost/i, 'ghost chip text: ' + stageMid.ghost.text);
  assert.match(stageMid.ghost.text, /humiliation 100/i, 'ghost chip text: ' + stageMid.ghost.text);
  assert.ok(stageMid.skip, 'the stage skip control should exist while the stage runs');
  assert.ok(stageMid.qa && typeof stageMid.qa === 'object', 'window.__lexWorldStageQa() must be readable during the stage');
  assert.ok(stageMid.qa.phase === 'impact' || stageMid.qa.phase === 'hold', 'the QA probe reads the same beat: ' + stageMid.qa.phase);
  assert.ok(Array.isArray(stageMid.qa.pos) && stageMid.qa.pos.length === 3 && stageMid.qa.pos.every((n) => Number.isFinite(n)), 'the stage camera position is readable');
  assert.ok(Array.isArray(stageMid.qa.targetPos) && stageMid.qa.targetPos.length === 3 && stageMid.qa.targetPos.every((n) => Number.isFinite(n)), 'the stage target position is readable');
  say('stage mid', { phase: stageMid.phase, technique: stageMid.technique.text, gang: stageMid.gang.text, ghost: stageMid.ghost.text, opacity: stageMid.rootOpacity });

  phase = 'stage-restore';
  await driver.waitFor(() => document.querySelector('[data-testid="world-stage"]')?.getAttribute('data-stage-phase') === 'restored', 9000, 60, 'the citadel stage never reached restored');
  await sleep(450);
  const stageEnd = await cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world-stage"]');
    if (!root) return null;
    const read = (t) => (document.querySelector('[data-testid="' + t + '"]')?.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      phase: root.getAttribute('data-stage-phase'),
      rootOpacity: Number(getComputedStyle(root).opacity),
      technique: read('world-stage-technique'),
      gang: read('world-stage-gang'),
      ghost: read('world-stage-ghost'),
      skip: Boolean(document.querySelector('[data-testid="world-stage-skip"]')),
      qa: typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null,
    };
  });
  assert.ok(stageEnd, 'world-stage disappeared after restored');
  assert.equal(stageEnd.phase, 'restored');
  assert.equal(stageEnd.rootOpacity, 0, 'the banner fades out at restored');
  assert.equal(stageEnd.technique, tech.name + ' · ' + ghostVictimName, 'the technique chip stays readable in the DOM after restored');
  assert.equal(stageEnd.gang, GANG_NAME + ' stands with him', 'the gang chip stays readable after restored');
  assert.match(stageEnd.ghost, /walking ghost/i, 'the ghost chip stays readable after restored');
  assert.equal(stageEnd.skip, false, 'the skip control is gone at restored');
  assert.ok(stageEnd.qa && stageEnd.qa.phase === 'restored', 'the QA probe reads restored');
  say('stage restored', { opacity: stageEnd.rootOpacity, skip: stageEnd.skip });

  // -------------------------------------------------------------------------
  // 6) The Acta Diurna whisper check follows the save round-trip below:
  // in-session 3D remount after the strike killed the headless browser's CDP
  // socket in this environment (documented in lane-e-harness.md).

  // Screenshot evidence from the Polity panel before the reload.
  phase = 'screenshot';
  dom = await openPanel('before reload');
  await cdp.evaluate(() => { const p = document.querySelector('[data-testid="jungen-panel"]'); if (p) p.scrollIntoView({ block: 'start' }); });
  await sleep(500);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(SHOT, await cdp.captureScreenshot());
  say('screenshot', 'docs/screenshots/jungen-shadow-proof-live.png');

  // -------------------------------------------------------------------------
  // 7) Save round-trip: reload -> title -> Quick Resume -> answered state.
  // -------------------------------------------------------------------------
  phase = 'round-trip';
  const beforeReload = await readSave();
  assert.equal(beforeReload.junge.darkness, darkAfterRite);
  assert.equal(beforeReload.elite.darkness, sAfter.elite.darkness);
  await driver.resetAndBoot('', { clearStorage: false });
  say('round-trip', 'title screen reached');
  await sleep(500);
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume button did not appear on the title screen');
  say('round-trip', 'Quick Resume visible');
  await driver.clickButton(/^Quick Resume$/i);
  say('round-trip', 'clicked Quick Resume');
  await sleep(1800);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after Quick Resume');
  say('round-trip', 'campaign nav present');
  await sleep(500);
  dom = await openPanel('after Quick Resume');
  say('round-trip', 'panel reopened');
  const afterReload = await readSave();
  assert.equal(afterReload.cycle, cycle1, 'cycle survived the reload');
  assert.equal(afterReload.junge.darkness, darkAfterRite, 'the sealed-rite darkness persisted');
  assert.equal(afterReload.junge.operations.length, 1);
  assert.equal(afterReload.junge.graduated, false);
  assert.equal(afterReload.junge.trainingCycles, 3);
  const rz = afterReload.junge.mindRites.zersetzung;
  assert.ok(rz, 'mindRites.zersetzung missing after reload');
  assert.equal(rz.sealed, true);
  assert.equal(rz.cycle, cycle1);
  assert.equal(rz.targetId, riteTargetId, 'the chosen rite target survived the reload (never the Junge himself)');
  assert.equal(afterReload.junge.operations[0].targetName, riteTargetName, 'the rite target name survived the reload');
  assert.equal(afterReload.junge.darknessRollCycle, cycle0);
  assert.equal(afterReload.elite.darkness, sAfter.elite.darkness, 'elite darkness persisted');
  assert.equal(afterReload.elite.heat, sAfter.elite.heat, 'elite heat persisted');
  assert.equal(afterReload.elite.operations.length, sAfter.elite.operations.length);
  const reOp = afterReload.elite.operations[afterReload.elite.operations.length - 1];
  assert.equal(reOp.kind, 'strike');
  assert.equal(reOp.method, 'zersetzung', 'normalizeCampaign now keeps operation.method (saveSystem.ts:1662)');
  assert.equal(reOp.success, true);
  assert.equal(reOp.targetId, strikeOp.targetId);
  assert.equal(reOp.targetName, strikeOp.targetName);
  assert.equal(reOp.cycle, cycle1);
  assert.equal(reOp.darknessDelta, strikeOp.darknessDelta);
  assert.equal(reOp.heatDelta, strikeOp.heatDelta);
  assert.equal(reOp.detail, strikeOp.detail);
  assert.equal(afterReload.dinarii, sAfter.dinarii);
  assert.equal(afterReload.gang.darkness, sAfter.gang.darkness, 'the gang brother\'s darkness share persisted');
  assert.ok(afterReload.zersetzungRecords.length > 0 && afterReload.zersetzungRecords[0].techniqueId === tech.id, 'the ZersetzungRecord persisted with its technique');
  assert.equal(afterReload.junge.operations[0].kind, 'zersetzung');
  assert.equal(afterReload.junge.operations[0].id, riteOp.id);
  // Wave 116 found the normalizer dropped operation.method; Wave 120 restores
  // it, so the reloaded strike must still answer its method.
  say('reloaded operation method', String(reOp.method));
  assert.equal(dom.junge.darknessNow, String(darkAfterRite));
  assert.equal(dom.junge.darknessText, darkAfterRite + '/100');
  assert.equal(dom.junge.rites.zersetzung, 'sealed');
  assert.equal(dom.junge.rites.torture, 'unsealed');
  assert.equal(dom.junge.nextRite && dom.junge.nextRite.kind, 'torture');
  assert.equal(dom.junge.nextRite && dom.junge.nextRite.disabled, true, 'the next rite again waits for a named target after the reload');
  assert.equal(dom.junge.training, 'Drills 3/4');
  assert.ok((dom.elite.text || '').includes('strike ✓ ' + strikeOp.targetName), 'the strike ledger line must persist in the UI: ' + dom.elite.text);
  assert.equal(dom.elite.state, 'elite');
  // 6) After the reload, cross to the 3D theater and read the Acta Diurna.
  phase = 'acta';
  // The landed duel is Zersetzung, so the Acta whisper is its fixed ending
  // (jungenStory.ts:376-389 — jungenActaWhisperFor).
  const ending = 'is said to have turned on their friends.';
  const whisper = clipWhisper(WHISPER_PREFIX + strikeOp.targetName + ' ' + ending);
  // Wave 120: clicking the 3D Imperium tab after the reload kills the headless
  // browser's CDP socket (1006; twice in a row at this same step). So hand the
  // autosave over to a fresh browser and read the Acta there: boot, inject the
  // archive into the Save dialog exactly as the seed phase does, Load Autosave.
  const archiveRaw = await cdp.evaluate((key) => localStorage.getItem(key), KEY);
  assert.ok(archiveRaw && archiveRaw.length > 1000, 'the autosave archive must be readable before the hand-off');
  await driver.close();
  driver = await AppDriver.start({ build: false, swiftshader: process.env.SWIFTSHADER === '1' });
  cdp = driver.cdp;
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'the fresh-browser world3d-view did not mount');
  await sleep(400);
  phase = 'acta-handoff';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'the Save dialog did not open in the fresh browser');
  const handed = await cdp.evaluate(({ key, dialog, raw }) => {
    // The autosave was written from Polity, so payload.theater is 'polity':
    // loading it would unmount the 3D world we are standing in. Retarget the
    // loaded theater to world3d so the view stays mounted through the load.
    try {
      const archive = JSON.parse(raw);
      if (!archive || !archive.autosave || !archive.autosave.payload) return 'no-payload';
      archive.autosave.payload.theater = 'world3d';
      localStorage.setItem(key, JSON.stringify(archive));
    } catch (e) {
      return 'parse-error: ' + (e && e.message);
    }
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, raw: archiveRaw });
  assert.equal(handed, 'clicked', 'Load Autosave must be clickable in the fresh browser: ' + handed);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 60, 'the Save dialog did not close after Load Autosave');
  await sleep(800);
  phase = 'acta';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 15000, 60, 'the 3D world did not mount after the reload');
  // The Acta Diurna board renders only inside the dossier when the selected
  // entity is entity_acta_diurna (ImperiumWorld3DView.tsx:10294). Click the
  // roster row first: Wave 116 waited for the board before that click, an
  // order that can never pass (the CDP crash had always come first).
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-roster-entity_acta_diurna"]')), 8000, 60, 'the Acta Diurna roster row did not mount');
  await cdp.evaluate(() => { const row = document.querySelector('[data-testid="world3d-roster-entity_acta_diurna"]'); if (row) row.click(); });
  await driver.waitFor(() => document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') === 'entity_acta_diurna', 6000, 60, 'the Acta Diurna dossier did not open');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-acta-diurna"]')), 9000, 60, 'the Acta Diurna board did not mount after the dossier opened');
  await sleep(250);
  const acta = await cdp.evaluate(() => {
    // textContent, not innerText: CSS text-transform is presentation, not state.
    const lines = Array.from(document.querySelectorAll('[data-testid^="acta-diurna-line-"]')).map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim());
    return { lines, text: lines.join(' ') };
  });
  assert.equal(acta.lines.length, 5, 'mood/war/chronicle/dispatch + the Jungen whisper: ' + JSON.stringify(acta.lines));
  assert.ok(acta.lines.includes(whisper), 'the Acta lines must carry the landed strike whisper; got ' + JSON.stringify(acta.lines));
  assert.ok(acta.text.includes(whisper), 'the Acta block must print the whisper');
  assert.doesNotMatch(acta.text, /undefined|NaN|\[object Object\]/);
  say('acta', { lines: acta.lines.length, whisper });
  await driver.assertNoBrowserErrors('jungen-shadow-proof');
  say('round-trip', { cycle: afterReload.cycle, darkness: afterReload.junge.darkness, eliteDarkness: afterReload.elite.darkness, eliteHeat: afterReload.elite.heat });
  console.log('JUNGEN_SHADOW_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { const fi = driver.cdp?.fatalInfo; console.error('CDP FATAL', JSON.stringify({ message: fi?.message, signal: fi?.signal, code: fi?.code, stderrTail: String(fi?.stderrTail || '').slice(-1500) })); } catch (e) { /* ignore */ }
  try { console.error('BROWSER ERRORS', JSON.stringify(driver.cdp.getErrors()).slice(0, 4000)); } catch (e) { /* ignore */ }
  try { console.error('SAVE SNAPSHOT', JSON.stringify(await readSave()).slice(0, 1800)); } catch (e) { /* ignore */ }
  process.exitCode = 1;
} finally {
  try { await driver.close(); } catch (e) { /* ignore */ }
}
