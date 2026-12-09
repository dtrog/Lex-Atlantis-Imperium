import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINEAGE_LAWS, getLineageLaw } from './lineageLaws';
import { LINEAGE_DICTATE_IDS } from './imperialDictates';

test('the lineage-law registry is non-empty, uniquely identified, and fully populated', () => {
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
});

test('every lineage law cites a distinct §clause', () => {
  const clauses = LINEAGE_LAWS.map((law) => law.clauseCode);
  assert.equal(new Set(clauses).size, clauses.length, 'clause codes must be unique');
  for (const clause of clauses) {
    assert.match(clause, /^§\d+\.\d+$/, `malformed clause code ${clause}`);
    assert.ok(clause.startsWith('§1.'), `${clause} must belong to Vol 1 (Leges Familiae)`);
  }
});

test('getLineageLaw resolves a known law and returns undefined for unknown input', () => {
  const sterilization = getLineageLaw('sterilization');
  assert.ok(sterilization);
  assert.equal(sterilization!.id, 'sterilization');
  assert.equal(sterilization!.clauseCode, '§1.3');
  assert.match(sterilization!.effect, /No new heirs/, 'sterilization must seal the lineage');

  assert.equal(getLineageLaw('does_not_exist'), undefined);
  assert.equal(getLineageLaw(''), undefined);
  assert.equal(getLineageLaw('Sterilization'), undefined, 'lookup is case-sensitive');
});

test('every dictated lineage id in the imperial registry has a matching lineage law', () => {
  for (const id of LINEAGE_DICTATE_IDS) {
    assert.ok(getLineageLaw(id), `${id} is dictated imperially but has no Leges Familiae entry`);
  }
});

test('successor laws describe their concrete gameplay effects', () => {
  assert.match(getLineageLaw('successor_guardianship')!.effect, /Tutoring heirs is more effective/);
  assert.match(getLineageLaw('successor_appointment')!.effect, /designate any heir/);
  assert.match(getLineageLaw('triple_judgment')!.effect, /Council approval/);
});
