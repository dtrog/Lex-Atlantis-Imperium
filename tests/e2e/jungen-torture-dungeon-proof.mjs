#!/usr/bin/env node
/**
 * Wave 198 — a landed Jungen torture strike opens the 3D Torture Dungeon.
 * Seeds a graduate Junge (heir_198, Junge · Elite) and clicks the torture
 * button in the Jungen strike panel. The app must NOT open a street
 * world-stage or switch to the 3D Imperium: it opens the Torture Dungeon
 * full-screen with the struck target preselected as the prisoner.
 * Screenshot: docs/screenshots/wave-198-jungen-torture-dungeon.png.
 * Routing pinned: src/App.tsx:4066-4068 — a landed Jungen strike with
 * outcome.method === 'torture' calls setTortureDungeon3D({ prisonerName:
 * outcome.targetName }) instead of openWorldStage(); src/App.tsx:4118-4120 —
 * the Junge mind-rite torture calls setTortureDungeon3D({ prisonerName:
 * riteTargetName }). App.tsx:5534-5548 mounts <TortureDungeon3D
 * prisonerNames={[targetName, ...campaign.prisoners]} initialTechniqueId=…>,
 * and src/components/TortureDungeon3D.tsx:37,41,79 take prisonerNames[0] as
 * the preselected prisoner (prisonerIndex starts at 0).
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-torture-dungeon-proof.mjs
 * Finishes in ~35 s (boot 31 s + 4 s of assertions/screenshot).
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_DUNGEON = SHOT('wave-198-jungen-torture-dungeon.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const JUNGE_ID = 'heir_198';
const JUNGE_NAME = 'Octavius Vex';

const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let phase = 'boot';
let driver;

try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const readState = async () => cdp.evaluate((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === 'heir_198');
    const ops = h?.jungen?.operations || [];
    return {
      cycle: c.cycle,
      dinarii: c.dinarii,
      heat: h?.jungen?.heat,
      darkness: h?.jungen?.darkness,
      lastStrikeCycle: h?.jungen?.lastStrikeCycle || {},
      opCount: ops.length,
      lastOp: ops[ops.length - 1] || null,
    };
  }, KEY);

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
    return {
      heading: (h2.textContent || '').trim(),
      selectCount: selects.length,
      prisonerIndex: ps ? ps.value : null,
      prisonerName,
      prisonerOptions: ps ? Array.from(ps.options).map((o) => (o.textContent || '').trim()) : [],
      technique: ts ? ts.value : null,
      techniqueName: ts && ts.selectedOptions[0] ? (ts.selectedOptions[0].textContent || '').trim() : null,
      status,
      hasLeave: Array.from(root.querySelectorAll('button')).some((b) => /Leave the Dungeon/i.test(b.textContent || '')),
      captionOk: Boolean(prisonerName && text.includes(prisonerName + ' · ')),
      text: text.slice(0, 400),
      worldStage: Boolean(document.querySelector('[data-testid="world-stage"]')),
      world3d: Boolean(document.querySelector('[data-testid="world3d-view"]')),
    };
  });

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, jungeId, jungeName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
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
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await readState();
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1);
  assert.equal(pre.dinarii, 1000);
  assert.equal(pre.opCount, 0);
  say('seeded', JSON.stringify({ cycle: pre.cycle, dinarii: pre.dinarii, heat: pre.heat, darkness: pre.darkness }));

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
    return { optionCount: sel.options.length, value: sel.value, text: opt ? (opt.textContent || '').trim() : '', name: opt ? (opt.textContent || '').split(' · ')[0].trim() : '', disabled: Boolean(btn.disabled), title: btn.getAttribute('title') || '' };
  }, JUNGE_ID);
  assert.ok(!picked.error, 'the target select or torture button is missing: ' + JSON.stringify(picked));
  assert.ok(picked.optionCount >= 1, 'at least one target is offered');
  assert.equal(picked.disabled, false, 'a graduate Junge can take the palette: ' + JSON.stringify(picked));
  assert.ok(picked.name.length > 0, 'the selected target has a name');
  say('picked target', JSON.stringify(picked));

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
  const dungeon = await readDungeon();
  assert.ok(dungeon && dungeon.heading, 'the dungeon heading is missing');
  assert.equal(dungeon.heading, 'Torture Dungeon — 3D');
  assert.equal(dungeon.selectCount, 2, 'the dungeon shows the Prisoner and Technique selects');
  assert.equal(dungeon.prisonerIndex, '0', 'the struck target is the first prisoner');
  assert.equal(dungeon.prisonerName, picked.name, 'the Prisoner select is pre-set to the struck target');
  assert.ok(dungeon.prisonerOptions.includes(picked.name), 'the prisoner list carries the struck target');
  assert.equal(dungeon.captionOk, true, 'the caption names the struck prisoner');
  assert.equal(dungeon.hasLeave, true, 'the Leave the Dungeon button is present');
  assert.equal(dungeon.worldStage, false, 'a torture strike does not open a street world-stage');
  assert.equal(dungeon.world3d, false, 'the dungeon stays in the Polity theater instead of switching to world3d');
  say('dungeon', JSON.stringify({ heading: dungeon.heading, prisonerIndex: dungeon.prisonerIndex, prisonerName: dungeon.prisonerName, technique: dungeon.techniqueName, status: dungeon.status, captionOk: dungeon.captionOk }));

  phase = 'strike-state';
  await driver.waitFor((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = (c?.dynasty?.heirs || []).find((x) => x.id === 'heir_198');
    return (h?.jungen?.operations || []).length === 1;
  }, 5000, 60, 'the autosave did not record the torture strike', [KEY]);
  const post = await readState();
  assert.equal(post.dinarii, 910, 'a torture strike costs 90 DA');
  assert.equal(post.opCount, 1, 'one strike operation was recorded');
  assert.equal(post.lastOp.kind, 'strike');
  assert.equal(post.lastOp.method, 'torture');
  assert.equal(post.lastOp.targetName, picked.name);
  assert.equal(post.lastOp.cycle, 1);
  assert.equal(typeof post.lastOp.success, 'boolean');
  assert.equal(post.lastStrikeCycle[picked.value], 1, 'the target is marked struck this cycle');
  assert.ok(post.heat > 0, 'a torture strike raises Junge heat: ' + post.heat);
  assert.equal(post.darkness, post.lastOp.success ? 22 : 10, 'darkness only rises on a landed torture');
  say('strike state', JSON.stringify({ dinarii: post.dinarii, heat: post.heat, darkness: post.darkness, success: post.lastOp.success, detail: post.lastOp.detail }));

  phase = 'dungeon-shot';
  await sleep(700);
  await writeFile(SHOT_DUNGEON, await cdp.captureScreenshot());
  say('screenshot wave-198-jungen-torture-dungeon.png');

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

  console.log('WAVE198_JUNGEN_TORTURE_DUNGEON_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
