#!/usr/bin/env node
/**
 * Wave 150 — the office Zersetzung at the Coerce button.
 * Drives the real app: seed a Speculator with two Zersetzung records on the
 * same citizen this cycle, open Polity → Citizens → Coerce & Crime, expand
 * the Zersetzung details and read the shared strike count (2/2 — refused)
 * and the Speculator's Commission edge line beside the technique buttons.
 * Click Simple Sabotage: the refusal toast names the two strikes and the
 * ledger keeps its two records. Then the Polity overview's Zersetzung Ledger
 * shows these two records (newest first).
 * Screenshots: docs/screenshots/wave-150-zersetzung-count.png,
 * docs/screenshots/wave-150-zersetzung-ledger.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-office-proof.mjs
 * Finishes in ~20 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT_COUNT = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-150-zersetzung-count.png');
const SHOT_LEDGER = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-150-zersetzung-ledger.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const AGENT_ID = 'agent_aurelia';
const AGENT_NAME = 'Aurelia-VII';
const COUNT_2_OF_2 = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
let phase = 'boot';
const t0 = Date.now();
const say = (label, extra) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${label}`, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, agentId, agentName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    const cyc = Number(c.cycle) || 1;
    const summary = 'Simple Sabotage against citizen ' + agentName + ' (psyche 100→92).';
    c.zersetzungRecords = [
      { id: 'zers_150_1', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: cyc, summary },
      { id: 'zers_150_0', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: cyc, summary },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, agentId: AGENT_ID, agentName: AGENT_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  const pre = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.autonomousAgents || []).find((x) => x.id === id) || null;
    return { cycle: c.cycle, office: c.currentOfficeId, vetting: Boolean(c.vetting && c.vetting.completed), dinarii: c.dinarii, records: (c.zersetzungRecords || []).length, agent: a ? a.name : null };
  }, { key: KEY, id: AGENT_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.vetting, true);
  assert.equal(pre.records, 2);
  assert.equal(pre.agent, AGENT_NAME);
  say('seeded', JSON.stringify(pre));

  phase = 'polity';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not appear');
  const sub = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(sub, true);
  await sleep(300);
  const picked = await cdp.evaluate(({ name }) => {
    const img = document.querySelector('img[alt="' + name + '"]');
    const btn = img && img.closest('button');
    if (!btn) return 'norow';
    btn.click();
    return 'clicked';
  }, { name: AGENT_NAME });
  assert.equal(picked, 'clicked', 'the roster row for ' + AGENT_NAME + ' was not found: ' + picked);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="selected-citizen-dossier"]')), 6000, 60, 'the citizen dossier did not open');
  const tabbed = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="citizen-dossier-tab-coerce"]'); if (!b) return false; b.click(); return true; });
  assert.equal(tabbed, true, 'the Coerce tab was not found');
  await sleep(300);
  say('coerce tab');

  phase = 'open-details';
  const opened = await cdp.evaluate(() => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => el.textContent && el.textContent.includes('Zersetzung — Decompose'));
    if (!sum) return 'nosummary';
    sum.click();
    return 'clicked';
  });
  assert.equal(opened, 'clicked', 'the Zersetzung details summary was not found: ' + opened);
  await driver.waitFor((aid) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + aid + '"]')), 4000, 50, 'the count line did not render', [AGENT_ID]);

  const lines = await cdp.evaluate(({ aid }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]');
    const edge = document.querySelector('[data-testid="zersetzung-edge-' + aid + '"]');
    return { count: count ? (count.textContent || '').replace(/\s+/g, ' ').trim() : null, edge: edge ? (edge.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { aid: AGENT_ID });
  assert.equal(lines.count, COUNT_2_OF_2, 'the count line beside the Coerce button');
  assert.equal(lines.edge, EDGE_LINE, 'the Speculator edge line beside the Coerce button');
  say('count and edge', JSON.stringify(lines));

  await cdp.evaluate(({ aid }) => { const el = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, { aid: AGENT_ID });
  await sleep(200);
  const countHit = await cdp.evaluate(({ aid }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  }, { aid: AGENT_ID });
  assert.equal(countHit, 'clear', 'the count line is the visible top element');
  await sleep(200);
  await writeFile(SHOT_COUNT, await cdp.captureScreenshot());
  say('count screenshot', SHOT_COUNT);

  phase = 'refused-third';
  const techClick = await cdp.evaluate(({ aid }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Simple Sabotage');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { aid: AGENT_ID });
  assert.equal(techClick, 'clicked', 'the Simple Sabotage button could not be clicked: ' + techClick);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="status"]')).some((el) => /already been worked 2 times this cycle/.test(el.textContent || '')), 3000, 60, 'the third-strike refusal toast did not appear');
  const toast = await cdp.evaluate(() => {
    const el = Array.from(document.querySelectorAll('[role="status"]')).find((e) => /already been worked 2 times this cycle/.test(e.textContent || ''));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  });
  assert.ok(toast && toast.includes(AGENT_NAME) && toast.includes('already been worked 2 times this cycle'), 'the refusal toast names the target and the cap');
  const after = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    return { records: (c.zersetzungRecords || []).filter((r) => r.targetId === id && r.targetKind === 'agent' && r.cycle === c.cycle).length, dinarii: c.dinarii };
  }, { key: KEY, id: AGENT_ID });
  assert.equal(after && after.records, 2, 'a refused strike writes no record');
  assert.equal(after && after.dinarii >= 1000, true, 'a refused strike spends no DA');
  say('refusal toast', JSON.stringify(toast));

  phase = 'ledger';
  await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-overview"]')?.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 5000, 60, 'the Zersetzung Ledger did not appear in the Polity overview');
  const ledger = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!el) return null;
    el.open = true;
    return { rows: Array.from(el.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((r) => (r.textContent || '').replace(/\s+/g, ' ').trim()) };
  });
  assert.ok(ledger, 'the Polity overview has the Zersetzung Ledger');
  assert.equal(ledger.rows.length, 2, 'two records are in the ledger');
  assert.ok(ledger.rows[0].includes('Simple Sabotage'), 'the newest record names its technique: ' + ledger.rows[0]);
  assert.ok(ledger.rows[0].includes(AGENT_NAME + ' (agent)'), 'the newest record names its target: ' + ledger.rows[0]);
  assert.ok(ledger.rows[0].includes('cycle ' + pre.cycle), 'the newest record names its cycle: ' + ledger.rows[0]);
  assert.ok(ledger.rows[1].includes('Simple Sabotage'), 'the second record names its technique');
  say('ledger', JSON.stringify(ledger.rows));

  await cdp.evaluate(() => { const el = document.querySelector('[data-testid="zersetzung-ledger"]'); if (el) el.scrollIntoView({ block: 'center' }); });
  await sleep(200);
  const ledgerHit = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + 20);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(ledgerHit, 'clear', 'the Zersetzung Ledger is the visible top element');
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('ledger screenshot', SHOT_LEDGER);

  console.log('WAVE150_ZERSETZUNG_OFFICE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
