// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseCompanion, createInitialCampaign } from './strategyEngine';
import { normalizeCampaignState } from './saveSystem';
import {
  MARKUS_TIER_LABELS,
  MARKUS_TIER_THRESHOLDS,
  defaultMarkusAttention,
  forceMarkusTakeover,
  latestMarkusTutorLine,
  markusCompetence,
  markusTierForScore,
  markusTutorLineFor,
  stepMarkusTutor,
} from './markusTutorEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Rufus Vex',
  gender: 'male' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'iron_blooded' as const],
};

const base = (): CampaignState => createInitialCampaign(PROFILE);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a fresh campaign starts with Markus Unnoticed and no escalation', () => {
  const campaign = base();
  assert.equal(defaultMarkusAttention().tier, 0);
  assert.equal(campaign.markusAttention?.tier ?? 0, 0);
  // Baseline competence sits below the first threshold => step is a no-op.
  assert.equal(stepMarkusTutor(campaign), campaign);
}],
  ['Markus is alignment-neutral — equal competence, opposite ethics, same tier', () => {
  const good = { ...base(), ethicalScore: 90, dominance: 55 };
  const evil = { ...base(), ethicalScore: -90, dominance: 55 };
  assert.equal(markusCompetence(good).score, markusCompetence(evil).score);
  assert.equal(
    markusTierForScore(markusCompetence(good).score),
    markusTierForScore(markusCompetence(evil).score)
  );
  assert.equal(
    stepMarkusTutor(good).markusAttention?.tier,
    stepMarkusTutor(evil).markusAttention?.tier
  );
}],
  ['competence rises with dominance, office, deeds, laws and arena wins', () => {
  const baseline = markusCompetence(base()).score;
  const risen = markusCompetence({
    ...base(),
    dominance: 80,
    currentOfficeId: 'imperator',
    deeds: [
      {
        id: 'd1',
        kind: 'execution',
        label: 'Executed an enemy',
        epithet: 'Executioner',
        ethical: -18,
        cycle: 3,
        note: 'x',
      },
    ],
    imperialDictates: ['lex_ultima'],
    enactedLawIds: ['total_defense'],
    gladiatorWins: 6,
  }).score;
  assert.ok(risen > baseline, `${risen} should exceed ${baseline}`);
}],
  ['tier thresholds map correctly and clamp non-finite input', () => {
  assert.equal(markusTierForScore(-50), 0);
  assert.equal(markusTierForScore(MARKUS_TIER_THRESHOLDS[1]), 1);
  assert.equal(markusTierForScore(MARKUS_TIER_THRESHOLDS[2]), 2);
  assert.equal(markusTierForScore(MARKUS_TIER_THRESHOLDS[3]), 3);
  assert.equal(markusTierForScore(MARKUS_TIER_THRESHOLDS[4]), 4);
  // Non-finite scores degrade safely rather than over-rewarding a corrupt save.
  assert.equal(markusTierForScore(Number.POSITIVE_INFINITY), 0);
  assert.equal(markusTierForScore(Number.NaN), 0);
  assert.equal(MARKUS_TIER_LABELS[0], 'Unnoticed');
  assert.equal(MARKUS_TIER_LABELS[4], 'Instrument');
  assert.equal(markusTutorLineFor(0, base()), null);
}],
  ['Markus escalates on competence and never demotes', () => {
  const modest = stepMarkusTutor({ ...base(), dominance: 30 });
  assert.equal(modest.markusAttention?.tier, 1);
  assert.equal(modest.markusTutorFeed?.length, 1);
  assert.equal(modest.markusAttention?.noticeCount, 1);
  assert.equal(modest.markusAttention?.lastTutorCycle, modest.cycle);

  // Same competence: no second escalation, same reference.
  assert.equal(stepMarkusTutor(modest), modest);

  // A leap: escalates to the top tier and appends exactly one new line.
  const ascended = stepMarkusTutor({ ...modest, dominance: 100, currentOfficeId: 'imperator' });
  assert.equal(ascended.markusAttention?.tier, 4);
  assert.equal(ascended.markusTutorFeed?.length, 2);
  assert.equal(ascended.markusAttention?.noticeCount, 2);

  // Falling back down does not demote and adds no line.
  const fallen = stepMarkusTutor({ ...ascended, dominance: 0, currentOfficeId: 'aspirans' });
  assert.equal(fallen.markusAttention?.tier, 4);
  assert.equal(fallen.markusTutorFeed?.length, 2);
}],
  ['the tutor feed is capped and the latest line is retrievable', () => {
  const seeded: CampaignState = {
    ...base(),
    dominance: 30,
    markusTutorFeed: Array.from({ length: 12 }, (_, i) => ({
      id: `old_${i}`,
      cycle: i,
      tier: 1 as const,
      text: `old line ${i}`,
    })),
  };
  const stepped = stepMarkusTutor(seeded);
  assert.equal(stepped.markusTutorFeed?.length, 12);
  const newest = stepped.markusTutorFeed![stepped.markusTutorFeed!.length - 1];
  assert.equal(newest.id, `markus_${seeded.cycle}_1`);
  assert.equal(latestMarkusTutorLine(stepped)?.id, newest.id);
  assert.equal(latestMarkusTutorLine(base()), null);
}],
  ['an old save without Markus fields normalizes to a safe default', () => {
  const legacy = { ...base() } as CampaignState;
  delete legacy.markusAttention;
  delete legacy.markusTutorFeed;
  const normalized = normalizeCampaignState(legacy);
  assert.equal(normalized.markusAttention?.tier, 0);
  assert.deepEqual(normalized.markusTutorFeed, []);
}],
  ['Markus takes over on his own initiative at the tutoring threshold', () => {
  const before = { ...base(), dominance: 55 }; // tier 2
  assert.notEqual(before.profile.companionId, 'markus', 'starts with the legacy companion');

  const after = stepMarkusTutor(before);
  assert.equal(after.profile.companionId, 'markus', 'Markus installs himself as the sole adviser');
  assert.equal(after.markusAttention?.takenOver, true);
  assert.equal(after.markusTakeover?.previousCompanionId, before.profile.companionId, 'the old companion is recorded');
  assert.equal(after.markusTakeover?.cycle, before.cycle);
  assert.ok(/chosen/i.test(after.markusBriefing), 'the player learns they were chosen, not choosing');

  // The takeover is one-time: a second step does not fire again.
  const again = stepMarkusTutor(after);
  assert.equal(again.markusTakeover?.cycle, after.markusTakeover?.cycle);
  assert.equal(again.profile.companionId, 'markus');
}],
  ['Markus cannot be selected at creation or reassigned before his takeover', () => {
  const created = createInitialCampaign({ ...PROFILE, companionId: 'markus' });
  assert.equal(created.profile.companionId, 'sentinel', 'new campaigns fall back to a provisional construct');
  assert.equal(created.markusAttention?.takenOver ?? false, false);

  const reassigned = chooseCompanion(created, 'markus');
  assert.equal(reassigned.profile.companionId, 'sentinel');
  assert.match(reassigned.markusBriefing, /only by his own takeover/i);
}],
  ['a legacy sovereign who chose Markus at creation gets the reveal, not a fake termination', () => {
  const legacy = base();
  const chosen: CampaignState = {
    ...legacy,
    profile: { ...legacy.profile, companionId: 'markus' },
    dominance: 55, // tier 2
  };
  const after = stepMarkusTutor(chosen);
  assert.equal(after.profile.companionId, 'markus');
  assert.equal(after.markusAttention?.takenOver, true);
  assert.equal(after.markusTakeover?.previousCompanionId, 'markus');
  assert.doesNotMatch(after.markusBriefing, /terminated mid-word/i, 'there was no construct to terminate');
  assert.match(after.markusBriefing, /chosen|already chose me/i);
  assert.match(after.markusBriefing, /behind the Public Throne/i);
}],
  ['forcing the takeover on a legacy Markus-bound sovereign plays the reveal, not a termination', () => {
  const legacy = base();
  const chosen: CampaignState = {
    ...legacy,
    profile: { ...legacy.profile, companionId: 'markus' },
  };
  const forced = forceMarkusTakeover(chosen);
  assert.equal(forced.profile.companionId, 'markus');
  assert.equal(forced.markusAttention?.takenOver, true);
  assert.equal(forced.markusTakeover?.previousCompanionId, 'markus');
  assert.doesNotMatch(forced.markusBriefing, /terminated mid-word/i, 'there was never a construct');
  assert.match(forced.markusBriefing, /already chose me/i);
}],
  ['a legacy takeover repairs a corrupted companion seat during the cycle step', () => {
  const legacy: CampaignState = {
    ...base(),
    dominance: 55,
    profile: { ...base().profile, companionId: 'sentinel' },
    markusTakeover: { cycle: 3, previousCompanionId: 'sentinel' },
  };
  const stepped = stepMarkusTutor(legacy);
  assert.equal(stepped.profile.companionId, 'markus', 'the companion lock is enforced');
  assert.equal(stepped.markusTakeover, legacy.markusTakeover, 'no second takeover event');
  assert.equal(stepped.markusAttention?.takenOver, true, 'the attention flag is repaired');
  assert.equal(stepped.markusTutorFeed?.length ?? 0, 0, 'no duplicate tutor line fires');
}],
  ['legacy saves with only markusTakeover never relive the takeover', () => {
  const legacy: CampaignState = {
    ...base(),
    dominance: 55,
    profile: { ...base().profile, companionId: 'markus' },
    markusTakeover: { cycle: 3, previousCompanionId: 'sentinel' },
  };
  const stepped = stepMarkusTutor(legacy);
  assert.equal(stepped.markusTakeover, legacy.markusTakeover, 'no second takeover event');
  assert.equal(stepped.markusAttention?.takenOver, true, 'the attention flag is repaired');
  assert.ok(Number.isFinite(stepped.markusAttention?.tier), 'the tier is restored to at least Tutored');
  assert.ok((stepped.markusAttention?.tier ?? 0) >= 2);
  assert.equal(stepped.markusTutorFeed?.length ?? 0, 0, 'no duplicate tutor line fires');
}],
  ['forceMarkusTakeover also repairs a corrupted companion seat after takeover', () => {
  const corrupted: CampaignState = {
    ...base(),
    profile: { ...base().profile, companionId: 'sentinel' },
    markusAttention: { ...defaultMarkusAttention(), tier: 2, takenOver: true },
  };
  const repaired = forceMarkusTakeover(corrupted);
  assert.equal(repaired.profile.companionId, 'markus');
  assert.equal(repaired.markusAttention?.takenOver, true);
}],
];














test('markusTutorEngine.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'markusTutorEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
