#!/usr/bin/env node
/**
 * Wave 177 — the completed cycle-2 cap closes a reload. A fresh focused proof
 * seeded at the exact state the Wave 176 proof left behind: cycle 2, eleven
 * records (new zers_2_10 first), heir count line 2/2, psyche 70, affinity -20,
 * 909 DA. After Quick Resume (fresh session, same localStorage) the count line
 * still reads "Strikes this cycle: 2/2 — the next strike is refused until the
 * next cycle.", and a further Simple Sabotage click is refused by the
 * two-strikes toast without touching the autosave (909 DA, 11 records, psyche
 * 70). The ledger still shows "Zersetzung Ledger11 records · showing newest 8"
 * with rows: the 80→70 strike, the 90→80 strike, the 100→90 flip, then boundary
 * probes 0..4; cycles 2,2,1,8,7,6,5,4 (probe 5 stays out).
 * Screenshots: docs/screenshots/wave-177-heir-2of2-after-reload.png,
 * docs/screenshots/wave-177-ledger-after-reload.png,
 * docs/screenshots/wave-177-refused-after-reload.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cycle-two-reload-proof.mjs
 * Finishes in ~18 s (boot ~12 s + ~2 s of driving + reload): inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-177-heir-2of2-after-reload.png');
const SHOT_REFUSED = SHOT('wave-177-refused-after-reload.png');
const SHOT_LEDGER = SHOT('wave-177-ledger-after-reload.png');
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const FLIP_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator\'s Commission adds +2 psyche.';
const STRIKE_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator\'s Commission adds +2 psyche.';
const STRIKE2_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator\'s Commission adds +2 psyche.';
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const PROBES = Array.from({ length: 8 }, (_, i) => (i === 6 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_TWO_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 6 — Time Is a Circle against agent Aurelia-VII (psyche 94→93).',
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
// The state the Wave 176 proof left behind: cycle 2, 11 records, heir at 2/2, psyche 70, affinity -20, 909 DA.
const START_RECORDS = [STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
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
    c.cycle = 2;
    c.dinarii = 909;
    c.zersetzungRecords = records;
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: -20,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
          willingToJoinMission: true, psyche: 70,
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
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 2, 'the seed starts in cycle 2');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 11, 'the seed writes the eleven records the Wave 176 proof left behind');
  assert.equal(pre.thisCycle, 3, 'three cycle-2 records exist at the start (two heir strikes, one agent probe)');
  assert.equal(pre.heirThisCycle, 2, 'the heir has spent both cycle-2 strikes');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 70);
  assert.equal(pre.affinity, -20);
  assert.equal(pre.mood, 'Rebellious');
  assert.equal(pre.dinarii, 909);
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
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(reloadedState, 'the reloaded campaign is readable from the autosave');
  assert.equal(reloadedState.cycle, 2, 'the reload keeps cycle 2');
  assert.equal(reloadedState.dinarii, 909, '909 DA survive the reload');
  assert.equal(reloadedState.records, 11, 'eleven records survive the reload');
  assert.equal(reloadedState.thisCycle, 3, 'thisCycle 3 survives the reload');
  assert.equal(reloadedState.heirThisCycle, 2, 'heirThisCycle 2 survives the reload');
  assert.equal(reloadedState.firstId, 'zers_2_10', 'the second cycle-2 strike is still first after the reload');
  assert.equal(reloadedState.lastId, 'zers_170_7', 'the oldest boundary probe is still last after the reload');
  assert.equal(reloadedState.firstSummary, STRIKE2_SUMMARY, 'the 80→70 summary survives the reload');
  assert.equal(reloadedState.psyche, 70, 'the heir psyche 70 survives the reload');
  assert.equal(reloadedState.affinity, -20, 'the heir affinity -20 survives the reload');
  assert.equal(reloadedState.mood, 'Rebellious');
  say('reloaded state', JSON.stringify({ cycle: reloadedState.cycle, dinarii: reloadedState.dinarii, records: reloadedState.records, first: reloadedState.firstId, last: reloadedState.lastId, psyche: reloadedState.psyche, affinity: reloadedState.affinity }));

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
  assert.equal(ledger.summary, 'Zersetzung Ledger11 records · showing newest 8', 'the eleven-record summary survives the reload: ' + ledger.summary);
  assert.equal(ledger.rows.length, SLICE, 'the reloaded ledger still renders eight rows');
  assert.ok(ledger.rows[0].includes(STRIKE2_SUMMARY), 'row 0 is still the second cycle-2 Simple Sabotage record: ' + ledger.rows[0].slice(0, 160));
  assert.ok(ledger.rows[1].includes(STRIKE_SUMMARY), 'row 1 is still the first cycle-2 Simple Sabotage record: ' + ledger.rows[1].slice(0, 160));
  assert.ok(ledger.rows[2].includes(FLIP_SUMMARY), 'row 2 is still the cycle-1 Simple Sabotage record: ' + ledger.rows[2].slice(0, 160));
  for (let i = 3; i < SLICE; i++) {
    assert.ok(ledger.rows[i].includes(PROBES[i - 3].summary), 'after the reload row ' + i + ' is boundary probe ' + (i - 3) + ': ' + ledger.rows[i].slice(0, 160));
  }
  assert.equal(ledger.text.includes('Ledger boundary probe 5'), false, 'boundary probe 5 stays out of the slice after the reload');
  assert.ok(ledger.text.includes('Ledger boundary probe 4'), 'boundary probe 4 is still in the slice after the reload');
  assert.deepEqual(ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['2', '2', '1', '8', '7', '6', '5', '4'], 'the reloaded ledger row cycles are unchanged');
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
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      toasts,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(refused, 'the reloaded refused campaign is readable from the autosave');
  assert.ok(refused.toasts.some((t) => t.includes(HEIR_NAME + ' has already been worked 2 times this cycle')), 'the reloaded toast names the heir and the two-strikes cap: ' + JSON.stringify(refused.toasts));
  assert.ok(refused.toasts.some((t) => t.includes('the shadow leaves the target in peace until the next cycle')), 'the reloaded toast says the shadow leaves the target in peace');
  assert.equal(refused.dinarii, 909, 'the refused click after the reload costs nothing');
  assert.equal(refused.records, 11, 'the refused click after the reload writes no record');
  assert.equal(refused.thisCycle, 3, 'the refused click after the reload changes no cycle count');
  assert.equal(refused.heirThisCycle, 2, 'the heir is still at his two cycle-2 strikes after the reload');
  assert.equal(refused.firstId, 'zers_2_10', 'the newest record is still the second strike after the reload');
  assert.equal(refused.psyche, 70, 'the refused click after the reload does not move the heir psyche');
  assert.equal(refused.count, COUNT_TWO, 'the count line stays at 2/2 after the reloaded refusal');
  say('reloaded refusal', JSON.stringify({ dinarii: refused.dinarii, records: refused.records, psyche: refused.psyche, count: refused.count }));

  phase = 'reloaded-refused-shot';
  await captureCount(HEIR_ID, SHOT_REFUSED);
  await dismissToast();

  console.log('WAVE177_ZERSETZUNG_CYCLE_TWO_RELOAD_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
