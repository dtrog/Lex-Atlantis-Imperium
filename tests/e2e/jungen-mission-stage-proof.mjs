#!/usr/bin/env node
/**
 * Wave 197 — the Jungen mission board comes alive in the 3D Imperium.
 * Seeds a graduate Junge (heir_197, Junge · Elite), draws his board, lays
 * two groundwork actions on the first target (12 DA, +8% chance each), then
 * answers the leading petition. The app must leave the Polity screen for
 * the 3D Imperium and open a world-stage for the answered target with
 * school 'jungen' and the chosen board method (the new StageMethod words).
 * Screenshots: docs/screenshots/wave-197-jungen-groundwork-2of2.png,
 * docs/screenshots/wave-197-jungen-mission-stage.png.
 * Focused standalone proof — register in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-mission-stage-proof.mjs
 * Finishes in ~20 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_GROUNDWORK = SHOT('wave-197-jungen-groundwork-2of2.png');
const SHOT_STAGE = SHOT('wave-197-jungen-mission-stage.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const JUNGE_ID = 'heir_197';
const JUNGE_NAME = 'Octavius Vex';

const chanceOf = (title) => {
  const m = /chance\s+(\d+)%/.exec(title || '');
  return m ? Number(m[1]) : NaN;
};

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

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const readCampaign = async () => cdp.evaluate((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === 'heir_197');
    const mb = h?.jungen?.missionBoard || null;
    return {
      cycle: c.cycle,
      dinarii: c.dinarii,
      heirCount: (c.dynasty?.heirs || []).length,
      jungen: h?.jungen ? { enrolled: Boolean(h.jungen.enrolled), graduated: Boolean(h.jungen.graduated), heat: h.jungen.heat, darkness: h.jungen.darkness } : null,
      hasBoard: Boolean(mb),
      boardCycle: mb?.cycle ?? null,
      offerCount: mb?.offers?.length ?? 0,
      groundwork: mb?.groundwork ? { ...mb.groundwork } : {},
      resolutionCount: mb?.resolutions?.length ?? 0,
      newestResolution: mb?.resolutions && mb.resolutions[0] ? mb.resolutions[0] : null,
    };
  }, KEY);

  const readBoard = async () => cdp.evaluate(() => {
    const offerEl = document.querySelector('[data-testid^="jungen-board-offer-"][data-board-state="leading"]')
      || document.querySelector('[data-testid^="jungen-board-offer-"]');
    if (!offerEl) return null;
    const offerId = (offerEl.getAttribute('data-testid') || '').slice('jungen-board-offer-'.length);
    const selects = Array.from(offerEl.querySelectorAll('select[data-testid^="jungen-board-method-"]'));
    const targets = selects.map((select) => {
      const testid = select.getAttribute('data-testid') || '';
      const targetId = testid.slice(('jungen-board-method-' + offerId + '-').length);
      const suffix = offerId + '-' + targetId;
      const li = select.closest('li');
      const first = li ? li.firstElementChild : null;
      const label = first ? (first.textContent || '').replace(/\s+/g, ' ').trim() : '';
      const net = offerEl.querySelector('[data-testid="jungen-board-net-' + suffix + '"]');
      const countEl = offerEl.querySelector('[data-testid="jungen-board-groundwork-count-' + suffix + '"]');
      const button = offerEl.querySelector('[data-testid="jungen-board-groundwork-' + suffix + '"]');
      return {
        id: targetId, suffix, label, name: label.split(' · ')[0],
        method: select.value,
        expectedNet: Number(select.getAttribute('data-expected-net') || 'NaN'),
        title: select.getAttribute('title') || '',
        netText: net ? (net.textContent || '').replace(/\s+/g, ' ').trim() : '',
        countText: countEl ? (countEl.textContent || '').replace(/\s+/g, ' ').trim() : '',
        groundDisabled: button ? Boolean(button.disabled) : null,
      };
    });
    const notice = document.querySelector('[data-testid="jungen-board-notice"]');
    const resolve = offerEl.querySelector('[data-testid="jungen-board-resolve-' + offerId + '"]');
    return {
      offerId,
      state: offerEl.getAttribute('data-board-state') || '',
      offerCount: document.querySelectorAll('[data-testid^="jungen-board-offer-"]').length,
      targets,
      resolveDisabled: resolve ? Boolean(resolve.disabled) : null,
      notice: notice ? (notice.textContent || '').replace(/\s+/g, ' ').trim() : '',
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
  const pre = await readCampaign();
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1);
  assert.equal(pre.dinarii, 1000);
  assert.equal(pre.heirCount, 1, 'the seed leaves one heir');
  assert.equal(pre.jungen.enrolled, true);
  assert.equal(pre.jungen.graduated, true);
  assert.equal(pre.hasBoard, false, 'the seed leaves no mission board yet');
  say('seeded', JSON.stringify({ cycle: pre.cycle, dinarii: pre.dinarii, jungen: pre.jungen }));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  const familySelected = await cdp.evaluate(() => document.querySelector('[data-testid="domus-subtab-family"]')?.getAttribute('aria-selected'));
  if (familySelected !== 'true') { await driver.clickSelector('[data-testid="domus-subtab-family"]'); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-mission-board"]')), 6000, 60, 'the Jungen mission board did not render');
  say('lineage');

  phase = 'draw';
  const drawClicked = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="jungen-board-draw-heir_197"]');
    if (!b) return 'nobtn';
    b.click();
    return 'clicked';
  });
  assert.equal(drawClicked, 'clicked', 'the board draw button was not available: ' + drawClicked);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid^="jungen-board-offer-"]')), 6000, 60, 'the drawn mission board did not render offers');
  await sleep(200);

  phase = 'groundwork-0';
  const g0 = await readBoard();
  assert.ok(g0, 'the drawn board rendered no leading offer');
  assert.equal(g0.state, 'leading');
  assert.ok(g0.targets.length >= 1, 'the offer lists at least one target');
  assert.equal(g0.resolveDisabled, false, 'the leading offer can be answered: ' + JSON.stringify(g0));
  const tgt = g0.targets[0];
  assert.match(tgt.countText, /^groundwork 0\/2$/, 'the target starts at groundwork 0/2');
  assert.equal(tgt.groundDisabled, false, 'the groundwork button is enabled at 0/2');
  const chance0 = chanceOf(tgt.title);
  assert.ok(Number.isFinite(chance0), 'the chance percentage is in the method title: ' + tgt.title);
  const chanceOther0 = g0.targets[1] ? chanceOf(g0.targets[1].title) : null;
  say('groundwork zero', JSON.stringify({ offerId: g0.offerId, targets: g0.targets.length, count: tgt.countText, chance: chance0, net: tgt.expectedNet }));

  phase = 'groundwork-1';
  const clickGroundwork = async (suffix) => cdp.evaluate((s) => {
    const b = document.querySelector('[data-testid="jungen-board-groundwork-' + s + '"]');
    if (!b) return 'nobutton';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, suffix);
  assert.equal(await clickGroundwork(tgt.suffix), 'clicked');
  await driver.waitFor((suffix) => {
    const el = document.querySelector('[data-testid="jungen-board-groundwork-count-' + suffix + '"]');
    return Boolean(el && (el.textContent || '').includes('1/2'));
  }, 4000, 60, 'the groundwork count did not reach 1/2', [tgt.suffix]);
  const dbgAfter1 = await readCampaign();
  say('state after click 1', JSON.stringify({ dinarii: dbgAfter1.dinarii, groundwork: dbgAfter1.groundwork }));
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = (c?.dynasty?.heirs || []).find((x) => x.id === 'heir_197');
    return h?.jungen?.missionBoard?.groundwork?.[id] === 1 && c?.dinarii === 988;
  }, 4000, 60, 'the autosave did not record the first groundwork (groundwork 1, 988 DA)', [{ key: KEY, id: tgt.id }]);
  const g1 = await readBoard();
  assert.match(g1.targets[0].countText, /^groundwork 1\/2$/);
  assert.equal(g1.targets[0].groundDisabled, false);
  assert.equal(chanceOf(g1.targets[0].title), chance0 + 8, 'one groundwork adds +8% chance');
  assert.ok(g1.targets[0].expectedNet > tgt.expectedNet, 'the expected net rises with the groundwork');
  assert.match(g1.notice, /Groundwork laid around .*: 1\/2 · \+8% to the roll · −12 DA\./);
  if (g0.targets[1]) assert.equal(chanceOf(g1.targets[1].title), chanceOther0, 'the other target is untouched');
  say('groundwork one', JSON.stringify({ count: g1.targets[0].countText, chance: chanceOf(g1.targets[0].title), net: g1.targets[0].expectedNet, notice: g1.notice }));

  phase = 'groundwork-2';
  assert.equal(await clickGroundwork(tgt.suffix), 'clicked');
  await driver.waitFor((suffix) => {
    const el = document.querySelector('[data-testid="jungen-board-groundwork-count-' + suffix + '"]');
    return Boolean(el && (el.textContent || '').includes('2/2'));
  }, 4000, 60, 'the groundwork count did not reach 2/2', [tgt.suffix]);
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = (c?.dynasty?.heirs || []).find((x) => x.id === 'heir_197');
    return h?.jungen?.missionBoard?.groundwork?.[id] === 2 && c?.dinarii === 976;
  }, 4000, 60, 'the autosave did not record the second groundwork (groundwork 2, 976 DA)', [{ key: KEY, id: tgt.id }]);
  const g2 = await readBoard();
  assert.match(g2.targets[0].countText, /^groundwork 2\/2$/);
  assert.equal(g2.targets[0].groundDisabled, true, 'the groundwork button is disabled at 2/2');
  assert.equal(chanceOf(g2.targets[0].title), chance0 + 16, 'two groundworks add +16% chance');
  assert.ok(g2.targets[0].expectedNet > g1.targets[0].expectedNet, 'the expected net rises again');
  assert.match(g2.notice, /Groundwork laid around .*: 2\/2 · \+16% to the roll · −12 DA\./);
  assert.equal(await clickGroundwork(tgt.suffix), 'disabled', 'a third groundwork is refused by the disabled button');
  say('groundwork two', JSON.stringify({ count: g2.targets[0].countText, chance: chanceOf(g2.targets[0].title), net: g2.targets[0].expectedNet, notice: g2.notice }));

  phase = 'groundwork-shot';
  await cdp.evaluate((suffix) => { const el = document.querySelector('[data-testid="jungen-board-groundwork-count-' + suffix + '"]'); if (el) el.scrollIntoView({ block: 'center' }); }, tgt.suffix);
  await sleep(300);
  const groundworkHit = await cdp.evaluate((suffix) => {
    const el = document.querySelector('[data-testid="jungen-board-groundwork-count-' + suffix + '"]');
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered:' + (hit ? hit.tagName : 'null');
  }, tgt.suffix);
  assert.equal(groundworkHit, 'clear', 'the groundwork 2/2 line is the visible top element: ' + groundworkHit);
  await sleep(200);
  await writeFile(SHOT_GROUNDWORK, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_GROUNDWORK));

  phase = 'resolve';
  const methods = {};
  for (const t of g2.targets) methods[t.id] = t.method;
  const resolveClicked = await cdp.evaluate((offerId) => {
    const b = document.querySelector('[data-testid="jungen-board-resolve-' + offerId + '"]');
    if (!b) return 'nobutton';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, g2.offerId);
  assert.equal(resolveClicked, 'clicked', 'the resolve button could not be clicked: ' + resolveClicked);
  say('resolve clicked', g2.offerId);

  phase = 'stage-open';
  let live = null;
  const stageDeadline = Date.now() + 25000;
  while (Date.now() < stageDeadline) {
    const snap = await cdp.evaluate(() => {
      const root = document.querySelector('[data-testid="world-stage"]');
      const deed = Boolean(document.querySelector('[data-testid="deed-cinematic"]'));
      if (!root) return { deed, phase: null };
      const rr = root.getBoundingClientRect();
      return {
        deed,
        phase: root.getAttribute('data-stage-phase'),
        school: root.getAttribute('data-stage-school'),
        method: root.getAttribute('data-stage-method'),
        target: root.getAttribute('data-stage-target'),
        targetName: root.getAttribute('data-stage-target-name'),
        rootW: rr.width, rootH: rr.height, rootOpacity: Number(getComputedStyle(root).opacity),
        world: Boolean(document.querySelector('[data-testid="world3d-view"]')),
        text: (root.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200),
      };
    });
    if (snap.deed) { const a = await dismissDeed(); say('deed dismissed', a); continue; }
    if (snap.phase === 'impact' || snap.phase === 'hold') { live = snap; break; }
    await sleep(30);
  }
  assert.ok(live, 'the world-stage never reached its impact/hold beat after the mission was answered');
  await writeFile(SHOT_STAGE, await cdp.captureScreenshot());
  say('stage mid', JSON.stringify(live));
  say('screenshot', path.basename(SHOT_STAGE));

  phase = 'stage-assert';
  assert.equal(live.school, 'jungen', 'the answered petition stages as a Jungen action');
  assert.ok(Object.prototype.hasOwnProperty.call(methods, live.target), 'the stage names one of the offered targets: ' + live.target);
  assert.equal(live.method, methods[live.target], 'the stage uses the chosen board method');
  const targetName = g2.targets.find((t) => t.id === live.target).name;
  assert.equal(live.targetName, targetName, 'the stage names the offered target');
  assert.equal(live.world, true, 'the stage sits in the 3D Imperium view');
  assert.ok(live.rootW > 0 && live.rootH > 0 && live.rootOpacity > 0.5, 'the world-stage banner is visible: ' + JSON.stringify(live));
  assert.match(live.text, /Jungen/i);
  say('stage attrib', JSON.stringify({ phase: live.phase, school: live.school, method: live.method, target: live.target, targetName: live.targetName }));

  phase = 'stage-restore';
  await driver.waitFor(() => document.querySelector('[data-testid="world-stage"]')?.getAttribute('data-stage-phase') === 'restored', 9000, 60, 'the world-stage never reached restored');
  say('stage restored');

  phase = 'resolution-state';
  await driver.waitFor((key) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = (c?.dynasty?.heirs || []).find((x) => x.id === 'heir_197');
    return (h?.jungen?.missionBoard?.resolutions || []).length >= 1;
  }, 5000, 60, 'the autosave did not record the answered petition', [KEY]);
  const post = await readCampaign();
  assert.equal(post.resolutionCount, 1, 'one petition was answered');
  assert.equal(post.newestResolution.missionId, g2.offerId);
  assert.equal(post.newestResolution.cycle, 1);
  assert.equal(post.newestResolution.total, g2.targets.length, 'the resolution covers every offered target');
  assert.deepEqual(post.newestResolution.methods, methods, 'the resolution records the chosen board methods');
  assert.equal(post.groundwork[tgt.id], 2, 'the groundwork stays on the answered board record');
  say('resolution state', JSON.stringify({ missionId: post.newestResolution.missionId, broken: post.newestResolution.broken, total: post.newestResolution.total, summary: post.newestResolution.summary }));

  console.log('WAVE197_JUNGEN_MISSION_STAGE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
