#!/usr/bin/env node
/**
 * Wave 213 — the citizen reopens to the Junge after the cycle turns.
 * Drives the real app: seed a Speculator with two landed office Simple Sabotages
 * on a citizen (cycle 1), advance the cycle so the shared per-cycle cap resets to
 * 0/2, then order the Junge Shadow Palette to strike the SAME citizen again — it
 * now LANDS (roll 0.4054 < 0.74, deterministic via hashUnit) instead of refusing,
 * writing a fresh `zers_junge_2_*` record to the shared ledger.
 * Screenshots: docs/screenshots/wave-213-reopened-count.png and
 *              docs/screenshots/wave-213-reopened-junge-strike.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-symmetric-reopen-proof.mjs
 * Finishes in ~22 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT_REOPENED = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-213-reopened-count.png');
const SHOT_STRUCK = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-213-reopened-junge-strike.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_212';
const HEIR_NAME = 'Octavius Vex';
const AGENT_ID = 'agent_aurelia';
const AGENT_NAME = 'Aurelia-VII';
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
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

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const dismissStage = async () => {
    const skip = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="world-stage-skip"]'); if (b && !b.disabled) { b.click(); return 'skipped'; } return 'absent'; });
    if (skip === 'skipped') await sleep(400);
    return skip;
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

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, id, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.autonomousAgents || []).find((x) => x.id === id) || null;
    const h = (c.dynasty.heirs || []).find((x) => x.id === heirId) || null;
    return { cycle: c.cycle, office: c.currentOfficeId, vetting: Boolean(c.vetting && c.vetting.completed), dinarii: c.dinarii, records: (c.zersetzungRecords || []).length, agent: a ? a.name : null, graduated: h && h.jungen ? h.jungen.graduated : null };
  }, { key: KEY, id: AGENT_ID, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.vetting, true);
  assert.equal(pre.cycle, 1);
  assert.equal(pre.records, 2);
  assert.equal(pre.agent, AGENT_NAME);
  assert.equal(pre.graduated, true, 'the Junge heir must be graduated (Elite) to strike');
  say('seeded', JSON.stringify(pre));

  phase = 'advance-cycle';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="hud-advance-cycle-btn"]')), 8000, 80, 'the HUD advance-cycle button did not appear');
  const hud = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud, 'clicked', 'the HUD advance-cycle button: ' + hud);
  await sleep(400);
  const hadPreflight = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight) {
    const crossed = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed, true, 'the preflight dialog did not offer Cross the Cycle');
    await sleep(300);
  }
  say('preflight', hadPreflight);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open');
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

  const digestTop = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop, 'clear', 'the cycle ledger digest is the visible top element');
  say('digest top', digestTop);

  const sealed = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed, 'clicked', 'the Seal the Ledger button could not be clicked: ' + sealed);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 2; }, 4000, 50, 'the cycle did not become 2 after sealing the ledger', [{ key: KEY }]);

  const postCycle = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const rs = c.zersetzungRecords || [];
    return { cycle: c.cycle, records: rs.length, thisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id).length };
  }, { key: KEY, id: AGENT_ID });
  assert.equal(postCycle.cycle, 2, 'the campaign advanced to cycle 2');
  assert.equal(postCycle.records, 2, 'the two office records persist across the cycle');
  assert.equal(postCycle.thisCycle, 0, 'the citizen reopens at 0 strikes in cycle 2');
  say('advanced', JSON.stringify(postCycle));

  phase = 'reopened-count';
  await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-citizens"]')?.click(); });
  await sleep(300);
  const picked2 = await cdp.evaluate(({ name }) => {
    const img = document.querySelector('img[alt="' + name + '"]');
    const btn = img && img.closest('button');
    if (!btn) return 'norow';
    btn.click();
    return 'clicked';
  }, { name: AGENT_NAME });
  assert.equal(picked2, 'clicked', 'the roster row for ' + AGENT_NAME + ' was not found: ' + picked2);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="selected-citizen-dossier"]')), 6000, 60, 'the citizen dossier did not open');
  await cdp.evaluate(() => { document.querySelector('[data-testid="citizen-dossier-tab-coerce"]')?.click(); });
  await sleep(300);
  const opened2 = await cdp.evaluate(() => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => el.textContent && el.textContent.includes('Zersetzung — Decompose'));
    if (!sum) return 'nosummary';
    sum.click();
    return 'clicked';
  });
  assert.equal(opened2, 'clicked', 'the Zersetzung details summary was not found: ' + opened2);
  await driver.waitFor((aid) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + aid + '"]')), 4000, 50, 'the count line did not render', [AGENT_ID]);
  const reopenedLines = await cdp.evaluate(({ aid }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]');
    const edge = document.querySelector('[data-testid="zersetzung-edge-' + aid + '"]');
    return { count: count ? (count.textContent || '').replace(/\s+/g, ' ').trim() : null, edge: edge ? (edge.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { aid: AGENT_ID });
  assert.equal(reopenedLines.count, COUNT_ZERO, 'the office count line reads 0/2 after the cycle');
  assert.equal(reopenedLines.edge, EDGE_LINE, 'the Speculator edge line renders');
  say('reopened 0/2', JSON.stringify(reopenedLines));

  const scrolled1 = await cdp.evaluate(({ aid }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]'); if (!el) return 'missing';
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  }, { aid: AGENT_ID });
  assert.equal(scrolled1, 'clear', 'the reopened count line is the visible top element: ' + scrolled1);
  await sleep(200);
  await writeFile(SHOT_REOPENED, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_REOPENED));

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

  phase = 'strike';
  const clickRes = await cdp.evaluate(({ heirId }) => {
    const btn = document.querySelector('[data-testid="jungen-strike-zersetzung-' + heirId + '"]');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { heirId: HEIR_ID });
  assert.equal(clickRes, 'clicked', 'the Junge Zersetzung button could not be clicked: ' + clickRes);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && (c.zersetzungRecords || []).length === 3; }, 4000, 50, 'the landed Junge strike did not write a record', [{ key: KEY }]);

  const struck = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const rs = c.zersetzungRecords || [];
    const top = rs[0] || null;
    return { records: rs.length, topId: top ? top.id : null, topTarget: top ? top.targetId : null, topKind: top ? top.targetKind : null, topCycle: top ? top.cycle : null, thisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id).length };
  }, { key: KEY, id: AGENT_ID });
  assert.equal(struck.records, 3, 'the landed Junge strike writes one fresh record');
  assert.ok(struck.topId && struck.topId.startsWith('zers_junge_2_'), 'the new record is the Junge cycle-2 record: ' + struck.topId);
  assert.equal(struck.topTarget, AGENT_ID, 'the new record targets the citizen');
  assert.equal(struck.topKind, 'agent', 'the Junge citizen strike is logged under the shared agent kind');
  assert.equal(struck.topCycle, 2, 'the new record belongs to cycle 2');
  assert.equal(struck.thisCycle, 1, 'the shared cap now reads 1 for the citizen');
  say('struck', JSON.stringify(struck));

  await dismissStage();
  await dismissToast();
  await cdp.evaluate(() => { const el = document.querySelector('[data-testid="jungen-strike-panel"]'); if (el) el.scrollIntoView({ block: 'center' }); });
  await sleep(200);
  await writeFile(SHOT_STRUCK, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_STRUCK));

  console.log('WAVE213_ZERSETZUNG_SYMMETRIC_REOPEN_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
