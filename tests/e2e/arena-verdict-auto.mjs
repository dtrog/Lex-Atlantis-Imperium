#!/usr/bin/env node
/**
 * Wave 99 lane B (W2-ONB-99-01 + W2-PSY-98A) — real Chrome proof on the
 * unmodified campaign path:
 *   1. a plain Gladiator Arena Fight finishes with its verdict sheet ALREADY
 *      open (no click on the Verdict chip);
 *   2. the gold Return and the outcome combat-conclude are disabled, with the
 *      arena gating message, until a thumb is recorded;
 *   3. closing the sheet by hand stays closed for that show; the header chip
 *      reopens it; recording a thumb unlocks both exits;
 *   4. the live crowd meter forecasts the chant in words during the bout;
 *   5. a patron card staged from the Ludus Magni board shows the staged ask in
 *      the card bill and on the victory sheet (keyed by request id), and the
 *      named-thumb note prints "patron −4 if refused" only on the named thumb
 *      and only when it differs from the live chant.
 */
import assert from 'node:assert/strict';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const GATE = 'Give the thumb — spare, slay or humiliate — before leaving the sand.';
const CHANT_LINES = { slay: 'the tiers bay for blood', humiliate: 'they want a jest', spare: 'they would see mercy' };

const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const widenCdp = (d) => {
  const rawSend = d.cdp.send.bind(d.cdp);
  d.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
};
widenCdp(driver);
let phase = 'boot';
const only = (process.argv.find((x) => x.startsWith('--only=')) || '--only=all').split('=')[1];
let houseSummary = null;
let patronSummary = null;

const snap = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const a = (el, k) => el?.getAttribute(k) ?? null;
  const shown = (el) => {
    if (!el) return false;
    const b = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return b.width > 2 && b.height > 2 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0.02;
  };
  const q = (id) => root?.querySelector('[data-testid="' + id + '"]');
  const text = (el) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
  const chip = q('arena-theatre-verdict-open');
  const ret = q('arena-theatre-return');
  const concludes = Array.from(root?.querySelectorAll('[data-testid="combat-conclude"]') || []).filter((b) => b.getBoundingClientRect().width > 10);
  const forecastEl = q('crowd-chant-forecast');
  const theatreForecastEl = q('arena-theatre-chant-forecast');
  const theatrePatronEl = q('arena-theatre-patron-ask');
  const forecastHost = forecastEl?.parentElement?.parentElement ?? null;
  const forecastBox = forecastEl?.getBoundingClientRect();
  const billEl = q('arena-stage-bill-patron');
  const victoryEl = q('spectacle-verdict-patron');
  const receipt = q('spectacle-verdict-receipt');
  return {
    phase: a(root, 'data-combat-phase'),
    overlay: a(root, 'data-arena-overlay'),
    mounted: Boolean(root),
    chip: chip ? { pressed: a(chip, 'aria-pressed'), text: text(chip) } : null,
    gate: {
      returnDisabled: Boolean(ret && ret.disabled === true),
      returnTitle: ret ? text({ textContent: a(ret, 'title') }) : null,
      concludeDisabled: concludes.length > 0 && concludes.every((b) => b.disabled === true),
      concludeTitles: concludes.map((b) => a(b, 'title')),
    },
    forecast: forecastEl ? { shown: shown(forecastEl), chant: a(forecastEl, 'data-chant'), text: text(forecastEl), box: forecastBox ? [Math.round(forecastBox.width), Math.round(forecastBox.height)] : null, hostClass: forecastHost?.className ?? null, invis: Boolean(forecastEl.closest('.invisible')) } : null,
    bill: billEl ? { shown: shown(billEl), requestId: a(billEl, 'data-request-id'), text: text(billEl) } : null,
    theatreForecast: theatreForecastEl ? { shown: shown(theatreForecastEl), chant: a(theatreForecastEl, 'data-chant'), text: text(theatreForecastEl) } : null,
    theatrePatron: theatrePatronEl ? { shown: shown(theatrePatronEl), requestId: a(theatrePatronEl, 'data-request-id'), text: text(theatrePatronEl) } : null,
    intel: a(root, 'data-battle-intel'),
    theatre: a(root, 'data-arena-theatre'),
    victoryPatron: victoryEl ? {
      shown: shown(victoryEl), requestId: a(victoryEl, 'data-request-id'),
      requiredVerdict: a(victoryEl, 'data-required-verdict'), text: text(victoryEl),
    } : null,
    notes: ['spare', 'slay', 'humiliate'].map((id) => {
      const n = q('spectacle-verdict-' + id + '-patron');
      return { id, shown: shown(n), text: text(n) };
    }),
    chant: (() => { const c = q('spectacle-verdict-chant'); return c ? { chant: a(c, 'data-chant'), shown: shown(c) } : null; })(),
    thumbsLive: ['spare', 'slay', 'humiliate'].map((id) => { const b = q('spectacle-verdict-' + id); return b ? { id, shown: shown(b), disabled: b.disabled === true } : { id, shown: false, disabled: true }; }),
    receipt: receipt && shown(receipt) ? { verdict: a(receipt, 'data-verdict'), text: text(receipt) } : null,
  };
});

const assertForecast = (s, label) => {
  console.log('FORECAST CHECK', label, JSON.stringify({ phase: s.phase, overlay: s.overlay, forecast: s.forecast }));
  assert.ok(s.forecast && s.forecast.shown, label + ': the crowd meter shows the live chant forecast');
  assert.ok(['slay', 'humiliate', 'spare'].includes(s.forecast.chant), label + ': the forecast data-chant names a thumb: ' + s.forecast.chant);
  assert.equal(s.forecast.text, CHANT_LINES[s.forecast.chant], label + ': the forecast prints the verbatim chant line');
  assert.ok(!/\d/.test(s.forecast.text || ''), label + ': the forecast carries no digits: ' + s.forecast.text);
  assert.notEqual(s.overlay, 'verdict', label + ': the verdict sheet is not open while the bout is live');
};

// W2-A11Y-100 — the open verdict sheet is a real keyboard dialog. This snapshot
// reads its dialog semantics and which control currently owns focus.
const snapDialog = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const sheet = root?.querySelector('[data-verdict-sheet="true"]') ?? null;
  const heading = sheet?.querySelector('[data-verdict-sheet-heading="true"]') ?? null;
  const active = document.activeElement;
  const describe = (el) => {
    if (!el) return null;
    return {
      tag: el.tagName.toLowerCase(),
      testid: el.getAttribute ? el.getAttribute('data-testid') : null,
      heading: Boolean(el.hasAttribute && el.hasAttribute('data-verdict-sheet-heading')),
      insideSheet: Boolean(sheet && sheet.contains(el)),
    };
  };
  return {
    overlay: root?.getAttribute('data-arena-overlay') ?? null,
    sheet: sheet ? {
      role: sheet.getAttribute('role'),
      ariaModal: sheet.getAttribute('aria-modal'),
      ariaLabelledBy: sheet.getAttribute('aria-labelledby'),
      label: heading && sheet.getAttribute('aria-labelledby') === heading.id ? (heading.textContent || '').replace(/\s+/g, ' ').trim() : null,
      headingTabIndex: heading ? heading.getAttribute('tabindex') : null,
      hasCard: Boolean(sheet.querySelector('[data-testid="spectacle-verdict"]')),
      hasThumbs: ['spare', 'slay', 'humiliate'].map((id) => Boolean(sheet.querySelector('[data-testid="spectacle-verdict-' + id + '"]'))),
      hasConclude: Boolean(sheet.querySelector('[data-testid="combat-conclude"]')),
      closeInsideSheet: Boolean(sheet.querySelector('[data-testid="arena-overlay-close"]')),
    } : null,
    active: describe(active),
    panelCount: root ? root.querySelectorAll('[data-testid="arena-overlay-panel"]').length : 0,
  };
});

// CDP keyTap has no modifier support; Tab / Shift+Tab go through
// Input.dispatchKeyEvent directly (Shift modifier = 8).
const pressTab = async (shift = false) => {
  const base = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9, modifiers: shift ? 8 : 0 };
  await driver.cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await sleep(30);
  await driver.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await sleep(90);
};
const focusLabel = (d) => (d.active ? (d.active.heading ? 'heading' : d.active.testid || d.active.tag) : 'none');

const assertGate = (s, label) => {
  assert.equal(s.gate.returnDisabled, true, label + ': the gold Return is gated until a thumb falls');
  assert.equal(s.gate.returnTitle, GATE, label + ': the gated Return carries the arena gate message');
  // The outcome CTA (combat-conclude) lives inside the verdict sheet: when the
  // sheet is closed it has no layout box, so the gate is asserted whenever the
  // CTA is on screen (auto-open, reopen) and skipped while it is hidden.
  if (s.gate.concludeTitles.length > 0) {
    assert.equal(s.gate.concludeDisabled, true, label + ': the outcome combat-conclude is gated until a thumb falls');
    assert.ok(s.gate.concludeTitles.every((t) => t === GATE), label + ': every visible outcome CTA carries the gate message: ' + JSON.stringify(s.gate.concludeTitles));
  }
};

const waitForBox = (testId, message) => driver.waitFor((id) => {
  const el = document.querySelector('[data-testid="combat-arena-3d"] [data-testid="' + id + '"]');
  if (!el) return false;
  const b = el.getBoundingClientRect();
  const st = getComputedStyle(el);
  return b.width > 2 && b.height > 2 && st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity || 1) > 0.02;
}, 9000, 100, message, [testId]);

// The full wager/intervention console (and the crowd meter it carries) lives
// in the classic battle HUD. Leaving the clean theatre via the Full Screen
// toggle reveals it; re-entering restores the edge-to-edge show and its header.
const consoleOn = async () => {
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre')) !== 'true') return;
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'false', 4000, 60, 'leaving the theatre did not reveal the full console');
  await sleep(350);
};

const consoleOff = async () => {
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre')) === 'true') return;
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 4000, 60, 're-entering the theatre did not restore the clean real-time show');
  await sleep(350);
};

const assertCleanForecast = (s, label) => {
  assert.equal(s.overlay, 'none', label + ': the verdict sheet is not open while the bout is live');
  assert.ok(s.theatreForecast && s.theatreForecast.shown, label + ': the default clean theatre header shows the live chant forecast');
  assert.ok(['slay', 'humiliate', 'spare'].includes(s.theatreForecast.chant), label + ': the header forecast names a thumb: ' + s.theatreForecast.chant);
  assert.equal(s.theatreForecast.text, CHANT_LINES[s.theatreForecast.chant], label + ': the header forecast prints the verbatim chant line');
  assert.ok(!/\d/.test(s.theatreForecast.text || ''), label + ': the header forecast carries no digits: ' + s.theatreForecast.text);
  assert.ok(s.forecast && !s.forecast.shown, label + ': the crowd-meter forecast stays mounted but hidden behind the clean theatre');
  assert.equal(s.forecast.chant, s.theatreForecast.chant, label + ': header and crowd meter name the same chant');
  assert.equal(s.forecast.text, s.theatreForecast.text, label + ': header and crowd meter print the same chant line');
};

try {
  if (only !== 'patron') {
  // ── Show 1: plain house card ────────────────────────────────────────────────
  phase = 'house card: world → show';
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null, 5000, 100, 'show clock missing');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, 'show clock did not pass the intro');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');

  phase = 'house card: live forecast in the default clean theatre header';
  await waitForBox('arena-theatre-chant-forecast', 'the live chant forecast never became visible in the default clean theatre header');
  const cleanLive = await snap();
  assertCleanForecast(cleanLive, 'house card clean theatre');
  console.log('HOUSE CLEAN THEATRE FORECAST', JSON.stringify(cleanLive.theatreForecast));

  phase = 'house card: leaving the theatre for the full console reveals the crowd meter forecast';
  await consoleOn();
  await waitForBox('crowd-chant-forecast', 'the live chant forecast never became visible in the crowd meter');
  const live = await snap();
  assertForecast(live, 'house card live');
  assert.equal(live.theatreForecast, null, 'the clean-theatre header strip is gone in the full console');
  assert.equal(live.bill, null, 'a plain house card shows no patron bill line');
  assert.equal(live.theatre, 'false', 'the full console is the classic battle HUD (data-arena-theatre=false)');
  assert.equal(live.intel, 'closed', 'the console is open with its intel at rest');
  console.log('HOUSE LIVE FORECAST', JSON.stringify(live.forecast));

  phase = 'house card: back to the clean theatre';
  await consoleOff();
  await waitForBox('arena-theatre-chant-forecast', 'the clean theatre header forecast did not return after closing the console');
  const backClean = await snap();
  assertCleanForecast(backClean, 'house card back in clean theatre');

  phase = 'house card: verdict auto-open (no chip click)';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 4000, 60, 'the verdict sheet did not auto-open on victory');
  await sleep(250);
  const opened = await snap();
  assert.equal(opened.phase, 'victory', 'the house card reached a victory verdict');
  assert.equal(opened.overlay, 'verdict', 'the victory verdict sheet auto-opened without any chip click');
  assert.ok(opened.chip && opened.chip.pressed === 'true' && /Close Verdict/i.test(opened.chip.text || ''), 'the header chip reads Close Verdict while the sheet is open: ' + JSON.stringify(opened.chip));
  assertGate(opened, 'house card auto-open');
  assert.equal(opened.forecast, null, 'the live forecast is hidden once the victory sheet owns the chant');
  assert.equal(opened.bill, null, 'a plain house card shows no patron bill line');
  assert.equal(opened.victoryPatron, null, 'a plain house card shows no patron ask');
  assert.ok(opened.thumbsLive.every((t) => t.shown && !t.disabled), 'all three thumbs are live before the verdict');
  console.log('HOUSE AUTO OPEN', JSON.stringify({ overlay: opened.overlay, phase: opened.phase, chip: opened.chip, gate: opened.gate }));

  phase = 'house card: the auto-opened verdict sheet is a keyboard dialog';
  const dialogOpen = await snapDialog();
  assert.ok(dialogOpen.sheet, 'the auto-opened verdict sheet exposes its dialog container');
  assert.equal(dialogOpen.sheet.role, 'dialog', 'the verdict sheet has role=dialog');
  assert.equal(dialogOpen.sheet.ariaModal, 'true', 'the verdict sheet is aria-modal=true');
  assert.equal(dialogOpen.sheet.ariaLabelledBy, 'arena-verdict-sheet-title', 'the verdict sheet is labelled by its heading');
  assert.equal(dialogOpen.sheet.label, 'The Verdict', 'aria-labelledby resolves to the visible heading text');
  assert.equal(dialogOpen.sheet.headingTabIndex, '-1', 'the heading is a programmatic focus target (tabindex=-1)');
  assert.ok(dialogOpen.sheet.hasCard && dialogOpen.sheet.hasThumbs.every(Boolean) && dialogOpen.sheet.hasConclude && dialogOpen.sheet.closeInsideSheet, 'the dialog holds the verdict card, all three thumbs, the close button and the conclude action: ' + JSON.stringify(dialogOpen.sheet));
  assert.equal(dialogOpen.panelCount, 0, 'no separate header-only overlay panel is stacked over the verdict sheet');
  assert.ok(dialogOpen.active && dialogOpen.active.insideSheet && dialogOpen.active.heading, 'auto-open moved focus into the sheet, onto its heading: ' + JSON.stringify(dialogOpen.active));
  console.log('HOUSE DIALOG OPEN', JSON.stringify({ sheet: dialogOpen.sheet, active: dialogOpen.active }));

  phase = 'house card: Tab cycles inside the verdict sheet and Shift+Tab wraps';
  const tabOrder = [];
  for (let i = 0; i < 5; i += 1) {
    await pressTab();
    const step = await snapDialog();
    assert.equal(step.overlay, 'verdict', 'Tab must leave the verdict sheet open');
    assert.ok(step.active && step.active.insideSheet, 'Tab ' + (i + 1) + ' stayed inside the verdict sheet: ' + JSON.stringify(step.active));
    tabOrder.push(focusLabel(step));
  }
  assert.deepEqual(tabOrder, ['arena-overlay-close', 'spectacle-verdict-spare', 'spectacle-verdict-slay', 'spectacle-verdict-humiliate', 'arena-overlay-close'], 'Tab runs close → spare → slay → humiliate → close (the gated combat-conclude is skipped), never out into the HUD: ' + JSON.stringify(tabOrder));
  await pressTab(true);
  const wrappedBack = await snapDialog();
  assert.ok(wrappedBack.active && wrappedBack.active.testid === 'spectacle-verdict-humiliate' && wrappedBack.active.insideSheet, 'Shift+Tab from the first control wraps to the last control in the sheet: ' + JSON.stringify(wrappedBack.active));
  console.log('HOUSE DIALOG TAB TRAP', JSON.stringify({ tabOrder, shiftTabFromClose: wrappedBack.active }));

  phase = 'house card: Escape closes the sheet and returns focus to the Verdict chip';
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'none', 2500, 60, 'Escape did not close the verdict sheet');
  await sleep(250);
  const escaped = await snapDialog();
  assert.equal(escaped.overlay, 'none', 'Escape closed the verdict sheet');
  assert.ok(escaped.active && escaped.active.testid === 'arena-theatre-verdict-open', 'Escape returned focus to the Verdict chip: ' + JSON.stringify(escaped.active));
  assert.equal(escaped.sheet, null, 'the dialog semantics are gone once the sheet is closed');
  assert.equal(escaped.panelCount, 0, 'closing the sheet leaves no stray overlay panel');
  const escapedSnap = await snap();
  assertGate(escapedSnap, 'house card after Escape');
  assert.ok(escapedSnap.chip && escapedSnap.chip.pressed === 'false' && /^Verdict$/i.test(escapedSnap.chip.text || ''), 'the header chip reads Verdict again after Escape: ' + JSON.stringify(escapedSnap.chip));
  console.log('HOUSE DIALOG ESCAPE', JSON.stringify({ overlay: escaped.overlay, active: escaped.active, gate: escapedSnap.gate }));

  phase = 'house card: reopening from the chip restores the dialog contract';
  await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 2500, 60, 'the header chip did not reopen the verdict sheet after Escape');
  await sleep(250);
  const reopenedDialog = await snapDialog();
  assert.equal(reopenedDialog.sheet?.role, 'dialog', 'reopening restores the dialog role');
  assert.equal(reopenedDialog.sheet?.ariaModal, 'true', 'reopening restores aria-modal=true');
  assert.equal(reopenedDialog.sheet?.ariaLabelledBy, 'arena-verdict-sheet-title', 'reopening restores the heading reference');
  assert.equal(reopenedDialog.sheet?.label, 'The Verdict', 'reopening keeps the heading as the accessible name');
  assert.ok(reopenedDialog.active && reopenedDialog.active.insideSheet && reopenedDialog.active.heading, 'reopening from the chip moves focus back into the sheet heading: ' + JSON.stringify(reopenedDialog.active));
  const reopenedSnap = await snap();
  assertGate(reopenedSnap, 'house card reopened from the chip');
  assert.ok(reopenedSnap.thumbsLive.every((t) => t.shown && !t.disabled), 'the thumbs are still live after the keyboard reopen');
  console.log('HOUSE DIALOG REOPENED', JSON.stringify({ sheet: reopenedDialog.sheet, active: reopenedDialog.active, gate: reopenedSnap.gate }));

  phase = 'house card: close by hand stays closed';
  await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'none', 2500, 60, 'clicking Close Verdict did not close the sheet');
  await sleep(700);
  const closed = await snap();
  assert.equal(closed.overlay, 'none', 'closing the sheet by hand stays closed for that show (it does not re-open by itself)');
  assert.ok(closed.chip && closed.chip.pressed === 'false' && /^Verdict$/i.test(closed.chip.text || ''), 'the header chip returns to Verdict when closed: ' + JSON.stringify(closed.chip));
  assertGate(closed, 'house card closed');
  // A gated Return must not conclude the combat: a disabled button ignores clicks.
  const returnClick = await driver.cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="combat-arena-3d"] [data-testid="arena-theatre-return"]');
    if (!b) return 'missing';
    if (!b.disabled) return 'enabled';
    b.click();
    return 'disabled';
  });
  assert.equal(returnClick, 'disabled', 'the Return is disabled while the thumb is due');
  await sleep(350);
  assert.equal(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="combat-arena-3d"]'))), true, 'the gated Return did not leave the arena');
  console.log('HOUSE CLOSED STAYS CLOSED', JSON.stringify({ overlay: closed.overlay, chip: closed.chip, gate: closed.gate }));

  phase = 'house card: chip reopens';
  await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 2500, 60, 'the header chip did not reopen the verdict sheet');
  await sleep(200);
  const reopened = await snap();
  assert.equal(reopened.overlay, 'verdict', 'the header chip reopens the verdict sheet');
  assertGate(reopened, 'house card reopened');
  assert.ok(reopened.thumbsLive.every((t) => t.shown && !t.disabled), 'the thumbs are still live after reopening');

  phase = 'house card: thumb unlocks the gate';
  await driver.clickSelector('[data-testid="spectacle-verdict-spare"]');
  await driver.waitFor(() => {
    const r = document.querySelector('[data-testid="spectacle-verdict-receipt"]');
    return Boolean(r && r.getBoundingClientRect().width > 2 && r.getAttribute('data-verdict') === 'spare');
  }, 12000, 100, 'the spare receipt never appeared');
  await sleep(350);
  const afterThumb = await snap();
  assert.ok(afterThumb.receipt && afterThumb.receipt.verdict === 'spare', 'the receipt records the spare thumb');
  assert.equal(afterThumb.gate.returnDisabled, false, 'the gold Return unlocks once the thumb is recorded');
  assert.equal(afterThumb.gate.concludeDisabled, false, 'combat-conclude unlocks once the thumb is recorded');
  console.log('HOUSE THUMB UNLOCKS', JSON.stringify({ receipt: afterThumb.receipt && afterThumb.receipt.verdict, gate: afterThumb.gate }));

  phase = 'house card: Return → BattleSummary → Continue';
  await driver.clickSelector('[data-testid="arena-theatre-return"]');
  await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'), 20000, 120, 'the arena stayed mounted after Return');
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 10000, 80, 'the BattleSummary Continue did not appear');
  const continued = await driver.cdp.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === 'Continue' && x.getBoundingClientRect().width > 0);
    if (!b) return false;
    b.click();
    return true;
  });
  assert.equal(continued, true, 'could not dismiss the BattleSummary');
  await driver.waitFor(() => !Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 6000, 60, 'the BattleSummary stayed open');
  await sleep(700);
  houseSummary = { forecast: live.forecast, gate: opened.gate, closedStaysClosed: closed.overlay, reopened: reopened.overlay, gateUnlocked: afterThumb.gate, keyboard: { openFocus: focusLabel(dialogOpen), tabOrder, afterEscape: escaped.active?.testid ?? null, reopenedFocus: focusLabel(reopenedDialog), ariaLabelledBy: reopenedDialog.sheet?.ariaLabelledBy ?? null } };
  }

  if (only !== 'house') {
  // ── Show 2: patron card staged from the Ludus Magni board ───────────────────
  if (only === 'patron') {
    // a fresh browser for the patron show: the heavy house-show session is skipped
    await driver.resetAndBoot('?autostart=1');
    await driver.navigateToWorld3D();
  }
  phase = 'patron: open the Arena tab and season board';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')), 6000, 40, 'the Arena sub-tab did not render');
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="arena-season-board"]')), 6000, 40, 'the Ludus Magni board did not mount');
  const seasonPhase = await driver.cdp.evaluate(() => document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase'));
  if (seasonPhase === 'none') {
    await driver.clickSelector('[data-testid="arena-open-season"]');
    await driver.waitFor(() => document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase') !== 'none', 6000, 40, 'proclaiming the Ludus Magni did not open a season');
  }
  await driver.waitFor(() => document.querySelectorAll('[data-testid="arena-patron-card"]').length > 0, 6000, 40, 'the open season posted no patron cards');
  const card = await driver.cdp.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('[data-testid="arena-patron-stage"]:not([disabled])'));
    const chosen = buttons.find((b) => {
      const host = b.closest('[data-testid="arena-patron-card"]');
      return /give the thumb they ask/i.test(host?.textContent || '');
    }) || buttons[0];
    if (!chosen) return null;
    const host = chosen.closest('[data-testid="arena-patron-card"]');
    return { requestId: chosen.getAttribute('data-request-id') || '', text: (host?.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(card && card.requestId, 'no enabled patron card was available to stage');
  console.log('PATRON CARD CHOSEN', JSON.stringify({ requestId: card.requestId, named: /give the thumb they ask/i.test(card.text) }));
  phase = 'patron: stage the card';
  const staged = await driver.cdp.evaluate((id) => {
    const btn = Array.from(document.querySelectorAll('[data-testid="arena-patron-stage"]')).find((b) => b.getAttribute('data-request-id') === id);
    if (!btn) return 'not-found';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, card.requestId);
  assert.equal(staged, 'clicked', 'the patron stage button could not be activated: ' + staged);
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null, 6000, 100, 'patron show clock missing');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, 'patron show clock did not pass the intro');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');

  phase = 'patron: the clean theatre header carries the live forecast and the staged ask';
  await waitForBox('arena-theatre-chant-forecast', 'the patron bout header chant forecast never became visible in the clean theatre');
  await waitForBox('arena-theatre-patron-ask', 'the staged patron ask never became visible in the clean theatre header');
  const patronClean = await snap();
  assertCleanForecast(patronClean, 'patron clean theatre');
  assert.ok(patronClean.theatrePatron && patronClean.theatrePatron.shown, 'the default clean theatre header shows the staged patron ask');
  assert.equal(patronClean.theatrePatron.requestId, card.requestId, 'the header ask is keyed to the staged request id');
  assert.match(patronClean.theatrePatron.text || '', /^Patron .+: Win under /, 'the header prints Patron <name>: <condition line>: ' + patronClean.theatrePatron.text);
  assert.ok(/give the thumb they ask/i.test(patronClean.theatrePatron.text || '') === /give the thumb they ask/i.test(card.text), 'the header ask names the same condition the board card showed');
  assert.ok(patronClean.bill && !patronClean.bill.shown, 'the card bill stays mounted behind the clean theatre');
  assert.equal(patronClean.bill.text, patronClean.theatrePatron.text, 'header and card bill print the same patron ask');
  assert.ok(patronClean.bill.text.includes('−4 favour'), 'the header ask prints the −4 price of defying a named thumb: ' + patronClean.bill.text);
  console.log('PATRON CLEAN THEATRE ASK', JSON.stringify({ forecast: patronClean.theatreForecast, ask: patronClean.theatrePatron }));

  phase = 'patron: leaving the theatre for the full console reveals the card bill ask';
  await consoleOn();
  await waitForBox('crowd-chant-forecast', 'the patron bout live chant forecast never became visible in the crowd meter');
  await waitForBox('arena-stage-bill-patron', 'the patron ask never became visible in the card bill');
  const patronLive = await snap();
  assertForecast(patronLive, 'patron live');
  assert.ok(patronLive.bill && patronLive.bill.shown, 'the card bill shows the staged patron ask: ' + JSON.stringify(patronLive.bill));
  assert.equal(patronLive.bill.requestId, card.requestId, 'the card bill ask is keyed to the staged request id');
  assert.match(patronLive.bill.text || '', /^Patron .+: Win under /, 'the bill prints Patron <name>: <condition line>: ' + patronLive.bill.text);
  assert.ok(/give the thumb they ask/i.test(patronLive.bill.text || '') === /give the thumb they ask/i.test(card.text), 'the bill names the same condition the board card showed');
  assert.equal(patronLive.victoryPatron, null, 'no victory patron ask is shown while the bout is live');
  assert.equal(patronLive.theatrePatron, null, 'the clean-theatre header strip is gone in the full console');
  console.log('PATRON LIVE BILL', JSON.stringify(patronLive.bill));

  phase = 'patron: back to the clean theatre';
  await consoleOff();
  await waitForBox('arena-theatre-chant-forecast', 'the patron clean theatre header forecast did not return after closing the console');
  await waitForBox('arena-theatre-patron-ask', 'the patron clean theatre header ask did not return after closing the console');

  phase = 'patron: verdict auto-opens with the staged ask';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 120000, 250, 'the patron show never produced a verdict');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 4000, 60, 'the patron show verdict sheet did not auto-open');
  await sleep(250);
  const patronOpen = await snap();
  assert.equal(patronOpen.phase, 'victory', 'the patron show reached a victory verdict');
  assert.equal(patronOpen.overlay, 'verdict', 'the patron show auto-opened its verdict sheet');
  assertGate(patronOpen, 'patron auto-open');
  assert.equal(patronOpen.forecast, null, 'the patron victory sheet hides the live forecast');
  assert.ok(!patronOpen.bill || !patronOpen.bill.shown, 'the card bill is not laid out under the open verdict sheet: ' + JSON.stringify(patronOpen.bill));
  assert.ok(patronOpen.victoryPatron && patronOpen.victoryPatron.shown, 'the victory sheet shows the staged patron ask');
  assert.equal(patronOpen.victoryPatron.requestId, card.requestId, 'the victory ask is keyed to the staged request id');
  assert.match(patronOpen.victoryPatron.text || '', / asks Win under /, 'the victory ask prints <name> asks <condition line>: ' + patronOpen.victoryPatron.text);
  const named = patronOpen.victoryPatron.requiredVerdict || '';
  const chant = patronOpen.chant?.chant ?? '';
  console.log('PATRON VICTORY ASK', JSON.stringify({ named, chant, ask: patronOpen.victoryPatron, notes: patronOpen.notes }));
  const shownNotes = patronOpen.notes.filter((n) => n.shown);
  if (named) {
    assert.ok(['spare', 'slay', 'humiliate'].includes(named), 'data-required-verdict names a thumb: ' + named);
    assert.ok((patronOpen.victoryPatron.text || '').includes('Give the thumb they named, or the patron takes −4 favour.'), 'the named verdict ask prints the −4 refusal price: ' + patronOpen.victoryPatron.text);
    if (named !== chant) {
      assert.equal(shownNotes.length, 1, 'only the named thumb carries the refusal note: ' + JSON.stringify(shownNotes));
      assert.equal(shownNotes[0].id, named, 'the refusal note sits on the named thumb: ' + JSON.stringify(shownNotes));
      assert.equal(shownNotes[0].text, 'patron −4 if refused', 'the note reads "patron −4 if refused": ' + shownNotes[0].text);
    } else {
      assert.equal(shownNotes.length, 0, 'no note is printed when the named thumb already obeys the chant: ' + JSON.stringify(shownNotes));
    }
  } else {
    assert.equal(shownNotes.length, 0, 'no named-thumb note without a named verdict condition: ' + JSON.stringify(shownNotes));
  }
  console.log('PATRON VERDICT AUTO OPEN', JSON.stringify({ overlay: patronOpen.overlay, chip: patronOpen.chip, gate: patronOpen.gate, ask: patronOpen.victoryPatron, shownNotes }));
  patronSummary = { requestId: card.requestId, bill: patronLive.bill, victory: patronOpen.victoryPatron, notes: shownNotes };
  }
  await driver.clearErrorsAndAssertClean('arena verdict auto-open and patron ask');
  console.log(JSON.stringify({ ok: true, only, house: houseSummary, patron: patronSummary }));
} catch (error) {
  console.error('FAILED AT PHASE:', phase);
  throw error;
} finally {
  await driver.close();
}
