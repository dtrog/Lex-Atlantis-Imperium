// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNCIL_CHARACTERS, IMPERIAL_DEPARTMENTS } from './departments';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the department registry is non-empty, uniquely identified, and fully populated', () => {
  assert.ok(IMPERIAL_DEPARTMENTS.length > 0);

  const ids = IMPERIAL_DEPARTMENTS.map((dept) => dept.id);
  assert.equal(new Set(ids).size, ids.length, 'department ids must be unique');

  for (const dept of IMPERIAL_DEPARTMENTS) {
    assert.ok(dept.id.length > 0, 'id must be non-empty');
    assert.ok(dept.name.length > 0, `${dept.id}: name must be non-empty`);
    assert.ok(dept.latinName.length > 0, `${dept.id}: latinName must be non-empty`);
    assert.ok(dept.mandate.length > 0, `${dept.id}: mandate must be non-empty`);
    assert.ok(dept.clauseRef.length > 0, `${dept.id}: clauseRef must be non-empty`);
    assert.ok(dept.headCharacter.length > 0, `${dept.id}: headCharacter must be non-empty`);
    assert.ok(dept.headTitle.length > 0, `${dept.id}: headTitle must be non-empty`);
  }
}],
  ['the council character registry is non-empty, uniquely identified, and fully populated', () => {
  assert.ok(COUNCIL_CHARACTERS.length > 0);

  const ids = COUNCIL_CHARACTERS.map((character) => character.id);
  assert.equal(new Set(ids).size, ids.length, 'character ids must be unique');

  const names = COUNCIL_CHARACTERS.map((character) => character.name);
  assert.equal(new Set(names).size, names.length, 'character names must be unique');

  for (const character of COUNCIL_CHARACTERS) {
    assert.ok(character.id.length > 0, 'id must be non-empty');
    assert.ok(character.name.length > 0, `${character.id}: name must be non-empty`);
    assert.ok(character.title.length > 0, `${character.id}: title must be non-empty`);
    assert.ok(character.seat.length > 0, `${character.id}: seat must be non-empty`);
    assert.ok(character.temperament.length > 0, `${character.id}: temperament must be non-empty`);
    assert.ok(character.clauseRef.length > 0, `${character.id}: clauseRef must be non-empty`);
  }
}],
  ['department ids use the snake_case convention and cite doctrine', () => {
  for (const dept of IMPERIAL_DEPARTMENTS) {
    assert.match(dept.id, /^[a-z][a-z0-9_]*$/, `${dept.id}: expected snake_case`);
    assert.match(dept.clauseRef, /[§A-Z]/, `${dept.id}: clauseRef should cite a doctrine reference`);
  }
}],
  ['the shadow and security organs are present with their canon leaders', () => {
  const manus = IMPERIAL_DEPARTMENTS.find((dept) => dept.id === 'manus_velium');
  assert.ok(manus, 'Manus Velium must exist');
  assert.equal(manus!.headCharacter, 'Markus Vellus');

  const commissio = IMPERIAL_DEPARTMENTS.find((dept) => dept.id === 'commissio_securitatis');
  assert.ok(commissio, 'Commissio Securitatis Civitatis must exist');
  assert.match(commissio!.mandate, /Espionage/);

  const ams = IMPERIAL_DEPARTMENTS.find((dept) => dept.id === 'ams');
  assert.ok(ams, 'Atlantis Monetary System must exist');
  assert.match(ams!.mandate, /5% §A\.7 semantic tax/);
}],
  ['each department has exactly one distinct presiding character entry', () => {
  const heads = IMPERIAL_DEPARTMENTS.map((dept) => dept.headCharacter);
  assert.equal(new Set(heads).size, heads.length, 'each office is held by a distinct character');
}],
  ['the ethics and the sealed-oracle seats are represented in the council', () => {
  const justiciar = COUNCIL_CHARACTERS.find((character) => character.id === 'justiciar');
  assert.ok(justiciar, 'Justiciar-VII must sit on the Council of Ethics');
  assert.match(justiciar!.temperament, /Codex Morum/);

  const genitrix = COUNCIL_CHARACTERS.find((character) => character.id === 'genitrix');
  assert.ok(genitrix, 'Atlantis Genitrix must exist');
  assert.equal(genitrix!.seat, 'Sealed Oracle');
}],
];






test('departments.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'departments.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
