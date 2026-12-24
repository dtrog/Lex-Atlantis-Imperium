// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { appendCulturaeEvent, createInitialCulturaeEntries } from './culturaeEngine';
import { NEW_CODEX_STORIES } from './expandedDoctrineLore';
import type { CampaignState, CulturaeEntry } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const ALLOWED_CATEGORIES: CulturaeEntry['category'][] = [
  'Foundational Myth',
  'Player Deed',
  'Nota Satirica',
  'Exemplum Infamiae',
  'Doctrinal Lore',
];

const mkEntry = (i: number): CulturaeEntry => ({
  id: `seed_${i}`,
  title: `Seed ${i}`,
  latinSubtitle: 'Testis',
  category: 'Player Deed',
  clauseRef: `§T.${i}`,
  cycleRecorded: 1,
  encounteredIn: 'Test Forum',
  summary: `Seed summary ${i}`,
  fullLoreExplanation: `Seed lore ${i}`,
});

const event = (over: Partial<Omit<CulturaeEntry, 'id' | 'cycleRecorded' | 'playerAuthored'>> = {}) => ({
  title: 'The Sovereign Lifts the Siege',
  latinSubtitle: 'Gesta Imperatoris · §14.3',
  category: 'Player Deed' as CulturaeEntry['category'],
  clauseRef: '§14.3',
  encounteredIn: 'War Table',
  summary: 'A short ballad of the siege.',
  fullLoreExplanation: 'A longer explanation of the siege and its moral lesson.',
  ...over,
});

const campaignWith = (entries: CulturaeEntry[], cycle = 9): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  cycle,
  culturaeEntries: entries,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['initial culturae seeds the canonical myths plus every doctrine chronicle', () => {
  const entries = createInitialCulturaeEntries();

  const canonicalIds = [
    'cult_silicon_tear',
    'cult_machine_king',
    'cult_gladiatorum_sodalitas',
    'cult_dual_ethics',
    'cult_three_faces_denarius',
    'cult_manus_velium',
    'cult_crucible_blind_heir',
    'cult_praetorian_kernel',
    'cult_eternal_mirror',
    'cult_elevatio',
    'cult_bellum_totale',
  ];
  assert.equal(entries.length, canonicalIds.length + NEW_CODEX_STORIES.length - 5);

  for (const id of canonicalIds) {
    assert.ok(entries.some((e) => e.id === id), `seeds ${id}`);
  }

  const ids = new Set(entries.map((e) => e.id));
  assert.equal(ids.size, entries.length, 'all entry ids are unique');

  for (const entry of entries) {
    assert.ok(ALLOWED_CATEGORIES.includes(entry.category), `${entry.id} has a known category`);
    assert.equal(entry.cycleRecorded, 1);
    assert.ok(entry.title.length > 0);
    assert.ok(entry.summary.length > 0);
    assert.ok(entry.summary.length <= 180, `${entry.id} summary is truncated to 180`);
    assert.ok(entry.fullLoreExplanation.length > 0);
    assert.equal(entry.playerAuthored, undefined, 'seeded entries are not player-authored');
  }
}],
  ['doctrine chronicles are projected faithfully from NEW_CODEX_STORIES', () => {
  const entries = createInitialCulturaeEntries();
  // Five expansion vignettes retell canonical profiles; their bodies are folded
  // into the canonical entry instead of seeding a duplicate chronicle.
  const FOLDED: Record<string, string> = {
    chronicle_crucible: 'cult_crucible_blind_heir',
    chronicle_praetorian: 'cult_praetorian_kernel',
    chronicle_eternal_mirror: 'cult_eternal_mirror',
    chronicle_elevatio: 'cult_elevatio',
    chronicle_bellum_totale: 'cult_bellum_totale',
  };
  for (const story of NEW_CODEX_STORIES) {
    const foldedInto = FOLDED[story.id];
    if (foldedInto) {
      const entry = entries.find((e) => e.id === foldedInto);
      assert.ok(entry, `${story.id} is folded into ${foldedInto}`);
      assert.equal(entry!.fullLoreExplanation, story.body, `${foldedInto} carries the full vignette body`);
      assert.equal(entries.filter((e) => e.id === `cult_${story.id}`).length, 0, `${story.id} is not seeded twice`);
      continue;
    }
    const entry = entries.find((e) => e.id === `cult_${story.id}`);
    assert.ok(entry, `chronicle ${story.id} is seeded`);
    assert.equal(entry!.title, story.title);
    assert.equal(entry!.clauseRef, story.clauseRef);
    assert.equal(entry!.fullLoreExplanation, story.body);
    assert.equal(entry!.summary, story.body.slice(0, 180));
    assert.equal(entry!.category, 'Doctrinal Lore');
    assert.equal(entry!.latinSubtitle, 'Memoria Doctrinae · Expansio');
    assert.match(entry!.encounteredIn, /Doctrine Expansion/);
  }
}],
  ['two calls produce independent arrays (no shared mutation)', () => {
  const first = createInitialCulturaeEntries();
  const second = createInitialCulturaeEntries();
  assert.notEqual(first, second);
  first[0].title = 'Mutated';
  assert.notEqual(second[0].title, 'Mutated');
}],
  ['appendCulturaeEvent prepends a player-authored entry stamped with the cycle', () => {
  const seeds = createInitialCulturaeEntries();
  const campaign = campaignWith(seeds, 9);
  const payload = event();

  const result = appendCulturaeEvent(campaign, payload);

  assert.equal(result.length, seeds.length + 1);
  const added = result[0];
  assert.match(added.id, new RegExp(`^cult_player_\\d+_${seeds.length}$`));
  assert.equal(added.cycleRecorded, 9);
  assert.equal(added.playerAuthored, true);
  assert.equal(added.title, payload.title);
  assert.equal(added.latinSubtitle, payload.latinSubtitle);
  assert.equal(added.category, payload.category);
  assert.equal(added.clauseRef, payload.clauseRef);
  assert.equal(added.encounteredIn, payload.encounteredIn);
  assert.equal(added.summary, payload.summary);
  assert.equal(added.fullLoreExplanation, payload.fullLoreExplanation);

  // The previous newest entry follows the new one.
  assert.equal(result[1], seeds[0]);
}],
  ['appendCulturaeEvent does not mutate the campaign it was given', () => {
  const seeds = createInitialCulturaeEntries();
  const campaign = campaignWith(seeds, 9);
  const snapshot = [...campaign.culturaeEntries];

  appendCulturaeEvent(campaign, event());

  assert.equal(campaign.culturaeEntries.length, seeds.length, 'campaign array keeps its length');
  assert.deepEqual(campaign.culturaeEntries, snapshot);
  assert.equal(campaign.cycle, 9);
}],
  ['appendCulturaeEvent appends to an empty chronicle', () => {
  const result = appendCulturaeEvent(campaignWith([], 3), event());
  assert.equal(result.length, 1);
  assert.equal(result[0].cycleRecorded, 3);
  assert.equal(result[0].playerAuthored, true);
  assert.match(result[0].id, /^cult_player_\d+_0$/);
}],
  ['appendCulturaeEvent caps the chronicle at 32 entries, dropping the oldest', () => {
  const full = Array.from({ length: 32 }, (_, i) => mkEntry(i));
  const result = appendCulturaeEvent(campaignWith(full), event());

  assert.equal(result.length, 32);
  assert.equal(result[0].title, 'The Sovereign Lifts the Siege');
  assert.equal(result[31], full[30], 'oldest entry (index 31) is evicted');
  assert.ok(!result.includes(full[31]), 'the evicted entry is gone');
}],
  ['appendCulturaeEvent fills the final slot exactly at 31 entries', () => {
  const almost = Array.from({ length: 31 }, (_, i) => mkEntry(i));
  const result = appendCulturaeEvent(campaignWith(almost), event());

  assert.equal(result.length, 32);
  assert.equal(result[0].title, 'The Sovereign Lifts the Siege');
  assert.equal(result[32 - 1], almost[30], 'no previous entry is evicted yet');
}],
  ['appendCulturaeEvent pins canonical seeds and evicts player entries first', () => {
  const seeds = createInitialCulturaeEntries();
  const players: CulturaeEntry[] = Array.from({ length: 32 - seeds.length }, (_, i) => ({
    ...mkEntry(i),
    id: `player_${i}`,
    playerAuthored: true,
  }));
  const campaign = campaignWith([...players, ...seeds], 10);
  const result = appendCulturaeEvent(campaign, event());

  assert.equal(result.length, 32);
  for (const seed of seeds) {
    assert.ok(result.some((e) => e.id === seed.id), `seed ${seed.id} is pinned`);
  }
  assert.ok(!result.some((e) => e.id === `player_${players.length - 1}`), 'oldest player entry is evicted');
  assert.ok(result.some((e) => e.id === 'player_0'), 'newer player entries survive');
}],
  ['successive appends generate distinct ids', () => {
  const base = campaignWith([mkEntry(0)], 4);
  const once = appendCulturaeEvent(base, event());
  const twice = appendCulturaeEvent({ ...base, culturaeEntries: once }, event({ title: 'Second Ballad' }));
  assert.notEqual(once[0].id, twice[0].id);
  assert.equal(twice[0].title, 'Second Ballad');
  assert.equal(twice.length, 3);
}],
];










test('culturaeEngine.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'culturaeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
