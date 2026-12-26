#!/usr/bin/env node
/**
 * Wave 200 — the Torture Dungeon accepts every living citizen, not only prisoners.
 *
 * Seeds a Speculator + graduate Junge (heir_198, Octavius Vex), lands a Jungen
 * torture strike so the dungeon opens on the struck target, then asserts the
 * Prisoner select is the whole living roll: every autonomous citizen, the
 * dynasty, the living household and the four non-hologram Audience authorities
 * (Imperator Aurelian Prime included; Markus Vellus is a hologram and absent).
 * It then chooses a different citizen from the dungeon's own Prisoner select,
 * plays the Cold Interrogation sequence out to 'Confession Extracted' for that
 * citizen, and captures docs/screenshots/wave-200-torture-dungeon-citizen-roster.png.
 *
 * Roster pinned: src/game/tortureEngine.ts `tortureDungeonRoster(campaign,
 * struckName)` -> src/App.tsx <TortureDungeon3D prisonerNames={tortureDungeonRoster(
 * campaign, tortureDungeon3D.prisonerName)} />. The struck target stays first
 * (App.tsx setTortureDungeon3D({ prisonerName }) for Jungen torture strikes).
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/torture-dungeon-citizen-roster-proof.mjs
 * The macOS Chrome BTM force-quit (~30 s after a headless launch) is outrun by handing the
 * seeded archive to a fresh browser epoch via driver.relaunchBrowser() (madchen-arena-gameplay convention).
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_CITIZEN = SHOT('wave-200-torture-dungeon-citizen-roster.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const JUNGE_ID = 'heir_198';
const JUNGE_NAME = 'Octavius Vex';
const AUTHORITIES = ['Imperator Aurelian Prime', 'Arch-Legifer Cassian Varo', 'Magistra Livia Veritas', 'Prime Auditor Nexus-IX'];

const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let phase = 'boot';
let driver;

try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  let cdp = driver.cdp;

  const readDungeon = async () => cdp.evaluate(() => {
    const h2 = Array.from(document.querySelectorAll('h2')).find((h) => (h.textContent || '').includes('Torture Dungeon'));
    if (!h2) return null;
    const root = h2.closest('div.fixed');
    if (!root) return { heading: h2.textContent, noRoot: true };
    const selects = Array.from(root.querySelectorAll('select'));
    const ps = selects[0], ts = selects[1];
    const status = h2.nextElementSibling ? (h2.nextElementSibling.textContent || '').trim() : '';
    const text = (root.innerText || '').replace(/\s+/g, ' ').trim();
    const prisonerName = ps && ps.selectedOptions[0] ? (ps.selectedOptions[0].textContent || '').trim() : null;
    const techniqueName = ts && ts.selectedOptions[0] ? (ts.selectedOptions[0].textContent || '').trim() : null;
    return {
      heading: (h2.textContent || '').trim(),
      selectCount: selects.length,
      prisonerIndex: ps ? ps.value : null,
      prisonerName,
      prisonerOptions: ps ? Array.from(ps.options).map((o) => (o.textContent || '').trim()) : [],
      technique: ts ? ts.value : null,
      techniqueName,
      status,
      hasLeave: Array.from(root.querySelectorAll('button')).some((b) => /Leave the Dungeon/i.test(b.textContent || '')),
      captionOk: Boolean(prisonerName && text.includes(prisonerName + ' · ')),
      hasConfession: /Confession Extracted/i.test(text),
      brokeUnder: Boolean(techniqueName && text.includes('broke under ' + techniqueName)),
      statusBroken: status.startsWith('CONFESSION EXTRACTED'),
      text: text.slice(0, 400),
      worldStage: Boolean(document.querySelector('[data-testid="world-stage"]')),
      world3d: Boolean(document.querySelector('[data-testid="world3d-view"]')),
    };
  });

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'vetting' });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  say('save click sent');
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  say('save dialog open');
  const seeded = await cdp.evaluate(({ key, dialog, jungeId, jungeName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    const inq = Array.isArray(c.vetting && c.vetting.inquiries) ? c.vetting.inquiries : [];
    if (!inq.length) return 'no-inquiries';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true, passedInquiryIds: inq.map((q) => q.id) };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.cycle = 1;
    c.dinarii = 1000;
    c.zersetzungRecords = [];
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: jungeId, name: jungeName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: 40,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Harmonious',
          willingToJoinMission: true, psyche: 100,
          jungen: { enrolled: true, trainingCycles: 4, graduated: true, darkness: 10, heat: 0, operations: [] },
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
  }, { key: KEY, dialog: DIALOG, jungeId: JUNGE_ID, jungeName: JUNGE_NAME });
  say('seed eval returned', seeded);
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  say('dialog closed');
  await sleep(600);
  say('seeded');

  // The macOS Chrome BTM force-quit lands ~30 s after a headless launch. Hand
  // the seeded archive to a fresh browser epoch (same convention as
  // madchen-arena-gameplay.mjs) rather than racing the kill clock.
  phase = 'handoff';
  const handoff = await cdp.evaluate((key) => localStorage.getItem(key), KEY);
  assert.ok(handoff && handoff.length > 1000, 'a seeded archive exists to hand off');
  await driver.relaunchBrowser();
  cdp = driver.cdp;
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'vetting' });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount after the browser handoff');
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open after the browser handoff');
  const reloaded = await cdp.evaluate(({ key, dialog, slots }) => {
    localStorage.setItem(key, slots);
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, slots: handoff });
  assert.equal(reloaded, 'clicked', 'Load Autosave could not be clicked after the handoff: ' + reloaded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after the browser handoff');
  await driver.waitFor(() => document.querySelector('[data-testid="progression-stage-badge"]')?.getAttribute('data-stage') === 'hegemon', 4000, 60, 'the handed-off campaign did not land at hegemon');
  say('handed off to a fresh browser');

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  const familySelected = await cdp.evaluate(() => document.querySelector('[data-testid="domus-subtab-family"]')?.getAttribute('aria-selected'));
  if (familySelected !== 'true') await driver.clickSelector('[data-testid="domus-subtab-family"]');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-strike-panel"]')), 6000, 60, 'the Jungen strike panel did not render');

  phase = 'pick-target';
  const picked = await cdp.evaluate((jungeId) => {
    const sel = document.querySelector('[data-testid="jungen-strike-target-' + jungeId + '"]');
    const btn = document.querySelector('[data-testid="jungen-strike-torture-' + jungeId + '"]');
    if (!sel || !btn) return { error: 'missing' };
    const opt = sel.selectedOptions[0];
    return { optionCount: sel.options.length, value: sel.value, name: opt ? (opt.textContent || '').split(' · ')[0].trim() : '', disabled: Boolean(btn.disabled) };
  }, JUNGE_ID);
  assert.ok(!picked.error, 'the target select or torture button is missing: ' + JSON.stringify(picked));
  assert.equal(picked.disabled, false, 'a graduate Junge can take the palette: ' + JSON.stringify(picked));
  assert.ok(picked.name.length > 0, 'the selected target has a name');
  say('picked target', JSON.stringify({ name: picked.name }));

  phase = 'torture-click';
  const clicked = await cdp.evaluate((jungeId) => {
    const btn = document.querySelector('[data-testid="jungen-strike-torture-' + jungeId + '"]');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, JUNGE_ID);
  assert.equal(clicked, 'clicked', 'the torture button could not be clicked: ' + clicked);
  say('torture clicked');

  phase = 'dungeon-open';
  await driver.waitFor(() => Array.from(document.querySelectorAll('h2')).some((h) => (h.textContent || '').includes('Torture Dungeon')), 8000, 60, 'the Torture Dungeon did not open');
  await driver.waitFor(() => { const t = document.body.innerText || ''; return t.includes('IN PRESSING') || t.includes('CONFESSION EXTRACTED') || t.includes('ENTERING'); }, 6000, 60, 'the dungeon status line did not render');
  const opened = await readDungeon();
  assert.equal(opened.heading, 'Torture Dungeon — 3D');
  assert.equal(opened.prisonerIndex, '0', 'the struck target is still first');
  assert.equal(opened.prisonerName, picked.name, 'the struck target is still preselected');
  assert.equal(opened.worldStage, false, 'a torture strike does not open a street world-stage');
  assert.equal(opened.world3d, false, 'the dungeon stays out of world3d');

  phase = 'roster';
  const rosterSeed = await cdp.evaluate((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    return {
      agents: (c.autonomousAgents || []).map((a) => a.name).filter(Boolean),
      heirs: (c.dynasty?.heirs || []).map((h) => h.name).filter(Boolean),
      spouse: c.dynasty?.spouseName || null,
    };
  }, KEY);
  assert.ok(rosterSeed && rosterSeed.agents.length > 0, 'the seeded campaign has autonomous citizens');
  const options = opened.prisonerOptions;
  assert.ok(new Set(options).size === options.length, 'the Prisoner select has no duplicate names');
  for (const name of rosterSeed.agents) assert.ok(options.includes(name), 'a free citizen can be picked in the dungeon: ' + name);
  for (const name of AUTHORITIES) assert.ok(options.includes(name), 'an Audience authority can be picked in the dungeon: ' + name);
  assert.ok(options.includes('Imperator Aurelian Prime'), 'even the Imperator is on the roster');
  assert.ok(!options.some((n) => /Markus/i.test(n)), 'the Markus hologram is not on the roster: ' + options.filter((n) => /Markus/i.test(n)).join(','));
  for (const name of rosterSeed.heirs) assert.ok(options.includes(name), 'dynasty heir on the roster: ' + name);
  if (rosterSeed.spouse) assert.ok(options.includes(rosterSeed.spouse), 'the consort is on the roster');
  say('roster', JSON.stringify({ optionCount: options.length, agents: rosterSeed.agents.length, authorities: AUTHORITIES.length, hasImperator: true, markus: false, includesStruck: options.includes(picked.name) }));

  phase = 'choose-citizen';
  const chosenName = rosterSeed.agents.find((n) => n !== picked.name && n !== 'Imperator Aurelian Prime');
  assert.ok(chosenName, 'a different living citizen to choose');
  const chosen = await cdp.evaluate((name) => {
    const h2 = Array.from(document.querySelectorAll('h2')).find((h) => (h.textContent || '').includes('Torture Dungeon'));
    const root = h2 && h2.closest('div.fixed');
    const sel = root && root.querySelectorAll('select')[0];
    if (!sel) return { error: 'no-select' };
    const idx = Array.from(sel.options).findIndex((o) => (o.textContent || '').trim() === name);
    if (idx < 0) return { error: 'not-found' };
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(sel, String(idx));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return { idx, value: sel.value };
  }, chosenName);
  assert.ok(!chosen.error, 'could not select the citizen in the dungeon Prisoner select: ' + JSON.stringify(chosen));
  await driver.waitFor((name) => {
    const h2 = Array.from(document.querySelectorAll('h2')).find((h) => (h.textContent || '').includes('Torture Dungeon'));
    const root = h2 && h2.closest('div.fixed');
    const sel = root && root.querySelectorAll('select')[0];
    return Boolean(sel && sel.selectedOptions[0] && (sel.selectedOptions[0].textContent || '').trim() === name);
  }, 5000, 60, 'the Prisoner select did not switch to the chosen citizen', [chosenName]);
  assert.equal(await cdp.evaluate(() => document.querySelector('[data-testid="world3d-view"]') ? true : false), false, 'choosing a citizen does not leave the dungeon');
  say('chosen citizen', JSON.stringify({ name: chosenName, optionIndex: chosen.idx }));

  phase = 'play-sequence';
  await driver.waitFor((name) => {
    const h2 = Array.from(document.querySelectorAll('h2')).find((h) => (h.textContent || '').includes('Torture Dungeon'));
    const root = h2 && h2.closest('div.fixed');
    const text = root ? (root.innerText || '').replace(/\s+/g, ' ') : '';
    return /confession extracted/i.test(text) && text.includes(name);
  }, 20000, 100, 'the Cold Interrogation sequence did not break the chosen citizen', [chosenName]);
  const played = await readDungeon();
  assert.equal(played.prisonerName, chosenName, 'the chosen citizen is the one in the chair');
  assert.equal(played.statusBroken, true, 'the sequence ends at CONFESSION EXTRACTED: ' + played.status);
  assert.equal(played.hasConfession, true, 'the Confession Extracted overlay is shown');
  assert.equal(played.brokeUnder, true, 'the overlay names the technique');
  assert.equal(played.captionOk, true, 'the caption is about the chosen citizen');
  assert.equal(played.hasLeave, true, 'the Leave the Dungeon button is present');
  assert.ok(played.text.includes(chosenName), 'the extract text names the chosen citizen');
  say('citizen sequence', JSON.stringify({ prisonerName: played.prisonerName, status: played.status, hasConfession: played.hasConfession, brokeUnder: played.brokeUnder, captionOk: played.captionOk }));

  phase = 'screenshot';
  await sleep(350);
  await writeFile(SHOT_CITIZEN, await cdp.captureScreenshot());
  say('screenshot wave-200-torture-dungeon-citizen-roster.png');

  phase = 'leave';
  const left = await cdp.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => /Leave the Dungeon/i.test(b.textContent || ''));
    if (!btn) return 'nobutton';
    btn.click();
    return 'clicked';
  });
  assert.equal(left, 'clicked', 'the Leave the Dungeon button was not found');
  await driver.waitFor(() => !Array.from(document.querySelectorAll('h2')).some((h) => (h.textContent || '').includes('Torture Dungeon')), 5000, 60, 'the dungeon did not close');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-strike-panel"]')), 5000, 60, 'the Jungen strike panel did not return after closing the dungeon');
  say('dungeon closed');

  console.log('WAVE200_TORTURE_DUNGEON_CITIZEN_ROSTER_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}