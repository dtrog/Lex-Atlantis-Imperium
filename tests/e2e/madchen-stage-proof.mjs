#!/usr/bin/env node
/**
 * Wave 199 — the Mädchen route from the Polity screen into the 3D Imperium.
 * Seeds an Elite Mädchen (heir_199, Lyra Corvus) at 95 bloodlust with her rival
 * heir Brutus Corvus in the household. From the School Strike Palette she
 * chooses Brutus and strikes with HUMILIATE. The App must leave the Polity
 * screen (the Bay is not the 3D theatre), bring the 3D Imperium forward and
 * open a world-stage with school 'madchen', method 'humiliate' and the chosen
 * target — the same openWorldStage path a Junge uses, fixed in Wave 197.
 * Routing pinned: src/App.tsx:1289 openWorldStage calls setTheater('world3d')
 * (so the Polity theatre hands over to the 3D Imperium); src/App.tsx:3973-4010
 * onMadchenStrike sends both Mädchen blades (assassinate | humiliate) to
 * openWorldStage({ school: 'madchen', method, targetName, targetKind });
 * src/components/ImperiumWorld3DView.tsx:9885-9888 renders the world-stage
 * chip data-stage-school / data-stage-method / data-stage-target-name.
 * Screenshot: docs/screenshots/wave-199-madchen-stage.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/madchen-stage-proof.mjs
 * Finishes in ~33 s (boot ~21 s + deed skip + assertions).
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_STAGE = SHOT('wave-199-madchen-stage.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const MADCHEN_ID = 'heir_199';
const MADCHEN_NAME = 'Lyra Corvus';
const TARGET_ID = 'heir_199_brutus';
const TARGET_NAME = 'Brutus Corvus';

const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let phase = 'boot';
let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissDeed = async () => {
    const present = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (!present) return 'absent';
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="deed-cinematic-skip"]')) || Boolean(document.querySelector('[data-testid="deed-cinematic-close"]:not(:disabled)')), 3000, 50, 'the deed cinematic offers no enabled control');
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

  const readCampaign = async () => cdp.evaluate((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === 'heir_199');
    const m = h?.madchen || null;
    return {
      cycle: c.cycle, dinarii: c.dinarii,
      heirCount: (c.dynasty?.heirs || []).length,
      heirs: (c.dynasty?.heirs || []).map((x) => x.name),
      madchen: m ? { enrolled: Boolean(m.enrolled), graduated: Boolean(m.graduated), firstBloodCycle: m.firstBloodCycle, bloodlust: m.bloodlust, heat: m.heat, notoriety: m.notoriety } : null,
      briefing: c.markusBriefing || '',
    };
  }, KEY);

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, madchenId, madchenName, targetId, targetName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.cycle = 1;
    c.dinarii = 1000;
    const gritty = { might: 34, agility: 36, intellect: 30, charisma: 30, cunning: 30, resilience: 38 };
    const base = {
      stats: gritty, generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus',
      inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial',
      isDesignatedHeir: false, tutoringLevel: 4, affinity: 22,
      politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted',
      willingToJoinMission: false, combatLevel: 2,
    };
    const lyra = {
      ...base, id: madchenId, name: madchenName, gender: 'female', ageCycles: 20,
      madchen: {
        enrolled: true, firstBloodCycle: 1, trainingCycles: 4, graduated: true,
        bloodlust: 95, heat: 0, notoriety: 0,
        bloodRites: { completed: 4, fatalities: 4, humiliations: 0 },
      },
    };
    const brutus = { ...base, id: targetId, name: targetName, gender: 'male', ageCycles: 17 };
    c.dynasty = { ...(c.dynasty || {}), spouseName: 'Livia Corvus', heirs: [lyra, brutus] };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, madchenId: MADCHEN_ID, madchenName: MADCHEN_NAME, targetId: TARGET_ID, targetName: TARGET_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await readCampaign();
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1);
  assert.equal(pre.dinarii, 1000);
  assert.equal(pre.heirCount, 2, 'the seed leaves the Mädchen and her rival heir');
  assert.ok(pre.heirs.includes(MADCHEN_NAME) && pre.heirs.includes(TARGET_NAME), 'both seeded heirs survive the normaliser');
  assert.equal(pre.madchen.enrolled, true);
  assert.equal(pre.madchen.graduated, true);
  assert.equal(pre.madchen.firstBloodCycle, 1);
  assert.equal(pre.madchen.bloodlust, 95);
  assert.equal(pre.madchen.heat, 0);
  say('seeded', JSON.stringify({ cycle: pre.cycle, dinarii: pre.dinarii, heirs: pre.heirs, madchen: pre.madchen }));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  const familySelected = await cdp.evaluate(() => document.querySelector('[data-testid="domus-subtab-family"]')?.getAttribute('aria-selected'));
  if (familySelected !== 'true') { await driver.clickSelector('[data-testid="domus-subtab-family"]'); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="madchen-strike-panel"]')), 6000, 60, 'the Mädchen strike panel did not render');
  say('lineage');

  phase = 'panel';
  const before = await cdp.evaluate((id) => {
    const root = document.querySelector('[data-testid="madchen-strike-panel"]');
    return {
      world3d: Boolean(document.querySelector('[data-testid="world3d-view"]')),
      heading: root ? ((root.querySelector('h3') || {}).textContent || '').replace(/\s+/g, ' ').trim() : '',
      hasAssassinate: Boolean(document.querySelector('[data-testid="madchen-strike-assassinate-' + id + '"]')),
      hasHumiliate: Boolean(document.querySelector('[data-testid="madchen-strike-humiliate-' + id + '"]')),
    };
  }, MADCHEN_ID);
  assert.equal(before.world3d, false, 'the seed starts on the Polity screen, not in the 3D Imperium');
  assert.match(before.heading, /Mädchen/i, 'the Mädchen strike palette is on screen: ' + before.heading);
  assert.equal(before.hasAssassinate, true, 'the Mädchen palette offers Assassinate');
  assert.equal(before.hasHumiliate, true, 'the Mädchen palette offers Humiliate');
  say('panel', JSON.stringify(before));

  phase = 'choose';
  const info = await cdp.evaluate(({ heirId, targetId }) => {
    const sel = document.querySelector('[data-testid="madchen-strike-target-' + heirId + '"]');
    if (!sel) return null;
    const opts = Array.from(sel.options).map((o) => ({ value: o.value, text: (o.textContent || '').replace(/\s+/g, ' ').trim() }));
    const pick = opts.find((o) => o.value === targetId) || null;
    const btn = document.querySelector('[data-testid="madchen-strike-humiliate-' + heirId + '"]');
    return { selValue: sel.value, optCount: opts.length, pick, firstOpts: opts.slice(0, 4), disabled: Boolean(btn && btn.disabled), title: btn ? btn.title : '', btnText: btn ? (btn.textContent || '').trim() : '' };
  }, { heirId: MADCHEN_ID, targetId: TARGET_ID });
  assert.ok(info, 'the Mädchen target select is missing');
  assert.ok(info.pick, 'the rival heir Brutus Corvus is an offered Mädchen target');
  assert.equal(info.disabled, false, 'the Elite Mädchen Humiliate blade is enabled');
  assert.equal(info.btnText, 'Humiliate');
  assert.match(info.title, /^Order Humiliate against the marked target/, 'the blade names its craft: ' + info.title);
  if (info.selValue !== TARGET_ID) {
    const changed = await cdp.evaluate(({ heirId, targetId }) => {
      const sel = document.querySelector('[data-testid="madchen-strike-target-' + heirId + '"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
      setter.call(sel, targetId);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return sel.value;
    }, { heirId: MADCHEN_ID, targetId: TARGET_ID });
    assert.equal(changed, TARGET_ID, 'the Mädchen target select took the chosen target');
  }
  await driver.waitFor(({ heirId, targetId }) => document.querySelector('[data-testid="madchen-strike-target-' + heirId + '"]')?.value === targetId, 2000, 40, 'the Mädchen target select did not settle on the chosen target', [{ heirId: MADCHEN_ID, targetId: TARGET_ID }]);
  const chosen = await cdp.evaluate((heirId) => {
    const sel = document.querySelector('[data-testid="madchen-strike-target-' + heirId + '"]');
    const o = sel.options[sel.selectedIndex];
    return { value: sel.value, text: o ? (o.textContent || '').replace(/\s+/g, ' ').trim() : '', optCount: sel.options.length };
  }, MADCHEN_ID);
  assert.equal(chosen.value, TARGET_ID, 'the select is on Brutus Corvus');
  assert.ok(chosen.text.startsWith(TARGET_NAME), 'the selected option names Brutus Corvus: ' + chosen.text);
  say('target chosen', JSON.stringify(chosen));

  phase = 'click';
  const clicked = await cdp.evaluate((id) => {
    const b = document.querySelector('[data-testid="madchen-strike-humiliate-' + id + '"]');
    if (!b) return 'nobtn';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, MADCHEN_ID);
  assert.equal(clicked, 'clicked', 'the Humiliate blade could not be clicked: ' + clicked);

  phase = 'stage';
  let live = null;
  const stageDeadline = Date.now() + 25000;
  while (Date.now() < stageDeadline) {
    const snap = await cdp.evaluate(() => {
      const root = document.querySelector('[data-testid="world-stage"]');
      const deed = Boolean(document.querySelector('[data-testid="deed-cinematic"]'));
      if (!root) return { deed, phase: null, world3d: Boolean(document.querySelector('[data-testid="world3d-view"]')) };
      const rr = root.getBoundingClientRect();
      return {
        deed,
        phase: root.getAttribute('data-stage-phase'),
        school: root.getAttribute('data-stage-school'),
        method: root.getAttribute('data-stage-method'),
        target: root.getAttribute('data-stage-target'),
        targetName: root.getAttribute('data-stage-target-name'),
        palette: root.getAttribute('data-stage-palette'),
        rootW: rr.width, rootH: rr.height, rootOpacity: Number(getComputedStyle(root).opacity),
        world: Boolean(document.querySelector('[data-testid="world3d-view"]')),
        text: (root.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240),
      };
    });
    if (snap.deed) { const a = await dismissDeed(); say('deed dismissed', a); continue; }
    if (snap.phase === 'impact' || snap.phase === 'hold') { live = snap; break; }
    await sleep(30);
  }
  assert.ok(live, 'the world-stage never reached its impact/hold beat after the Mädchen humiliate strike');
  await writeFile(SHOT_STAGE, await cdp.captureScreenshot());
  say('stage mid', JSON.stringify(live));
  say('screenshot', path.basename(SHOT_STAGE));

  phase = 'stage-assert';
  assert.equal(live.school, 'madchen', 'the strike stages with the Mädchen palette');
  assert.equal(live.method, 'humiliate', 'the stage uses the strike that was clicked');
  assert.equal(live.target, TARGET_ID, 'the stage names the chosen target id');
  assert.equal(live.targetName, TARGET_NAME, 'the stage names the chosen target');
  assert.equal(live.world, true, 'the strike brought the 3D Imperium forward');
  assert.ok(live.rootW > 0 && live.rootH > 0 && live.rootOpacity > 0.5, 'the world-stage banner is visible: ' + JSON.stringify(live));
  assert.match(live.text, /Mädchen/i, 'the stage banner speaks for the Mädchen: ' + live.text);
  assert.match(live.text, /humiliate/i, 'the stage banner names the method: ' + live.text);
  assert.ok(live.text.includes(TARGET_NAME), 'the stage banner names the target: ' + live.text);

  phase = 'stage-restore';
  await driver.waitFor(() => document.querySelector('[data-testid="world-stage"]')?.getAttribute('data-stage-phase') === 'restored', 9000, 60, 'the world-stage never reached restored');
  say('stage restored');

  phase = 'outcome';
  await driver.waitFor((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = (c?.dynasty?.heirs || []).find((x) => x.id === 'heir_199');
    return Boolean(h?.madchen) && (h.madchen.bloodlust !== 95 || h.madchen.heat !== 0);
  }, 5000, 60, 'the autosave did not record the Mädchen strike', [KEY]);
  const post = await readCampaign();
  const success = post.madchen.bloodlust === 85;
  if (success) {
    assert.equal(post.madchen.heat, 4, 'a landed humiliate books 4 heat');
    assert.equal(post.madchen.notoriety, 6, 'a landed humiliate books 6 notoriety');
  } else {
    assert.equal(post.madchen.bloodlust, 100, 'a missed humiliate leaves 5 bloodlust residue');
    assert.equal(post.madchen.heat, 14, 'a missed strike books flat heat 14');
    assert.equal(post.madchen.notoriety, 0, 'a miss books no notoriety');
  }
  assert.equal(post.dinarii, 975, 'the 25 DA coin is spent either way');
  assert.match(post.briefing, /Brutus Corvus/, 'the strike message names the chosen target: ' + post.briefing);
  say('outcome', JSON.stringify({ success, bloodlust: post.madchen.bloodlust, heat: post.madchen.heat, notoriety: post.madchen.notoriety, dinarii: post.dinarii, briefing: post.briefing }));

  console.log('WAVE199_MADCHEN_STAGE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
