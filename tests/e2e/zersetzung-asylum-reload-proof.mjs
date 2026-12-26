#!/usr/bin/env node
/**
 * Wave 192 — the Insane Asylum commitment survives a reload (W2-ZERSETZUNG-191-01).
 * Seeds the state the Wave 191 proof left behind: cycle 6, 18 records, heir
 * Octavius Vex at psyche 0 (Mental breakdown) already committed to the Insane
 * Asylum as inmate_6_heir_170 with his heirSnapshot, dynasty.heirs empty and
 * 454 DA. After Quick Resume: dynasty.heirs is still empty, the Insane Asylum
 * lists Octavius Vex at psyche 0 (Mental breakdown), and the Overview ledger
 * still reads "Zersetzung Ledger18 records · showing newest 8" with the
 * breaking strike record first (10→0, committed to the Insane Asylum).
 * New screenshots: docs/screenshots/wave-192-ledger-after-reload.png,
 * docs/screenshots/wave-192-house-no-heirs-after-reload.png,
 * docs/screenshots/wave-192-asylum-after-reload.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-asylum-reload-proof.mjs
 * Wave 193 — the reloaded asylum row accepts care (W2-ZERSETZUNG-192-01).
 * After Quick Resume: click REHABILITATE on inmate_6_heir_170 → psyche 0→30,
 * criminalRecord 20→5, lastCareCycle 6, psychState steady, ethicalScore +2,
 * 454 DA unchanged; the button goes disabled with the 'Already received care
 * this cycle.' title, and a forced second click is refused with that toast.
 * New screenshots: docs/screenshots/wave-193-asylum-rehabilitated.png,
 * docs/screenshots/wave-193-asylum-care-refused.png.
 * Wave 194 — care survives a reload (W2-ZERSETZUNG-193-01).
 * After REHABILITATE (psyche 30, criminalRecord 5, lastCareCycle 6) a second
 * Quick Resume still reads psyche 30 · Steady — no arena effect and leaves
 * REHABILITATE disabled with the 'Already received care this cycle.' title.
 * New screenshot: docs/screenshots/wave-194-asylum-care-after-reload.png.
 * Wave 195 — care reopens on the next cycle (W2-ZERSETZUNG-194-01).
 * After the reloads, advance 6 → 7 through the HUD and the digest; the
 * Insane Asylum card offers REHABILITATE again and a second session takes
 * psyche 30 → 60, criminalRecord 5 → 0, lastCareCycle 7, ethicalScore +2.
 * New screenshot: docs/screenshots/wave-195-asylum-recare-cycle7.png.
 * Wave 196 — the cycle-7 care survives a reload (W2-ZERSETZUNG-195-01).
 * A third Quick Resume still reads psyche 60, criminalRecord 0, lastCareCycle 7,
 * psychState steady, ethicalScore 40; the asylum card text and the disabled
 * REHABILITATE title are unchanged.
 * New screenshot: docs/screenshots/wave-196-asylum-recare-after-reload.png.
 * Finishes in ~25 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-189-heir-2of2-after-reload.png');
const SHOT_LEDGER = SHOT('wave-189-ledger-after-reload.png');
const SHOT_REFUSED = SHOT('wave-189-refused-after-reload.png');
const SHOT_HEIR_RESET = SHOT('wave-190-heir-count-reset-cycle6.png');
const SHOT_LEDGER_CYCLE6 = SHOT('wave-190-ledger-after-cycle6.png');
const SHOT_HEIR_BEFORE_BREAK = SHOT('wave-191-heir-zero-cycle6.png');
const SHOT_HOUSE_EMPTY = SHOT('wave-191-house-no-heirs.png');
const SHOT_ASYLUM = SHOT('wave-191-asylum-commitment.png');
const SHOT_LEDGER_BREAK = SHOT('wave-191-ledger-after-break.png');
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const FLIP_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator's Commission adds +2 psyche.";
const STRIKE_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator's Commission adds +2 psyche.";
const STRIKE2_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.";
const STRIKE3_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 70→60, Paranoia). The Speculator's Commission adds +2 psyche.";
const STRIKE4_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 60→50, Paranoia). The Speculator's Commission adds +2 psyche.";
const STRIKE5_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 50→40, Paranoid delusions). The Speculator's Commission adds +2 psyche.";
const STRIKE6_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 40→30, Paranoid delusions). The Speculator's Commission adds +2 psyche.";
const STRIKE7_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 30→20, Mental breakdown). The Speculator's Commission adds +2 psyche.";
const STRIKE8_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 20→10, Mental breakdown). The Speculator's Commission adds +2 psyche.";
const STRIKE9_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 10→0, Mental breakdown, committed to the Insane Asylum). The Speculator's Commission adds +2 psyche.";
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_THREE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FOUR_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FIVE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_SIX_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const PROBES = Array.from({ length: 8 }, (_, i) => (i === 6 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_TWO_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 6 — Time Is a Circle against agent Aurelia-VII (psyche 94→93).',
} : i === 4 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_FOUR_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 4 — Time Is a Circle against agent Aurelia-VII (psyche 96→95).',
} : i === 5 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_THREE_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 5 — Time Is a Circle against agent Aurelia-VII (psyche 95→94).',
} : i === 3 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_FIVE_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 3 — Time Is a Circle against agent Aurelia-VII (psyche 97→96).',
} : i === 2 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_SIX_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 2 — Time Is a Circle against agent Aurelia-VII (psyche 98→97).',
} : {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: HEIR_ID,
  targetKind: 'heir',
  targetName: HEIR_NAME,
  cycle: 8 - i,
  summary: 'Ledger boundary probe ' + i + ' — Time Is a Circle against your kin Octavius Vex (psyche ' + (100 - i) + '→' + (99 - i) + ').',
}));
const FLIP_RECORD = {
  id: 'zers_1_8', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 1, summary: FLIP_SUMMARY,
};
const RESET_STRIKE_RECORD = {
  id: 'zers_2_9', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 2, summary: STRIKE_SUMMARY,
};
const STRIKE2_RECORD = {
  id: 'zers_2_10', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 2, summary: STRIKE2_SUMMARY,
};
const STRIKE3_RECORD = {
  id: 'zers_3_11', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 3, summary: STRIKE3_SUMMARY,
};
const STRIKE4_RECORD = {
  id: 'zers_3_12', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 3, summary: STRIKE4_SUMMARY,
};
const STRIKE5_RECORD = {
  id: 'zers_4_13', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 4, summary: STRIKE5_SUMMARY,
};
const STRIKE6_RECORD = {
  id: 'zers_4_14', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 4, summary: STRIKE6_SUMMARY,
};
const STRIKE7_RECORD = {
  id: 'zers_5_15', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 5, summary: STRIKE7_SUMMARY,
};
const STRIKE8_RECORD = {
  id: 'zers_5_16', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 5, summary: STRIKE8_SUMMARY,
};
// The state the Wave 188 proof left behind: cycle 5, 17 records, heir at 2/2, psyche 10 (Mental breakdown), affinity -100, 771 DA.
const START_RECORDS = [STRIKE8_RECORD, STRIKE7_RECORD, STRIKE6_RECORD, STRIKE5_RECORD, STRIKE4_RECORD, STRIKE3_RECORD, STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
const STRIKE9_RECORD = {
  id: 'zers_6_17', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 6, summary: STRIKE9_SUMMARY,
};
const STATE_RECORDS = [STRIKE9_RECORD, ...START_RECORDS];
const INMATE_ID = 'inmate_6_heir_170';
const HEIR_SNAPSHOT = {
  id: HEIR_ID, name: HEIR_NAME, gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
  isDesignatedHeir: false, tutoringLevel: 0, affinity: -100,
  politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
  willingToJoinMission: true, psyche: 10, disorder: 'Mental breakdown',
};
const INMATE = {
  id: INMATE_ID, name: HEIR_NAME, originKind: 'heir', originId: HEIR_ID,
  psyche: 0, disorder: 'Mental breakdown', criminalRecord: 20,
  institutionalized: true, enslaved: false, tortured: false,
  committedCycle: 6, heirSnapshot: HEIR_SNAPSHOT,
};
const SHOT_LEDGER_192 = SHOT('wave-192-ledger-after-reload.png');
const SHOT_HOUSE_192 = SHOT('wave-192-house-no-heirs-after-reload.png');
const SHOT_ASYLUM_192 = SHOT('wave-192-asylum-after-reload.png');
const SHOT_CARED_193 = SHOT('wave-193-asylum-rehabilitated.png');
const SHOT_CARE_REFUSED_193 = SHOT('wave-193-asylum-care-refused.png');
const SHOT_CARE_RELOADED_194 = SHOT('wave-194-asylum-care-after-reload.png');
const SHOT_RECARED_195 = SHOT('wave-195-asylum-recare-cycle7.png');
const SHOT_RECARED_RELOAD_196 = SHOT('wave-196-asylum-recare-after-reload.png');
let phase = 'boot';


const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissDeed = async () => {
    const present = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (!present) return 'absent';
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="deed-cinematic-skip"]')) || Boolean(document.querySelector('[data-testid="deed-cinematic-close"]:not(:disabled)')), 3000, 50, 'the deed cinematic never offered a skip or close control');
    const action = await cdp.evaluate(() => {
      const skip = document.querySelector('[data-testid="deed-cinematic-skip"]');
      if (skip && !skip.disabled) { skip.click(); return 'skipped'; }
      const close = document.querySelector('[data-testid="deed-cinematic-close"]');
      if (close && !close.disabled) { close.click(); return 'closed'; }
      return 'no-control';
    });
    assert.notEqual(action, 'no-control', 'the deed cinematic offers a skip or close control');
    await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'the deed cinematic did not close');
    return action;
  };

  const clickTechnique = async (id, label) => cdp.evaluate(({ id, label }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === label);
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id, label });

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const captureCount = async (id, file) => {
    const scrolled = await cdp.evaluate(({ id }) => {
      const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
    }, { id });
    assert.equal(scrolled, 'clear', 'the Zersetzung count line is the visible top element for ' + id + ': ' + scrolled);
    await sleep(200);
    await writeFile(file, await cdp.captureScreenshot());
    say('screenshot', path.basename(file));
  };



  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, records, inmate }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.cycle = 6;
    c.dinarii = 454;
    c.zersetzungRecords = records;
    c.dynasty = { ...(c.dynasty || {}), heirs: [] };
    c.asylumInmates = [inmate];
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, records: STATE_RECORDS, inmate: INMATE });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const readState = async () => cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const rs = c.zersetzungRecords || [];
    const inmate = (c.asylumInmates || []).find((i) => i.originKind === 'heir' && i.originId === id) || null;
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      records: rs.length, thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      heirs: (c.dynasty?.heirs || []).length,
      firstId: rs[0] ? rs[0].id : null, lastId: rs[rs.length - 1] ? rs[rs.length - 1].id : null,
      firstSummary: rs[0] ? rs[0].summary : null,
      asylumCount: (c.asylumInmates || []).length,
      inmate: inmate ? {
        id: inmate.id, name: inmate.name, originKind: inmate.originKind, originId: inmate.originId,
        psyche: inmate.psyche, disorder: inmate.disorder, criminalRecord: inmate.criminalRecord,
        institutionalized: inmate.institutionalized, enslaved: inmate.enslaved, tortured: inmate.tortured,
        committedCycle: inmate.committedCycle, hasSnapshot: Boolean(inmate.heirSnapshot),
        snapshotName: inmate.heirSnapshot ? inmate.heirSnapshot.name : null,
      } : null,
    };
  }, { key: KEY, id: HEIR_ID });

  const pre = await readState();
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 6, 'the seed starts in cycle 6');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.dinarii, 454, 'the seed carries 454 DA');
  assert.equal(pre.records, 18, 'the seed writes the eighteen records the Wave 191 proof left behind');
  assert.equal(pre.thisCycle, 2, 'two cycle-6 records exist at the start (one breaking heir strike, one agent probe)');
  assert.equal(pre.heirThisCycle, 1, 'the heir has one cycle-6 strike on record');
  assert.equal(pre.heirs, 0, 'the broken heir is not in dynasty.heirs in the seed');
  assert.equal(pre.firstId, 'zers_6_17');
  assert.equal(pre.lastId, 'zers_170_7');
  assert.equal(pre.firstSummary, STRIKE9_SUMMARY);
  assert.equal(pre.asylumCount, 1);
  assert.ok(pre.inmate, 'the seed includes the asylum inmate');
  assert.equal(pre.inmate.id, INMATE_ID);
  assert.equal(pre.inmate.name, HEIR_NAME);
  assert.equal(pre.inmate.originKind, 'heir');
  assert.equal(pre.inmate.originId, HEIR_ID);
  assert.equal(pre.inmate.psyche, 0);
  assert.equal(pre.inmate.disorder, 'Mental breakdown');
  assert.equal(pre.inmate.criminalRecord, 20);
  assert.equal(pre.inmate.institutionalized, true);
  assert.equal(pre.inmate.enslaved, false);
  assert.equal(pre.inmate.tortured, false);
  assert.equal(pre.inmate.committedCycle, 6);
  assert.equal(pre.inmate.hasSnapshot, true);
  assert.equal(pre.inmate.snapshotName, HEIR_NAME);
  say('seeded', JSON.stringify({ cycle: pre.cycle, dinarii: pre.dinarii, records: pre.records, heirs: pre.heirs, asylum: pre.asylumCount, inmate: pre.inmate.id, psyche: pre.inmate.psyche }));

  phase = 'reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  say('reloaded');

  phase = 'reloaded-state';
  const after = await readState();
  assert.ok(after, 'the reloaded campaign is readable from the autosave');
  assert.equal(after.cycle, 6, 'the reload keeps cycle 6');
  assert.equal(after.dinarii, 454, '454 DA survive the reload');
  assert.equal(after.records, 18, 'eighteen records survive the reload');
  assert.equal(after.thisCycle, 2, 'thisCycle 2 survives the reload');
  assert.equal(after.heirThisCycle, 1, 'heirThisCycle 1 survives the reload');
  assert.equal(after.heirs, 0, 'dynasty.heirs is still empty after the reload');
  assert.equal(after.firstId, 'zers_6_17', 'the breaking strike is still first after the reload');
  assert.equal(after.lastId, 'zers_170_7', 'the oldest boundary probe is still last after the reload');
  assert.equal(after.firstSummary, STRIKE9_SUMMARY, 'the break summary survives the reload');
  assert.equal(after.asylumCount, 1, 'the asylum still lists one inmate after the reload');
  assert.ok(after.inmate, 'the asylum inmate survives the reload');
  assert.equal(after.inmate.id, INMATE_ID);
  assert.equal(after.inmate.name, HEIR_NAME);
  assert.equal(after.inmate.originKind, 'heir');
  assert.equal(after.inmate.originId, HEIR_ID);
  assert.equal(after.inmate.psyche, 0, 'the inmate psyche 0 survives the reload');
  assert.equal(after.inmate.disorder, 'Mental breakdown', 'the disorder survives the reload');
  assert.equal(after.inmate.criminalRecord, 20);
  assert.equal(after.inmate.institutionalized, true);
  assert.equal(after.inmate.enslaved, false);
  assert.equal(after.inmate.tortured, false);
  assert.equal(after.inmate.committedCycle, 6, 'the commitment cycle 6 survives the reload');
  assert.equal(after.inmate.hasSnapshot, true, 'the heirSnapshot survives the reload');
  assert.equal(after.inmate.snapshotName, HEIR_NAME);
  say('reloaded state', JSON.stringify({ cycle: after.cycle, dinarii: after.dinarii, records: after.records, heirs: after.heirs, asylum: after.asylumCount, inmate: after.inmate.id, psyche: after.inmate.psyche, disorder: after.inmate.disorder }));

  phase = 'reloaded-ledger';
  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-overview"]')), 8000, 80, 'the Polity subtabs did not appear after the reload');
  const wentOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the reload');
  await dismissToast();
  await cdp.evaluate(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); if (d && !d.open) { const s = d.querySelector('summary'); if (s) s.click(); } });
  await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the reload');
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the reloaded Overview Zersetzung Ledger is readable');
  assert.equal(ledger.summary, 'Zersetzung Ledger18 records · showing newest 8', 'the eighteen-record summary survives the reload: ' + ledger.summary);
  assert.equal(ledger.rows.length, SLICE, 'the reloaded ledger still renders eight rows');
  const EXPECTED = [STRIKE9_SUMMARY, STRIKE8_SUMMARY, STRIKE7_SUMMARY, STRIKE6_SUMMARY, STRIKE5_SUMMARY, STRIKE4_SUMMARY, STRIKE3_SUMMARY, STRIKE2_SUMMARY];
  EXPECTED.forEach((s, i) => assert.ok(ledger.rows[i].includes(s), 'reloaded ledger row ' + i + ' is the expected summary: ' + ledger.rows[i].slice(0, 160)));
  assert.equal(ledger.rows[0].includes('committed to the Insane Asylum'), true, 'row 0 gives the asylum commitment after the reload');
  assert.equal(ledger.text.includes('Ledger boundary probe'), false, 'all boundary probes are out of the 18-record slice after the reload');
  assert.deepEqual(ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['6', '5', '5', '4', '4', '3', '3', '2'], 'the reloaded ledger row cycles are unchanged');
  say('reloaded ledger', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'reloaded-ledger-shot';
  const ledgerShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(ledgerShown, 'clear', 'the reloaded Zersetzung Ledger is the visible top element: ' + ledgerShown);
  await sleep(200);
  await writeFile(SHOT_LEDGER_192, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER_192));

  phase = 'reloaded-house';
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear after the reload');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor(() => (document.body.innerText || '').includes('No heirs inscribed yet'), 5000, 60, 'the empty House & Heirs text did not appear after the reload');
  const house = await cdp.evaluate(() => ({
    heirCards: document.querySelectorAll('[data-testid="domus-heir-card"]').length,
    noHeirs: Array.from(document.querySelectorAll('p')).some((el) => (el.textContent || '').includes('No heirs inscribed yet')),
    countLineGone: !document.querySelector('[data-testid="zersetzung-count-heir_170"]'),
  }));
  assert.equal(house.heirCards, 0, 'no domus heir cards remain after the reload');
  assert.equal(house.noHeirs, true, 'House & Heirs shows the empty-heir message after the reload');
  assert.equal(house.countLineGone, true, 'the broken heir has no Zersetzung count line after the reload');
  say('house after reload', JSON.stringify(house));

  phase = 'reloaded-house-shot';
  const houseShown = await cdp.evaluate(() => {
    const p = Array.from(document.querySelectorAll('p')).find((el) => (el.textContent || '').includes('No heirs inscribed yet'));
    if (!p) return 'missing';
    p.scrollIntoView({ block: 'center' });
    const r = p.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === p || p.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(houseShown, 'clear', 'the empty House & Heirs message is visible: ' + houseShown);
  await sleep(200);
  await writeFile(SHOT_HOUSE_192, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_HOUSE_192));

  phase = 'reloaded-asylum';
  const wentCitizens = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizens, true, 'the Citizens subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]')), 6000, 60, 'the committed heir card did not appear in the Insane Asylum after the reload');
  await dismissToast();
  const asylum = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]');
    const h3 = Array.from(document.querySelectorAll('h3')).find((x) => (x.textContent || '').includes('Insane Asylum'));
    return {
      heading: h3 ? (h3.textContent || '').replace(/\s+/g, ' ').trim() : null,
      text: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      psychState: el ? el.getAttribute('data-psych-state') : null,
      cards: document.querySelectorAll('[data-testid^="inmate-psych-state-"]').length,
      hasMentalBreakdown: (document.body.innerText || '').includes('Mental breakdown'),
    };
  });
  assert.ok(asylum.heading && asylum.heading.includes('Insane Asylum (1)'), 'the reloaded Insane Asylum heading reports one inmate: ' + asylum.heading);
  assert.ok(asylum.text && asylum.text.includes('psyche 0'), 'the reloaded committed heir card reads psyche 0: ' + asylum.text);
  assert.equal(asylum.cards, 1, 'the reloaded asylum renders exactly one inmate card');
  assert.equal(asylum.hasMentalBreakdown, true, 'the reloaded asylum card still shows Mental breakdown');
  say('asylum', JSON.stringify(asylum));

  phase = 'reloaded-asylum-shot';
  const asylumShown = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]');
    if (!el) return 'missing';
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(asylumShown, 'clear', 'the reloaded Insane Asylum heir card is visible: ' + asylumShown);
  await sleep(200);
  await writeFile(SHOT_ASYLUM_192, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_ASYLUM_192));

  console.log('WAVE192_ZERSETZUNG_ASYLUM_RELOAD_PROOF_OK');

  phase = 'care-before';
  const readCare = async () => cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const i = (c.asylumInmates || []).find((x) => x.id === id) || null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, ethicalScore: c.ethicalScore,
      records: (c.zersetzungRecords || []).length,
      asylumCount: (c.asylumInmates || []).length,
      inmate: i ? {
        psyche: i.psyche, criminalRecord: i.criminalRecord,
        lastCareCycle: i.lastCareCycle === undefined ? null : i.lastCareCycle,
        psychState: i.psychState === undefined ? null : i.psychState,
        disorder: i.disorder, enslaved: i.enslaved, tortured: i.tortured,
        institutionalized: i.institutionalized, committedCycle: i.committedCycle,
        hasSnapshot: Boolean(i.heirSnapshot),
      } : null,
    };
  }, { key: KEY, id: INMATE_ID });

  const readCareUi = async () => cdp.evaluate((id) => {
    const b = document.querySelector('[data-testid="inmate-rehabilitate-' + id + '"]');
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    return {
      hasButton: Boolean(b),
      disabled: b ? b.disabled : null,
      title: b ? b.title : null,
      text: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      psychState: el ? el.getAttribute('data-psych-state') : null,
    };
  }, INMATE_ID);

  const careBefore = await readCare();
  assert.ok(careBefore && careBefore.inmate, 'the reloaded asylum inmate is readable before care');
  assert.equal(careBefore.cycle, 6, 'care starts in cycle 6');
  assert.equal(careBefore.dinarii, 454, 'care starts from 454 DA');
  assert.equal(careBefore.records, 18, 'care starts with the 18-record ledger');
  assert.equal(careBefore.inmate.psyche, 0, 'the reloaded inmate starts at psyche 0');
  assert.equal(careBefore.inmate.criminalRecord, 20, 'the reloaded inmate starts at criminalRecord 20');
  assert.equal(careBefore.inmate.lastCareCycle, null, 'the reloaded inmate has not been cared for this cycle');
  const careUiBefore = await readCareUi();
  assert.equal(careUiBefore.hasButton, true, 'the reloaded asylum card offers REHABILITATE');
  assert.equal(careUiBefore.disabled, false, 'REHABILITATE is enabled before care');
  assert.ok(careUiBefore.text.includes('psyche 0'), 'the reloaded card reads psyche 0 before care: ' + careUiBefore.text);
  say('care before', JSON.stringify({ psyche: careBefore.inmate.psyche, criminalRecord: careBefore.inmate.criminalRecord, ethicalScore: careBefore.ethicalScore, lastCareCycle: careBefore.inmate.lastCareCycle, disabled: careUiBefore.disabled }));

  phase = 'rehabilitate';
  const careClick = await cdp.evaluate((id) => {
    const b = document.querySelector('[data-testid="inmate-rehabilitate-' + id + '"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, INMATE_ID);
  assert.equal(careClick, 'clicked', 'REHABILITATE was clicked after the reload: ' + careClick);
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const i = c && (c.asylumInmates || []).find((x) => x.id === id);
    return Boolean(i && i.psyche === 30 && i.lastCareCycle === 6);
  }, 6000, 60, 'the REHABILITATE state (psyche 30, lastCareCycle 6) was not saved', [{ key: KEY, id: INMATE_ID }]);
  const careDeed = await dismissDeed();
  say('deed after care', careDeed);

  const careAfter = await readCare();
  assert.ok(careAfter && careAfter.inmate, 'the asylum inmate is readable after care');
  assert.equal(careAfter.inmate.psyche, 30, 'psyche 0 → 30 after REHABILITATE');
  assert.equal(careAfter.inmate.criminalRecord, 5, 'criminalRecord 20 → 5 after REHABILITATE');
  assert.equal(careAfter.inmate.lastCareCycle, 6, 'lastCareCycle 6 is stamped after care');
  assert.equal(careAfter.inmate.psychState, 'steady', 'psychState is steady after care');
  assert.equal(careAfter.inmate.disorder, 'Mental breakdown', 'the disorder label is unchanged by care');
  assert.equal(careAfter.inmate.enslaved, false, 'care does not enslave the inmate');
  assert.equal(careAfter.inmate.institutionalized, true, 'the inmate stays in the ward after care');
  assert.equal(careAfter.inmate.committedCycle, 6, 'the committedCycle stays 6 after care');
  assert.equal(careAfter.inmate.hasSnapshot, true, 'the heirSnapshot survives care');
  assert.equal(careAfter.ethicalScore, careBefore.ethicalScore + 2, 'care raises ethicalScore by 2');
  assert.equal(careAfter.dinarii, 454, 'care costs no denarii');
  assert.equal(careAfter.records, 18, 'care writes no Zersetzung record');
  assert.equal(careAfter.asylumCount, 1, 'care leaves one inmate in the ward');
  await driver.waitFor((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); return Boolean(el && (el.textContent || '').includes('psyche 30')); }, 4000, 60, 'the card did not re-render at psyche 30', [INMATE_ID]);
  const careUiAfter = await readCareUi();
  assert.equal(careUiAfter.disabled, true, 'REHABILITATE is disabled after care');
  assert.equal(careUiAfter.title, 'Already received care this cycle.', 'the disabled control says why');
  assert.equal(careUiAfter.psychState, 'steady', 'the card data-psych-state is steady after care');
  assert.ok(careUiAfter.text.includes('psyche 30'), 'the card now reads psyche 30: ' + careUiAfter.text);
  assert.equal(careUiAfter.text.includes('Steady'), true, 'the card reads Steady after care');
  say('care after', JSON.stringify({ psyche: careAfter.inmate.psyche, criminalRecord: careAfter.inmate.criminalRecord, lastCareCycle: careAfter.inmate.lastCareCycle, psychState: careAfter.inmate.psychState, ethicalScore: careAfter.ethicalScore, dinarii: careAfter.dinarii, disabled: careUiAfter.disabled, title: careUiAfter.title }));

  phase = 'rehabilitated-shot';
  await cdp.evaluate((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, INMATE_ID);
  await sleep(300);
  const caredShown = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered:' + (hit ? hit.tagName + ' ' + String(hit.className || '').slice(0, 80) : 'null');
  }, INMATE_ID);
  assert.equal(caredShown, 'clear', 'the cared-for asylum card is visible: ' + caredShown);
  await sleep(200);
  await writeFile(SHOT_CARED_193, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_CARED_193));

  phase = 'care-refusal';
  const blockedClick = await cdp.evaluate((id) => {
    const b = document.querySelector('[data-testid="inmate-rehabilitate-' + id + '"]');
    if (!b) return 'missing';
    const wasDisabled = b.disabled;
    b.click();
    return wasDisabled ? 'disabled-blocked' : 'clicked';
  }, INMATE_ID);
  assert.equal(blockedClick, 'disabled-blocked', 'the disabled REHABILITATE button blocks a second click: ' + blockedClick);
  await sleep(250);
  const careBlocked = await readCare();
  assert.equal(careBlocked.inmate.psyche, 30, 'the blocked second click leaves psyche at 30');
  assert.equal(careBlocked.inmate.criminalRecord, 5, 'the blocked second click leaves criminalRecord at 5');
  assert.equal(careBlocked.inmate.lastCareCycle, 6, 'the blocked second click leaves lastCareCycle at 6');

  // The disabled button is the UI guard. To exercise the engine guard behind it,
  // invoke the same React click handler directly (a DOM click on a disabled button is ignored).
  const forcedClick = await cdp.evaluate((id) => {
    const btn = document.querySelector('[data-testid="inmate-rehabilitate-' + id + '"]');
    if (!btn) return 'missing';
    const key = Object.keys(btn).find((k) => k.startsWith('__reactProps$'));
    if (!key) return 'no-react-props';
    const handler = btn[key] && btn[key].onClick;
    if (typeof handler !== 'function') return 'no-handler';
    handler({});
    return 'invoked';
  }, INMATE_ID);
  assert.equal(forcedClick, 'invoked', 'the engine guard was reachable through the REHABILITATE handler: ' + forcedClick);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes('Already received care this cycle.')), 4000, 60, 'the refused second care did not show the already-cared toast');
  const careRefused = await readCare();
  assert.equal(careRefused.inmate.psyche, 30, 'the refused second care leaves psyche at 30');
  assert.equal(careRefused.inmate.criminalRecord, 5, 'the refused second care leaves criminalRecord at 5');
  assert.equal(careRefused.inmate.lastCareCycle, 6, 'the refused second care leaves lastCareCycle at 6');
  assert.equal(careRefused.ethicalScore, careAfter.ethicalScore, 'the refused second care leaves ethicalScore unchanged');
  assert.equal(careRefused.records, 18, 'the refused second care writes no record');
  const careUiRefused = await readCareUi();
  assert.equal(careUiRefused.disabled, true, 'REHABILITATE is disabled again after the refused call');
  say('care refusal', JSON.stringify({ psyche: careRefused.inmate.psyche, criminalRecord: careRefused.inmate.criminalRecord, lastCareCycle: careRefused.inmate.lastCareCycle, disabled: careUiRefused.disabled, toast: 'Already received care this cycle.' }));

  phase = 'care-refusal-shot';
  await cdp.evaluate((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, INMATE_ID);
  await sleep(300);
  const refusedShown = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered:' + (hit ? hit.tagName + ' ' + String(hit.className || '').slice(0, 80) : 'null');
  }, INMATE_ID);
  assert.equal(refusedShown, 'clear', 'the refused-care asylum card is visible: ' + refusedShown);
  await sleep(200);
  await writeFile(SHOT_CARE_REFUSED_193, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_CARE_REFUSED_193));
  await dismissToast();

  console.log('WAVE193_ZERSETZUNG_ASYLUM_CARE_PROOF_OK');

  phase = 'care-reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the care reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the care reload');
  say('reloaded after care');

  phase = 'care-reloaded-state';
  const careReloaded = await readCare();
  assert.ok(careReloaded && careReloaded.inmate, 'the cared-for inmate is readable after the second reload');
  assert.equal(careReloaded.cycle, 6, 'the care reload keeps cycle 6');
  assert.equal(careReloaded.dinarii, 454, '454 DA survive the care reload');
  assert.equal(careReloaded.records, 18, 'the 18-record ledger survives the care reload');
  assert.equal(careReloaded.ethicalScore, careAfter.ethicalScore, 'ethicalScore 38 survives the care reload');
  assert.equal(careReloaded.asylumCount, 1, 'the asylum still lists one inmate after the care reload');
  assert.equal(careReloaded.inmate.psyche, 30, 'care keeps psyche at 30 across the reload');
  assert.equal(careReloaded.inmate.criminalRecord, 5, 'care keeps criminalRecord at 5 across the reload');
  assert.equal(careReloaded.inmate.lastCareCycle, 6, 'care keeps lastCareCycle 6 across the reload');
  assert.equal(careReloaded.inmate.psychState, 'steady', 'care keeps psychState steady across the reload');
  assert.equal(careReloaded.inmate.disorder, 'Mental breakdown', 'disorder is still Mental breakdown after the care reload');
  assert.equal(careReloaded.inmate.enslaved, false);
  assert.equal(careReloaded.inmate.tortured, false);
  assert.equal(careReloaded.inmate.institutionalized, true);
  assert.equal(careReloaded.inmate.committedCycle, 6);
  assert.equal(careReloaded.inmate.hasSnapshot, true);
  say('care reloaded state', JSON.stringify({ cycle: careReloaded.cycle, dinarii: careReloaded.dinarii, records: careReloaded.records, ethicalScore: careReloaded.ethicalScore, psyche: careReloaded.inmate.psyche, criminalRecord: careReloaded.inmate.criminalRecord, lastCareCycle: careReloaded.inmate.lastCareCycle, psychState: careReloaded.inmate.psychState }));

  phase = 'care-reloaded-asylum';
  const polityAfterCareReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterCareReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not appear after the care reload');
  const wentCitizensAgain = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizensAgain, true, 'the Citizens subtab was not found after the care reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]')), 6000, 60, 'the cared-for inmate card did not appear after the care reload');
  await dismissToast();
  const careReloadedUi = await readCareUi();
  assert.equal(careReloadedUi.hasButton, true, 'the cared-for asylum card still offers REHABILITATE after the reload');
  assert.equal(careReloadedUi.disabled, true, 'REHABILITATE is still disabled after the care reload');
  assert.equal(careReloadedUi.title, 'Already received care this cycle.', 'the disabled control still says why after the care reload');
  assert.equal(careReloadedUi.psychState, 'steady', 'the reloaded card data-psych-state is steady');
  assert.ok(careReloadedUi.text && careReloadedUi.text.includes('psyche 30'), 'the reloaded card reads psyche 30: ' + careReloadedUi.text);
  assert.equal(careReloadedUi.text.includes('Steady'), true, 'the reloaded card reads Steady');
  say('care reloaded ui', JSON.stringify({ disabled: careReloadedUi.disabled, title: careReloadedUi.title, text: careReloadedUi.text, psychState: careReloadedUi.psychState }));

  phase = 'care-reloaded-asylum-shot';
  await cdp.evaluate((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, INMATE_ID);
  await sleep(300);
  const careReloadedShown = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered:' + (hit ? hit.tagName + ' ' + String(hit.className || '').slice(0, 80) : 'null');
  }, INMATE_ID);
  assert.equal(careReloadedShown, 'clear', 'the cared-for asylum card is visible after the reload: ' + careReloadedShown);
  await sleep(200);
  await writeFile(SHOT_CARE_RELOADED_194, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_CARE_RELOADED_194));

  console.log('WAVE194_ZERSETZUNG_ASYLUM_CARE_RELOAD_PROOF_OK');

  phase = 'advance-care-cycle';
  const hud195 = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud195, 'clicked', 'the HUD advance-cycle button after the care reload: ' + hud195);
  await sleep(400);
  const hadPreflight195 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight195) {
    const crossed195 = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed195, true, 'the preflight dialog did not offer Cross the Cycle after the care reload');
    await sleep(300);
  }
  say('preflight', hadPreflight195);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open after the care reload');
  say('digest open');

  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => /^(Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim()) && !b.disabled && b.getClientRects().length > 0);
      if (!btn) return null;
      btn.click();
      return (btn.textContent || '').trim();
    });
    if (step) { say('overlay', step); await sleep(450); }
    if (await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')))) {
      const action = await dismissDeed();
      say('deed', action);
      await sleep(250);
    }
    if (!step) break;
  }

  const digestTop195 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop195, 'clear', 'the cycle ledger digest is the visible top element after the care reload');
  say('digest top', digestTop195);

  const sealed195 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed195, 'clicked', 'the Seal the Ledger button could not be clicked after the care reload: ' + sealed195);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 7; }, 4000, 50, 'the cycle did not become 7 after sealing the ledger', [{ key: KEY }]);

  const postCycle195 = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const i = (c.asylumInmates || []).find((x) => x.id === id) || null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, ethicalScore: c.ethicalScore,
      records: (c.zersetzungRecords || []).length,
      asylumCount: (c.asylumInmates || []).length,
      heirs: (c.dynasty?.heirs || []).length,
      inmate: i ? { psyche: i.psyche, criminalRecord: i.criminalRecord, lastCareCycle: i.lastCareCycle === undefined ? null : i.lastCareCycle, psychState: i.psychState === undefined ? null : i.psychState, disorder: i.disorder, committedCycle: i.committedCycle, hasSnapshot: Boolean(i.heirSnapshot), institutionalized: i.institutionalized } : null,
    };
  }, { key: KEY, id: INMATE_ID });
  assert.ok(postCycle195, 'the campaign is readable after advancing to cycle 7');
  say('after cycle 7 state', JSON.stringify({ cycle: postCycle195.cycle, dinarii: postCycle195.dinarii, ethicalScore: postCycle195.ethicalScore, records: postCycle195.records, asylumCount: postCycle195.asylumCount, heirs: postCycle195.heirs, inmate: postCycle195.inmate }));
  assert.equal(postCycle195.cycle, 7, 'the cycle rolled from 6 to 7');
  assert.equal(postCycle195.records, 18, 'the eighteen records stay in the ledger through the cycle advance');
  assert.equal(postCycle195.asylumCount, 1, 'the asylum still holds one inmate in cycle 7');
  assert.equal(postCycle195.heirs, 0, 'dynasty.heirs is still empty in cycle 7');
  assert.ok(postCycle195.inmate, 'the cared-for inmate survives the cycle advance');
  assert.equal(postCycle195.inmate.psyche, 30, 'the cycle advance does not change the cared-for psyche');
  assert.equal(postCycle195.inmate.criminalRecord, 5, 'the cycle advance does not change criminalRecord');
  assert.equal(postCycle195.inmate.lastCareCycle, 6, 'lastCareCycle keeps the cycle-6 care stamp after the advance');
  assert.equal(postCycle195.inmate.psychState, 'steady', 'the inmate is still steady in cycle 7');
  assert.equal(postCycle195.inmate.disorder, 'Mental breakdown', 'the disorder label stays Mental breakdown');
  assert.equal(postCycle195.inmate.committedCycle, 6, 'the committedCycle stays 6 after the advance');
  assert.equal(postCycle195.inmate.hasSnapshot, true, 'the heirSnapshot survives the cycle advance');

  phase = 'rec-the-cycle-card';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  const wentCitizens195 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizens195, true, 'the Citizens subtab was not found after the cycle advance');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]')), 6000, 60, 'the asylum card did not appear in cycle 7');
  await dismissToast();
  const recBeforeUi = await readCareUi();
  assert.equal(recBeforeUi.hasButton, true, 'the cycle-7 asylum card offers REHABILITATE again');
  assert.equal(recBeforeUi.disabled, false, 'REHABILITATE is enabled again in cycle 7');
  assert.ok(recBeforeUi.text && recBeforeUi.text.includes('psyche 30'), 'the cycle-7 card reads psyche 30 before care: ' + recBeforeUi.text);
  say('care reopened ui', JSON.stringify({ disabled: recBeforeUi.disabled, text: recBeforeUi.text, psychState: recBeforeUi.psychState }));

  phase = 'rec-care';
  const recClick = await cdp.evaluate((id) => {
    const b = document.querySelector('[data-testid="inmate-rehabilitate-' + id + '"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, INMATE_ID);
  assert.equal(recClick, 'clicked', 'the cycle-7 REHABILITATE was clicked: ' + recClick);
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const i = c && (c.asylumInmates || []).find((x) => x.id === id);
    return Boolean(i && i.psyche === 60 && i.lastCareCycle === 7);
  }, 6000, 60, 'the second care state (psyche 60, lastCareCycle 7) was not saved', [{ key: KEY, id: INMATE_ID }]);
  const recDeed = await dismissDeed();
  say('deed after second care', recDeed);

  const recAfter = await readCare();
  assert.ok(recAfter && recAfter.inmate, 'the asylum inmate is readable after the second care');
  assert.equal(recAfter.cycle, 7, 'the second care happens in cycle 7');
  assert.equal(recAfter.inmate.psyche, 60, 'psyche 30 → 60 after the second care');
  assert.equal(recAfter.inmate.criminalRecord, 0, 'criminalRecord 5 → 0 after the second care');
  assert.equal(recAfter.inmate.lastCareCycle, 7, 'lastCareCycle 7 is stamped after the second care');
  assert.equal(recAfter.inmate.psychState, 'steady', 'psychState is steady after the second care');
  assert.equal(recAfter.inmate.disorder, 'Mental breakdown', 'the disorder label is unchanged by the second care');
  assert.equal(recAfter.inmate.institutionalized, true, 'the inmate stays in the ward after the second care');
  assert.equal(recAfter.inmate.committedCycle, 6, 'the committedCycle stays 6 after the second care');
  assert.equal(recAfter.inmate.hasSnapshot, true, 'the heirSnapshot survives the second care');
  assert.equal(recAfter.ethicalScore, postCycle195.ethicalScore + 2, 'the second care raises ethicalScore by 2');
  assert.equal(recAfter.dinarii, postCycle195.dinarii, 'the second care costs no denarii');
  assert.equal(recAfter.records, 18, 'the second care writes no Zersetzung record');
  assert.equal(recAfter.asylumCount, 1, 'the second care leaves one inmate in the ward');
  await driver.waitFor((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); return Boolean(el && (el.textContent || '').includes('psyche 60')); }, 4000, 60, 'the card did not re-render at psyche 60 after the second care', [INMATE_ID]);
  const recAfterUi = await readCareUi();
  assert.equal(recAfterUi.disabled, true, 'REHABILITATE is disabled after the second care');
  assert.equal(recAfterUi.title, 'Already received care this cycle.', 'the disabled control says why after the second care');
  assert.equal(recAfterUi.psychState, 'steady', 'the card data-psych-state is steady after the second care');
  assert.ok(recAfterUi.text.includes('psyche 60'), 'the card now reads psyche 60: ' + recAfterUi.text);
  assert.equal(recAfterUi.text.includes('Steady'), true, 'the card reads Steady after the second care');
  say('rec care after', JSON.stringify({ psyche: recAfter.inmate.psyche, criminalRecord: recAfter.inmate.criminalRecord, lastCareCycle: recAfter.inmate.lastCareCycle, psychState: recAfter.inmate.psychState, ethicalScore: recAfter.ethicalScore, dinarii: recAfter.dinarii, disabled: recAfterUi.disabled, title: recAfterUi.title }));

  phase = 'rec-care-shot';
  await cdp.evaluate((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, INMATE_ID);
  await sleep(300);
  const recShown = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered:' + (hit ? hit.tagName + ' ' + String(hit.className || '').slice(0, 80) : 'null');
  }, INMATE_ID);
  assert.equal(recShown, 'clear', 'the recared asylum card is visible: ' + recShown);
  await sleep(200);
  await writeFile(SHOT_RECARED_195, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_RECARED_195));

  console.log('WAVE195_ZERSETZUNG_ASYLUM_RECARE_PROOF_OK');

  phase = 'care7-reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the cycle-7 care reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the cycle-7 care reload');
  say('reloaded after cycle-7 care');

  phase = 'care7-reloaded-state';
  const care7Reloaded = await readCare();
  assert.ok(care7Reloaded && care7Reloaded.inmate, 'the twice-cared inmate is readable after the third reload');
  assert.equal(care7Reloaded.cycle, 7, 'the cycle-7 care reload keeps cycle 7');
  assert.equal(care7Reloaded.dinarii, 198, '198 DA survive the cycle-7 care reload');
  assert.equal(care7Reloaded.records, 18, 'the 18-record ledger survives the cycle-7 care reload');
  assert.equal(care7Reloaded.ethicalScore, 40, 'ethicalScore 40 survives the cycle-7 care reload');
  assert.equal(care7Reloaded.asylumCount, 1, 'the asylum still lists one inmate after the cycle-7 care reload');
  assert.equal(care7Reloaded.inmate.psyche, 60, 'the cycle-7 care keeps psyche at 60 across the reload');
  assert.equal(care7Reloaded.inmate.criminalRecord, 0, 'the cycle-7 care keeps criminalRecord at 0 across the reload');
  assert.equal(care7Reloaded.inmate.lastCareCycle, 7, 'the cycle-7 care keeps lastCareCycle 7 across the reload');
  assert.equal(care7Reloaded.inmate.psychState, 'steady', 'the cycle-7 care keeps psychState steady across the reload');
  assert.equal(care7Reloaded.inmate.disorder, 'Mental breakdown', 'disorder is still Mental breakdown after the cycle-7 care reload');
  assert.equal(care7Reloaded.inmate.enslaved, false);
  assert.equal(care7Reloaded.inmate.tortured, false);
  assert.equal(care7Reloaded.inmate.institutionalized, true);
  assert.equal(care7Reloaded.inmate.committedCycle, 6);
  assert.equal(care7Reloaded.inmate.hasSnapshot, true);
  say('care7 reloaded state', JSON.stringify({ cycle: care7Reloaded.cycle, dinarii: care7Reloaded.dinarii, records: care7Reloaded.records, ethicalScore: care7Reloaded.ethicalScore, psyche: care7Reloaded.inmate.psyche, criminalRecord: care7Reloaded.inmate.criminalRecord, lastCareCycle: care7Reloaded.inmate.lastCareCycle, psychState: care7Reloaded.inmate.psychState }));

  phase = 'care7-reloaded-asylum';
  const polityAfterCare7Reload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterCare7Reload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not appear after the cycle-7 care reload');
  const wentCitizens196 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizens196, true, 'the Citizens subtab was not found after the cycle-7 care reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]')), 6000, 60, 'the twice-cared inmate card did not appear after the cycle-7 care reload');
  await dismissToast();
  const care7ReloadedUi = await readCareUi();
  assert.equal(care7ReloadedUi.hasButton, true, 'the twice-cared asylum card still offers REHABILITATE after the reload');
  assert.equal(care7ReloadedUi.disabled, true, 'REHABILITATE is still disabled after the cycle-7 care reload');
  assert.equal(care7ReloadedUi.title, 'Already received care this cycle.', 'the disabled control still says why after the cycle-7 care reload');
  assert.equal(care7ReloadedUi.psychState, 'steady', 'the reloaded card data-psych-state is steady');
  assert.ok(care7ReloadedUi.text && care7ReloadedUi.text.includes('psyche 60'), 'the reloaded card reads psyche 60: ' + care7ReloadedUi.text);
  assert.equal(care7ReloadedUi.text.includes('Steady'), true, 'the reloaded card reads Steady');
  say('care7 reloaded ui', JSON.stringify({ disabled: care7ReloadedUi.disabled, title: care7ReloadedUi.title, text: care7ReloadedUi.text, psychState: care7ReloadedUi.psychState }));

  phase = 'care7-reloaded-asylum-shot';
  await cdp.evaluate((id) => { const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, INMATE_ID);
  await sleep(300);
  const care7ReloadedShown = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="inmate-psych-state-' + id + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered:' + (hit ? hit.tagName + ' ' + String(hit.className || '').slice(0, 80) : 'null');
  }, INMATE_ID);
  assert.equal(care7ReloadedShown, 'clear', 'the twice-cared asylum card is visible after the reload: ' + care7ReloadedShown);
  await sleep(200);
  await writeFile(SHOT_RECARED_RELOAD_196, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_RECARED_RELOAD_196));

  console.log('WAVE196_ZERSETZUNG_ASYLUM_CYCLE_SEVEN_CARE_RELOAD_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
