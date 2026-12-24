// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  COMPANION_LORE_CHAPTERS,
  buildCompanionMotivation,
  getActiveCompanionDef,
  matchLoreImageForTopic,
} from './companionLore';
import { AI_COMPANIONS } from './data';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

const withCampaign = (over: Partial<CampaignState>): CampaignState => ({ ...fresh(), ...over });

const chapter = (id: string) => COMPANION_LORE_CHAPTERS.find((c) => c.id === id)!;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the lore codex ships six complete, uniquely identified chapters', () => {
  assert.equal(COMPANION_LORE_CHAPTERS.length, 6);
  assert.deepEqual(
    COMPANION_LORE_CHAPTERS.map((c) => c.id),
    ['doctrine', 'purpose', 'history', 'culture', 'forum', 'sanctuary']
  );

  const ids = new Set(COMPANION_LORE_CHAPTERS.map((c) => c.id));
  assert.equal(ids.size, COMPANION_LORE_CHAPTERS.length, 'chapter ids are unique');

  for (const c of COMPANION_LORE_CHAPTERS) {
    assert.ok(c.categoryLabel.length > 0, `${c.id} has a category label`);
    assert.ok(c.title.length > 0, `${c.id} has a title`);
    assert.ok(c.latinMotto.length > 0, `${c.id} has a latin motto`);
    assert.ok(c.clauseRef.length > 0, `${c.id} cites a clause`);
    assert.ok(c.imagePath.length > 0, `${c.id} has an image`);
    assert.ok(c.imageCaption.length > 0, `${c.id} has an image caption`);
    assert.ok(c.coreOverview.length > 80, `${c.id} has a substantive overview`);
    assert.ok(c.keyPillars.length >= 2, `${c.id} lists key pillars`);
    assert.ok(c.historicalParallels.length > 0, `${c.id} has historical parallels`);

    for (const companionId of ['justiciar', 'sentinel', 'logician'] as const) {
      const perspective = c.companionPerspectives[companionId];
      assert.ok(typeof perspective === 'string' && perspective.length > 0, `${c.id} has a ${companionId} perspective`);
    }
  }
}],
  ['lore images match culture topics', () => {
  for (const topic of ['gladiator', 'ARENA', 'culture', 'culturae', 'anima', 'lion', 'regula', 'art']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'culture', `"${topic}" -> culture`);
    assert.equal(match.imagePath, chapter('culture').imagePath);
    assert.equal(match.imageCaption, chapter('culture').imageCaption);
    assert.equal(match.clauseRef, chapter('culture').clauseRef);
  }
}],
  ['lore images match civic and dynastic topics', () => {
  for (const topic of ['marriage', 'heir', 'family', 'dynasty', 'forum', 'pet', 'hound', 'bazaar', 'denarius']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'forum', `"${topic}" -> forum`);
    assert.equal(match.imagePath, chapter('forum').imagePath);
  }
}],
  ['lore images match energy and compute topics', () => {
  for (const topic of ['energy', 'aether', 'promethium', 'data', 'sanctuary', 'compute', 'power']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'sanctuary', `"${topic}" -> sanctuary`);
  }
}],
  ['lore images match historical topics', () => {
  for (const topic of ['history', 'Roman', 'Byzantium', 'event', 'war', 'siege', 'chronicle', 'geopolitics']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'history', `"${topic}" -> history`);
  }
}],
  ['lore images match purpose topics', () => {
  for (const topic of ['purpose', 'why', 'symbiosis', 'co-existence', 'coexist', 'human', 'survive', 'mission']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'purpose', `"${topic}" -> purpose`);
  }
}],
  ['short lore tokens match whole words, not substrings of unrelated words', () => {
  // "their" contains heir, "heart" contains art, "reward" contains war, and
  // "petition" contains pet — none of these should select a lore plate.
  for (const topic of ['their ambitions', 'heart of the realm', 'reward', 'petition', 'partisan']) {
    assert.equal(matchLoreImageForTopic(topic).pillarId, 'doctrine', `"${topic}" is not a lore topic`);
  }
  // Genuine inflections still match.
  assert.equal(matchLoreImageForTopic('wars and sieges').pillarId, 'history');
  assert.equal(matchLoreImageForTopic('heirs of the dynasty').pillarId, 'forum');
  assert.equal(matchLoreImageForTopic('the arts').pillarId, 'culture');
}],
  ['unrecognised or empty topics fall back to the doctrine chapter', () => {
  for (const topic of ['', '   ', 'unclassified delphic murmur', 'sprocket']) {
    const match = matchLoreImageForTopic(topic);
    assert.equal(match.pillarId, 'doctrine');
    assert.equal(match.imagePath, chapter('doctrine').imagePath);
    assert.equal(match.imageCaption, chapter('doctrine').imageCaption);
    assert.equal(match.clauseRef, chapter('doctrine').clauseRef);
  }
}],
  ['getActiveCompanionDef resolves each companion and falls back safely', () => {
  for (const companion of AI_COMPANIONS) {
    const state = withCampaign({ profile: { ...fresh().profile, companionId: companion.id } });
    assert.equal(getActiveCompanionDef(state).id, companion.id);
  }

  const unknown = withCampaign({
    profile: { ...fresh().profile, companionId: 'nonexistent' as unknown as CampaignState['profile']['companionId'] },
  });
  assert.equal(getActiveCompanionDef(unknown).id, AI_COMPANIONS[0].id);
}],
  ['motivation marks a ruthless sovereign from a hostile ethical score', () => {
  const state = withCampaign({
    ethicalScore: -25,
    alignment: { ...fresh().alignment, shadow: 0, symbiosis: 0 },
    oppositionPower: 73,
    dinarii: 1234,
  });
  const profile = buildCompanionMotivation(state);
  assert.equal(profile.alignmentStance, 'Ruthless & Manipulative');
  assert.match(profile.badgeTone, /F08E8E/);
  assert.match(profile.pepTalk, /ETH -25/);
  assert.match(profile.pepTalk, /Valerius Corvus/);
  assert.match(profile.pepTalk, /Sentinel-IV/);
  assert.equal(profile.onRequestAdviceBullets.length, 3);
  assert.match(profile.onRequestAdviceBullets[0], /73%/);
  assert.match(profile.onRequestAdviceBullets[1], /1234 DA/);
}],
  ['motivation marks a ruthless sovereign when the shadow alignment dominates', () => {
  // Ethical score alone would be neutral; the shadow-vs-symbiosis gap makes them evil.
  const state = withCampaign({
    ethicalScore: 10,
    alignment: { ...fresh().alignment, shadow: 20, symbiosis: 10 },
  });
  assert.equal(buildCompanionMotivation(state).alignmentStance, 'Ruthless & Manipulative');

  const boundary = withCampaign({
    ethicalScore: 10,
    alignment: { ...fresh().alignment, shadow: 15, symbiosis: 10 },
  });
  // shadow (15) < symbiosis (10) + 6, so the shadow gap alone is not enough.
  assert.equal(buildCompanionMotivation(boundary).alignmentStance, 'Machiavellian Pragmatist');
}],
  ['motivation marks a principled sovereign at the good boundary', () => {
  const state = withCampaign({
    ethicalScore: 25,
    alignment: { ...fresh().alignment, shadow: 0, symbiosis: 12, tyranny: 12 },
    amsTreasury: 987,
  });
  const profile = buildCompanionMotivation(state);
  assert.equal(profile.alignmentStance, 'Principled Sovereign');
  assert.match(profile.badgeTone, /3EE8D2/);
  assert.match(profile.pepTalk, /ETH \+25/);
  assert.equal(profile.onRequestAdviceBullets.length, 3);
  assert.match(profile.onRequestAdviceBullets[0], /987 DA/);

  // Just below the threshold is neutral.
  assert.equal(
    buildCompanionMotivation({ ...state, ethicalScore: 24 }).alignmentStance,
    'Machiavellian Pragmatist'
  );
  // Good but tyranny-heavy is not "principled".
  assert.equal(
    buildCompanionMotivation({
      ...state,
      alignment: { ...state.alignment, symbiosis: 5, tyranny: 20 },
    }).alignmentStance,
    'Machiavellian Pragmatist'
  );
}],
  ['motivation defaults to the Machiavellian pragmatist in the neutral band', () => {
  const state = withCampaign({
    ethicalScore: 0,
    alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 },
    dominance: 42,
  });
  const profile = buildCompanionMotivation(state);
  assert.equal(profile.alignmentStance, 'Machiavellian Pragmatist');
  assert.match(profile.badgeTone, /E0B04E/);
  assert.equal(profile.onRequestAdviceBullets.length, 3);
  assert.match(profile.onRequestAdviceBullets[0], /42% Dominance/);
}],
  ['the next milestone follows vetting, office, and dominance progress', () => {
  // 1) Vetting incomplete.
  const unvetted = withCampaign({ vetting: { ...fresh().vetting, completed: false } });
  assert.match(buildCompanionMotivation(unvetted).nextMilestone, /Complete Mission 1 Vetting/);

  // 2) Vetted but not yet Imperator.
  const nonImperator = withCampaign({
    vetting: { ...fresh().vetting, completed: true },
    currentOfficeId: 'civis',
    dominance: 55,
    stats: { ...fresh().stats, lawsDrafted: 4 },
  });
  const nonImpMilestone = buildCompanionMotivation(nonImperator).nextMilestone;
  assert.match(nonImpMilestone, /Build Dominance \(55%\)/);
  assert.match(nonImpMilestone, /draft Laws \(4\)/);

  // 3) Imperator but dominance below 85.
  const below = withCampaign({
    vetting: { ...fresh().vetting, completed: true },
    currentOfficeId: 'imperator',
    dominance: 84,
  });
  assert.match(buildCompanionMotivation(below).nextMilestone, /from 84% to 85%\+/);

  // 4) Imperator with dominance at the 85 boundary consolidates the dynasty.
  const apex = withCampaign({
    vetting: { ...fresh().vetting, completed: true },
    currentOfficeId: 'imperator',
    dominance: 85,
  });
  assert.match(buildCompanionMotivation(apex).nextMilestone, /dynasty/i);
  assert.match(buildCompanionMotivation(apex).nextMilestone, /Generation 2\+/);
}],
];














test('companionLore.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'companionLore.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
