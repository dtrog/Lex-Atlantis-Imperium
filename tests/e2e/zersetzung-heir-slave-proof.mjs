#!/usr/bin/env node
/**
 * Wave 151 — the Zersetzung count line reaches the heir and the slave.
 * Drives the real app: seed a Speculator, one heir and one slave (fresh, no
 * Zersetzung records this cycle). Polity → Domus & Lineage → House & Heirs:
 * the heir's Zersetzung details print '0/2 — 2 left this cycle.' and the
 * Speculator's Commission edge; one Simple Sabotage lands → 1/2 — 1 left and
 * the ledger keeps one heir record (psyche 100→90, 45 DA). Then Servitude: the
 * slave's details print 0/2 without any pscyche edge; one strike flips 1/2
 * (workRate 40→55, health 80→72).
 * Screenshots: docs/screenshots/wave-151-heir-count-zero.png,
 * docs/screenshots/wave-151-heir-count-one.png,
 * docs/screenshots/wave-151-slave-count-zero.png,
 * docs/screenshots/wave-151-slave-count-one.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-heir-slave-proof.mjs
 * Finishes in ~20 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR_ZERO = SHOT('wave-151-heir-count-zero.png');
const SHOT_HEIR_ONE = SHOT('wave-151-heir-count-one.png');
const SHOT_SLAVE_ZERO = SHOT('wave-151-slave-count-zero.png');
const SHOT_SLAVE_ONE = SHOT('wave-151-slave-count-one.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_151';
const HEIR_NAME = 'Octavius Vex';
const SLAVE_ID = 'slave_151';
const SLAVE_NAME = 'Aelia the Bound';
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

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, slaveId, slaveName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    c.zersetzungRecords = [];
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: 40,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Harmonious',
          willingToJoinMission: true, psyche: 100,
        },
      ],
    };
    c.slaves = [
      {
        id: slaveId, name: slaveName, gender: 'female', origin: 'Test', capturedCycle: 0,
        stats: { might: 3, agility: 4, intellect: 4, charisma: 5, cunning: 3, resilience: 4 },
        working: false, health: 80, workRate: 40, rations: 'full',
      },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, slaveId: SLAVE_ID, slaveName: SLAVE_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  const pre = await cdp.evaluate(({ key, heirId, slaveId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      records: (c.zersetzungRecords || []).length,
      heirs: (c.dynasty?.heirs || []).map((h) => ({ id: h.id, psyche: h.psyche })),
      slaves: (c.slaves || []).map((s) => ({ id: s.id, health: s.health, workRate: s.workRate })),
      heirThere: (c.dynasty?.heirs || []).some((h) => h.id === heirId),
      slaveThere: (c.slaves || []).some((s) => s.id === slaveId),
    };
  }, { key: KEY, heirId: HEIR_ID, slaveId: SLAVE_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 0, 'the seed leaves a fresh Zersetzung ledger');
  assert.equal(pre.heirThere, true, 'the heir was seeded');
  assert.equal(pre.slaveThere, true, 'the slave was seeded');
  say('seeded', JSON.stringify(pre));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  const tabs = await cdp.evaluate(() => ({
    family: document.querySelector('[data-testid="domus-subtab-family"]')?.getAttribute('aria-selected'),
    servitude: Boolean(document.querySelector('[data-testid="domus-subtab-servitude"]')),
    cards: document.querySelectorAll('[data-testid="domus-heir-card"]').length,
  }));
  assert.equal(tabs.family, 'true', 'House & Heirs is the default Domus subtab');
  assert.equal(tabs.servitude, true, 'the seeded slave opens the Servitude subtab');
  assert.equal(tabs.cards, 1, 'one heir card is rendered');
  say('lineage', JSON.stringify(tabs));

  phase = 'heir-open';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render', [HEIR_ID]);

  const heirZero = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(heirZero.count, COUNT_ZERO, 'the heir count line starts 0/2 — two left');
  assert.equal(heirZero.edge, EDGE_LINE, 'the Speculator edge line stands beside the heir count');
  say('heir count zero', JSON.stringify(heirZero));

  const heirScrolled = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  }, { id: HEIR_ID });
  assert.equal(heirScrolled, 'clear', 'the heir count line is the visible top element');
  await sleep(200);
  await writeFile(SHOT_HEIR_ZERO, await cdp.captureScreenshot());
  say('heir zero screenshot', SHOT_HEIR_ZERO);

  phase = 'heir-strike';
  const heirClicked = await cdp.evaluate(({ id }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Simple Sabotage');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id: HEIR_ID });
  assert.equal(heirClicked, 'clicked', 'the heir Simple Sabotage button could not be clicked: ' + heirClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 1/2', [{ id: HEIR_ID, want: COUNT_ONE }]);
  say('heir count flipped');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && (c.zersetzungRecords || []).some((x) => x.cycle === c.cycle && x.targetId === id && x.targetKind === 'heir');
  }, 4000, 50, 'the heir Zersetzung record did not reach the autosave', [{ key: KEY, id: HEIR_ID }]);

  const heirAfter = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      records: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').map((r) => ({ techniqueName: r.techniqueName, targetKind: r.targetKind, targetName: r.targetName })),
      psyche: h ? h.psyche : null,
      dinarii: c.dinarii,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(heirAfter.count, COUNT_ONE, 'the heir count line reads 1/2 after one landed strike');
  assert.equal(heirAfter.records.length, 1, 'one heir record landed this cycle');
  assert.equal(heirAfter.records[0].targetKind, 'heir');
  assert.equal(heirAfter.records[0].targetName, HEIR_NAME);
  assert.equal(heirAfter.records[0].techniqueName, 'Simple Sabotage');
  assert.equal(heirAfter.psyche, 90, 'Simple Sabotage + the Speculator edge: psyche 100→90');
  assert.equal(heirAfter.dinarii, pre.dinarii - 45, 'Simple Sabotage costs 45 DA');
  say('heir after', JSON.stringify(heirAfter));
  say('heir deed cinematic', await dismissDeed());

  await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    if (el) el.scrollIntoView({ block: 'center' });
  }, { id: HEIR_ID });
  await sleep(400);
  const heirScrolled2 = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    const stack = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 6).map((n) => n.tagName + '.' + String(n.className || '').slice(0, 60) + '[' + (n.getAttribute('data-testid') || '') + ']');
    return 'covered by ' + stack.join(' | ') + ' :: ' + (hit ? hit.outerHTML.slice(0, 220) : 'null');
  }, { id: HEIR_ID });
  assert.equal(heirScrolled2, 'clear', 'the flipped heir count line is the visible top element');
  await sleep(200);
  await writeFile(SHOT_HEIR_ONE, await cdp.captureScreenshot());
  say('heir one screenshot', SHOT_HEIR_ONE);

  phase = 'slave';
  const wentServitude = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-servitude"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentServitude, true, 'the Servitude Domus subtab could not be clicked');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the slave Zersetzung summary did not render', [SLAVE_NAME]);
  const openedSlave = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: SLAVE_NAME });
  assert.equal(openedSlave, 'clicked', 'the slave Zersetzung summary was not found: ' + openedSlave);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the slave count line did not render', [SLAVE_ID]);

  const slaveZero = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
  }), { id: SLAVE_ID });
  assert.equal(slaveZero.count, COUNT_ZERO, 'the slave count line starts 0/2 — two left');
  assert.equal(slaveZero.edge, false, 'a slave has no psyche meter: no Speculator edge line');
  say('slave count zero', JSON.stringify(slaveZero));

  const slaveScrolled = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  }, { id: SLAVE_ID });
  assert.equal(slaveScrolled, 'clear', 'the slave count line is the visible top element');
  await sleep(200);
  await writeFile(SHOT_SLAVE_ZERO, await cdp.captureScreenshot());
  say('slave zero screenshot', SHOT_SLAVE_ZERO);

  phase = 'slave-strike';
  const slaveClicked = await cdp.evaluate(({ id }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Simple Sabotage');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id: SLAVE_ID });
  assert.equal(slaveClicked, 'clicked', 'the slave Simple Sabotage button could not be clicked: ' + slaveClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the slave count line did not flip to 1/2', [{ id: SLAVE_ID, want: COUNT_ONE }]);
  say('slave count flipped');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && (c.zersetzungRecords || []).some((x) => x.cycle === c.cycle && x.targetId === id && x.targetKind === 'slave');
  }, 4000, 50, 'the slave Zersetzung record did not reach the autosave', [{ key: KEY, id: SLAVE_ID }]);

  const slaveAfter = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const s = (c.slaves || []).find((x) => x.id === id);
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
      records: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'slave').map((r) => ({ techniqueName: r.techniqueName, targetKind: r.targetKind, targetName: r.targetName })),
      workRate: s ? s.workRate : null, health: s ? s.health : null,
      dinarii: c.dinarii, totalRecords: (c.zersetzungRecords || []).length,
    };
  }, { key: KEY, id: SLAVE_ID });
  assert.equal(slaveAfter.count, COUNT_ONE, 'the slave count line reads 1/2 after one landed strike');
  assert.equal(slaveAfter.edge, false, 'the edge line stays absent for a slave after the strike');
  assert.equal(slaveAfter.records.length, 1, 'one slave record landed this cycle');
  assert.equal(slaveAfter.records[0].targetKind, 'slave');
  assert.equal(slaveAfter.records[0].targetName, SLAVE_NAME);
  assert.equal(slaveAfter.workRate, 55, 'Simple Sabotage on a slave: workRate 40→55');
  assert.equal(slaveAfter.health, 72, 'Simple Sabotage on a slave: health 80→72');
  assert.equal(slaveAfter.dinarii, heirAfter.dinarii - 45, 'the slave strike costs 45 DA');
  assert.equal(slaveAfter.totalRecords, 2, 'the shared ledger holds the heir and the slave records');
  say('slave after', JSON.stringify(slaveAfter));
  say('slave deed cinematic', await dismissDeed());

  await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    if (el) el.scrollIntoView({ block: 'center' });
  }, { id: SLAVE_ID });
  await sleep(400);
  const slaveScrolled2 = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && (hit === el || el.contains(hit))) return 'clear';
    return 'covered by ' + (hit ? (hit.tagName + ' ' + (hit.getAttribute('data-testid') || '') + ' ' + (hit.textContent || '').replace(/\s+/g, ' ').slice(0, 120)) : 'null');
  }, { id: SLAVE_ID });
  assert.equal(slaveScrolled2, 'clear', 'the flipped slave count line is the visible top element');
  await sleep(200);
  await writeFile(SHOT_SLAVE_ONE, await cdp.captureScreenshot());
  say('slave one screenshot', SHOT_SLAVE_ONE);

  phase = 'heir-still-one';
  await cdp.evaluate(() => { document.querySelector('[data-testid="domus-subtab-family"]')?.click(); });
  await driver.waitFor((id) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === 'Strikes this cycle: 1/2 — 1 left this cycle.';
  }, 4000, 50, 'the heir count line is still 1/2 after the slave strike', [HEIR_ID]);
  say('heir count still 1/2 after the slave strike');

  console.log('WAVE151_ZERSETZUNG_HEIR_SLAVE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
