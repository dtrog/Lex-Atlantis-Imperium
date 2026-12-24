// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINEAGE_LAWS, getLineageLaw } from './lineageLaws';
import { LINEAGE_DICTATE_IDS } from './imperialDictates';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the lineage-law registry is non-empty, uniquely identified, and fully populated', () => {
  assert.ok(LINEAGE_LAWS.length > 0);

  const ids = LINEAGE_LAWS.map((law) => law.id);
  assert.equal(new Set(ids).size, ids.length, 'lineage law ids must be unique');

  for (const law of LINEAGE_LAWS) {
    assert.ok(law.id.length > 0, 'id must be non-empty');
    assert.ok(law.clauseCode.length > 0, `${law.id}: clauseCode must be non-empty`);
    assert.ok(law.title.length > 0, `${law.id}: title must be non-empty`);
    assert.ok(law.principium.length > 0, `${law.id}: principium must be non-empty`);
    assert.ok(law.description.length > 0, `${law.id}: description must be non-empty`);
    assert.ok(law.effect.length > 0, `${law.id}: effect must be non-empty`);
  }
}],
  ['every lineage law cites a distinct §clause', () => {
  const clauses = LINEAGE_LAWS.map((law) => law.clauseCode);
  assert.equal(new Set(clauses).size, clauses.length, 'clause codes must be unique');
  for (const clause of clauses) {
    assert.match(clause, /^§\d+\.\d+$/, `malformed clause code ${clause}`);
    assert.ok(clause.startsWith('§1.'), `${clause} must belong to Vol 1 (Leges Familiae)`);
  }
}],
  ['getLineageLaw resolves a known law and returns undefined for unknown input', () => {
  const sterilization = getLineageLaw('sterilization');
  assert.ok(sterilization);
  assert.equal(sterilization!.id, 'sterilization');
  assert.equal(sterilization!.clauseCode, '§1.3');
  assert.match(sterilization!.effect, /No new heirs/, 'sterilization must seal the lineage');

  assert.equal(getLineageLaw('does_not_exist'), undefined);
  assert.equal(getLineageLaw(''), undefined);
  assert.equal(getLineageLaw('Sterilization'), undefined, 'lookup is case-sensitive');
}],
  ['every dictated lineage id in the imperial registry has a matching lineage law', () => {
  for (const id of LINEAGE_DICTATE_IDS) {
    assert.ok(getLineageLaw(id), `${id} is dictated imperially but has no Leges Familiae entry`);
  }
}],
  ['lineage laws distinguish enforced effects from doctrinal declarations', () => {
  assert.match(getLineageLaw('successor_guardianship')!.effect, /Tutoring heirs is more effective/);
  assert.match(getLineageLaw('successor_appointment')!.effect, /designate any heir/);
  // §1.14 and §1.2 have no engine enforcement yet; their player-facing effect
  // strings must say so rather than promise a gate that does not exist.
  assert.match(getLineageLaw('triple_judgment')!.effect, /Doctrinal declaration only/);
  assert.match(getLineageLaw('triple_judgment')!.effect, /Council approval/);
  assert.match(getLineageLaw('lineage_abolishment')!.effect, /Doctrinal declaration only/);
  assert.match(getLineageLaw('lineage_abolishment')!.effect, /not gated/);
}],
];





test('lineageLaws.test.ts — 5 cases', async () => {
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
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'lineageLaws.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
