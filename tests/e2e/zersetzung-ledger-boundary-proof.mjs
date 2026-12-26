#!/usr/bin/env node
/**
 * Wave 170 — the Zersetzung ledger boundary: exactly eight records keep the
 * bare "8 records" summary, with no slice note and all eight rows rendered.
 *
 * Wave 169 proved the nine-record summary reads "9 records · showing newest 8".
 * This proof pins the other side of the boundary: seed a Speculator campaign
 * with exactly eight records (cycle 8 down to cycle 1), open Polity → Overview,
 * and read the ledger: the summary is exactly "Zersetzung Ledger8 records",
 * no "showing newest" appears, eight rows render, and the oldest record
 * (cycle 1, "Ledger boundary probe 7") is inside the slice.
 * Screenshot: docs/screenshots/wave-170-ledger-eight-records.png.
 *
 * Wave 171 extends this proof: from that eight-record state one landed Simple
 * Sabotage (45 DA) in cycle 1 — count line 1/2 → 2/2, autosave holds nine
 * records, the summary flips to "Zersetzung Ledger9 records · showing newest 8",
 * eight rows remain (the new record + old probes 0..6) and "Ledger boundary
 * probe 7" leaves the slice. Screenshot: docs/screenshots/wave-171-ledger-eight-to-nine-flip.png.
 *
 * Wave 172 extends it again: after the flip, the page reloads and Quick Resume
 * reopens the autosave — the same ledger still reads "9 records · showing newest
 * 8", Simple Sabotage first, probes 0..6 behind it, probe 7 out.
 * Screenshot: docs/screenshots/wave-172-ledger-flip-after-reload.png.
 *
 * Wave 173 closes the loop: after Quick Resume the House & Heirs count line still
 * reads 2/2 and a further Simple Sabotage click is refused by the two-strikes
 * toast without touching the autosave.
 * Screenshot: docs/screenshots/wave-173-post-reload-cap-refused.png.
 *
 * Wave 174 extends it once more: after the refused post-reload strike the cycle
 * is advanced through the ledger digest. In cycle 2 the heir count line reads
 * 0/2 again (two left) while the nine-record ledger is unchanged: "9 records ·
 * showing newest 8", Simple Sabotage row 0, boundary probe 7 still out.
 * Screenshots: docs/screenshots/wave-174-heir-count-reset.png,
 * docs/screenshots/wave-174-ledger-after-cycle.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-ledger-boundary-proof.mjs
 *
 * Wave 175 closes it: in cycle 2, after the heir count line reads 0/2, one landed
 * Simple Sabotage takes the heir to 1/2 with psyche 90 → 80 (45 DA, 10 records).
 * Screenshot: docs/screenshots/wave-175-heir-strike-after-reset.png.
 * Finishes in ~28 s (boot ~15 s + ~13 s of driving): inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_LEDGER = SHOT('wave-170-ledger-eight-records.png');
const SHOT_FLIP = SHOT('wave-171-ledger-eight-to-nine-flip.png');
const SHOT_RELOAD = SHOT('wave-172-ledger-flip-after-reload.png');
const SHOT_REFUSED = SHOT('wave-173-post-reload-cap-refused.png');
const SHOT_RESET = SHOT('wave-174-heir-count-reset.png');
const SHOT_LEDGER_CYCLE = SHOT('wave-174-ledger-after-cycle.png');
const SHOT_STRIKE = SHOT('wave-175-heir-strike-after-reset.png');
const STRIKE_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator's Commission adds +2 psyche.";
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const FLIP_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator\'s Commission adds +2 psyche.';
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
// Wave 174 — the cycle-2 boundary probe belongs to an agent, not the heir.
// It fills the boundary ledger without reading as a cycle-2 strike against
// Octavius Vex (the cap counts both cycle and target), so after the advance
// the heir's fresh count starts at 0/2 while this probe is still one of the
// eight newest rows.
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const RECORDS = Array.from({ length: 8 }, (_, i) => (i === 6 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_TWO_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 6 — Time Is a Circle against agent Aurelia-VII (psyche 94→93).',
} : {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: HEIR_ID,
  targetKind: 'heir',
  targetName: HEIR_NAME,
  cycle: 8 - i,
  summary: 'Ledger boundary probe ' + i + ' — Time Is a Circle against your kin Octavius Vex (psyche ' + (100 - i) + '→' + (99 - i) + ').',
}));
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

  const clickTechnique = async (id, label) => cdp.evaluate(({ id, label }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === label);
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id, label });

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const captureCount = async (id, file) => {
    const scrolled = await cdp.evaluate(({ id }) => {
      const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
    }, { id });
    assert.equal(scrolled, 'clear', 'the Zersetzung count line is the visible top element for ' + id + ': ' + scrolled);
    await sleep(200);
    await writeFile(file, await cdp.captureScreenshot());
    say('screenshot', path.basename(file));
  };

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, records }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    c.zersetzungRecords = records;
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
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, records: RECORDS });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      records: (c.zersetzungRecords || []).length,
      heirs: (c.dynasty?.heirs || []).length,
      psyche: h ? h.psyche : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      shadow: c.alignment ? c.alignment.shadow : null,
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 8, 'the seed writes exactly eight Zersetzung records');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 100);
  assert.equal(pre.affinity, 40);
  assert.equal(pre.mood, 'Harmonious');
  say('seeded', JSON.stringify(pre));


  phase = 'overview';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-overview"]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear');
  await dismissToast();

  const ledgerOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (ledgerOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open');
  }

  phase = 'ledger-boundary';
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the Overview Zersetzung Ledger is readable');
  assert.equal(ledger.rows.length, SLICE, 'the ledger renders all eight rows at the boundary — slice(0, 8)');
  assert.equal(ledger.summary, 'Zersetzung Ledger8 records', 'exactly eight records keep the bare summary: ' + ledger.summary);
  assert.equal(ledger.text.includes('showing newest'), false, 'no slice note at exactly eight records');
  assert.equal(ledger.text.includes('9 records'), false, 'no nine-record count on an eight-record ledger');
  RECORDS.forEach((r, i) => {
    assert.ok(ledger.rows[i].includes(r.summary), 'row ' + i + ' is boundary record ' + i + ': ' + ledger.rows[i].slice(0, 160));
  });
  assert.ok(ledger.rows[0].includes('cycle ' + RECORDS[0].cycle), 'the first row is the newest record (cycle 8)');
  assert.ok(ledger.rows[7].includes('cycle ' + RECORDS[7].cycle), 'the eighth row is cycle 1 — the oldest record is visible at the boundary');
  assert.ok(ledger.text.includes('Ledger boundary probe 7'), 'the oldest record text is inside the ledger');
  say('ledger boundary', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'ledger-shot';
  const shown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(shown, 'clear', 'the Zersetzung Ledger is the visible top element: ' + shown);
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER));

  console.log('WAVE170_ZERSETZUNG_LEDGER_BOUNDARY_PROOF_OK');

  // -----------------------------------------------------------------------
  // Wave 171 — the flip at the boundary: one landed Simple Sabotage turns the
  // bare eight-record ledger into the truncated nine-record ledger.
  // -----------------------------------------------------------------------
  phase = 'flip-lineage';
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');

  phase = 'flip-heir-open';
  const openedFlipHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedFlipHeir, 'clicked', 'the heir Zersetzung summary was not found for the flip: ' + openedFlipHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render for the flip', [HEIR_ID]);
  await dismissToast();

  const flipLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(flipLine.count, COUNT_ONE, 'the boundary seed already spends one cycle-1 strike: ' + flipLine.count);
  assert.equal(flipLine.edge, EDGE_LINE, 'the Speculator edge line stands beside the heir count');
  say('flip line before', JSON.stringify(flipLine));

  phase = 'flip-strike';
  const clickedFlip = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedFlip, 'clicked', 'the heir Simple Sabotage button could not be clicked: ' + clickedFlip);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 2/2 after Simple Sabotage', [{ id: HEIR_ID, want: COUNT_TWO }]);
  say('heir count flipped to 2/2');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return false;
    const rs = c.zersetzungRecords || [];
    return rs.length === 9 && Boolean(rs[0]) && rs[0].cycle === c.cycle && rs[0].targetId === id && rs[0].targetKind === 'heir' && rs[0].techniqueId === 'simple_sabotage';
  }, 4000, 50, 'the ninth Zersetzung record did not reach the autosave', [{ key: KEY, id: HEIR_ID }]);
  const flipDeed = await dismissDeed();
  say('deed after flip', flipDeed);

  phase = 'flip-state';
  const flipState = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    const pick = (r) => r ? { id: r.id, cycle: r.cycle, techniqueId: r.techniqueId, techniqueName: r.techniqueName, targetKind: r.targetKind, targetName: r.targetName, summary: r.summary } : null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      first: pick(rs[0]), last: pick(rs[rs.length - 1]),
      psyche: h ? h.psyche : null, affinity: h ? h.affinity : null, mood: h ? h.autonomyMood : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(flipState, 'the flipped campaign is readable from the autosave');
  assert.equal(flipState.cycle, 1, 'the flip happens in cycle 1');
  assert.equal(flipState.records, 9, 'the strike writes the ninth record');
  assert.equal(flipState.first && flipState.first.id, 'zers_1_8', 'the new record is zers_1_8 — cycle 1, index 8');
  assert.equal(flipState.first && flipState.first.cycle, 1);
  assert.equal(flipState.first && flipState.first.techniqueId, 'simple_sabotage');
  assert.equal(flipState.first && flipState.first.targetKind, 'heir');
  assert.equal(flipState.first && flipState.first.targetName, HEIR_NAME);
  assert.equal(flipState.first && flipState.first.summary, FLIP_SUMMARY, 'the new summary names the 100→90 drop and the Speculator edge');
  assert.equal(flipState.last && flipState.last.id, 'zers_170_7', 'the oldest boundary probe is now record nine in the array');
  assert.equal(flipState.last && flipState.last.cycle, 1);
  assert.equal(flipState.psyche, 90, 'the heir psyche drops 100 → 90');
  assert.equal(flipState.affinity, 20, 'the strike costs 20 affinity');
  assert.equal(flipState.mood, 'Rebellious');
  assert.equal(flipState.dinarii, pre.dinarii - 45, 'the strike costs 45 DA');
  assert.equal(flipState.count, COUNT_TWO);
  say('flip state', JSON.stringify({ records: flipState.records, first: flipState.first.id, last: flipState.last.id, psyche: flipState.psyche, dinarii: flipState.dinarii }));

  phase = 'flip-ledger';
  const wentOverviewAfterFlip = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverviewAfterFlip, true, 'the Polity Overview subtab was not found after the flip strike');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the flip strike');
  await dismissToast();
  const flipOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (flipOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the flip strike');
  }

  const flipped = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(flipped, 'the flipped Overview Zersetzung Ledger is readable');
  assert.equal(flipped.summary, 'Zersetzung Ledger9 records · showing newest 8', 'nine records flip the summary and add the slice note: ' + flipped.summary);
  assert.equal(flipped.rows.length, SLICE, 'the flipped ledger still renders exactly eight rows');
  assert.ok(flipped.rows[0].includes(flipState.first.summary), 'row 0 is the new Simple Sabotage record: ' + flipped.rows[0].slice(0, 160));
  for (let i = 1; i < SLICE; i++) {
    assert.ok(flipped.rows[i].includes(RECORDS[i - 1].summary), 'row ' + i + ' is boundary record ' + (i - 1) + ': ' + flipped.rows[i].slice(0, 160));
  }
  assert.equal(flipped.text.includes('Ledger boundary probe 7'), false, 'the oldest boundary probe has left the eight-row slice');
  assert.equal(flipped.rows.some((t) => t.includes('Ledger boundary probe 7')), false, 'no row carries the dropped boundary probe');
  assert.ok(flipped.text.includes('Ledger boundary probe 6'), 'the next-oldest probe is still inside the slice');
  assert.ok(flipped.text.includes('showing newest 8'), 'the nine-record summary says the slice is truncated');
  say('flip ledger', JSON.stringify({ summary: flipped.summary, rows: flipped.rows.length, visibleCycles: flipped.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'flip-shot';
  const flipShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(flipShown, 'clear', 'the flipped Zersetzung Ledger is the visible top element: ' + flipShown);
  await sleep(200);
  await writeFile(SHOT_FLIP, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_FLIP));

  console.log('WAVE171_ZERSETZUNG_LEDGER_FLIP_PROOF_OK');

  // -----------------------------------------------------------------------
  // Wave 172 — the flipped ledger survives a reload: fresh session, Quick
  // Resume reopens the autosave, same truncated summary and row order.
  // -----------------------------------------------------------------------
  phase = 'flip-reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  say('reloaded');

  const reloadedState = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return { cycle: c.cycle, dinarii: c.dinarii, records: rs.length, firstId: rs[0] ? rs[0].id : null, lastId: rs[rs.length - 1] ? rs[rs.length - 1].id : null, firstSummary: rs[0] ? rs[0].summary : null, psyche: h ? h.psyche : null };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(reloadedState, 'the reloaded campaign is readable from the autosave');
  assert.equal(reloadedState.cycle, 1, 'the reload keeps cycle 1');
  assert.equal(reloadedState.records, 9, 'nine records survive the reload');
  assert.equal(reloadedState.firstId, 'zers_1_8', 'the Simple Sabotage record is still first after the reload');
  assert.equal(reloadedState.lastId, 'zers_170_7', 'the oldest boundary probe is still last after the reload');
  assert.equal(reloadedState.firstSummary, FLIP_SUMMARY, 'the Simple Sabotage summary survives the reload');
  assert.equal(reloadedState.psyche, 90, 'the heir psyche 90 survives the reload');
  say('reloaded state', JSON.stringify({ records: reloadedState.records, first: reloadedState.firstId, last: reloadedState.lastId, psyche: reloadedState.psyche }));

  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-overview"]')), 8000, 80, 'the Polity subtabs did not appear after the reload');
  const wentOverviewReload = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverviewReload, true, 'the Polity Overview subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the reload');
  await dismissToast();
  const reloadOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (reloadOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the reload');
  }

  const reloadedLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(reloadedLedger, 'the Overview Zersetzung Ledger is readable after the reload');
  assert.equal(reloadedLedger.summary, 'Zersetzung Ledger9 records · showing newest 8', 'the truncated summary survives the reload: ' + reloadedLedger.summary);
  assert.equal(reloadedLedger.rows.length, SLICE, 'the reloaded ledger still renders eight rows');
  assert.ok(reloadedLedger.rows[0].includes(FLIP_SUMMARY), 'the Simple Sabotage record is still row 0 after the reload: ' + reloadedLedger.rows[0].slice(0, 160));
  for (let i = 1; i < SLICE; i++) {
    assert.ok(reloadedLedger.rows[i].includes(RECORDS[i - 1].summary), 'after reload row ' + i + ' is boundary record ' + (i - 1) + ': ' + reloadedLedger.rows[i].slice(0, 160));
  }
  assert.equal(reloadedLedger.text.includes('Ledger boundary probe 7'), false, 'boundary probe 7 stays out of the slice after the reload');
  assert.ok(reloadedLedger.text.includes('Ledger boundary probe 6'), 'boundary probe 6 is still in the slice after the reload');
  assert.deepEqual(reloadedLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['1', '8', '7', '6', '5', '4', '3', '2'], 'the reloaded ledger row cycles are unchanged');
  say('reloaded ledger', JSON.stringify({ summary: reloadedLedger.summary, rows: reloadedLedger.rows.length, visibleCycles: reloadedLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'reload-shot';
  const reloadShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(reloadShown, 'clear', 'the reloaded Zersetzung Ledger is the visible top element: ' + reloadShown);
  await sleep(200);
  await writeFile(SHOT_RELOAD, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_RELOAD));

  console.log('WAVE172_ZERSETZUNG_LEDGER_RELOAD_PROOF_OK');

  // -----------------------------------------------------------------------
  // Wave 173 — the cap survives the reload: House & Heirs still reads 2/2,
  // and one more Simple Sabotage click is refused by the two-strikes toast.
  // -----------------------------------------------------------------------
  phase = 'reload-lineage';
  const wentLineageReload = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineageReload, true, 'the Domus & Lineage subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear after the reload');

  phase = 'reload-heir-open';
  const openedReloadHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedReloadHeir, 'clicked', 'the heir Zersetzung summary was not found after the reload: ' + openedReloadHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render after the reload', [HEIR_ID]);
  await dismissToast();

  const reloadedLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(reloadedLine.count, COUNT_TWO, 'the heir count line still reads 2/2 after the reload: ' + reloadedLine.count);
  assert.equal(reloadedLine.edge, EDGE_LINE, 'the Speculator edge line still stands beside the heir count after the reload');
  say('reloaded line', JSON.stringify(reloadedLine));

  phase = 'reload-refused';
  const clickedReloadStrike = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedReloadStrike, 'clicked', 'the heir Simple Sabotage button could not be clicked after the reload: ' + clickedReloadStrike);
  await driver.waitFor(({ name }) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 60, 'the post-reload cap-refusal toast did not appear', [{ name: HEIR_NAME }]);
  const reloadToast = await cdp.evaluate(({ name }) => {
    const el = Array.from(document.querySelectorAll('[role="status"]')).find((n) => (n.textContent || '').includes(name + ' has already been worked 2 times this cycle'));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }, { name: HEIR_NAME });
  assert.ok(reloadToast && reloadToast.includes('has already been worked 2 times this cycle'), 'the post-reload refusal toast names the cap: ' + reloadToast);
  assert.ok(reloadToast.includes('the shadow leaves the target in peace until the next cycle'), 'the post-reload refusal toast names the reset: ' + reloadToast);
  say('reloaded refusal toast', JSON.stringify(reloadToast));

  const reloadRefused = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      dinarii: c.dinarii, records: rs.length,
      forTarget: rs.filter((r) => r.targetId === id && r.targetKind === 'heir' && r.cycle === c.cycle).length,
      psyche: h ? h.psyche : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      firstId: rs[0] ? rs[0].id : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(reloadRefused, 'the autosave is readable after the refused post-reload strike');
  assert.equal(reloadRefused.dinarii, 955, 'a refused post-reload strike spends no DA');
  assert.equal(reloadRefused.records, 9, 'a refused post-reload strike writes no record');
  assert.equal(reloadRefused.forTarget, 2, 'the heir still has exactly two records this cycle after the reload');
  assert.equal(reloadRefused.psyche, 90, 'a refused post-reload strike leaves psyche at 90');
  assert.equal(reloadRefused.count, COUNT_TWO, 'the count line still reads 2/2 after the refusal');
  assert.equal(reloadRefused.firstId, 'zers_1_8', 'the Simple Sabotage record is still first after the refusal');
  say('reloaded refused', JSON.stringify({ dinarii: reloadRefused.dinarii, records: reloadRefused.records, forTarget: reloadRefused.forTarget, psyche: reloadRefused.psyche }));

  phase = 'reload-refused-shot';
  await captureCount(HEIR_ID, SHOT_REFUSED);
  await dismissToast();

  console.log('WAVE173_ZERSETZUNG_RELOAD_CAP_PROOF_OK');

  // -----------------------------------------------------------------------
  // Wave 174 — the cycle clears the cap: advance from the reloaded state and
  // the heir count line reads 0/2 while the nine-record ledger is unchanged.
  // -----------------------------------------------------------------------
  phase = 'cap-cycle-advance';
  const hud174 = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud174, 'clicked', 'the HUD advance-cycle button after the reload: ' + hud174);
  await sleep(400);
  const hadPreflight174 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight174) {
    const crossed174 = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed174, true, 'the preflight dialog did not offer Cross the Cycle after the reload');
    await sleep(300);
  }
  say('preflight', hadPreflight174);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open after the reloaded cap');
  say('digest open');

  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => /^(Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim()) && !b.disabled && b.getClientRects().length > 0);
      if (!btn) return null;
      btn.click();
      return (btn.textContent || '').trim();
    });
    if (step) { say('overlay', step); await sleep(450); }
    if (await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')))) {
      const action = await dismissDeed();
      say('deed', action);
      await sleep(250);
    }
    if (!step) break;
  }

  const digestTop174 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop174, 'clear', 'the cycle ledger digest is the visible top element after the reloaded cap');
  say('digest top', digestTop174);

  const sealed174 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed174, 'clicked', 'the Seal the Ledger button could not be clicked after the reloaded cap: ' + sealed174);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 2; }, 4000, 50, 'the cycle did not become 2 after sealing the ledger', [{ key: KEY }]);

  const postCycle = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      psyche: h ? h.psyche : null,
      firstId: rs[0] ? rs[0].id : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(postCycle, 'the campaign is readable after the cycle advance');
  assert.equal(postCycle.cycle, 2, 'the cycle rolled to 2');
  assert.equal(postCycle.records, 9, 'the nine records stay in the ledger through the cycle advance');
  assert.equal(postCycle.heirThisCycle, 0, 'the new cycle opens with no Zersetzung strike against the heir yet');
  assert.equal(postCycle.thisCycle, 1, 'the one cycle-2 record is the agent probe, not an heir strike');
  assert.equal(postCycle.psyche, 90, 'the cycle advance does not change the heir psyche');
  assert.equal(postCycle.firstId, 'zers_1_8', 'the Simple Sabotage record is still first after the cycle advance');
  assert.ok(postCycle.dinarii >= 955, 'the cycle advance does not charge the refused strikes');
  say('after cycle', JSON.stringify(postCycle));

  phase = 'cap-cycle-heir-reset';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not return after the cycle');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return after the cycle', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return after the cycle', [HEIR_ID]);
  await dismissToast();

  const resetLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(resetLine.count, COUNT_ZERO, 'in cycle 2 the heir count line reads 0/2 — two left: ' + resetLine.count);
  assert.equal(resetLine.edge, EDGE_LINE, 'the Speculator edge line returns with the reset heir count');
  say('cycle reset line', JSON.stringify(resetLine));
  await captureCount(HEIR_ID, SHOT_RESET);

  phase = 'cap-cycle-ledger';
  const wentOverview174 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview174, true, 'the Polity Overview subtab was not found after the cycle');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the cycle');
  await dismissToast();
  const cycleOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (cycleOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the cycle');
  }

  const cycleLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(cycleLedger, 'the Overview Zersetzung Ledger is readable after the cycle');
  assert.equal(cycleLedger.summary, 'Zersetzung Ledger9 records · showing newest 8', 'the truncated summary survives the cycle advance: ' + cycleLedger.summary);
  assert.equal(cycleLedger.rows.length, SLICE, 'the ledger still renders eight rows after the cycle');
  assert.ok(cycleLedger.rows[0].includes(FLIP_SUMMARY), 'the Simple Sabotage record is still row 0 after the cycle: ' + cycleLedger.rows[0].slice(0, 160));
  for (let i = 1; i < SLICE; i++) {
    assert.ok(cycleLedger.rows[i].includes(RECORDS[i - 1].summary), 'after the cycle row ' + i + ' is boundary record ' + (i - 1) + ': ' + cycleLedger.rows[i].slice(0, 160));
  }
  assert.equal(cycleLedger.text.includes('Ledger boundary probe 7'), false, 'boundary probe 7 stays out of the slice after the cycle');
  assert.ok(cycleLedger.text.includes('Ledger boundary probe 6'), 'boundary probe 6 is still in the slice after the cycle');
  assert.deepEqual(cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['1', '8', '7', '6', '5', '4', '3', '2'], 'the ledger row cycles are unchanged after the cycle');
  say('cycle ledger', JSON.stringify({ summary: cycleLedger.summary, rows: cycleLedger.rows.length, visibleCycles: cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'cap-cycle-ledger-shot';
  const cycleShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(cycleShown, 'clear', 'the post-cycle Zersetzung Ledger is the visible top element: ' + cycleShown);
  await sleep(200);
  await writeFile(SHOT_LEDGER_CYCLE, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER_CYCLE));

  console.log('WAVE174_ZERSETZUNG_CYCLE_CAP_RESET_PROOF_OK');

  // -----------------------------------------------------------------------
  // Wave 175 — the reset cap is real: after the cycle-2 count line reads 0/2,
  // one landed Simple Sabotage takes the heir to 1/2 and psyche 90 → 80.
  phase = 'after-cycle-lineage';
  const wentLineage175 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage175, true, 'the Polity Lineage subtab was not found after the cycle ledger');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not return for the post-cycle strike');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return for the post-cycle strike', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return for the post-cycle strike', [HEIR_ID]);
  await dismissToast();

  const lineBeforeStrike = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(lineBeforeStrike.count, COUNT_ZERO, 'the cycle-2 heir count line reads 0/2 before the strike: ' + lineBeforeStrike.count);
  assert.equal(lineBeforeStrike.edge, EDGE_LINE, 'the Speculator edge is present at the reset count');
  say('line before reset strike', JSON.stringify(lineBeforeStrike));

  phase = 'after-cycle-strike';
  const clickedResetStrike = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedResetStrike, 'clicked', 'the reset-cycle Simple Sabotage button could not be clicked: ' + clickedResetStrike);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 1/2 after the reset strike', [{ id: HEIR_ID, want: COUNT_ONE }]);
  say('heir count flipped to 1/2 after the reset');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return false;
    const rs = c.zersetzungRecords || [];
    return rs.length === 10 && Boolean(rs[0]) && rs[0].cycle === 2 && rs[0].targetId === id && rs[0].targetKind === 'heir' && rs[0].techniqueId === 'simple_sabotage';
  }, 4000, 50, 'the tenth Zersetzung record did not reach the autosave after the reset strike', [{ key: KEY, id: HEIR_ID }]);
  const resetStrikeDeed = await dismissDeed();
  say('deed after reset strike', resetStrikeDeed);

  phase = 'after-cycle-strike-state';
  const strikeState = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    const pick = (r) => r ? { id: r.id, cycle: r.cycle, techniqueId: r.techniqueId, targetKind: r.targetKind, targetName: r.targetName, summary: r.summary } : null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      first: pick(rs[0]), last: pick(rs[rs.length - 1]),
      psyche: h ? h.psyche : null, affinity: h ? h.affinity : null, mood: h ? h.autonomyMood : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(strikeState, 'the post-reset campaign is readable from the autosave');
  assert.equal(strikeState.cycle, 2, 'the reset strike happens in cycle 2');
  assert.equal(strikeState.records, 10, 'the reset strike writes the tenth record');
  assert.equal(strikeState.thisCycle, 2, 'cycle 2 now holds the agent probe and the new heir strike');
  assert.equal(strikeState.heirThisCycle, 1, 'the reset strike is the heir’s only cycle-2 record');
  assert.equal(strikeState.first && strikeState.first.id, 'zers_2_9', 'the new record is zers_2_9 — cycle 2, index 9');
  assert.equal(strikeState.first && strikeState.first.cycle, 2);
  assert.equal(strikeState.first && strikeState.first.techniqueId, 'simple_sabotage');
  assert.equal(strikeState.first && strikeState.first.targetKind, 'heir');
  assert.equal(strikeState.first && strikeState.first.targetName, HEIR_NAME);
  assert.equal(strikeState.first && strikeState.first.summary, STRIKE_SUMMARY, 'the summary names the 90→80 drop and the Speculator edge');
  assert.equal(strikeState.last && strikeState.last.id, 'zers_170_7', 'the oldest boundary probe is still the last record');
  assert.equal(strikeState.psyche, 80, 'the reset strike takes the heir psyche 90 → 80');
  assert.equal(strikeState.affinity, 0, 'the strike costs 20 affinity');
  assert.equal(strikeState.mood, 'Rebellious');
  assert.equal(strikeState.dinarii, postCycle.dinarii - 45, 'the reset strike costs 45 DA');
  assert.equal(strikeState.count, COUNT_ONE, 'the heir count line reads 1/2 after the reset strike');
  say('reset strike state', JSON.stringify({ records: strikeState.records, first: strikeState.first.id, psyche: strikeState.psyche, dinarii: strikeState.dinarii, count: strikeState.count }));

  phase = 'after-cycle-strike-shot';
  await captureCount(HEIR_ID, SHOT_STRIKE);

  phase = 'after-cycle-strike-ledger';
  const wentOverview175 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview175, true, 'the Polity Overview subtab was not found after the reset strike');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the reset strike');
  await dismissToast();
  const afterStrikeOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (afterStrikeOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the reset strike');
  }
  const afterStrikeLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(afterStrikeLedger, 'the post-reset-strike Overview Zersetzung Ledger is readable');
  assert.equal(afterStrikeLedger.summary, 'Zersetzung Ledger10 records · showing newest 8', 'the summary counts ten records and keeps the slice note: ' + afterStrikeLedger.summary);
  assert.equal(afterStrikeLedger.rows.length, SLICE, 'the post-strike ledger still renders eight rows');
  assert.ok(afterStrikeLedger.rows[0].includes(STRIKE_SUMMARY), 'row 0 is the reset-cycle Simple Sabotage record: ' + afterStrikeLedger.rows[0].slice(0, 160));
  assert.ok(afterStrikeLedger.rows[1].includes(FLIP_SUMMARY), 'row 1 is the cycle-1 Simple Sabotage record: ' + afterStrikeLedger.rows[1].slice(0, 160));
  for (let i = 2; i < SLICE; i++) {
    assert.ok(afterStrikeLedger.rows[i].includes(RECORDS[i - 2].summary), 'after the reset strike row ' + i + ' is boundary record ' + (i - 2) + ': ' + afterStrikeLedger.rows[i].slice(0, 160));
  }
  assert.equal(afterStrikeLedger.text.includes('Ledger boundary probe 6'), false, 'boundary probe 6 leaves the eight-row slice after the reset strike');
  assert.ok(afterStrikeLedger.text.includes('Ledger boundary probe 5'), 'boundary probe 5 is still in the slice');
  assert.deepEqual(afterStrikeLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['2', '1', '8', '7', '6', '5', '4', '3'], 'the post-strike ledger row cycles shift by one');
  say('after reset strike ledger', JSON.stringify({ summary: afterStrikeLedger.summary, rows: afterStrikeLedger.rows.length, visibleCycles: afterStrikeLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  console.log('WAVE175_ZERSETZUNG_RESET_STRIKE_PROOF_OK');

} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
