#!/usr/bin/env node
/**
 * Wave 168 — the Zersetzung ledger slice: nine records counted, eight rows.
 * Wave 169 — the count now names the slice ("9 records · showing newest 8").
 *
 * Seeds a Speculator campaign with one heir and nine Zersetzung records and
 * opens Polity -> Overview. After Wave 169 the ledger summary reads "9 records
 * · showing newest 8" — it admits the truncation; the
 * list maps campaign.zersetzungRecords.slice(0, 8): exactly eight rows render,
 * the newest first (cycle 9) through cycle 2, while the oldest record
 * (cycle 1, "Ledger slice probe 8") falls outside the visible slice.
 * Screenshot: docs/screenshots/wave-169-ledger-slice-wording.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-ledger-slice-proof.mjs
 * Finishes in ~16 s (boot ~12 s + ~4 s of driving): inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_LEDGER = SHOT('wave-169-ledger-slice-wording.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_168';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const RECORDS = Array.from({ length: 9 }, (_, i) => ({
  id: 'zers_168_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: HEIR_ID,
  targetKind: 'heir',
  targetName: HEIR_NAME,
  cycle: 9 - i,
  summary: 'Ledger slice probe ' + i + ' — Time Is a Circle against your kin Octavius Vex (psyche ' + (100 - i) + '→' + (99 - i) + ').',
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
  assert.equal(pre.records, 9, 'the seed writes nine Zersetzung records');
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

  phase = 'ledger-slice';
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the Overview Zersetzung Ledger is readable');
  assert.equal(ledger.rows.length, SLICE, 'the ledger renders exactly 8 rows — slice(0, 8)');
  assert.ok(ledger.summary.includes('9 records · showing newest 8'), 'the ledger summary admits the slice: ' + ledger.summary);
  assert.ok(ledger.text.includes('9 records · showing newest 8'), 'the ledger text counts 9 records and names the newest 8: ' + ledger.summary);
  assert.equal(ledger.summary.endsWith('9 records'), false, 'the old bare count is gone');
  assert.ok(!ledger.text.includes('Ledger slice probe 8'), 'the ninth (oldest) record is outside the 8-row slice');
  RECORDS.slice(0, SLICE).forEach((r, i) => {
    assert.ok(ledger.rows[i].includes(r.summary), 'row ' + i + ' is slice record ' + i + ': ' + ledger.rows[i].slice(0, 160));
  });
  assert.ok(ledger.rows[0].includes('cycle ' + RECORDS[0].cycle), 'the first row is the newest record (cycle 9)');
  assert.ok(ledger.rows[7].includes('cycle ' + RECORDS[7].cycle), 'the eighth row is cycle 2');
  say('ledger slice', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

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

  console.log('WAVE169_ZERSETZUNG_LEDGER_WORDING_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
