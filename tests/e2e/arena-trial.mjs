#!/usr/bin/env node
/** Live Chrome proof: a fresh campaign can enter the optional nonlethal Trial of the Thumb from the world arena; it auto-opens its verdict, refuses the slay thumb, records a humiliated ledger, returns to the inquiry guide without completing vetting, and never grants the normal arena purse or XP. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHOT = (name) => path.join(HERE, '..', '..', 'docs', 'screenshots', name);
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);

const readAutosave = () => driver.cdp.evaluate((key) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign || null; } catch { return null; }
}, KEY);

const snap = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const q = (id) => root?.querySelector('[data-testid="' + id + '"]') || document.querySelector('[data-testid="' + id + '"]');
  const attr = (el, key) => el?.getAttribute(key) ?? null;
  const boxOf = (el) => { const b = el?.getBoundingClientRect(); return b ? { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) } : null; };
  const shown = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 2 && b.height > 2 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0.02; };
  const verdict = q('spectacle-verdict');
  const clean = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const button = (id) => ({ shown: shown(q(id)), disabled: q(id)?.disabled ?? null, text: clean(q(id)) });
  const guide = q('guided-next-step');
  return {
    phase: attr(root, 'data-combat-phase'), overlay: attr(root, 'data-arena-overlay'), elapsed: Number(attr(root, 'data-arena-elapsed') || 0),
    theatre: attr(root, 'data-arena-theatre'), trial: attr(root, 'data-arena-trial'), coachState: attr(root, 'data-arena-trial-coach'),
    trialCoach: button('arena-trial-coach'), skip: button('arena-trial-skip'),
    verdictTrial: attr(verdict, 'data-trial'), verdictGrade: attr(verdict, 'data-grade'), verdictText: clean(verdict),
    verdictShown: shown(verdict), spare: button('spectacle-verdict-spare'), humiliate: button('spectacle-verdict-humiliate'), slay: button('spectacle-verdict-slay'),
    conclude: button('combat-conclude'), returnBtn: button('arena-theatre-return'),
    receipt: clean(q('spectacle-humiliation-receipt')),
    humiliation: attr(root, 'data-arena-humiliation'), fatality: attr(root, 'data-arena-fatality'),
    stage: boxOf(q('arena-stage')), rootScroll: root ? { top: Math.round(root.scrollTop), height: Math.round(root.scrollHeight), client: Math.round(root.clientHeight) } : null, viewport: [innerWidth, innerHeight],
    guide: clean(guide), guideTitle: clean(guide?.querySelector('[data-testid="guided-next-step-title"]')), guideCta: clean(document.querySelector('[data-testid="guided-next-step-cta"]')),
    arenaMounted: Boolean(root), worldCanvas: Boolean(document.querySelector('[data-testid="world3d-view"] canvas')),
  };
});

let phase = 'boot';
try {
  phase = 'fresh campaign and initial ledger';
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'vetting' });
  await sleep(500);
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor((sel) => Boolean(document.querySelector(sel)), 5000, 40, 'Save dialog did not open', [DIALOG]);
  await driver.waitFor(() => Boolean(JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null')?.autosave?.payload?.campaign), 6000, 80, 'autosave payload missing');
  const before = await readAutosave();
  assert.equal(before.vetting.completed, false, 'fixture must be a fresh campaign in vetting');
  assert.equal(before.vetting.arenaTrial ?? null, null, 'the trial starts untaken');
  console.log('FRESH CAMPAIGN', JSON.stringify({ vetting: before.vetting.completed, trial: before.vetting.arenaTrial ?? null, dinarii: before.dinarii, cycle: before.cycle, level: before.level, xp: before.xp }));
  await driver.clickSelector('[aria-label="Close Save & Load Archive"]');
  await sleep(200);

  phase = 'fresh world prompt';
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-launch-arena-trial"]')), 7000, 100, 'fresh vetting world prompt never offered Trial of the Thumb');
  const prompt = await driver.cdp.evaluate(() => Array.from(document.querySelectorAll('[data-testid="world3d-launch-arena-trial"], [data-testid="world3d-launch-ap-combat"]')).map((b) => ({ testid: b.getAttribute('data-testid'), text: (b.textContent || '').replace(/\s+/g, ' ').trim(), shown: b.getBoundingClientRect().width > 2 })));
  console.log('WORLD PROMPT', JSON.stringify(prompt));
  assert.ok(prompt.some((b) => b.testid === 'world3d-launch-arena-trial' && /Trial of the Thumb/i.test(b.text) && b.shown), 'fresh vetting must visibly offer the optional trial');
  await writeFile(SHOT('arena-trial-prompt-live.png'), await driver.cdp.captureScreenshot());
  await driver.clickSelector('[data-testid="world3d-launch-arena-trial"]');
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); return r?.getAttribute('data-arena-trial') === 'true' && r?.getAttribute('data-arena-theatre') === 'true'; }, 10000, 100, 'the trial did not land in the full-viewport theatre');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="arena-trial-coach"]')), 5000, 80, 'round-zero trial coach was not shown');
  const opened = await snap();
  console.log('TRIAL OPENED', JSON.stringify({ trial: opened.trial, theatre: opened.theatre, phase: opened.phase, coach: opened.coachState, stage: opened.stage, scroll: opened.rootScroll, viewport: opened.viewport }));
  assert.equal(opened.theatre, 'true');
  assert.equal(opened.trial, 'true');
  assert.equal(opened.coachState, 'available');
  assert.equal(opened.trialCoach.shown, true, 'the round-zero house coach must be visible in the clean theatre');
  assert.equal(opened.trialCoach.disabled, false);
  assert.match(opened.trialCoach.text, /Back the House — 25 DA/i, 'coach text: ' + opened.trialCoach.text);
  assert.equal(opened.skip.shown, true, 'skip is available during the optional trial');
  assert.ok(opened.stage.width >= 1300 && opened.stage.height >= 700, 'trial uses the full arena rather than a small inset: ' + JSON.stringify(opened.stage));
  assert.equal(opened.rootScroll.height, opened.rootScroll.client, 'the trial does not make the player scroll');
  await writeFile(SHOT('arena-trial-coach-live.png'), await driver.cdp.captureScreenshot());

  phase = 'coach → once-only live house bet';
  await driver.clickSelector('[data-testid="arena-trial-coach"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-trial-coach') === 'placed', 5000, 80, 'the trial did not record the house bet');
  const betPlaced = await snap();
  assert.equal(betPlaced.trialCoach.shown, false, 'the coach must disappear after the 25 DA ticket is placed');
  assert.equal(betPlaced.coachState, 'placed');
  console.log('HOUSE BET PLACED', JSON.stringify({ coachState: betPlaced.coachState, coachStillShown: betPlaced.trialCoach.shown }));

  phase = 'real-time trial to terminal';
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 250, 12000, 100, 'the trial show clock did not start');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  await driver.waitFor(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); return r?.getAttribute('data-combat-phase') === 'victory' && r?.getAttribute('data-arena-overlay') === 'verdict'; }, 90000, 200, 'the trial never auto-opened its verdict at terminal');
  await sleep(350);
  const terminal = await snap();
  console.log('TRIAL VERDICT AUTO', JSON.stringify({ phase: terminal.phase, overlay: terminal.overlay, trial: terminal.trial, verdictTrial: terminal.verdictTrial, verdictText: terminal.verdictText.slice(0, 260), slayDisabled: terminal.slay.disabled, concludeDisabled: terminal.conclude.disabled, returnDisabled: terminal.returnBtn.disabled, stage: terminal.stage, scroll: terminal.rootScroll }));
  assert.equal(terminal.phase, 'victory');
  assert.equal(terminal.overlay, 'verdict', 'the trial must auto-open the verdict without a Verdict button click');
  assert.equal(terminal.verdictTrial, 'true');
  assert.equal(terminal.verdictGrade, null, 'the trial card is not an ordinary paid spectacle grade');
  assert.match(terminal.verdictText, /Trial of the Thumb/i);
  assert.match(terminal.verdictText, /nonlethal/i);
  assert.doesNotMatch(terminal.verdictText, /PURSE .*LETHAL CARD/i, 'trial card must not advertise a lethal paid card');
  assert.equal(terminal.slay.disabled, true, 'the slay thumb must be refused on a trial');
  assert.match(terminal.slay.text, /forbidden in trial/i);
  assert.equal(terminal.humiliate.shown, true);
  assert.equal(terminal.humiliate.disabled, false);
  assert.equal(terminal.conclude.disabled, true, 'cannot skip the thumb through the conclusion button');
  assert.equal(terminal.returnBtn.disabled, true, 'cannot leave through Return to Arena before choosing a thumb');
  assert.equal(terminal.humiliation, 'none');
  await writeFile(SHOT('arena-trial-verdict-live.png'), await driver.cdp.captureScreenshot());

  phase = 'nonlethal humiliate verdict';
  await driver.clickSelector('[data-testid="spectacle-verdict-humiliate"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'strike', 5000, 25, 'the trial humiliate thumb did not reach its strike');
  await sleep(160);
  await writeFile(SHOT('arena-trial-humiliation-live.png'), await driver.cdp.captureScreenshot());
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'none', 12000, 80, 'trial mockery never restored');
  await sleep(350);
  const receipt = await snap();
  console.log('TRIAL RECEIPT', JSON.stringify({ overlay: receipt.overlay, receipt: receipt.receipt, humiliateDisabled: receipt.humiliate.disabled, concludeDisabled: receipt.conclude.disabled, returnDisabled: receipt.returnBtn.disabled, stage: receipt.stage, scroll: receipt.rootScroll }));
  assert.equal(receipt.overlay, 'verdict');
  assert.match(receipt.receipt, /No blood is spilled/i, 'the trial must explicitly spare blood');
  assert.match(receipt.receipt, /roar with laughter/i);
  assert.equal(receipt.slay.disabled, true);
  assert.equal(receipt.conclude.disabled, false, 'after the thumb the conclusion unlocks');
  assert.equal(receipt.returnBtn.disabled, false);
  assert.equal(receipt.rootScroll.height, receipt.rootScroll.client, 'verdict does not make the page scroll');

  phase = 'finish rite → world inquiry guide';
  await driver.clickSelector('[data-testid="arena-theatre-return"]');
  await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'), 8000, 100, 'the trial did not close to the world');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="guided-next-step"]')), 8000, 100, 'the guided objective did not return after the trial');
  const world = await snap();
  console.log('WORLD RETURN', JSON.stringify({ arenaMounted: world.arenaMounted, worldCanvas: world.worldCanvas, guideTitle: world.guideTitle, guide: world.guide.slice(0, 300), guideCta: world.guideCta }));
  assert.equal(world.arenaMounted, false);
  assert.equal(world.worldCanvas, true, 'the trial returns to the living world');
  assert.match(world.guide, /Answer Examinator-III \(0\/4 Inquiries\)/i, 'the next guide returns to the inquiry docket');
  assert.match(world.guideCta, /Face Examinator-III/i);
  assert.doesNotMatch(world.guide, /Trial of the Thumb/i, 'the once-only trial offer is gone after it is completed');

  phase = 'persisted ledger';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor((sel) => Boolean(document.querySelector(sel)), 5000, 40, 'Save dialog did not reopen for ledger proof', [DIALOG]);
  const after = await readAutosave();
  console.log('PERSISTED TRIAL', JSON.stringify({ vetting: after?.vetting?.completed, arenaTrial: after?.vetting?.arenaTrial ?? null, dinarii: after?.dinarii, cycle: after?.cycle, level: after?.level, xp: after?.xp, gladiatorWins: after?.gladiatorWins, remains: after?.remains?.length ?? null, nationControl: after?.nations?.[0]?.control }));
  assert.ok(after, 'saved campaign must be readable');
  assert.deepEqual(after.vetting.arenaTrial, { completed: true, verdict: 'humiliated', cycle: before.cycle });
  assert.equal(after.vetting.completed, false, 'the trial must not complete the real vetting');
  assert.equal(after.vetting.passedInquiryIds.length, 0, 'the trial grants no inquiry credit');
  assert.equal(after.level, before.level, 'the trial grants no XP level');
  assert.equal(after.xp, before.xp, 'the trial grants no XP');
  assert.equal(after.gladiatorWins, before.gladiatorWins, 'the trial does not count as a career gladiator win');
  assert.equal(after.remains?.length ?? 0, before.remains?.length ?? 0, 'the nonlethal verdict adds no remains');
  assert.equal(after.nations[0].control, before.nations[0].control, 'the trial conquers nothing');
  await driver.clearErrorsAndAssertClean('arena trial');
  console.log(JSON.stringify({ ok: true, screenshots: ['arena-trial-prompt-live.png', 'arena-trial-coach-live.png', 'arena-trial-verdict-live.png', 'arena-trial-humiliation-live.png'], before: { dinarii: before.dinarii, level: before.level, xp: before.xp, cycle: before.cycle }, after: { dinarii: after.dinarii, level: after.level, xp: after.xp, cycle: after.cycle, arenaTrial: after.vetting.arenaTrial, vettingCompleted: after.vetting.completed }, conclusionUnlocked: receipt.conclude.disabled === false }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
