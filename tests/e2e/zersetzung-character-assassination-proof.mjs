#!/usr/bin/env node
/**
 * Wave 160 — a heavy Zersetzung office technique: Character Assassination.
 *
 * Drives the real app: a fresh Speculator seed with one heir (Octavius Vex,
 * psyche 100, affinity 40, mood Harmonious) and an empty Zersetzung ledger.
 * Polity -> Domus & Lineage -> House & Heirs: the heir count reads
 * '0/2 — 2 left this cycle.' beside the Speculator edge. One Character
 * Assassination click (90 DA) reads 1/2, psyche 100 → 80 (base 18 + 2 from
 * the Commission), and writes the record 'Character Assassination against
 * your kin Octavius Vex (psyche 100→80). The Speculator's Commission adds
 * +2 psyche.'. A second click reads 2/2, psyche 80 → 60 → the disorder
 * 'Paranoia' (the band is inclusive at 60) and the summary names it:
 * '... (psyche 80→60, Paranoia). The Speculator's Commission adds +2
 * psyche.'. Dinarii 1000 → 910 → 820, affinity 40 → 20 → 0, shadow
 * 10 → 13 → 16.
 * Screenshots: docs/screenshots/wave-160-heir-character-assassination-zero.png,
 * docs/screenshots/wave-160-heir-character-assassination-one.png,
 * docs/screenshots/wave-160-heir-character-assassination-two.png.
 * The Wave 159 Overview check is kept: the Zersetzung ledger shows 2 records
 * and the Paranoia summary. Screenshot:
 * docs/screenshots/wave-160-zersetzung-ledger-paranoia.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-character-assassination-proof.mjs
 * Finishes in ~21 s (boot ~15 s + ~6 s of driving): inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_ZERO = SHOT('wave-160-heir-character-assassination-zero.png');
const SHOT_ONE = SHOT('wave-160-heir-character-assassination-one.png');
const SHOT_TWO = SHOT('wave-160-heir-character-assassination-two.png');
const SHOT_LEDGER = SHOT('wave-160-zersetzung-ledger-paranoia.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_160';
const HEIR_NAME = 'Octavius Vex';
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const SUMMARY_ONE = "Character Assassination against your kin Octavius Vex (psyche 100→80). The Speculator's Commission adds +2 psyche.";
const SUMMARY_TWO = "Character Assassination against your kin Octavius Vex (psyche 80→60, Paranoia). The Speculator's Commission adds +2 psyche.";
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
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    c.zersetzungRecords = [];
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
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME });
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
  assert.equal(pre.records, 0, 'the seed leaves a fresh Zersetzung ledger');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 100);
  assert.equal(pre.affinity, 40);
  assert.equal(pre.mood, 'Harmonious');
  say('seeded', JSON.stringify(pre));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  say('lineage');

  phase = 'heir-open';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render', [HEIR_ID]);
  await dismissToast();

  const zero = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(zero.count, COUNT_ZERO, 'the heir count line starts 0/2 — two left');
  assert.equal(zero.edge, EDGE_LINE, 'the Speculator edge line stands beside the heir count');
  say('heir count zero', JSON.stringify(zero));
  await captureCount(HEIR_ID, SHOT_ZERO);

  phase = 'heir-character-assassination-one';
  const clickOne = await clickTechnique(HEIR_ID, 'Character Assassination');
  assert.equal(clickOne, 'clicked', 'the heir Character Assassination button could not be clicked: ' + clickOne);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 1/2 after Character Assassination', [{ id: HEIR_ID, want: COUNT_ONE }]);
  say('heir count flipped to 1/2');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && (c.zersetzungRecords || []).some((x) => x.cycle === c.cycle && x.targetId === id && x.targetKind === 'heir' && x.techniqueId === 'character_assassination');
  }, 4000, 50, 'the Character Assassination record did not reach the autosave', [{ key: KEY, id: HEIR_ID }]);

  const afterOne = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const recs = (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir');
    const rec = recs[0];
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
      records: recs.length,
      record: rec ? { techniqueId: rec.techniqueId, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, cycle: rec.cycle, summary: rec.summary } : null,
      psyche: h ? h.psyche : null,
      disorder: h ? (h.disorder || null) : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      dinarii: c.dinarii,
      shadow: c.alignment ? c.alignment.shadow : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(afterOne.count, COUNT_ONE, 'the heir count line reads 1/2 after one landed Character Assassination');
  assert.equal(afterOne.edge, true, 'the Speculator edge line remains after the first Character Assassination');
  assert.equal(afterOne.records, 1, 'one Character Assassination record landed this cycle');
  assert.equal(afterOne.record.techniqueId, 'character_assassination');
  assert.equal(afterOne.record.techniqueName, 'Character Assassination');
  assert.equal(afterOne.record.targetKind, 'heir');
  assert.equal(afterOne.record.targetName, HEIR_NAME);
  assert.equal(afterOne.record.cycle, pre.cycle);
  assert.equal(afterOne.record.summary, SUMMARY_ONE, 'the first Character Assassination summary carries psyche 100→80 and the Speculator sentence');
  assert.equal(afterOne.psyche, 80, 'Character Assassination 18 + Speculator 2: psyche 100 → 80');
  assert.equal(afterOne.disorder, null, 'psyche 80 is above the Paranoia band (disorder begins at 60)');
  assert.equal(afterOne.affinity, 20, 'the first strike drops affinity 40 → 20');
  assert.equal(afterOne.mood, 'Rebellious');
  assert.equal(afterOne.dinarii, pre.dinarii - 90, 'Character Assassination costs 90 DA (1000 → 910)');
  assert.equal(afterOne.shadow, pre.shadow + 3, 'a Zersetzung strike adds 3 Shadow');
  say('after one', JSON.stringify(afterOne));
  say('deed after one', await dismissDeed());
  await captureCount(HEIR_ID, SHOT_ONE);

  phase = 'heir-character-assassination-two';
  const clickTwo = await clickTechnique(HEIR_ID, 'Character Assassination');
  assert.equal(clickTwo, 'clicked', 'the heir Character Assassination button could not be clicked a second time: ' + clickTwo);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 2/2 after the second Character Assassination', [{ id: HEIR_ID, want: COUNT_TWO }]);
  say('heir count flipped to 2/2');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && (c.zersetzungRecords || []).filter((x) => x.cycle === c.cycle && x.targetId === id && x.targetKind === 'heir' && x.techniqueId === 'character_assassination').length === 2;
  }, 4000, 50, 'the second Character Assassination record did not reach the autosave', [{ key: KEY, id: HEIR_ID }]);

  const afterTwo = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const recs = (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir');
    const rec = recs[0];
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
      records: recs.length,
      record: rec ? { techniqueId: rec.techniqueId, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, cycle: rec.cycle, summary: rec.summary } : null,
      psyche: h ? h.psyche : null,
      disorder: h ? (h.disorder || null) : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      dinarii: c.dinarii,
      shadow: c.alignment ? c.alignment.shadow : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(afterTwo.count, COUNT_TWO, 'the heir count line reads 2/2 after two landed Character Assassinations');
  assert.equal(afterTwo.edge, true, 'the Speculator edge line remains at 2/2');
  assert.equal(afterTwo.records, 2, 'two Character Assassination records landed this cycle');
  assert.equal(afterTwo.record.techniqueName, 'Character Assassination');
  assert.equal(afterTwo.record.techniqueId, 'character_assassination');
  assert.equal(afterTwo.record.cycle, pre.cycle);
  assert.equal(afterTwo.record.summary, SUMMARY_TWO, 'the second Character Assassination summary carries psyche 80→60, the Paranoia disorder and the Speculator sentence');
  assert.equal(afterTwo.psyche, 60, 'the second Character Assassination: psyche 80 → 60');
  assert.equal(afterTwo.disorder, 'Paranoia', 'psyche 60 lands on the inclusive Paranoia band boundary (<=60)');
  assert.equal(afterTwo.affinity, 0, 'the second strike drops affinity 20 → 0');
  assert.equal(afterTwo.mood, 'Rebellious');
  assert.equal(afterTwo.dinarii, pre.dinarii - 180, 'two Character Assassination strikes cost 180 DA (1000 → 820)');
  assert.equal(afterTwo.shadow, pre.shadow + 6, 'two Zersetzung strikes add 6 Shadow');
  say('after two', JSON.stringify(afterTwo));
  say('deed after two', await dismissDeed());
  await captureCount(HEIR_ID, SHOT_TWO);

  phase = 'overview-ledger';
  const wentOverview = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="polity-subtab-overview"]');
    if (!b) return false;
    b.click();
    return true;
  });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found after the second strike');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear');
  const ledgerOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (ledgerOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open');
  }
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the Overview Zersetzung Ledger is readable');
  assert.equal(ledger.rows.length, 2, 'the ledger shows both Character Assassination records');
  assert.ok(ledger.text.includes('2 record'), 'the ledger summary counts 2 records: ' + ledger.summary);
  assert.ok(ledger.text.includes(SUMMARY_TWO), 'the Overview ledger shows the second summary with the Paranoia text');
  assert.ok(ledger.text.includes(SUMMARY_ONE), 'the Overview ledger shows the first Character Assassination summary');
  assert.ok(ledger.rows.every((t) => t.includes('Character Assassination') && t.includes('Octavius Vex (heir)') && t.includes('cycle ' + pre.cycle)), 'both ledger rows name the technique, the heir and the cycle: ' + JSON.stringify(ledger.rows));
  say('ledger', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, disorder: ledger.text.includes('Paranoia') }));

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

  console.log('WAVE160_ZERSETZUNG_CHARACTER_ASSASSINATION_LEDGER_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
