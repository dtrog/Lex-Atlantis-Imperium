#!/usr/bin/env node
/**
 * Wave 140 — live-app witness of the Cycle Ledger Digest heaviest-share note.
 * Drives the real app: seed two enrolled sons with heat through the Save dialog,
 * click the HUD advance-cycle button, cross the preflight, and read the settled
 * digest dialog, then click Seal the Ledger (Wave 141) and read the same settled
 * ledger from the Polity lineage Jungen ledger panel. Wave 142 reloads the
 * sealed save by Quick Resume, re-reads that panel, then settles a second
 * cycle (2 → 3) and asserts the ledger is replaced, not accumulated.
 * Screenshots: docs/screenshots/wave-140-live-digest-share.png and
 * docs/screenshots/wave-141-ledger-panel.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs
 * Waves 146–147: the settled digest is persisted (lastCycleDigest), reopened from the
 * ledger panel after a cold load, then replaced by the cycle-4 digest after a third settle.
 * Wave 148 reloads after cycle 4 and proves lastCycleDigest still reopens the same digest.
 * Finishes in ~24 s: inside the macOS Chrome BTM (~30 s) budget of the hidden headless run.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-140-live-digest-share.png');
const SHOT_PANEL = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-141-ledger-panel.png');
const SHOT_FEE_DIGEST = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-144-fee-digest.png');
const SHOT_FEE_PANEL = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-144-fee-ledger-panel.png');
const SHOT_REOPEN = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-146-reopened-digest.png');
const SHOT_CYCLE4 = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-147-cycle4-digest.png');
const SHOT_RELOAD4 = path.join(REPO_ROOT, 'docs', 'screenshots', 'wave-148-cycle4-after-reload.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_A = 'heir_140_a';
const HEIR_B = 'heir_140_b';
const NAME_A = 'Octavius Vex';
const NAME_B = 'Quintus Vex';
let phase = 'boot';
const t0 = Date.now();
const say = (label, extra) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${label}`, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  // Wave 143 — shorter reload wait: the nav bar is the resumed-campaign signal.
  async function quickResumeFromTitle() {
    await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
    await driver.clickButton(/^Quick Resume$/i);
    await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  }

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirA, heirB, nameA, nameB }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    const heirBase = { generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: false, tutoringLevel: 4, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false };
    const stats = { might: 16, agility: 14, intellect: 22, charisma: 14, cunning: 22, resilience: 16 };
    const mk = (id, name, heat) => ({ ...heirBase, id, name, gender: 'male', ageCycles: 20, stats, combatLevel: 1, jungen: { enrolled: true, trainingCycles: 4, graduated: false, darkness: 0, heat, psychiatristSessions: 0, mindRites: {}, operations: [], gang: [], viceDoses: [] } });
    c.dynasty = { ...c.dynasty, spouseName: (c.dynasty && c.dynasty.spouseName) || 'Livia Corvus', heirs: [mk(heirA, nameA, 100), mk(heirB, nameB, 50)] };
    c.dinarii = Math.max(Number(c.dinarii) || 0, 500);
    c.dynasty.heirs[0].jungen.darkness = 40;
    c.familyPsychiatrist = { hired: true, quality: 2, cycles: 0, treated: [] };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirA: HEIR_A, heirB: HEIR_B, nameA: NAME_A, nameB: NAME_B });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);
  say('seeded');

  const pre = await cdp.evaluate(({ key, ids }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const get = (id) => (c.dynasty?.heirs || []).find((h) => h.id === id);
    return { cycle: c.cycle, dinarii: c.dinarii, a: get(ids[0]) && { heat: get(ids[0]).jungen?.heat, enrolled: get(ids[0]).jungen?.enrolled }, b: get(ids[1]) && { heat: get(ids[1]).jungen?.heat } };
  }, { key: KEY, ids: [HEIR_A, HEIR_B] });
  say('pre', JSON.stringify(pre));
  assert.ok(pre && pre.a && pre.a.heat === 100 && pre.b.heat === 50, 'seeded heat did not survive the load: ' + JSON.stringify(pre));

  phase = 'advance';
  const hud = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]'); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'clicked'; });
  assert.equal(hud, 'clicked', 'hud-advance-cycle-btn: ' + hud);
  await sleep(400);
  const hadPreflight = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight) {
    const crossed = await cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim())); if (!b) return 'nobtn'; b.click(); return 'clicked'; });
    assert.equal(crossed, 'clicked', 'no Cross the Cycle button');
    await sleep(300);
  }
  say('preflight', hadPreflight);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'Cycle ledger digest did not appear');
  say('digest-open');
  const digest = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return null;
    return { text: (dlg.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  console.log('DIGEST_TEXT', digest.text);
  assert.match(digest.text, /The shadow sends its bill: 70 DA of 70 DA heat; the street cools 20\./);
  assert.match(digest.text, /Octavius Vex: heat 60 DA billed, 60 DA charged, cooled 10\./);
  assert.match(digest.text, /Quintus Vex: heat 10 DA billed, 10 DA charged, cooled 10\./);
  assert.match(digest.text, /The heaviest share of the shadow's bill: Octavius Vex — 60 DA charged of 60 DA billed\./);
  const index = digest.text.indexOf("The heaviest share");
  assert.ok(index > digest.text.indexOf("Quintus Vex"), 'the share note comes after the per-son lines');
  // The Imperial Briefing auto-opens as soon as the cycle turns (App.tsx:670):
  // it sits above the digest. Answer it as a player must so the digest is on top.
  const dialogReport = await cdp.evaluate(() => Array.from(document.querySelectorAll('[role="dialog"]')).map((d) => ({ head: (d.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50), vis: d.getBoundingClientRect().width > 0 })));
  say('dialogs', JSON.stringify(dialogReport));
  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const buttons = Array.from(document.querySelectorAll('button')).filter(visible);
      for (const [label, re] of [['accept-briefing', /^Accept the Assignment$/i], ['return-from-briefing', /^Return to the Imperium$/i]]) {
        const b = buttons.find((x) => re.test((x.textContent || '').trim()) && !x.disabled);
        if (b) { b.click(); return label; }
      }
      return null;
    });
    if (step) { say('overlay', step); await sleep(450); }
    const deed = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (deed) {
      await driver.waitFor(() => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true', 6000, 60, 'deed cinematic never skippable');
      // Do not press Escape: CycleLedgerDigest.tsx also listens for Escape (lines 157, 243)
      // and would dismiss the digest we are here to photograph. Click the deed's own skip button.
      const skipped = await cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((x) => /skip the brand/i.test(x.textContent || ''));
        if (!btn) return 'nobtn';
        btn.click();
        return 'clicked';
      });
      say('deed skip', skipped);
      if (skipped === 'clicked') {
        await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'skip button did not close the deed cinematic');
        await sleep(250);
        say('deed dismissed');
      }
    }
    if (!step) break;
  }
  const topHit = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered by ' + (hit ? hit.tagName + ':' + (hit.textContent || '').slice(0, 40) : 'null');
  });
  say('digest top hit', topHit);
  assert.equal(topHit, 'clear', 'the digest is not the top dialog after closing the briefing');
  const digestAfter = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim() : null;
  });
  assert.ok(digestAfter && digestAfter.includes("The heaviest share of the shadow's bill: Octavius Vex"), 'the digest is still open after the briefing');
  await sleep(300);
  await writeFile(SHOT, await cdp.captureScreenshot());
  say('screenshot', SHOT);
  const afterCycle = await cdp.evaluate(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return c ? { cycle: c.cycle, ledger: c.jungenCycleLedger } : null; }, { key: KEY });
  say('afterCycle', JSON.stringify(afterCycle));
  assert.ok(afterCycle && afterCycle.ledger && afterCycle.ledger.cycle === afterCycle.cycle, 'ledger cycle is the new cycle');

  // Wave 141 — the player clicks Seal the Ledger: the digest closes and the settled ledger stays.
  phase = 'seal';
  const sealed = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed, 'clicked', 'Seal the Ledger could not be clicked: ' + sealed);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the digest did not close after Seal the Ledger');
  await sleep(250);
  say('sealed');
  const closed = await cdp.evaluate(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return {
      digestOpen: Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')),
      dialogs: document.querySelectorAll('[role="dialog"]').length,
      cycle: c ? c.cycle : null,
      ledgerCycle: c && c.jungenCycleLedger ? c.jungenCycleLedger.cycle : null,
    };
  }, { key: KEY });
  say('closed', JSON.stringify(closed));
  assert.equal(closed.digestOpen, false, 'the Seal the Ledger digest is still open');
  assert.equal(closed.cycle, 2, 'cycle stays 2 after sealing');
  assert.equal(closed.ledgerCycle, 2, 'the settled ledger stays on the save after sealing');

  // Wave 141 — the Polity lineage Jungen panel reads the same settled ledger.
  phase = 'panel';
  const polityNow = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityNow) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  say('polity nav');
  const panelNow = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelNow) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after Seal the Ledger');
  say('jungen-panel');
  const opened = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="jungen-ledger"]');
    if (!d) return 'missing';
    d.open = true;
    return 'opened';
  });
  assert.equal(opened, 'opened', 'jungen-ledger details: ' + opened);
  await sleep(300);
  await cdp.evaluate(() => { document.querySelector('[data-testid="jungen-ledger"]')?.scrollIntoView({ block: 'center' }); });
  await sleep(300);
  const ledgerDom = await cdp.evaluate(() => {
    const t = (sel) => { const e = document.querySelector(sel); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    return { total: t('[data-testid="jungen-ledger-total"]'), share: t('[data-testid="jungen-ledger-share"]'), a: t('[data-testid="jungen-ledger-son-heir_140_a"]'), b: t('[data-testid="jungen-ledger-son-heir_140_b"]') };
  });
  console.log('LEDGER_PANEL_TEXT', JSON.stringify(ledgerDom));
  assert.equal(ledgerDom.total, 'The shadow sends its bill: 70 DA of 70 DA heat; the street cools 20.', 'ledger total line');
  assert.equal(ledgerDom.share, "The heaviest share of the shadow's bill: Octavius Vex — 60 DA charged of 60 DA billed.", 'ledger share line');
  assert.equal(ledgerDom.a, 'Octavius Vex: heat 60 DA billed, 60 DA charged, cooled 10.', 'heir a son line');
  assert.equal(ledgerDom.b, 'Quintus Vex: heat 10 DA billed, 10 DA charged, cooled 10.', 'heir b son line');
  const shareVisible = await cdp.evaluate(() => { const el = document.querySelector('[data-testid="jungen-ledger-share"]'); if (!el) return 'missing'; const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return hit && el.contains(hit) ? 'clear' : 'covered'; });
  assert.equal(shareVisible, 'clear', 'the ledger share line is visible');
  await writeFile(SHOT_PANEL, await cdp.captureScreenshot());
  say('panel screenshot', SHOT_PANEL);
  console.log('WAVE141_LEDGER_PANEL_PROOF_OK');
  console.log('WAVE140_DIGEST_ADVANCE_PROOF_OK');

  // Wave 142 — reload the sealed save and read the same ledger back from disk.
  phase = 'reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await quickResumeFromTitle();
  say('reloaded');
  const reloadedSave = await cdp.evaluate(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const heat = (id) => (c?.dynasty?.heirs || []).find((h) => h.id === id)?.jungen?.heat ?? null;
    return c ? { cycle: c.cycle, ledgerCycle: c.jungenCycleLedger ? c.jungenCycleLedger.cycle : null, aHeat: heat('heir_140_a'), bHeat: heat('heir_140_b') } : null;
  }, { key: KEY });
  say('reloadedSave', JSON.stringify(reloadedSave));
  assert.ok(reloadedSave && reloadedSave.cycle === 2 && reloadedSave.ledgerCycle === 2, 'the reloaded save is still cycle 2 with the settled ledger');
  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelAfterReload = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelAfterReload) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the Wave 142 reload');
  const openedAfterReload = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="jungen-ledger"]');
    if (!d) return 'missing';
    d.open = true;
    return 'opened';
  });
  assert.equal(openedAfterReload, 'opened', 'jungen-ledger details after the Wave 142 reload: ' + openedAfterReload);
  await sleep(300);
  const ledgerAfterReload = await cdp.evaluate(() => {
    const t = (sel) => { const e = document.querySelector(sel); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    return { total: t('[data-testid="jungen-ledger-total"]'), share: t('[data-testid="jungen-ledger-share"]'), a: t('[data-testid="jungen-ledger-son-heir_140_a"]'), b: t('[data-testid="jungen-ledger-son-heir_140_b"]') };
  });
  console.log('LEDGER_AFTER_RELOAD', JSON.stringify(ledgerAfterReload));
  assert.deepEqual(ledgerAfterReload, ledgerDom, 'the Jungen ledger panel reads the same lines after the reload');
  say('ledger after reload');

  // Wave 143 — a paid psychiatrist session in cycle 2. The fee is filed for the
  // cycle that closes next (treatCycle + 1 = 3); the settled cycle-2 ledger is
  // carried into that fee ledger. The die is deterministic (die 5 → d6+3 = 8).
  phase = 'treat';
  const beforeTreat = await cdp.evaluate(({ key: k }) => {
    const c = JSON.parse(localStorage.getItem(k) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.dynasty?.heirs || []).find((h) => h.id === 'heir_140_a');
    return { dinarii: c.dinarii, darkness: a?.jungen?.darkness ?? null, sessions: a?.jungen?.psychiatristSessions ?? null, ledgerCycle: c.jungenCycleLedger?.cycle ?? null };
  }, { key: KEY });
  say('beforeTreat', JSON.stringify(beforeTreat));
  assert.ok(beforeTreat && beforeTreat.darkness === 40 && beforeTreat.sessions === 0, 'the cycle-2 save carries a darkness-40 son with no sessions');
  assert.equal(beforeTreat.ledgerCycle, 2, 'the cycle-2 heat ledger is on the save before the session');
  const treatClicked = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="jungen-treat-heir_140_a"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(treatClicked, 'clicked', 'jungen-treat-heir_140_a: ' + treatClicked);
  // Wave 143 — the app autosaves on a ~700 ms debounce: wait for the session to reach the archive.
  await driver.waitFor(({ key: k }) => {
    const c = JSON.parse(localStorage.getItem(k) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === 'heir_140_a');
    return a?.jungen?.psychiatristSessions === 1;
  }, 3000, 50, 'the psychiatrist session did not reach the autosave', [{ key: KEY }]);
  const treatNotice = await cdp.evaluate(() => { const n = document.querySelector('[data-testid="jungen-panel-notice"]'); const b = document.querySelector('[data-testid="jungen-treat-heir_140_a"]'); return { notice: n ? (n.textContent || '').slice(0, 240) : null, disabled: b ? b.disabled : null, hasBtn: Boolean(b), fm: (document.body.innerText.match(/psychiatrist[^\n]{0,90}/gi) || []).slice(0, 4) }; });
  console.log('TREAT_NOTICE', JSON.stringify(treatNotice));
  const afterTreat = await cdp.evaluate(({ key: k }) => {
    const c = JSON.parse(localStorage.getItem(k) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.dynasty?.heirs || []).find((h) => h.id === 'heir_140_a');
    const sonA = (c.jungenCycleLedger?.sons || []).find((s) => s.heirId === 'heir_140_a');
    return { dinarii: c.dinarii, darkness: a?.jungen?.darkness ?? null, sessions: a?.jungen?.psychiatristSessions ?? null, treatCycle: a?.jungen?.treatCycle ?? null, ledger: c.jungenCycleLedger || null, sonA: sonA || null };
  }, { key: KEY });
  say('afterTreat', JSON.stringify(afterTreat));
  assert.ok(afterTreat, 'afterTreat readable');
  assert.equal(afterTreat.sessions, 1, 'one psychiatrist session is booked');
  assert.equal(afterTreat.darkness, 32, 'the die shows 5, d6+3 = 8: darkness 40 -> 32');
  assert.equal(afterTreat.treatCycle, 2, 'the session latches cycle 2 (one session per cycle)');
  assert.equal(afterTreat.dinarii, beforeTreat.dinarii - 25, 'the psychiatrist fee is 25 DA from the purse');
  assert.equal(afterTreat.ledger.cycle, 3, 'the fee ledger is filed for the cycle that closes next');
  assert.deepEqual(afterTreat.ledger.psychiatrist, { sessions: 1, paid: 25 }, 'the ledger carries the fee');
  assert.deepEqual(afterTreat.sonA && afterTreat.sonA.psychiatrist, { sessions: 1, paid: 25 }, 'the fee is booked on the son');
  console.log('WAVE143_TREAT_OK');

  // Wave 143 — reload again: the paid session, the darkness and the fee ledger survive.
  phase = 'fee-reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await quickResumeFromTitle();
  await sleep(200);
  say('fee reloaded');
  const afterFeeReload = await cdp.evaluate(({ key: k }) => {
    const c = JSON.parse(localStorage.getItem(k) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const a = (c.dynasty?.heirs || []).find((h) => h.id === 'heir_140_a');
    return { cycle: c.cycle, darkness: a?.jungen?.darkness ?? null, sessions: a?.jungen?.psychiatristSessions ?? null, ledger: c.jungenCycleLedger || null };
  }, { key: KEY });
  say('afterFeeReload', JSON.stringify(afterFeeReload));
  assert.ok(afterFeeReload && afterFeeReload.cycle === 2, 'still cycle 2 after the fee reload');
  assert.equal(afterFeeReload.darkness, 32, 'darkness 32 survives the fee reload');
  assert.equal(afterFeeReload.sessions, 1, 'the session survives the fee reload');
  assert.ok(afterFeeReload.ledger && afterFeeReload.ledger.cycle === 3, 'the fee ledger for cycle 3 survives the reload');
  assert.deepEqual(afterFeeReload.ledger.psychiatrist, { sessions: 1, paid: 25 }, 'the fee survives the reload');

  // Wave 144 — a second session in the same cycle is refused: the one-session latch holds after the reload.
  phase = 'refuse-cycle';
  const polityBeforeRefusal = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityBeforeRefusal) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelBeforeRefusal = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelBeforeRefusal) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the fee reload');
  const refusalClicked = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="jungen-treat-heir_140_a"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(refusalClicked, 'clicked', 'jungen-treat-heir_140_a before the refusal: ' + refusalClicked);
  await driver.waitFor(() => /already sat with Octavius Vex this cycle/.test((document.querySelector('[data-testid="jungen-panel-notice"]')?.textContent) || ''), 3000, 60, 'the one-session-per-cycle refusal notice did not appear');
  const refusal = await cdp.evaluate(({ key }) => {
    const notice = (document.querySelector('[data-testid="jungen-panel-notice"]')?.textContent || '').replace(/\s+/g, ' ').trim();
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const a = (c?.dynasty?.heirs || []).find((h) => h.id === 'heir_140_a');
    return { notice, dinarii: c?.dinarii, darkness: a?.jungen?.darkness, sessions: a?.jungen?.psychiatristSessions, treatCycle: a?.jungen?.treatCycle, ledgerCycle: c?.jungenCycleLedger?.cycle, paid: c?.jungenCycleLedger?.psychiatrist?.paid, ledgerSessions: c?.jungenCycleLedger?.psychiatrist?.sessions };
  }, { key: KEY });
  say('refusal', JSON.stringify(refusal));
  assert.equal(refusal.notice, 'The psychiatrist has already sat with Octavius Vex this cycle — one session per cycle.', 'the refusal notice is the engine sentence');
  assert.equal(refusal.sessions, 1, 'the refused click does not add a session');
  assert.equal(refusal.darkness, 32, 'the refused click does not move darkness');
  assert.equal(refusal.dinarii, 538, 'the refused click costs no dinarii');
  assert.equal(refusal.ledgerCycle, 3, 'the fee ledger cycle is unchanged by the refusal');
  assert.deepEqual({ sessions: refusal.ledgerSessions, paid: refusal.paid }, { sessions: 1, paid: 25 }, 'the fee ledger is untouched by the refusal');
  console.log('WAVE144_REFUSAL_OK');

  // Wave 142 — a second settle replaces the ledger instead of accumulating it.
  phase = 'second-settle';
  const hud2 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]'); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'clicked'; });
  assert.equal(hud2, 'clicked', 'hud-advance-cycle-btn after reload: ' + hud2);
  await sleep(400);
  const hadPreflight2 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight2) {
    const crossed2 = await cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim())); if (!b) return 'nobtn'; b.click(); return 'clicked'; });
    assert.equal(crossed2, 'clicked', 'no Cross the Cycle button on the second settle');
    await sleep(300);
  }
  say('second preflight', hadPreflight2);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'Cycle ledger digest did not appear on the second settle');
  say('second digest-open');
  const digest2 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    return dlg ? { text: (dlg.textContent || '').replace(/\s+/g, ' ').trim() } : null;
  });
  console.log('DIGEST2_TEXT', digest2.text);
  assert.equal(digest2.text.split('The shadow sends its bill').length - 1, 1, 'exactly one bill note in the second digest');
  assert.ok(!digest2.text.includes('70 DA of 70 DA heat'), 'the old bill note is gone from the second digest');
  assert.ok(digest2.text.includes('The shadow sends its bill: 50 DA of 50 DA heat; the street cools 20.'), 'second bill note (50 DA of 50 DA heat)');
  assert.ok(digest2.text.includes("The heaviest share of the shadow's bill: Octavius Vex — 50 DA charged of 50 DA billed."), 'second share line');
  assert.ok(digest2.text.includes("The family psychiatrist's fee: 25 DA for 1 session."), 'the fee line is in the second digest');
  assert.ok(digest2.text.includes('Octavius Vex: heat 50 DA billed, 50 DA charged, cooled 10; psychiatrist 1 session, 25 DA.'), 'second heir a line carries the psychiatrist fee');
  assert.ok(digest2.text.indexOf("The family psychiatrist's fee") > digest2.text.indexOf('The shadow sends its bill'), 'the fee line comes after the bill');
  assert.ok(digest2.text.indexOf('Octavius Vex: heat 50') > digest2.text.indexOf("The family psychiatrist's fee"), 'the fee line comes before the sons');
  assert.ok(digest2.text.includes('Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.'), 'second heir b line');
  // Wave 144 — clear the cycle-3 briefing and deed, then keep a screenshot of the fee digest.
  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const buttons = Array.from(document.querySelectorAll('button')).filter(visible);
      for (const [label, re] of [['accept-briefing', /^Accept the Assignment$/i], ['return-from-briefing', /^Return to the Imperium$/i]]) {
        const b = buttons.find((x) => re.test((x.textContent || '').trim()) && !x.disabled);
        if (b) { b.click(); return label; }
      }
      return null;
    });
    if (step) { say('overlay', step); await sleep(450); }
    const deed = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (deed) {
      await driver.waitFor(() => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true', 6000, 60, 'deed cinematic never skippable');
      const skipped2 = await cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((x) => /skip the brand/i.test(x.textContent || ''));
        if (!btn) return 'nobtn';
        btn.click();
        return 'clicked';
      });
      if (skipped2 === 'clicked') {
        await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'skip button did not close the deed cinematic');
        await sleep(250);
      }
    }
    if (!step) break;
  }
  say('fee digest overlays cleared');
  const digest2TopHit = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered by ' + (hit ? hit.tagName + ':' + (hit.textContent || '').slice(0, 40) : 'null');
  });
  say('fee digest top hit', digest2TopHit);
  assert.equal(digest2TopHit, 'clear', 'the fee digest is not the top dialog after closing the briefing');
  await sleep(300);
  await writeFile(SHOT_FEE_DIGEST, await cdp.captureScreenshot());
  say('fee digest screenshot', SHOT_FEE_DIGEST);
  await sleep(800);
  const afterCycle2 = await cdp.evaluate(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return c ? { cycle: c.cycle, ledger: c.jungenCycleLedger, aHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_a')?.jungen?.heat ?? null, bHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_b')?.jungen?.heat ?? null } : null; }, { key: KEY });
  say('afterCycle2', JSON.stringify(afterCycle2));
  assert.equal(afterCycle2.cycle, 3, 'the second settle moves the cycle to 3');
  assert.equal(afterCycle2.ledger.cycle, 3, 'the ledger is for cycle 3');
  assert.equal(afterCycle2.ledger.sons.length, 2, 'the ledger is replaced, not accumulated (two sons, not four)');
  const sonA2 = afterCycle2.ledger.sons.find((s) => s.heirId === HEIR_A);
  const sonB2 = afterCycle2.ledger.sons.find((s) => s.heirId === HEIR_B);
  assert.ok(sonA2 && sonA2.heat.billed === 50 && sonA2.heat.charged === 50 && sonA2.heat.cooled === 10, 'heir A second settle is 50/50/10');
  assert.ok(sonB2 && sonB2.heat.billed === 0 && sonB2.heat.charged === 0 && sonB2.heat.cooled === 10, 'heir B second settle is 0/0/10');
  assert.equal(afterCycle2.aHeat, 80, 'heir A heat cools to 80 after the second settle');
  assert.equal(afterCycle2.bHeat, 30, 'heir B heat cools to 30 after the second settle');
  console.log('WAVE142_LEDGER_RELOAD_PROOF_OK');

  // Wave 143 — seal the fee digest, clear the auto-briefing, and read the fee
  // again from the Jungen ledger panel in the same browser window.
  phase = 'fee-seal';
  const sealed2 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed2, 'clicked', 'Seal the Ledger after the fee digest: ' + sealed2);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the fee digest did not close after Seal the Ledger');
  await sleep(200);
  say('fee digest sealed');
  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const visible = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const buttons = Array.from(document.querySelectorAll('button')).filter(visible);
      for (const [label, re] of [['accept-briefing', /^Accept the Assignment$/i], ['return-from-briefing', /^Return to the Imperium$/i]]) {
        const b = buttons.find((x) => re.test((x.textContent || '').trim()) && !x.disabled);
        if (b) { b.click(); return label; }
      }
      return null;
    });
    if (step) { say('overlay', step); await sleep(450); }
    const deed = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (deed) {
      await driver.waitFor(() => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true', 6000, 60, 'deed cinematic never skippable');
      const skipped = await cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((x) => /skip the brand/i.test(x.textContent || ''));
        if (!btn) return 'nobtn';
        btn.click();
        return 'clicked';
      });
      if (skipped === 'clicked') {
        await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'skip button did not close the deed cinematic');
        await sleep(250);
      }
    }
    if (!step) break;
  }
  say('fee overlays cleared');

  phase = 'fee-panel';
  const polityAfterFee = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterFee) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelAfterFee = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelAfterFee) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the fee digest');
  const opened2 = await cdp.evaluate(() => { const d = document.querySelector('[data-testid="jungen-ledger"]'); if (!d) return 'missing'; d.open = true; return 'opened'; });
  assert.equal(opened2, 'opened', 'jungen-ledger details after the fee digest: ' + opened2);
  await sleep(300);
  await cdp.evaluate(() => { document.querySelector('[data-testid="jungen-ledger"]')?.scrollIntoView({ block: 'center' }); });
  await sleep(200);
  const feeLedgerDom = await cdp.evaluate(() => {
    const t = (sel) => { const e = document.querySelector(sel); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    return { total: t('[data-testid="jungen-ledger-total"]'), share: t('[data-testid="jungen-ledger-share"]'), a: t('[data-testid="jungen-ledger-son-heir_140_a"]'), b: t('[data-testid="jungen-ledger-son-heir_140_b"]') };
  });
  console.log('FEE_LEDGER_PANEL_TEXT', JSON.stringify(feeLedgerDom));
  assert.equal(feeLedgerDom.total, "The shadow sends its bill: 50 DA of 50 DA heat; the street cools 20. The family psychiatrist's fee: 25 DA for 1 session.", 'the ledger panel total carries the fee line');
  assert.equal(feeLedgerDom.share, "The heaviest share of the shadow's bill: Octavius Vex — 50 DA charged of 50 DA billed.", 'the ledger panel share after the fee');
  assert.equal(feeLedgerDom.a, 'Octavius Vex: heat 50 DA billed, 50 DA charged, cooled 10; psychiatrist 1 session, 25 DA.', 'the paid son line carries the fee');
  assert.equal(feeLedgerDom.b, 'Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.', 'the fee is not on the other son');
  const feeShareHit = await cdp.evaluate(() => { const el = document.querySelector('[data-testid="jungen-ledger-share"]'); if (!el) return 'missing'; const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return hit && el.contains(hit) ? 'clear' : 'covered'; });
  assert.equal(feeShareHit, 'clear', 'the fee ledger share line is not the top element');
  await writeFile(SHOT_FEE_PANEL, await cdp.captureScreenshot());
  say('fee panel screenshot', SHOT_FEE_PANEL);
  console.log('WAVE143_PSYCHIATRIST_FEE_PROOF_OK');

  // Wave 145 — cold-load the saved ledger the way a player does: reload to the
  // title screen, open Load Ledger and press Load Autosave (never Quick Resume).
  phase = 'cold-load';
  const ledgerBeforeCold = afterCycle2.ledger;
  await driver.resetAndBoot('', { clearStorage: false });
  const titleReady = await cdp.evaluate(() => Boolean(Array.from(document.querySelectorAll('button')).find((b) => /^Load Ledger$/i.test((b.textContent || '').trim()))));
  assert.equal(titleReady, true, 'the title screen offers Load Ledger after the reload');
  await driver.activateButtonByText(/^Load Ledger$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'the Load Ledger dialog did not open');
  const coldClick = await cdp.evaluate(({ dialog }) => {
    const dlg = document.querySelector(dialog);
    if (!dlg) return 'no-dlg';
    const btn = Array.from(dlg.querySelectorAll('button')).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { dialog: DIALOG });
  assert.equal(coldClick, 'clicked', 'Load Autosave from the title screen dialog: ' + coldClick);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 60, 'the Load Ledger dialog did not close after Load Autosave');
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 8000, 80, 'the campaign nav did not mount after the cold load');
  say('cold-loaded via Load Ledger');
  await sleep(300);
  const ledgerAfterCold = await cdp.evaluate(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'));
    return c ? { cycle: c.cycle, ledger: c.jungenCycleLedger, digestOpen: dialogs.some((d) => /Seal the Ledger/i.test(d.textContent || '')) } : null;
  }, { key: KEY });
  assert.equal(ledgerAfterCold.cycle, 3, 'the cold load keeps cycle 3');
  assert.deepEqual(ledgerAfterCold.ledger, ledgerBeforeCold, 'the cold load keeps the same cycle-3 fee ledger');
  assert.equal(ledgerAfterCold.digestOpen, false, 'the transient digest dialog is not reopened by a reload');
  const polityAfterCold = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterCold) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelAfterCold = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelAfterCold) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the cold load');
  const opened3 = await cdp.evaluate(() => { const d = document.querySelector('[data-testid="jungen-ledger"]'); if (!d) return 'missing'; d.open = true; return 'opened'; });
  assert.equal(opened3, 'opened', 'jungen-ledger details after the cold load: ' + opened3);
  await sleep(300);
  await cdp.evaluate(() => { document.querySelector('[data-testid="jungen-ledger"]')?.scrollIntoView({ block: 'center' }); });
  await sleep(200);
  const coldLedgerDom = await cdp.evaluate(() => {
    const t = (sel) => { const e = document.querySelector(sel); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    return { total: t('[data-testid="jungen-ledger-total"]'), share: t('[data-testid="jungen-ledger-share"]'), a: t('[data-testid="jungen-ledger-son-heir_140_a"]'), b: t('[data-testid="jungen-ledger-son-heir_140_b"]') };
  });
  console.log('COLD_LEDGER_PANEL_TEXT', JSON.stringify(coldLedgerDom));
  assert.equal(coldLedgerDom.total, feeLedgerDom.total, 'the cold-loaded ledger panel total reads the same fee line');
  assert.equal(coldLedgerDom.share, feeLedgerDom.share, 'the cold-loaded ledger panel share reads the same');
  assert.equal(coldLedgerDom.a, feeLedgerDom.a, 'the cold-loaded paid son line reads the same');
  assert.equal(coldLedgerDom.b, feeLedgerDom.b, 'the cold-loaded other son line reads the same');
  console.log('WAVE145_COLD_LOAD_LEDGER_OK');

  // Wave 146 — the settled digest is kept with the campaign: reopen cycle 3
  // from the Jungen ledger panel after the cold load and read the same fee notes.
  phase = 'reopen';
  const reopenClick = await cdp.evaluate(() => {
    const btn = document.querySelector('[data-testid="jungen-reopen-digest"]');
    if (!btn) return 'missing';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(reopenClick, 'clicked', 'the Jungen ledger panel offers Reopen the cycle 3 digest: ' + reopenClick);
  await driver.waitFor(() => {
    const d = Array.from(document.querySelectorAll('[role="dialog"]')).find((x) => /Seal the Ledger/i.test(x.textContent || ''));
    return Boolean(d && (d.textContent || '').includes('Cycle 3 Settled'));
  }, 5000, 60, 'the reopened Cycle 3 digest did not appear from the Jungen ledger panel');
  await sleep(250);
  const reopenedDigest = await cdp.evaluate(() => {
    const d = Array.from(document.querySelectorAll('[role="dialog"]')).find((x) => /Seal the Ledger/i.test(x.textContent || ''));
    return d ? (d.textContent || '').replace(/\s+/g, ' ').trim() : '';
  });
  console.log('REOPENED_DIGEST_TEXT', JSON.stringify(reopenedDigest));
  assert.equal(reopenedDigest.includes("The family psychiatrist's fee: 25 DA for 1 session."), true, 'the reopened digest keeps the fee line');
  assert.equal(reopenedDigest.includes("The heaviest share of the shadow's bill: Octavius Vex — 50 DA charged of 50 DA billed."), true, 'the reopened digest keeps the share line');
  assert.equal(reopenedDigest.includes('Cycle 3 Settled'), true, 'the reopened digest is cycle 3');
  const reopenHit = await cdp.evaluate(() => {
    const d = Array.from(document.querySelectorAll('[role="dialog"]')).find((x) => /Seal the Ledger/i.test(x.textContent || ''));
    if (!d) return 'missing';
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && d.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(reopenHit, 'clear', 'the reopened digest is the top element');
  await writeFile(SHOT_REOPEN, await cdp.captureScreenshot());
  say('reopened digest screenshot', SHOT_REOPEN);
  const reopenSeal = await cdp.evaluate(() => {
    const d = Array.from(document.querySelectorAll('[role="dialog"]')).find((x) => /Seal the Ledger/i.test(x.textContent || ''));
    if (!d) return 'no-dialog';
    const b = Array.from(d.querySelectorAll('button')).find((x) => /^Seal the Ledger$/i.test((x.textContent || '').trim()));
    if (!b) return 'no-button';
    b.click();
    return 'clicked';
  });
  assert.equal(reopenSeal, 'clicked', 'the reopened digest Seal the Ledger button: ' + reopenSeal);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((x) => /Seal the Ledger/i.test(x.textContent || '')), 5000, 60, 'the reopened digest did not close after Seal the Ledger');
  await sleep(250);
  const reopenedClosed = await cdp.evaluate(() => ({
    digestOpen: Array.from(document.querySelectorAll('[role="dialog"]')).some((x) => /Seal the Ledger/i.test(x.textContent || '')),
    cycle: JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null')?.autosave?.payload?.campaign?.cycle ?? null,
  }));
  assert.equal(reopenedClosed.digestOpen, false, 'the reopened digest closes without advancing the cycle');
  assert.equal(reopenedClosed.cycle, 3, 'closing the reopened digest leaves cycle 3');
  console.log('WAVE146_REOPENED_DIGEST_OK');

  // Wave 147 — the stored digest follows the campaign: a third settle puts
  // cycle 4 in lastCycleDigest; the cycle-3 digest is gone and the button renames.
  phase = 'third-settle';
  const hud3 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]'); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'clicked'; });
  assert.equal(hud3, 'clicked', 'hud-advance-cycle-btn for the third settle: ' + hud3);
  await sleep(400);
  const hadPreflight3 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight3) {
    const crossed3 = await cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim())); if (!b) return 'nobtn'; b.click(); return 'clicked'; });
    assert.equal(crossed3, 'clicked', 'no Cross the Cycle button on the third settle');
    await sleep(300);
  }
  say('third preflight', hadPreflight3);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '') && (d.textContent || '').includes('Cycle 4 Settled')), 8000, 100, 'the Cycle 4 digest did not appear on the third settle');
  say('third digest-open');
  const digest4 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim() : null;
  });
  console.log('DIGEST4_TEXT', digest4);
  assert.ok(digest4.includes('Cycle 4 Settled'), 'the third digest is cycle 4');
  assert.ok(digest4.includes('The shadow sends its bill: 40 DA of 40 DA heat; the street cools 20.'), 'cycle 4 bill is the new 40 DA/40 DA/20 line');
  assert.ok(digest4.includes('Octavius Vex: heat 40 DA billed, 40 DA charged, cooled 10.'), 'cycle 4 heir A line is 40/40/10');
  assert.ok(digest4.includes('Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.'), 'cycle 4 heir B line is 0/0/10');
  assert.ok(digest4.includes("The heaviest share of the shadow's bill: Octavius Vex — 40 DA charged of 40 DA billed."), 'cycle 4 share names 40 DA');
  assert.ok(!digest4.includes('25 DA for 1 session'), 'the cycle-3 psychiatrist fee is gone after the new settle');
  assert.ok(!digest4.includes('50 DA of 50 DA heat'), 'the cycle-3 bill is gone after the new settle');
  assert.ok(!digest4.includes('Cycle 3 Settled'), 'the old digest is not shown');
  const digest4TopHit = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered by ' + (hit ? hit.tagName + ':' + (hit.textContent || '').slice(0, 40) : 'null');
  });
  assert.equal(digest4TopHit, 'clear', 'the cycle 4 digest is not the top dialog');
  await sleep(300);
  await writeFile(SHOT_CYCLE4, await cdp.captureScreenshot());
  say('cycle 4 digest screenshot', SHOT_CYCLE4);
  await driver.waitFor(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return c && c.cycle === 4 && c.lastCycleDigest && c.lastCycleDigest.cycle === 4 && c.jungenCycleLedger?.cycle === 4;
  }, 4000, 80, 'lastCycleDigest was not replaced by cycle 4 in the autosave', [{ key: KEY }]);
  const afterCycle3 = await cdp.evaluate(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return c ? { cycle: c.cycle, ledgerCycle: c.jungenCycleLedger?.cycle, storedDigestCycle: c.lastCycleDigest?.cycle ?? null, storedDigestNotes: c.lastCycleDigest?.notes ?? null, aHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_a')?.jungen?.heat ?? null, bHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_b')?.jungen?.heat ?? null } : null;
  }, { key: KEY });
  say('afterCycle3', JSON.stringify(afterCycle3));
  assert.equal(afterCycle3.cycle, 4, 'the third settle moves the cycle to 4');
  assert.equal(afterCycle3.ledgerCycle, 4, 'the ledger is for cycle 4');
  assert.equal(afterCycle3.storedDigestCycle, 4, 'lastCycleDigest is replaced by cycle 4');
  assert.ok(afterCycle3.storedDigestNotes.includes("The heaviest share of the shadow's bill: Octavius Vex — 40 DA charged of 40 DA billed."), 'the stored cycle-4 digest carries the new share note');
  assert.equal(afterCycle3.aHeat, 70, 'heir A heat cools to 70 after the third settle');
  assert.equal(afterCycle3.bHeat, 20, 'heir B heat cools to 20 after the third settle');
  const sealed3 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed3, 'clicked', 'Seal the Ledger after the cycle 4 digest: ' + sealed3);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle 4 digest did not close after Seal the Ledger');
  await sleep(200);
  const renamed = await cdp.evaluate(() => ({ hasLedger: Boolean(document.querySelector('[data-testid="jungen-ledger"]')), button: (document.querySelector('[data-testid="jungen-reopen-digest"]')?.textContent || '').replace(/\s+/g, ' ').trim() }));
  say('renamed reopen button', JSON.stringify(renamed));
  assert.equal(renamed.hasLedger, true, 'the Jungen ledger panel is still on screen after the cycle 4 seal');
  assert.equal(renamed.button, 'Reopen the cycle 4 digest', 'the reopen button now names cycle 4, not cycle 3');
  const reopenClick4 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="jungen-reopen-digest"]'); if (!b) return 'missing'; b.click(); return 'clicked'; });
  assert.equal(reopenClick4, 'clicked', 'clicking the cycle 4 reopen button: ' + reopenClick4);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '') && (d.textContent || '').includes('Cycle 4 Settled')), 5000, 60, 'the reopened Cycle 4 digest did not appear');
  await sleep(200);
  const reopened4 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim() : null;
  });
  assert.equal(reopened4, digest4, 'the reopened cycle 4 digest is the same text the settle showed');
  const seal4 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    btn.click();
    return 'clicked';
  });
  assert.equal(seal4, 'clicked', 'Seal the Ledger after the reopened cycle 4 digest: ' + seal4);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the reopened cycle 4 digest did not close');
  await sleep(200);
  console.log('WAVE147_CYCLE_FOUR_DIGEST_OK');


  // Wave 148 — the cycle-4 digest survives a cold load: reload to the title,
  // Load Ledger → Load Autosave, return to the Jungen ledger panel and reopen
  // the cycle-4 digest the persisted lastCycleDigest hands back.
  phase = 'reload4';
  await driver.resetAndBoot('', { clearStorage: false });
  const titleReady4 = await cdp.evaluate(() => Boolean(Array.from(document.querySelectorAll('button')).find((b) => /^Load Ledger$/i.test((b.textContent || '').trim()))));
  assert.equal(titleReady4, true, 'the title screen offers Load Ledger after the cycle 4 reload');
  await driver.activateButtonByText(/^Load Ledger$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'the Load Ledger dialog did not open after the cycle 4 reload');
  const reload4Click = await cdp.evaluate(({ dialog }) => {
    const dlg = document.querySelector(dialog);
    if (!dlg) return 'no-dlg';
    const btn = Array.from(dlg.querySelectorAll('button')).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { dialog: DIALOG });
  assert.equal(reload4Click, 'clicked', 'Load Autosave after the cycle 4 reload: ' + reload4Click);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 60, 'the Load Ledger dialog did not close after the cycle 4 reload');
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 8000, 80, 'the campaign nav did not mount after the cycle 4 reload');
  say('cycle 4 cold-loaded via Load Ledger');
  const afterReload4 = await cdp.evaluate(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return c ? { cycle: c.cycle, digestCycle: c.lastCycleDigest?.cycle ?? null, ledgerCycle: c.jungenCycleLedger?.cycle ?? null, aHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_a')?.jungen?.heat ?? null, bHeat: (c.dynasty.heirs || []).find((h) => h.id === 'heir_140_b')?.jungen?.heat ?? null, digestNotes: c.lastCycleDigest?.notes ?? null } : null;
  }, { key: KEY });
  say('afterReload4', JSON.stringify(afterReload4));
  assert.equal(afterReload4.cycle, 4, 'the cycle 4 reload keeps cycle 4');
  assert.equal(afterReload4.digestCycle, 4, 'lastCycleDigest is cycle 4 after the reload');
  assert.equal(afterReload4.ledgerCycle, 4, 'the Jungen ledger is cycle 4 after the reload');
  assert.equal(afterReload4.aHeat, 70, 'heir A heat is 70 after the reload');
  assert.equal(afterReload4.bHeat, 20, 'heir B heat is 20 after the reload');
  assert.deepEqual(afterReload4.digestNotes, afterCycle3.storedDigestNotes, 'the stored cycle-4 digest notes survive the reload unchanged');
  const polityAfterReload4 = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload4) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
  const panelAfterReload4 = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')));
  if (!panelAfterReload4) { await cdp.evaluate(() => { document.querySelector('[data-testid="polity-subtab-lineage"]')?.click(); }); await sleep(450); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="jungen-panel"]')), 8000, 80, 'jungen-panel did not mount after the cycle 4 reload');
  const reopenAfterReload = await cdp.evaluate(() => ({ hasLedger: Boolean(document.querySelector('[data-testid="jungen-ledger"]')), button: (document.querySelector('[data-testid="jungen-reopen-digest"]')?.textContent || '').replace(/\s+/g, ' ').trim() }));
  say('reopen button after reload', JSON.stringify(reopenAfterReload));
  assert.equal(reopenAfterReload.hasLedger, true, 'the Jungen ledger panel is on screen after the cycle 4 reload');
  assert.equal(reopenAfterReload.button, 'Reopen the cycle 4 digest', 'the reloaded panel still offers the cycle 4 digest');
  const reopenClickAfterReload = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="jungen-reopen-digest"]'); if (!b) return 'missing'; b.click(); return 'clicked'; });
  assert.equal(reopenClickAfterReload, 'clicked', 'clicking the reopened cycle 4 button after the reload: ' + reopenClickAfterReload);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '') && (d.textContent || '').includes('Cycle 4 Settled')), 5000, 60, 'the cycle 4 digest did not reopen after the reload');
  await sleep(200);
  const reopened4AfterReload = await cdp.evaluate(() => { const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || '')); return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim() : null; });
  assert.equal(reopened4AfterReload, digest4, 'the digest reopened after the reload is the same text the settle showed');
  const reload4Hit = await cdp.evaluate(() => { const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || '')); if (!dlg) return 'no-digest'; const r = dlg.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2)); return hit && dlg.contains(hit) ? 'clear' : 'covered'; });
  assert.equal(reload4Hit, 'clear', 'the reloaded cycle 4 digest is the top dialog');
  await sleep(300);
  await writeFile(SHOT_RELOAD4, await cdp.captureScreenshot());
  say('cycle 4 after reload screenshot', SHOT_RELOAD4);
  const sealReload4 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'no-digest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealReload4, 'clicked', 'Seal the Ledger after the reloaded cycle 4 digest: ' + sealReload4);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the reloaded cycle 4 digest did not close after Seal the Ledger');
  await sleep(200);
  console.log('WAVE148_RELOADED_CYCLE4_DIGEST_OK');


} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
