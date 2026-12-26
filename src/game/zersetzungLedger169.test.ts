// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 169 — the Zersetzung ledger count line must not count records the
 * Overview does not render. Up to eight records the wording is unchanged;
 * from nine onward it says how many are actually visible.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ZERSETZUNG_LEDGER_VISIBLE,
  zersetzungLedgerCountLabel,
} from './propagandaEngine';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the ledger count label leaves the wording alone through eight records', () => {
    assert.equal(ZERSETZUNG_LEDGER_VISIBLE, 8);
    assert.equal(zersetzungLedgerCountLabel(0), '0 records');
    assert.equal(zersetzungLedgerCountLabel(1), '1 record');
    assert.equal(zersetzungLedgerCountLabel(2), '2 records');
    assert.equal(zersetzungLedgerCountLabel(8), '8 records');
    for (let n = 0; n <= ZERSETZUNG_LEDGER_VISIBLE; n += 1) {
      assert.equal(zersetzungLedgerCountLabel(n).includes('showing newest'), false, 'no slice note at ' + n);
    }
  }],
  ['above eight the ledger summary says showing newest 8', () => {
    assert.equal(zersetzungLedgerCountLabel(9), '9 records · showing newest 8');
    assert.equal(zersetzungLedgerCountLabel(10), '10 records · showing newest 8');
    assert.equal(zersetzungLedgerCountLabel(25), '25 records · showing newest 8');
    for (const n of [9, 10, 25]) {
      assert.ok(zersetzungLedgerCountLabel(n).endsWith('showing newest ' + ZERSETZUNG_LEDGER_VISIBLE), 'says newest 8 at ' + n);
    }
  }],
  ['the label never promises records the slice does not render', () => {
    for (let n = 9; n <= 30; n += 1) {
      const label = zersetzungLedgerCountLabel(n);
      assert.equal(label.startsWith(n + ' records'), true, 'the count still starts with all ' + n);
      assert.ok(label.includes('showing newest ' + ZERSETZUNG_LEDGER_VISIBLE), 'the slice is named at ' + n);
    }
  }],
  ['negative, fractional and non-finite counts degrade safely', () => {
    assert.equal(zersetzungLedgerCountLabel(-3), '0 records');
    assert.equal(zersetzungLedgerCountLabel(9.9), '9 records · showing newest 8');
    assert.equal(zersetzungLedgerCountLabel(Number.NaN), '0 records');
    assert.equal(zersetzungLedgerCountLabel(Number.POSITIVE_INFINITY), '0 records');
  }],
  ['the Polity ledger summary calls the shared label and the shared slice', () => {
    const source = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(source.includes('zersetzungLedgerCountLabel(campaign.zersetzungRecords!.length)'));
    assert.ok(source.includes('campaign.zersetzungRecords!.slice(0, ZERSETZUNG_LEDGER_VISIBLE)'));
    assert.ok(source.includes('ZERSETZUNG_LEDGER_VISIBLE,'), 'the visible-slice constant is imported');
    assert.ok(source.includes('zersetzungLedgerCountLabel,'), 'the label helper is imported');
    assert.equal(source.includes("{campaign.zersetzungRecords!.length} record{campaign.zersetzungRecords!.length === 1 ? '' : 's'}"), false, 'the old bare count is gone');
    assert.equal(source.includes('zersetzungRecords!.slice(0, 8)'), false, 'the ledger slice no longer uses a magic 8');
    assert.equal((source.match(/zersetzungLedgerCountLabel\(/g) || []).length, 1, 'one summary call site');
  }],
  ['the ledger still appears only when records exist', () => {
    const source = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(source.includes('(campaign.zersetzungRecords?.length ?? 0) > 0 && ('));
    assert.ok(source.includes('data-testid="zersetzung-ledger"'));
    assert.ok(source.includes('Wave 169') || source.includes('zersetzungLedgerCountLabel'));
  }],
];

test('zersetzungLedger169.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in zersetzungLedger169.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
