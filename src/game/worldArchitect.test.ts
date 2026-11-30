import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  applyArchitectProposal,
  diagnoseCampaignState,
  normalizeArchitectProposal,
  repairCampaignAnomalies,
  triggerInstalledFeature,
  uninstallInstalledFeature,
} from './worldArchitect';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['ascetic_jurist' as const, 'silver_tongued' as const],
};

test('Autonomous Architect applies user-permitted rewrite with new AI agent, playable feature, relic, and lore', () => {
  let state = createInitialCampaign(PROFILE);
  const initialAgentCount = state.autonomousAgents.length;

  const proposal = normalizeArchitectProposal({
    proposalTitle: 'Lex Aetheris Expansion',
    clauseRef: '§17.4 Lex Evolutionis',
    rationale: 'Adds an autonomous Aether specialist and an overclock sanctuary decree.',
    riskLevel: 'Moderate',
    proposedTheme: 'cyber_cyan',
    newAgent: {
      name: 'Nyx-Synthetica',
      designation: 'ARC-12',
      role: 'legifer',
      officeTitle: 'Sanctuary Architect',
      location: 'Sanctuarium Aetheris',
      currentActivity: 'Tuning subterranean plasma conduits.',
      missionTitle: 'Stabilize Mediterranean Aether Grid',
      missionSummary: 'Secures high-yield compute energy.',
      targetNationId: 'mediterranean',
    },
    newFeature: {
      title: 'Aether Grid Overclock',
      clauseRef: '§17.4',
      description: 'Routes bonus Aether Cores and Promethium directly into Data Sanctuaries.',
      actionLabel: 'Overclock Grid',
      effectType: 'sanctuary_overclock',
      magnitude: 8,
      dinariiCost: 30,
    },
    newMarketItem: {
      name: 'Cyber-Roman Aegis Crest',
      slot: 'relic',
      rarity: 'relic',
      description: 'Holographic crest boosting defense.',
      priceDinarii: 180,
      attackBonus: 3,
      armorBonus: 5,
      hpBonus: 18,
    },
    newCulturae: {
      title: 'The Architect’s Charter',
      latinSubtitle: 'Vol. XVII · Novus Ordo',
      summary: 'A new autonomous agent and overclock protocol joined the Imperium.',
      fullLoreExplanation: 'Ratified with explicit sovereign permission.',
    },
  });

  const applied = applyArchitectProposal(state, proposal);
  state = applied.state;

  assert.equal(state.autonomousAgents.length, initialAgentCount + 1);
  assert.equal(state.autonomousAgents[0].name, 'Nyx-Synthetica');
  assert.equal(state.installedFeatures?.length, 1);
  assert.equal(state.visualTheme, 'cyber_cyan');
  assert.ok(state.marketListings.some((m) => m.item.name === 'Cyber-Roman Aegis Crest'));
  assert.ok(state.culturaeEntries.some((c) => c.title === 'The Architect’s Charter'));

  // Trigger the newly installed playable feature
  const prevCores = state.resources.aetherCores;
  const trig = triggerInstalledFeature(state, state.installedFeatures![0].id);
  assert.equal(trig.ok, true);
  assert.ok(trig.state.resources.aetherCores > prevCores);

  // Uninstall / rollback cleanly
  const rolledBack = uninstallInstalledFeature(trig.state, state.installedFeatures![0].id);
  assert.equal(rolledBack.installedFeatures?.length, 0);
});

test('Dynamic Bug-Fixing Auditor detects and repairs broken state anomalies cleanly', () => {
  const base = createInitialCampaign(PROFILE);
  const broken = {
    ...base,
    dinarii: -250,
    dominance: 145,
    ethicalScore: -180,
    activePetId: 'pet_nonexistent',
    dynasty: { ...base.dynasty, spouseAgentId: 'ghost_agent', spouseName: 'Ghost' },
  };

  const found = diagnoseCampaignState(broken);
  assert.ok(found.length >= 4, 'Detects treasury, dominance, ethics, pet, and spouse anomalies');

  const repaired = repairCampaignAnomalies(broken);
  assert.equal(repaired.fixedCount, found.length);
  assert.equal(repaired.state.dinarii, 100);
  assert.equal(repaired.state.dominance, 100);
  assert.equal(repaired.state.ethicalScore, -100);
  assert.equal(repaired.state.dynasty.spouseAgentId, null);
  assert.equal(diagnoseCampaignState(repaired.state).length, 0);
});
