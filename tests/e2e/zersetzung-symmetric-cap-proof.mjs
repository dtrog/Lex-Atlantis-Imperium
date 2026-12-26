#!/usr/bin/env node
/**
 * Wave 212 — the office and the Junge share one twice-a-cycle Zersetzung cap.
 * Drives the real app: seed a Speculator with two landed office Simple Sabotages
 * on a citizen (targetKind 'agent'), prove the Coerce & Crime panel reads 2/2,
 * then open the Junge's Shadow Palette and order a Zersetzung strike on the SAME
 * citizen — the school refuses because it now reads the shared zersetzungRecords
 * ledger (W2-ZER-206-01 / Wave 211 engine fix), not only the Junge's own ops.
 * Screenshot: docs/screenshots/wave-212-symmetric-cap-refused.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-symmetric-cap-proof.mjs
 * Finishes in ~20 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT_REFUSED = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-212-symmetric-cap-refused.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_212';
const HEIR_NAME = 'Octavius Vex';
const AGENT_ID = 'agent_aurelia';
const AGENT_NAME = 'Aurelia-VII';
const COUNT_2_OF_2 = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const REFUSAL_FRAG = 'has already been worked 2 times this cycle';
const SCHOOL_FRAG = 'the school leaves a target in peace until the next cycle';
let phase = 'boot';
const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, agentId, agentName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    c.cycle = 1;
    c.dynasty = { ...(c.dynasty || {}), spouseAgentId: null, spouseName: null, heirs: [{
      id: heirId, name: heirName, gender: 'male',
      stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
      generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
      inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue', isDesignatedHeir: false,
      tutoringLevel: 0, affinity: 40, politicalStance: 'Shadow Intrigue', autonomyMood: 'Harmonious',
      willingToJoinMission: true, psyche: 100,
      jungen: { enrolled: true, graduated: true, trainingCycles: 4, darkness: 10, gang: [], mindRites: {}, operations: [], psychiatristSessions: 0, heat: 0, viceDoses: [] }
    }] };
    const base = (c.autonomousAgents && c.autonomousAgents[0]) || {};
    c.autonomousAgents = [{ ...base, id: agentId, name: agentName, relationship: { ...(base.relationship || {}), affinity: 90, bondStatus: 'Sworn Partner' } }];
    c.zersetzungRecords = [
      { id: 'zers_212_1', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: 1, summary: 'Simple Sabotage against citizen ' + agentName + ' (psyche 100→92).' },
      { id: 'zers_212_0', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: 1, summary: 'Simple Sabotage against citizen ' + agentName + ' (psyche 92→84).' },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, agentId: AGENT_ID, agentName: AGENT_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  const pre = await cdp.evaluate(({ key, id, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.autonomousAgents || []).find((x) => x.id === id) || null;
    const h = (c.dynasty.heirs || []).find((x) => x.id === heirId) || null;
    return { cycle: c.cycle, office: c.currentOfficeId, vetting: Boolean(c.vetting && c.vetting.completed), dinarii: c.dinarii, records: (c.zersetzungRecords || []).length, agent: a ? a.name : null, heir: h ? h.name : null, graduated: h && h.jungen ? h.jungen.graduated : null };
  }, { key: KEY, id: AGENT_ID, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.vetting, true);
  assert.equal(pre.records, 2);
  assert.equal(pre.agent, AGENT_NAME);
  assert.equal(pre.graduated, true, 'the Junge heir must be graduated (Elite) to strike');
  say('seeded', JSON.stringify(pre));

  // --- The office side reads 2/2 ---
  phase = 'coerce-count';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not appear');
  await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-citizens"]')?.click(); });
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
  await cdp.evaluate(() => { document.querySelector('[data-testid="citizen-dossier-tab-coerce"]')?.click(); });
  await sleep(300);
  const opened = await cdp.evaluate(() => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => el.textContent && el.textContent.includes('Zersetzung — Decompose'));
    if (!sum) return 'nosummary';
    sum.click();
    return 'clicked';
  });
  assert.equal(opened, 'clicked', 'the Zersetzung details summary was not found: ' + opened);
  await driver.waitFor((aid) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + aid + '"]')), 4000, 50, 'the count line did not render', [AGENT_ID]);
  const officeLines = await cdp.evaluate(({ aid }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]');
    const edge = document.querySelector('[data-testid="zersetzung-edge-' + aid + '"]');
    return { count: count ? (count.textContent || '').replace(/\s+/g, ' ').trim() : null, edge: edge ? (edge.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { aid: AGENT_ID });
  assert.equal(officeLines.count, COUNT_2_OF_2, 'the office count line reads 2/2');
  assert.equal(officeLines.edge, EDGE_LINE, 'the Speculator edge line renders');
  say('office count 2/2', JSON.stringify(officeLines));

  // --- The Junge school refuses the SAME citizen ---
  phase = 'junge-panel';
  await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-strike-panel"]')), 4000, 60, 'the Shadow Palette did not render');
  say('shadow palette');

  phase = 'set-target';
  const targetSet = await cdp.evaluate(({ heirId, agentId }) => {
    const sel = document.querySelector('[data-testid="jungen-strike-target-' + heirId + '"]');
    if (!sel) return 'nosel';
    const proto = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
    proto.call(sel, agentId);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return sel.value;
  }, { heirId: HEIR_ID, agentId: AGENT_ID });
  assert.equal(targetSet, AGENT_ID, 'the target select did not hold the citizen: ' + targetSet);
  await sleep(250);
  say('target', targetSet);

  phase = 'refused';
  const clickRes = await cdp.evaluate(({ heirId }) => {
    const btn = document.querySelector('[data-testid="jungen-strike-zersetzung-' + heirId + '"]');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { heirId: HEIR_ID });
  assert.equal(clickRes, 'clicked', 'the Junge Zersetzung button could not be clicked: ' + clickRes);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="status"]')).some((el) => /has already been worked 2 times this cycle/.test(el.textContent || '') && /the school leaves a target in peace/.test(el.textContent || '')), 3000, 60, 'the school refusal toast did not appear');
  const toast = await cdp.evaluate(() => {
    const el = Array.from(document.querySelectorAll('[role="status"]')).find((e) => /the school leaves a target in peace/.test(e.textContent || ''));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  });
  assert.ok(toast && toast.includes(AGENT_NAME) && toast.includes(REFUSAL_FRAG) && toast.includes(SCHOOL_FRAG), 'the refusal toast names the target and the shared cap: ' + toast);
  say('refused', JSON.stringify(toast));

  const after = await cdp.evaluate(({ key, id, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    return { records: (c.zersetzungRecords || []).length, thisCycle: (c.zersetzungRecords || []).filter((r) => r.targetId === id && r.cycle === c.cycle).length };
  }, { key: KEY, id: AGENT_ID, heirId: HEIR_ID });
  assert.equal(after && after.records, 2, 'a refused school strike writes no ledger record');
  assert.equal(after && after.thisCycle, 2, 'the shared cap still reads 2 for the citizen');
  say('ledger unchanged', JSON.stringify(after));

  await cdp.evaluate(({ heirId }) => { const el = document.querySelector('[data-testid="jungen-strike-panel"]'); if (el) el.scrollIntoView({ block: 'center' }); }, { heirId: HEIR_ID });
  await sleep(200);
  await writeFile(SHOT_REFUSED, await cdp.captureScreenshot());
  say('screenshot', SHOT_REFUSED);

  console.log('WAVE212_ZERSETZUNG_SYMMETRIC_CAP_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}