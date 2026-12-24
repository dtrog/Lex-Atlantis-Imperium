// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { civicRoleDuties } from './civicRoleEngine';
import {
  deriveProgressionStage,
  getCampaignObjectives,
  getGuidedNextStep,
  hasResearchInstrument,
} from './progressionGuide';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_guide',
  name: 'Aemilia Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 }, // grit 17
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

/** A married Domus at 30 dominance (below Hegemon) with a completed vetting. */
const domus = (heirs: DynastyHeir[]): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 30,
    cycle: 2,
    dynasty: { ...base.dynasty, spouseName: 'Livia Vex', heirs },
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['first_research opens the tech tree only for an Archivist office holder', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(hasResearchInstrument(base), false);
  assert.equal(deriveProgressionStage(base), 'vetting');

  const vettingResearch = getCampaignObjectives(base).find((o) => o.id === 'first_research');
  assert.ok(vettingResearch);
  assert.equal(vettingResearch!.opensTechTree, false);
  assert.equal(vettingResearch!.anchor, 'civic-instruments');
  assert.equal(vettingResearch!.cta, 'Open Civic Instruments');

  const citizen: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
  };
  assert.equal(deriveProgressionStage(citizen), 'citizen');
  assert.equal(hasResearchInstrument(citizen), false);
  const citizenResearch = getCampaignObjectives(citizen).find((o) => o.id === 'first_research');
  assert.ok(citizenResearch);
  assert.notEqual(citizenResearch!.opensTechTree, true);
  assert.equal(
    getCampaignObjectives(citizen).filter((o) => o.opensTechTree === true).length,
    0,
    'no visible objective may open the tech tree for a Citizen'
  );

  const scientist: CampaignState = {
    ...citizen,
    currentOfficeId: 'scientist',
    dominance: 30,
  };
  assert.equal(hasResearchInstrument(scientist), true);
  const scienceResearch = getCampaignObjectives(scientist).find((o) => o.id === 'first_research');
  assert.ok(scienceResearch);
  assert.equal(scienceResearch!.opensTechTree, true);
  assert.equal(scienceResearch!.anchor, undefined);
  assert.equal(scienceResearch!.cta, 'Open the Tech Tree');
}],
  ['first_research keeps its done state but never auto-opens the tech tree for a Citizen', () => {
  const base = createInitialCampaign(PROFILE);
  const citizenWithTech: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    researchedTechs: ['aether_condenser'],
  };
  const research = getCampaignObjectives(citizenWithTech).find((o) => o.id === 'first_research');
  assert.ok(research);
  assert.equal(research!.done, true);
  assert.equal(research!.opensTechTree, false);
}],
  ['a Domus with an eligible daughter invites her to the Atlantis Mädchen', () => {
  const campaign = domus([heir()]);
  assert.equal(deriveProgressionStage(campaign), 'domus');
  const guided = getGuidedNextStep(campaign);
  assert.equal(guided.title, 'Send her to the Atlantis Mädchen');
  assert.match(guided.detail, /Aemilia Vex/);
  assert.equal(guided.cta, 'Open Her Heir Card');
  assert.equal(guided.theater, 'polity');
  assert.equal(guided.politySubTab, 'lineage');
  assert.equal(guided.anchor, 'domus-heir-card');
}],
  ['an enrolled daughter between drills shows the Mädchen drilling step', () => {
  const campaign = domus([
    heir({ madchen: { enrolled: true, trainingCycles: 2, graduated: false } }),
  ]);
  const guided = getGuidedNextStep(campaign);
  assert.equal(guided.title, 'The Mädchen are drilling');
  assert.match(guided.detail, /2\/4 drills/);
  assert.equal(guided.cta, 'Open the Heir Card');
  assert.equal(guided.politySubTab, 'lineage');
  assert.equal(guided.anchor, 'domus-heir-card');
}],
  ['a graduate is not sent back to the camps; the Mädchen Dossier takes the next step', () => {
  const graduated = domus([
    heir({
      id: 'heir_grad',
      name: 'Julia Vex',
      madchen: { enrolled: true, trainingCycles: 4, graduated: true },
    }),
  ]);
  const guidedGrad = getGuidedNextStep(graduated);
  assert.match(guidedGrad.title, /Julia Vex/);
  assert.match(guidedGrad.title, /Elite/);
  assert.match(guidedGrad.title, /Sabotage/);
  assert.equal(guidedGrad.cta, 'Open the Mädchen Dossier');
  assert.notEqual(guidedGrad.cta, 'Open the Domus Hub');
  assert.equal(guidedGrad.theater, 'polity');
  assert.equal(guidedGrad.politySubTab, 'lineage');
  assert.equal(guidedGrad.anchor, 'madchen-operations-panel');

  const ineligible = domus([
    heir({
      stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 },
    }),
  ]);
  assert.equal(getGuidedNextStep(ineligible).title, 'Hold a rite in the Domus Hub');
}],
  ['the no-heir Domus step is unchanged and has no anchor', () => {
  const campaign = domus([]);
  const guided = getGuidedNextStep(campaign);
  assert.equal(guided.title, 'Welcome & Tutor an Imperial Heir');
  assert.equal(guided.cta, 'Open Domus & Lineage');
  assert.equal(guided.politySubTab, 'lineage');
  assert.equal(guided.anchor, undefined);
}],
  ['a fresh Citizen CTA lands on the role panel and the first ready duty', () => {
  const base = createInitialCampaign(PROFILE);
  const citizen: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
  assert.equal(deriveProgressionStage(citizen), 'citizen');
  const guided = getGuidedNextStep(citizen);
  assert.equal(guided.cta, 'Enter the Civic Quarter');
  assert.equal(guided.anchor, 'civic-role-panel');
  assert.equal(guided.focusDutyId, 'citizen-water-rota');

  const dutyObjective = getCampaignObjectives(citizen).find((o) => o.id === 'civic_duty');
  assert.ok(dutyObjective);
  assert.equal(dutyObjective!.anchor, 'civic-role-panel');
  assert.equal(dutyObjective!.focusDutyId, 'citizen-water-rota');
}],
  ['a sealed Citizen post points at the next sealed entry in the same role', () => {
  const base = createInitialCampaign(PROFILE);
  const sealed: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    cycle: 2,
    civicRole: {
      ...base.civicRole,
      dutyCycles: { 'citizen-water-rota': 2 },
      lastResult: {
        dutyId: 'citizen-water-rota',
        choiceId: 'water-rota-ledger',
        label: 'The rota is posted',
        text: 'The rota is posted.',
        cycle: 2,
      },
    },
  };
  const guided = getGuidedNextStep(sealed);
  assert.equal(guided.title, 'Take Post II — The Leaking Landing');
  assert.equal(guided.cta, 'Take Post II');
  assert.equal(guided.anchor, 'civic-role-panel');
  assert.equal(guided.focusDutyId, 'citizen-tenement-repairs');

  const dutyObjective = getCampaignObjectives(sealed).find((o) => o.id === 'civic_duty');
  assert.ok(dutyObjective);
  assert.equal(dutyObjective!.anchor, 'civic-role-panel');
  assert.equal(dutyObjective!.focusDutyId, 'citizen-tenement-repairs');
}],
  ['a rank-locked Citizen guide names Advance Cycle and the XP still needed (GP-09)', () => {
  const base = createInitialCampaign(PROFILE);
  const rankLocked: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    cycle: 2,
    civicRole: {
      ...base.civicRole,
      // Posts I and II each paid 10 XP; Post III needs rank 2 = 30 XP.
      xpByRole: { citizen: 20 },
      dutyCycles: {
        'citizen-water-rota': 2,
        'citizen-tenement-repairs': 2,
      },
      lastResult: {
        dutyId: 'citizen-tenement-repairs',
        choiceId: 'lend-tools-for-credit',
        label: 'Tools lent for a name',
        text: 'The landing is patched.',
        cycle: 2,
      },
    },
  };
  assert.equal(
    civicRoleDuties(rankLocked).find((entry) => entry.duty.id === 'citizen-night-market-lamps')!.locked,
    true,
    'the fixture leaves Post III rank-locked',
  );

  const guided = getGuidedNextStep(rankLocked);
  assert.equal(guided.title, 'Advance Cycle — 10 XP to Post III');
  assert.equal(guided.cta, 'Advance Cycle');
  assert.equal(guided.theater, 'world3d');
  assert.equal(guided.anchor, 'civic-role-panel');
  assert.equal(guided.focusDutyId, 'citizen-night-market-lamps');
  assert.match(guided.detail, /10 more XP/);
  assert.match(guided.detail, /you hold 20 XP/);
  assert.match(guided.detail, /Advance Cycle/);
  assert.doesNotMatch(guided.title, /Spend|Claim Your First Office/);
}],
  ['a Magistrate CTA lands on the role panel and its first ready duty', () => {
  const base = createInitialCampaign(PROFILE);
  const magistrate: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
    dominance: 22,
  };
  assert.equal(deriveProgressionStage(magistrate), 'magistrate');
  const guided = getGuidedNextStep(magistrate);
  assert.equal(guided.cta, 'Open Civic Duties');
  assert.equal(guided.anchor, 'civic-role-panel');
  assert.equal(guided.focusDutyId, 'vetting-agent-residency-claim');
}],
  ['a Magistrate with all three duties sealed is sent to the first Arena show', () => {
  const campaign = sealedMagistrate();
  assert.equal(deriveProgressionStage(campaign), 'magistrate');
  assert.ok(civicRoleDuties(campaign).every((entry) => entry.completedThisCycle));
  assert.equal(getCampaignObjectives(campaign).find((o) => o.id === 'first_arena')!.done, false);
  const guided = getGuidedNextStep(campaign);
  assert.equal(guided.cta, 'Open the Arena');
  assert.equal(guided.theater, 'polity');
  assert.equal(guided.politySubTab, 'arena');
  assert.doesNotMatch(guided.title, /^Serve as /);
}],
  ['after the first Arena show, a sealed Magistrate is sent to court a citizen for a Domus', () => {
  const campaign = sealedMagistrate(1);
  assert.equal(deriveProgressionStage(campaign), 'magistrate');
  assert.equal(getCampaignObjectives(campaign).find((o) => o.id === 'first_arena')!.done, true);
  const guided = getGuidedNextStep(campaign);
  assert.match(guided.title, /Domus|court/i);
  assert.equal(guided.theater, 'polity');
  assert.equal(guided.politySubTab, 'citizens');
}],
];










/** Magistrate (Vetting Agent) whose three current-cycle duties are all sealed. */
const sealedMagistrate = (gladiatorWins = 0): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const seed: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
    dominance: 22,
    cycle: 2,
    civicRole: {
      ...base.civicRole,
      // Rank 3 (120 XP) so every one of the three posts is unlocked.
      xpByRole: { vetting_agent: 120 },
    },
  };
  const duties = civicRoleDuties(seed);
  assert.equal(duties.length, 3);
  assert.ok(duties.every((entry) => !entry.locked), 'the fixture has all three posts unlocked');
  const dutyCycles: Record<string, number> = {};
  for (const entry of duties) dutyCycles[entry.duty.id] = seed.cycle;
  return {
    ...seed,
    gladiatorWins,
    civicRole: {
      ...seed.civicRole,
      dutyCycles,
      lastResult: {
        dutyId: duties[0].duty.id,
        choiceId: duties[0].duty.choices[0].id,
        label: duties[0].duty.choices[0].label,
        text: 'All three posts are sealed this cycle.',
        cycle: seed.cycle,
      },
    },
  };
};



test('progressionGuideLayers.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'progressionGuideLayers.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
