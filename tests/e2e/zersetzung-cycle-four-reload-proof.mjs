#!/usr/bin/env node
/**
 * Wave 185 — the reloaded cycle-4 cap holds. The seed is the state the Wave 184
 * proof left behind: cycle 4, 15 records, heir Octavius Vex at 2/2 with psyche
 * 30 (Paranoid delusions), affinity -100 and 817 DA. After Quick Resume the
 * count line still reads "Strikes this cycle: 2/2 — the next strike is refused
 * until the next cycle." with the Speculator edge, a further Simple Sabotage
 * click is refused (two-strikes toast, no state change), and the Overview
 * ledger still reads "Zersetzung Ledger15 records · showing newest 8" with rows
 * 40→30, 50→40, 60→50, 70→60, 80→70, 90→80, 100→90 and boundary probe 0
 * (cycles 4,4,3,3,2,2,1,8).
 * New screenshots: docs/screenshots/wave-185-heir-2of2-after-reload.png,
 * docs/screenshots/wave-185-ledger-after-reload.png,
 * docs/screenshots/wave-185-refused-after-reload.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cycle-four-reload-proof.mjs
 * Finishes in ~24 s: inside the macOS Chrome BTM (~30 s) budget.
 *
 * Wave 186 — extends this proof: after the reloaded 2/2 refusal the cycle is
 * advanced from 4 to 5 through the HUD, digest → Seal the Ledger. In cycle 5
 * the heir count line reads 0/2 with the Speculator edge, boundary probe 3
 * (cycle 5) is retargeted to the agent, and the ledger still reads
 * "Zersetzung Ledger15 records · showing newest 8" (cycles 4,4,3,3,2,2,1,8).
 * New screenshots: docs/screenshots/wave-186-heir-count-reset-cycle5.png,
 * docs/screenshots/wave-186-ledger-after-cycle5.png.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-185-heir-2of2-after-reload.png');
const SHOT_LEDGER = SHOT('wave-185-ledger-after-reload.png');
const SHOT_REFUSED = SHOT('wave-185-refused-after-reload.png');
const SHOT_HEIR_RESET = SHOT('wave-186-heir-count-reset-cycle5.png');
const SHOT_LEDGER_CYCLE5 = SHOT('wave-186-ledger-after-cycle5.png');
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
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_THREE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FOUR_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FIVE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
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
// The state the Wave 184 proof left behind: cycle 4, 15 records, heir at 2/2, psyche 30 (Paranoid delusions), affinity -100, 817 DA.
const START_RECORDS = [STRIKE6_RECORD, STRIKE5_RECORD, STRIKE4_RECORD, STRIKE3_RECORD, STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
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
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, records }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.cycle = 4;
    c.dinarii = 817;
    c.zersetzungRecords = records;
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: -100,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
          willingToJoinMission: true, psyche: 30, disorder: 'Paranoid delusions',
        },
      ],
    };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, records: START_RECORDS });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === heirId && r.targetKind === 'heir').length,
      heirs: (c.dynasty?.heirs || []).length,
      psyche: h ? h.psyche : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      disorder: h ? h.disorder : null,
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 4, 'the seed starts in cycle 4');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 15, 'the seed writes the fifteen records the Wave 184 proof left behind');
  assert.equal(pre.thisCycle, 3, 'three cycle-4 records exist at the start (two heir strikes, one agent probe)');
  assert.equal(pre.heirThisCycle, 2, 'the heir has spent both cycle-4 strikes');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 30);
  assert.equal(pre.affinity, -100);
  assert.equal(pre.mood, 'Rebellious');
  assert.equal(pre.disorder, 'Paranoid delusions');
  assert.equal(pre.dinarii, 817);
  say('seeded', JSON.stringify(pre));

  phase = 'reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  say('reloaded');

  phase = 'reloaded-state';
  const reloadedState = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      firstId: rs[0] ? rs[0].id : null,
      lastId: rs[rs.length - 1] ? rs[rs.length - 1].id : null,
      firstSummary: rs[0] ? rs[0].summary : null,
      psyche: h ? h.psyche : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      disorder: h ? h.disorder : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(reloadedState, 'the reloaded campaign is readable from the autosave');
  assert.equal(reloadedState.cycle, 4, 'the reload keeps cycle 4');
  assert.equal(reloadedState.dinarii, 817, '817 DA survive the reload');
  assert.equal(reloadedState.records, 15, 'fifteen records survive the reload');
  assert.equal(reloadedState.thisCycle, 3, 'thisCycle 3 survives the reload');
  assert.equal(reloadedState.heirThisCycle, 2, 'heirThisCycle 2 survives the reload');
  assert.equal(reloadedState.firstId, 'zers_4_14', 'the second cycle-4 strike is still first after the reload');
  assert.equal(reloadedState.lastId, 'zers_170_7', 'the oldest boundary probe is still last after the reload');
  assert.equal(reloadedState.firstSummary, STRIKE6_SUMMARY, 'the 40→30 summary survives the reload');
  assert.equal(reloadedState.psyche, 30, 'the heir psyche 30 survives the reload');
  assert.equal(reloadedState.affinity, -100, 'the heir affinity -100 survives the reload');
  assert.equal(reloadedState.mood, 'Rebellious');
  assert.equal(reloadedState.disorder, 'Paranoid delusions', 'the Paranoid delusions disorder survives the reload');
  say('reloaded state', JSON.stringify({ cycle: reloadedState.cycle, dinarii: reloadedState.dinarii, records: reloadedState.records, first: reloadedState.firstId, last: reloadedState.lastId, psyche: reloadedState.psyche, disorder: reloadedState.disorder, affinity: reloadedState.affinity }));

  phase = 'reloaded-ledger';
  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-overview"]')), 8000, 80, 'the Polity subtabs did not appear after the reload');
  const wentOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the reload');
  await dismissToast();
  const ledgerOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (ledgerOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the reload');
  }
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the reloaded Overview Zersetzung Ledger is readable');
  assert.equal(ledger.summary, 'Zersetzung Ledger15 records · showing newest 8', 'the fifteen-record summary survives the reload: ' + ledger.summary);
  assert.equal(ledger.rows.length, SLICE, 'the reloaded ledger still renders eight rows');
  assert.ok(ledger.rows[0].includes(STRIKE6_SUMMARY), 'row 0 is the 40→30 cycle-4 Simple Sabotage record: ' + ledger.rows[0].slice(0, 160));
  assert.ok(ledger.rows[1].includes(STRIKE5_SUMMARY), 'row 1 is the 50→40 cycle-4 Simple Sabotage record: ' + ledger.rows[1].slice(0, 160));
  assert.ok(ledger.rows[2].includes(STRIKE4_SUMMARY), 'row 2 is the 60→50 cycle-3 Simple Sabotage record: ' + ledger.rows[2].slice(0, 160));
  assert.ok(ledger.rows[3].includes(STRIKE3_SUMMARY), 'row 3 is the 70→60 cycle-3 Simple Sabotage record: ' + ledger.rows[3].slice(0, 160));
  assert.ok(ledger.rows[4].includes(STRIKE2_SUMMARY), 'row 4 is the 80→70 cycle-2 Simple Sabotage record: ' + ledger.rows[4].slice(0, 160));
  assert.ok(ledger.rows[5].includes(STRIKE_SUMMARY), 'row 5 is the 90→80 cycle-2 Simple Sabotage record: ' + ledger.rows[5].slice(0, 160));
  assert.ok(ledger.rows[6].includes(FLIP_SUMMARY), 'row 6 is the cycle-1 Simple Sabotage record: ' + ledger.rows[6].slice(0, 160));
  for (let i = 7; i < SLICE; i++) {
    assert.ok(ledger.rows[i].includes(PROBES[i - 7].summary), 'after the reload row ' + i + ' is boundary probe ' + (i - 7) + ': ' + ledger.rows[i].slice(0, 160));
  }
  assert.equal(ledger.text.includes('Ledger boundary probe 1'), false, 'boundary probe 1 stays out of the slice after the reload');
  assert.ok(ledger.text.includes('Ledger boundary probe 0'), 'boundary probe 0 is still in the slice after the reload');
  assert.deepEqual(ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['4', '4', '3', '3', '2', '2', '1', '8'], 'the reloaded ledger row cycles are unchanged');
  say('reloaded ledger', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'reloaded-ledger-shot';
  const shown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(shown, 'clear', 'the reloaded Zersetzung Ledger is the visible top element: ' + shown);
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER));

  phase = 'reloaded-lineage';
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear after the reload');

  phase = 'reloaded-heir-open';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found after the reload: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render after the reload', [HEIR_ID]);
  await dismissToast();

  const line = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(line.count, COUNT_TWO, 'the reloaded count line still reads 2/2: ' + line.count);
  assert.equal(line.edge, EDGE_LINE, 'the Speculator edge line stands beside the reloaded count');
  say('reloaded count line', JSON.stringify(line));
  await captureCount(HEIR_ID, SHOT_HEIR);

  phase = 'reloaded-refused';
  const clickedThird = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedThird, 'clicked', 'the heir Simple Sabotage button could not be clicked after the reload: ' + clickedThird);
  await driver.waitFor((name) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 50, 'the two-strikes refusal toast did not appear after the reload', [HEIR_NAME]);
  const refused = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    const toasts = Array.from(document.querySelectorAll('[role="status"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    return {
      dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      firstId: rs[0] ? rs[0].id : null,
      psyche: h ? h.psyche : null,
      disorder: h ? h.disorder : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      toasts,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(refused, 'the reloaded refused campaign is readable from the autosave');
  assert.ok(refused.toasts.some((t) => t.includes(HEIR_NAME + ' has already been worked 2 times this cycle')), 'the reloaded toast names the heir and the two-strikes cap: ' + JSON.stringify(refused.toasts));
  assert.ok(refused.toasts.some((t) => t.includes('the shadow leaves the target in peace until the next cycle')), 'the reloaded toast says the shadow leaves the target in peace');
  assert.equal(refused.dinarii, 817, 'the refused click after the reload costs nothing');
  assert.equal(refused.records, 15, 'the refused click after the reload writes no record');
  assert.equal(refused.thisCycle, 3, 'the refused click after the reload changes no cycle count');
  assert.equal(refused.heirThisCycle, 2, 'the heir is still at his two cycle-4 strikes after the reload');
  assert.equal(refused.firstId, 'zers_4_14', 'the newest record is still the second cycle-4 strike after the reload');
  assert.equal(refused.psyche, 30, 'the refused click after the reload does not move the heir psyche');
  assert.equal(refused.disorder, 'Paranoid delusions', 'the disorder stays Paranoid delusions after the reloaded refusal');
  assert.equal(refused.count, COUNT_TWO, 'the count line stays at 2/2 after the reloaded refusal');
  say('reloaded refusal', JSON.stringify({ dinarii: refused.dinarii, records: refused.records, psyche: refused.psyche, count: refused.count }));

  phase = 'reloaded-refused-shot';
  await captureCount(HEIR_ID, SHOT_REFUSED);
  await dismissToast();

  console.log('WAVE185_ZERSETZUNG_CYCLE_FOUR_RELOAD_PROOF_OK');

  phase = 'advance-cycle';
  const hud186 = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud186, 'clicked', 'the HUD advance-cycle button after the reload: ' + hud186);
  await sleep(400);
  const hadPreflight186 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight186) {
    const crossed186 = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed186, true, 'the preflight dialog did not offer Cross the Cycle after the reload');
    await sleep(300);
  }
  say('preflight', hadPreflight186);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open after the reloaded cycle-4 cap');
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

  const digestTop186 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop186, 'clear', 'the cycle ledger digest is the visible top element after the reloaded cycle-4 cap');
  say('digest top', digestTop186);

  const sealed186 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed186, 'clicked', 'the Seal the Ledger button could not be clicked after the reloaded cycle-4 cap: ' + sealed186);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 5; }, 4000, 50, 'the cycle did not become 5 after sealing the ledger', [{ key: KEY }]);

  const postCycle = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      psyche: h ? h.psyche : null, disorder: h ? h.disorder : null,
      firstId: rs[0] ? rs[0].id : null,
      cycleFive: rs.filter((r) => r.cycle === c.cycle).map((r) => ({ id: r.id, targetKind: r.targetKind, targetName: r.targetName, techniqueId: r.techniqueId })),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(postCycle, 'the campaign is readable after the cycle advance');
  assert.equal(postCycle.cycle, 5, 'the cycle rolled from 4 to 5');
  assert.equal(postCycle.records, 15, 'the fifteen records stay in the ledger through the cycle advance');
  assert.equal(postCycle.heirThisCycle, 0, 'the new cycle opens with no Zersetzung strike against the heir yet');
  assert.equal(postCycle.thisCycle, 1, 'the one cycle-5 record is the boundary agent probe, not an heir strike');
  assert.deepEqual(postCycle.cycleFive.map((r) => r.targetKind), ['agent'], 'the only cycle-5 record is the agent probe');
  assert.equal(postCycle.cycleFive[0].id, 'zers_170_3', 'the cycle-5 record is boundary probe 3');
  assert.equal(postCycle.psyche, 30, 'the cycle advance does not change the heir psyche');
  assert.equal(postCycle.disorder, 'Paranoid delusions', 'the disorder stays Paranoid delusions after the cycle advance');
  assert.equal(postCycle.firstId, 'zers_4_14', 'the last cycle-4 strike is still first after the cycle advance');
  assert.ok(postCycle.dinarii >= 817, 'the cycle advance does not charge the refused strikes');
  say('after cycle', JSON.stringify(postCycle));

  phase = 'cycle-reset-line';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not return after the cycle');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return after the cycle', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return after the cycle', [HEIR_ID]);
  await dismissToast();

  const resetLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(resetLine.count, COUNT_ZERO, 'in cycle 5 the heir count line reads 0/2 — two left: ' + resetLine.count);
  assert.equal(resetLine.edge, EDGE_LINE, 'the Speculator edge line returns with the reset heir count');
  say('cycle reset line', JSON.stringify(resetLine));
  await captureCount(HEIR_ID, SHOT_HEIR_RESET);

  phase = 'cycle-ledger';
  const wentOverview186 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview186, true, 'the Polity Overview subtab was not found after the cycle');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the cycle');
  await dismissToast();
  const cycleOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (cycleOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the cycle');
  }

  const cycleLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(cycleLedger, 'the Overview Zersetzung Ledger is readable after the cycle');
  assert.equal(cycleLedger.summary, 'Zersetzung Ledger15 records · showing newest 8', 'the truncated summary survives the cycle advance: ' + cycleLedger.summary);
  assert.equal(cycleLedger.rows.length, SLICE, 'the ledger still renders eight rows after the cycle');
  assert.ok(cycleLedger.rows[0].includes(STRIKE6_SUMMARY), 'row 0 is the 40→30 strike after the cycle: ' + cycleLedger.rows[0].slice(0, 160));
  assert.ok(cycleLedger.rows[1].includes(STRIKE5_SUMMARY), 'row 1 is the 50→40 strike after the cycle: ' + cycleLedger.rows[1].slice(0, 160));
  assert.ok(cycleLedger.rows[2].includes(STRIKE4_SUMMARY), 'row 2 is the 60→50 strike after the cycle: ' + cycleLedger.rows[2].slice(0, 160));
  assert.ok(cycleLedger.rows[3].includes(STRIKE3_SUMMARY), 'row 3 is the 70→60 strike after the cycle: ' + cycleLedger.rows[3].slice(0, 160));
  assert.ok(cycleLedger.rows[4].includes(STRIKE2_SUMMARY), 'row 4 is the 80→70 strike after the cycle: ' + cycleLedger.rows[4].slice(0, 160));
  assert.ok(cycleLedger.rows[5].includes(STRIKE_SUMMARY), 'row 5 is the 90→80 strike after the cycle: ' + cycleLedger.rows[5].slice(0, 160));
  assert.ok(cycleLedger.rows[6].includes(FLIP_SUMMARY), 'row 6 is the 100→90 flip after the cycle: ' + cycleLedger.rows[6].slice(0, 160));
  for (let i = 7; i < SLICE; i++) {
    assert.ok(cycleLedger.rows[i].includes(PROBES[i - 7].summary), 'after the cycle row ' + i + ' is boundary probe ' + (i - 7) + ': ' + cycleLedger.rows[i].slice(0, 160));
  }
  assert.equal(cycleLedger.text.includes('Ledger boundary probe 1'), false, 'boundary probe 1 stays out of the slice after the cycle');
  assert.ok(cycleLedger.text.includes('Ledger boundary probe 0'), 'boundary probe 0 is still in the slice after the cycle');
  assert.deepEqual(cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['4', '4', '3', '3', '2', '2', '1', '8'], 'the ledger row cycles are unchanged after the cycle');
  say('cycle ledger', JSON.stringify({ summary: cycleLedger.summary, rows: cycleLedger.rows.length, visibleCycles: cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'cycle-ledger-shot';
  const cycleShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(cycleShown, 'clear', 'the post-cycle Zersetzung Ledger is the visible top element: ' + cycleShown);
  await sleep(200);
  await writeFile(SHOT_LEDGER_CYCLE5, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER_CYCLE5));

  console.log('WAVE186_ZERSETZUNG_CYCLE_FIVE_RESET_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
