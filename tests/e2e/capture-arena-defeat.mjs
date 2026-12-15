#!/usr/bin/env node
/**
 * Defeat Tableau capture: the mirror frame on the enemy survivors.
 *
 * Launches the watch-only Gladiator Games show, then seeds the live autosave
 * with the house nearly dead (1 HP, no shield) and reloads it through the real
 * Save → Load Autosave dialog. The next enemy blows settle the show as a defeat;
 * the Action follow should pull back to the enemy winners.
 *
 * Output: docs/screenshots/arena-defeat-tableau.png (+ -late.png)
 * Usage:  E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-defeat.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, COMBAT_CANVAS_SELECTOR, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SWIFTSHADER = process.env.SWIFTSHADER === '1';
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';


// In-page DOM clicks (no CDP Input.dispatchMouseEvent): robust when the host is busy.
async function clickSelectorInPage(driver, sel) {
  await driver.waitFor((s) => Boolean(document.querySelector(s)), 10000, 40, `waiting for ${sel}`, [sel]);
  const ok = await driver.cdp.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.click();
    return true;
  }, sel);
  if (!ok) throw new Error(`could not click ${sel}`);
}

async function clickTextInPage(driver, reSrc, rootSel = 'body') {
  const clicked = await driver.waitFor(
    (src, root) => {
      const rx = new RegExp(src, 'i');
      const scope = root === 'body' ? document : document.querySelector(root);
      if (!scope) return false;
      const el = Array.from(scope.querySelectorAll('button,[role="button"],[role="tab"],a')).find((b) =>
        rx.test((b.textContent || '').trim())
      );
      if (!el) return false;
      el.click();
      return true;
    },
    10000,
    40,
    `clicking button /${reSrc}/ in ${rootSel}`,
    [reSrc, rootSel]
  );
  if (!clicked) throw new Error(`could not click button ${reSrc}`);
}

async function save(name, buffer) {
  const file = path.join(OUT_DIR, name);
  await writeFile(file, buffer);
  console.log(`saved ${path.relative(REPO_ROOT, file)} (${buffer.length} bytes)`);
}

const driver = await AppDriver.start({ swiftshader: SWIFTSHADER });
let failed = false;
try {
  await mkdir(OUT_DIR, { recursive: true });
  await driver.resetAndBoot('?autostart=1');
  // Launch Gladiator Games through in-page clicks (the same Polity → Arena →
  // Gladiator Games path, but without CDP mouse dispatch).
  await clickTextInPage(driver, '^(Polity|Vetting.*)$');
  await clickSelectorInPage(driver, '[data-testid="polity-subtab-arena"]');
  await clickSelectorInPage(driver, '[data-testid="arena-gladiator-games-btn"]');
  await driver.waitForCanvasReady(COMBAT_CANVAS_SELECTOR, 240, 200);
  console.log('show launched, canvas ready');

  // Let the app's debounced autosave capture the fresh live show.
  await driver.waitFor(
    (key) => {
      let archive;
      try {
        archive = JSON.parse(localStorage.getItem(key) || '{}');
      } catch {
        return false;
      }
      const runtime = archive?.autosave?.payload?.combat?.arenaShow;
      return Boolean(runtime) && runtime.finished !== true;
    },
    8000,
    80,
    'the autosave did not capture the live arena runtime before seeding',
    [SAVE_STORAGE_KEY]
  );

  const seeded = await driver.cdp.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return { ok: false, reason: 'no autosave archive' };
    const archive = JSON.parse(raw);
    const combat = archive?.autosave?.payload?.combat;
    const runtime = combat?.arenaShow;
    if (!combat || !runtime) return { ok: false, reason: 'no live arena runtime in the autosave' };
    if (runtime.finished) return { ok: false, reason: 'the show is already finished' };
    const house = (combat.units || []).filter(
      (unit) => unit && unit.faction === 'player' && Number(unit.hp) > 0
    );
    const enemies = (combat.units || []).filter(
      (unit) => unit && unit.faction === 'enemy' && Number(unit.hp) > 0
    );
    if (house.length === 0) return { ok: false, reason: 'no living house unit to weaken' };
    if (enemies.length === 0) return { ok: false, reason: 'no living enemy to win' };
    for (const unit of house) {
      unit.hp = 1;
      unit.shield = 0;
    }
    for (const unit of enemies) {
      unit.maxHp = Math.max(Number(unit.maxHp) || 40, 80);
      unit.hp = unit.maxHp;
    }
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, house: house.length, enemies: enemies.length };
  }, SAVE_STORAGE_KEY);
  console.log('seeded', JSON.stringify(seeded));
  console.log('opening save dialog');
  if (!seeded.ok) throw new Error(`could not seed the defeat fixture: ${seeded.reason}`);

  // Real Save → Load Autosave picks the rewritten autosave up (in-page clicks).
  await clickTextInPage(driver, '^Save$');
  const modal = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    6000,
    40,
    'save dialog did not open'
  );
  await clickTextInPage(driver, '^Load Autosave$', modal);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    6000,
    40,
    'save dialog did not close after Load Autosave'
  );

  const phase = await driver.waitFor(
    () => {
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const p = root?.getAttribute('data-combat-phase');
      return p === 'victory' || p === 'defeat' ? p : null;
    },
    120000,
    60,
    'the seeded show never reached a terminal phase'
  );
  console.log('terminal phase:', phase);
  if (phase !== 'defeat') throw new Error(`expected defeat, got ${phase}`);

  await sleep(1300);
  await save('arena-defeat-tableau.png', await driver.cdp.captureScreenshot());
  await sleep(1800);
  await save('arena-defeat-tableau-late.png', await driver.cdp.captureScreenshot());

  const state = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    return {
      phase: root?.getAttribute('data-combat-phase') ?? null,
      actionActive: document.querySelector('[data-testid="camera-preset-action"]')?.getAttribute('data-active') ?? null,
    };
  });
  console.log(JSON.stringify(state, null, 2));
} catch (err) {
  failed = true;
  console.error('defeat capture failed:', err);
} finally {
  try {
    await driver.close();
  } catch (err) {
    console.error('driver close failed:', err);
  }
}
process.exit(failed ? 1 : 0);
