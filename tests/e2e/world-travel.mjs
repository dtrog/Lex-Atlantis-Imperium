/**
 * W2-FIRST-FRAME-01 — the world header is one title line plus a closed
 * `Travel ▾` <details> disclosure. Every landmark button and office chip still
 * carries its `world3d-landmark-*` / `world3d-office-chip-*` testid, but it is
 * only laid out once the disclosure is open.
 *
 * Call `openWorldTravel(driver)` before clicking anything inside it.
 */

/** Open the Travel disclosure (idempotent) and wait until its landmarks are visible. */
export async function openWorldTravel(driver) {
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-travel-toggle"]')),
    8000,
    40,
    'The world3d travel disclosure did not mount'
  );
  const opened = await driver.cdp.evaluate(() => {
    const toggle = document.querySelector('[data-testid="world3d-travel-toggle"]');
    if (!toggle) return { ok: false, reason: 'missing' };
    if (!toggle.open) {
      const summary = toggle.querySelector('summary');
      if (summary) summary.click();
      else toggle.open = true;
    }
    const landmark = document.querySelector('[data-testid^="world3d-landmark-"]');
    const box = landmark?.getBoundingClientRect();
    return {
      ok: Boolean(toggle.open && box && box.width > 0 && box.height > 0),
      open: Boolean(toggle.open),
      landmarkVisible: Boolean(box && box.width > 0 && box.height > 0),
    };
  });
  if (!opened.ok) {
    throw new Error(`openWorldTravel: the Travel disclosure did not open (${JSON.stringify(opened)})`);
  }
  return opened;
}

/** Collapse the Travel disclosure again (for a clean first-frame measurement). */
export async function closeWorldTravel(driver) {
  return await driver.cdp.evaluate(() => {
    const toggle = document.querySelector('[data-testid="world3d-travel-toggle"]');
    if (toggle?.open) toggle.querySelector('summary')?.click();
    return !toggle?.open;
  });
}

/** True while the Travel disclosure is open. */
export async function isWorldTravelOpen(driver) {
  return await driver.cdp.evaluate(() =>
    Boolean(document.querySelector('[data-testid="world3d-travel-toggle"]')?.open)
  );
}
