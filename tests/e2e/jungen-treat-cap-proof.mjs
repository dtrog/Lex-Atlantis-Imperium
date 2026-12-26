#!/usr/bin/env node
/**
 * Wave 144 — the four-session psychiatrist cap, proved in the live app.
 * Seeds a darkness-30 Junge with three psychiatrist sessions booked, clicks the
 * treat button once (sessions to 4), waits for the autosave, and asserts the
 * button is disabled with the capped title and the counter reads 4/4.
 * Wave 145 adds the cold load: reload to the title screen, open Load Ledger,
 * press Load Autosave (never Quick Resume) and read the capped button again.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-treat-cap-proof.mjs
 * Finishes in ~12 s: inside the macOS Chrome BTM (~30 s) budget of the hidden headless run.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_A = 'heir_140_a';
const NAME_A = 'Octavius Vex';
let phase = 'boot';
const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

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
  const seeded = await cdp.evaluate(({ key, dialog, heirA, nameA }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    const heirBase = { generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: false, tutoringLevel: 4, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false };
    const stats = { might: 16, agility: 14, intellect: 22, charisma: 14, cunning: 22, resilience: 16 };
    c.dynasty = { ...c.dynasty, spouseName: (c.dynasty && c.dynasty.spouseName) || 'Livia Corvus', heirs: [{ ...heirBase, id: heirA, name: nameA, gender: 'male', ageCycles: 20, stats, combatLevel: 1, jungen: { enrolled: true, trainingCycles: 4, graduated: false, darkness: 30, heat: 0, psychiatristSessions: 3, mindRites: {}, operations: [], gang: [], viceDoses: [] } }] };
    c.dinarii = Math.max(Number(c.dinarii) || 0, 500);
    c.familyPsychiatrist = { hired: true, quality: 2, cycles: 0, treated: [] };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirA: HEIR_A, nameA: NAME_A });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);
  say('seeded');

  phase = 'panel';
  const polityNow = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityNow) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelNow = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelNow) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount');
  say('jungen-panel');
  const beforeCap = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === heirId);
    const b = document.querySelector('[data-testid="jungen-treat-' + heirId + '"]');
    const span = document.querySelector('[data-testid="jungen-psychiatrist-' + heirId + '"]');
    return { darkness: a?.jungen?.darkness, sessions: a?.jungen?.psychiatristSessions, disabled: b ? b.disabled : null, text: span ? (span.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { key: KEY, heirId: HEIR_A });
  say('beforeCap', JSON.stringify(beforeCap));
  assert.equal(beforeCap.sessions, 3, 'the seed leaves three psychiatrist sessions booked');
  assert.equal(beforeCap.darkness, 30, 'the seed darkness is 30');
  assert.equal(beforeCap.disabled, false, 'the treat button is live at three sessions');

  phase = 'treat';
  const clicked = await cdp.evaluate(({ heirId }) => {
    const b = document.querySelector('[data-testid="jungen-treat-' + heirId + '"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, { heirId: HEIR_A });
  assert.equal(clicked, 'clicked', 'jungen-treat before the fourth session: ' + clicked);
  await driver.waitFor(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === heirId);
    return a?.jungen?.psychiatristSessions === 4;
  }, 3500, 50, 'the fourth session did not reach the autosave', [{ key: KEY, heirId: HEIR_A }]);
  await sleep(200);
  say('fourth session saved');

  const afterCap = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === heirId);
    const b = document.querySelector('[data-testid="jungen-treat-' + heirId + '"]');
    const span = document.querySelector('[data-testid="jungen-psychiatrist-' + heirId + '"]');
    return { darkness: a?.jungen?.darkness, sessions: a?.jungen?.psychiatristSessions, disabled: b ? b.disabled : null, title: b ? b.getAttribute('title') : null, text: span ? (span.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { key: KEY, heirId: HEIR_A });
  say('afterCap', JSON.stringify(afterCap));
  assert.equal(afterCap.sessions, 4, 'the fourth psychiatrist session is booked');
  assert.ok(afterCap.darkness >= 21 && afterCap.darkness <= 26, 'd6+3 falls 4-9: darkness 30 to 21..26, got ' + afterCap.darkness);
  assert.equal(afterCap.disabled, true, 'the treat button is disabled at four sessions');
  assert.equal(afterCap.title, 'The psychiatrist has spent 4 sessions on Octavius Vex — the root cannot be reached.', 'the capped button title');
  assert.equal(afterCap.text, 'Psychiatrist sessions 4/4', 'the counter reads 4/4');
  console.log('WAVE144_CAP_PROOF_OK');

  // Wave 145 — the same capped button after a cold load: reload to the title
  // screen, Load Ledger, Load Autosave (never Quick Resume), reopen the panel.
  phase = 'cold-load';
  await driver.resetAndBoot('', { clearStorage: false });
  const titleReady = await cdp.evaluate(() => Boolean(Array.from(document.querySelectorAll('button')).find((b) => /^Load Ledger$/i.test((b.textContent || '').trim()))));
  assert.equal(titleReady, true, 'the title screen offers Load Ledger after the reload');
  await driver.activateButtonByText(/^Load Ledger$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'the Load Ledger dialog did not open');
  const coldClick = await cdp.evaluate(() => {
    const dlg = document.querySelector('[aria-labelledby="save-load-modal-title"]');
    if (!dlg) return 'no-dlg';
    const btn = Array.from(dlg.querySelectorAll('button')).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(coldClick, 'clicked', 'Load Autosave from the title screen dialog: ' + coldClick);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 60, 'the Load Ledger dialog did not close after Load Autosave');
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 8000, 80, 'the campaign nav did not mount after the cold load');
  say('cold-loaded via Load Ledger');
  await sleep(300);
  const polityCold = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityCold) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelCold = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelCold) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the cold load');
  const afterColdCap = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === heirId);
    const b = document.querySelector('[data-testid="jungen-treat-' + heirId + '"]');
    const span = document.querySelector('[data-testid="jungen-psychiatrist-' + heirId + '"]');
    return { darkness: a?.jungen?.darkness, sessions: a?.jungen?.psychiatristSessions, disabled: b ? b.disabled : null, title: b ? b.getAttribute('title') : null, text: span ? (span.textContent || '').replace(/\s+/g, ' ').trim() : null };
  }, { key: KEY, heirId: HEIR_A });
  say('afterColdCap', JSON.stringify(afterColdCap));
  assert.equal(afterColdCap.sessions, 4, 'the cold load keeps four sessions booked');
  assert.equal(afterColdCap.darkness, afterCap.darkness, 'the cold load keeps the post-session darkness');
  assert.equal(afterColdCap.disabled, true, 'the treat button is still disabled after the cold load');
  assert.equal(afterColdCap.title, afterCap.title, 'the capped button title survives the cold load');
  assert.equal(afterColdCap.text, 'Psychiatrist sessions 4/4', 'the counter still reads 4/4 after the cold load');
  console.log('WAVE145_COLD_LOAD_CAP_OK');


} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
