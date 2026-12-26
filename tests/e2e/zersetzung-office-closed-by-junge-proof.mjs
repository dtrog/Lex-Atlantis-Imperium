#!/usr/bin/env node
/**
 * Wave 215 — two landed Shadow Palette strikes close the OFFICE too.
 * Drives the real app: seed a Speculator office with two already-landed Junge
 * Shadow Palette Simple Sabotages on a citizen (cycle 2), then prove the
 * reverse direction of the shared cap — the Coerce & Crime panel reads 2/2
 * with the Speculator edge line, an office Simple Sabotage is refused
 * ("the shadow leaves the target in peace until the next cycle."), and a
 * further advance to cycle 3 reopens the office to 0/2.
 * Screenshots: docs/screenshots/wave-215-office-2of2.png,
 *              docs/screenshots/wave-215-office-refused.png,
 *              docs/screenshots/wave-215-office-reopened-cycle3.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-office-closed-by-junge-proof.mjs
 * Finishes in ~24 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT_TWO = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-215-office-2of2.png');
const SHOT_REFUSED = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-215-office-refused.png');
const SHOT_REOPENED = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-215-office-reopened-cycle3.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_215';
const HEIR_NAME = 'Octavius Vex';
const AGENT_ID = 'agent_aurelia';
const AGENT_NAME = 'Aurelia-VII';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const REFUSAL_FRAG = 'has already been worked 2 times this cycle';
const OFFICE_FRAG = 'the shadow leaves the target in peace until the next cycle';
let phase = 'boot';
const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissDeed = async () => {
    let count = 0;
    for (let i = 0; i < 15; i += 1) {
      const present = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
      if (!present) break;
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="deed-cinematic-skip"]')) || Boolean(document.querySelector('[data-testid="deed-cinematic-close"]:not(:disabled)')), 6000, 50, 'the deed cinematic never offered a skip or close control');
      const action = await cdp.evaluate(() => {
        const skip = document.querySelector('[data-testid="deed-cinematic-skip"]');
        if (skip && !skip.disabled) { skip.click(); return 'skipped'; }
        const close = document.querySelector('[data-testid="deed-cinematic-close"]');
        if (close && !close.disabled) { close.click(); return 'closed'; }
        return 'no-control';
      });
      assert.notEqual(action, 'no-control', 'the deed cinematic offers a skip or close control');
      count += 1;
      await sleep(300);
    }
    await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'the deed cinematic did not close');
    return count === 0 ? 'absent' : 'dismissed-' + count;
  };

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const navPolity = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('[data-testid="nav-tab-polity"]'); if (b) b.click(); });
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')), 8000, 80, 'the Polity subtabs did not appear');
  };

  const openOfficeCount = async (targetName, aid) => {
    await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-citizens"]')?.click(); });
    await driver.waitFor(({ name }) => Boolean(document.querySelector('img[alt="' + name + '"]')), 6000, 60, 'the roster row did not appear', [{ name: targetName }]);
    const picked = await cdp.evaluate(({ name }) => { const img = document.querySelector('img[alt="' + name + '"]'); const btn = img && img.closest('button'); if (!btn) return 'norow'; btn.click(); return 'clicked'; }, { name: targetName });
    assert.equal(picked, 'clicked', 'the roster row was not found: ' + picked);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="selected-citizen-dossier"]')), 6000, 60, 'the citizen dossier did not open');
    await cdp.evaluate(() => { document.querySelector('[data-testid="citizen-dossier-tab-coerce"]')?.click(); });
    await sleep(300);
    const opened = await cdp.evaluate(() => { const sum = Array.from(document.querySelectorAll('summary')).find((el) => el.textContent && el.textContent.includes('Zersetzung — Decompose')); if (!sum) return 'nosummary'; sum.click(); return 'clicked'; });
    assert.equal(opened, 'clicked', 'the Zersetzung details summary was not found: ' + opened);
    await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the count line did not render', [aid]);
    const lines = await cdp.evaluate(({ aid }) => { const count = document.querySelector('[data-testid="zersetzung-count-' + aid + '"]'); const edge = document.querySelector('[data-testid="zersetzung-edge-' + aid + '"]'); return { count: count ? (count.textContent || '').replace(/\s+/g, ' ').trim() : null, edge: edge ? (edge.textContent || '').replace(/\s+/g, ' ').trim() : null }; }, { aid });
    return lines;
  };

  const captureCount = async (aid, file) => {
    const vis = await cdp.evaluate(({ id }) => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing'; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return (r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth) ? 'inview' : 'offscreen'; }, { id: aid });
    assert.notEqual(vis, 'missing', 'the count line did not exist to screenshot');
    await sleep(250);
    await writeFile(file, await cdp.captureScreenshot());
    say('screenshot', path.basename(file), '(' + vis + ')');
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
    c.cycle = 2;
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
      { id: 'zers_junge_2_heir_215_agent_aurelia_1', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: 2, summary: 'Simple Sabotage against citizen ' + agentName + ' (psyche 84→76).' },
      { id: 'zers_junge_2_heir_215_agent_aurelia_0', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: agentId, targetKind: 'agent', targetName: agentName, cycle: 2, summary: 'Simple Sabotage against citizen ' + agentName + ' (psyche 92→84).' },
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
    const rs = c.zersetzungRecords || [];
    const h = (c.dynasty.heirs || []).find((x) => x.id === heirId) || null;
    return { cycle: c.cycle, office: c.currentOfficeId, records: rs.length, thisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id).length, graduated: h && h.jungen ? h.jungen.graduated : null };
  }, { key: KEY, id: AGENT_ID, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.cycle, 2);
  assert.equal(pre.records, 2);
  assert.equal(pre.thisCycle, 2, 'two Junge cycle-2 strikes already landed');
  assert.equal(pre.graduated, true);
  say('seeded', JSON.stringify(pre));

  phase = 'office-count-two';
  await navPolity();
  const linesTwo = await openOfficeCount(AGENT_NAME, AGENT_ID);
  assert.equal(linesTwo.count, COUNT_TWO, 'the office count line reads 2/2 from the Junge strikes');
  assert.equal(linesTwo.edge, EDGE_LINE, 'the Speculator edge line renders');
  say('office 2/2', JSON.stringify(linesTwo));
  await captureCount(AGENT_ID, SHOT_TWO);

  phase = 'office-refused';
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
  assert.equal(techClick, 'clicked', 'the office Simple Sabotage button could not be clicked: ' + techClick);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="status"]')).some((el) => /has already been worked 2 times this cycle/.test(el.textContent || '') && /the shadow leaves the target in peace/.test(el.textContent || '')), 3000, 60, 'the office refusal toast did not appear');
  const toast = await cdp.evaluate(() => { const el = Array.from(document.querySelectorAll('[role="status"]')).find((e) => /the shadow leaves the target in peace/.test(e.textContent || '')); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; });
  assert.ok(toast && toast.includes(AGENT_NAME) && toast.includes(REFUSAL_FRAG) && toast.includes(OFFICE_FRAG), 'the refusal toast names the target and the shared cap: ' + toast);
  const afterRefusal = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    return { records: (c.zersetzungRecords || []).filter((r) => r.targetId === id && r.targetKind === 'agent' && r.cycle === c.cycle).length, dinarii: c.dinarii };
  }, { key: KEY, id: AGENT_ID });
  assert.equal(afterRefusal && afterRefusal.records, 2, 'a refused office strike writes no record');
  assert.equal(afterRefusal && afterRefusal.dinarii >= 1000, true, 'a refused office strike spends no DA');
  say('refused', JSON.stringify(toast));
  await dismissToast();
  await captureCount(AGENT_ID, SHOT_REFUSED);

  phase = 'advance-cycle';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="hud-advance-cycle-btn"]')), 8000, 80, 'the HUD advance-cycle button did not appear');
  const hud = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]'); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'clicked'; });
  assert.equal(hud, 'clicked', 'the HUD advance-cycle button: ' + hud);
  await sleep(400);
  const hadPreflight = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight) {
    const crossed = await cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim())); if (b && !b.disabled) { b.click(); return true; } return false; });
    assert.equal(crossed, true, 'the preflight dialog did not offer Cross the Cycle');
    await sleep(300);
  }
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open');
  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => { const btn = Array.from(document.querySelectorAll('button')).find((b) => /^(Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim()) && !b.disabled && b.getClientRects().length > 0); if (!btn) return null; btn.click(); return (btn.textContent || '').trim(); });
    if (step) { say('overlay', step); await sleep(450); }
    if (await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')))) { const action = await dismissDeed(); say('deed', action); await sleep(250); }
    if (!step) break;
  }
  const sealed = await cdp.evaluate(() => { const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || '')); if (!dlg) return 'nodigest'; const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim())); if (!btn) return 'nobtn'; if (btn.disabled) return 'disabled'; btn.click(); return 'clicked'; });
  assert.equal(sealed, 'clicked', 'the Seal the Ledger button could not be clicked: ' + sealed);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 3; }, 4000, 50, 'the cycle did not become 3 after sealing the ledger', [{ key: KEY }]);

  const post3 = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const rs = c.zersetzungRecords || [];
    return { cycle: c.cycle, records: rs.length, thisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id).length };
  }, { key: KEY, id: AGENT_ID });
  assert.equal(post3.cycle, 3, 'the campaign advanced to cycle 3');
  assert.equal(post3.records, 2, 'both Junge records persist across the advance');
  assert.equal(post3.thisCycle, 0, 'the citizen reopens at 0 strikes in cycle 3');
  say('advanced', JSON.stringify(post3));

  phase = 'reopened-cycle3';
  await navPolity();
  const linesZero = await openOfficeCount(AGENT_NAME, AGENT_ID);
  assert.equal(linesZero.count, COUNT_ZERO, 'the office count line reads 0/2 after the advance');
  say('office 0/2', JSON.stringify(linesZero));
  await captureCount(AGENT_ID, SHOT_REOPENED);

  console.log('WAVE215_ZERSETZUNG_OFFICE_CLOSED_BY_JUNGE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
