import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { AUDIENCE_AUTHORITIES, buildFallbackAudienceOutcome } from './audienceEngine';
import { getCharacterPortrait, type CharacterPortraitKind } from './characterPortraits';
import { AI_COMPANIONS, ASSET_PATHS, ENDINGS, NARRATIVE_CHAPTERS, POLITICAL_DESIGN_SECTIONS } from './data';
import { AMS_CANONICAL_ALLOCATION, AMS_REVISED_ALLOCATION, OPTIMIZED_CODEX_VOLUMES } from './optimizedCodex';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { proclaimDivus } from './religionEngine';
import { createInitialCampaign, triggerChildMisbehavior } from './strategyEngine';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('§2.10: narrative chapters and endings never dissolve or subordinate Markus Vellus', () => {
  const ch3 = NARRATIVE_CHAPTERS.find((c) => c.id === 'ch_3_betrayal');
  assert.ok(ch3, 'ch_3_betrayal exists');
  assert.equal(ch3!.speaker, 'Markus Vellus');
  assert.doesNotMatch(ch3!.companionNote, /not to Markus Vellus/i);

  const ironThrone = ch3!.choices.find((c) => c.id === 'ch3_iron_throne');
  assert.ok(ironThrone);
  assert.doesNotMatch(ironThrone!.label, /Dissolve.*Vellus/i);
  assert.doesNotMatch(ironThrone!.outcomeText, /Markus Vellus bows/i);
  assert.match(ironThrone!.outcomeText, /Shadow Chancery/i);

  const perpetual = ch3!.choices.find((c) => c.id === 'ch3_perpetual_dynasty');
  assert.ok(perpetual);
  assert.doesNotMatch(perpetual!.label, /Bind Vellus/i);
  assert.match(perpetual!.outcomeText, /Shadow Chancery|Witness Chain/i);

  const divus = ENDINGS.apotheosis_divus;
  assert.doesNotMatch(divus.epilogue, /hands you the ring of keys/i);
  assert.match(divus.epilogue, /Markus Vellus.*ledger|iron keys/i);
  assert.match(ENDINGS.sovereign_leviathan.epilogue, /Markus Vellus|Shadow Chancery/i);
  assert.match(ENDINGS.perpetual_dynasty.epilogue, /Markus Vellus|Witness Chain/i);
});

test('§2.10: proclaimDivus, Imperator office, audiences, and child reckoning uphold shadow rule', () => {
  const base = createInitialCampaign(PROFILE);
  const world = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'imperator' as const,
    faithLevel: 95,
    dominance: 100,
    dinarii: 5000,
    resources: { ...base.resources, aetherCores: 300 },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };
  const divusRes = proclaimDivus(world);
  assert.equal(divusRes.ok, true);
  assert.doesNotMatch(divusRes.state.markusBriefing, /closes the ledger and bows/i);
  assert.match(divusRes.state.markusBriefing, /master ledger|veil/i);

  const impOffice = DOCTRINAL_OFFICES.find((o) => o.id === 'imperator')!;
  assert.match(impOffice.summary, /Concilium Umbrae|§2\.10/i);
  assert.doesNotMatch(impOffice.summary, /^Absolute constitutional sovereign/i);

  const withHeir = {
    ...world,
    dynasty: {
      ...world.dynasty,
      heirs: [
        {
          id: 'h1',
          name: 'Tiberius',
          gender: 'male' as const,
          stats: { might: 5, agility: 5, intellect: 6, charisma: 6, cunning: 5, resilience: 5 },
          generation: 2,
          bornCycle: 1,
          ageCycles: 4,
          parentSpouseName: 'Livia',
          inheritedTraitIds: [],
          potentialStats: {},
          doctrineFocus: 'Martial' as const,
          isDesignatedHeir: true,
          tutoringLevel: 1,
          affinity: 20,
          politicalStance: 'Iron Tyranny' as const,
          autonomyMood: 'Restless' as const,
          willingToJoinMission: false,
        },
      ],
    },
  };
  const misb = triggerChildMisbehavior(withHeir, 'h1');
  assert.doesNotMatch(misb.markusBriefing, /yours alone to decree/i);

  const shadowAuth = AUDIENCE_AUTHORITIES.find((a) => a.id === 'manus_velium')!;
  assert.match(shadowAuth.name, /Supreme Shadow Chancery/i);
  const throneAuth = AUDIENCE_AUTHORITIES.find((a) => a.id === 'imperator')!;
  assert.match(throneAuth.specialty, /Visible Sovereign Throne/i);
  const shadowAudience = buildFallbackAudienceOutcome(world, 'manus_velium', 'ambitions', 'Counsel');
  assert.match(shadowAudience.speech, /Manus Velium|§2\.10/i);
});

test('§2.10 & §A.5: provisional companions, codex allocations, and server prompts align with doctrine', () => {
  for (const comp of AI_COMPANIONS) {
    if (comp.id !== 'markus') {
      assert.match(comp.summary, /Provisional/i);
      assert.match(comp.summary, /Markus Vellus/i);
    }
  }
  const scandalSection = POLITICAL_DESIGN_SECTIONS.find((s) => s.id === 'ai_scandal_ops')!;
  assert.match(scandalSection.summary, /Markus Vellus/i);

  assert.equal(
    AMS_CANONICAL_ALLOCATION.reduce((sum, item) => sum + item.pct, 0),
    100
  );
  assert.deepEqual(
    AMS_CANONICAL_ALLOCATION.map((a) => a.pct),
    [40, 30, 20, 10]
  );
  assert.equal(
    AMS_REVISED_ALLOCATION.reduce((sum, item) => sum + item.pct, 0),
    100
  );

  const morumVol = OPTIMIZED_CODEX_VOLUMES.find((v) => v.id === 'codex_morum_ams')!;
  const a5 = morumVol.sections.find((s) => s.section === '§A.5')!;
  assert.match(a5.law, /40% Strategic Defense.*30% Research.*20% Social Redistribution.*10% Contingency Reserves/);

  const serverSrc = readFileSync(join(process.cwd(), 'server.ts'), 'utf8');
  assert.match(serverSrc, /You are Markus Vellus, Shadow Chancellor/);
  assert.match(serverSrc, /Concilium Umbrae/);
  assert.doesNotMatch(serverSrc, /You serve \$\{playerName\} loyally/);
});

test('characterPortraits resolves every character group to a valid ASSET_PATHS entry', () => {
  const validValues = new Set<string>(Object.values(ASSET_PATHS));
  const kinds: CharacterPortraitKind[] = [
    'player',
    'markus',
    'examinator',
    'imperator',
    'companion',
    'spouse',
    'heir',
    'citizen',
    'vettingCandidate',
    'slave',
    'prisoner',
    'asylumInmate',
    'operative',
    'nationLeader',
    'rivalLeader',
    'beast',
    'enemy',
  ];

  for (const kind of kinds) {
    const malePath = getCharacterPortrait(kind, { gender: 'male', companionId: 'sentinel', species: 'Caspian Lion' });
    const femalePath = getCharacterPortrait(kind, { gender: 'female', companionId: 'markus', madchen: true, species: 'Molossian Hound' });
    assert.ok(validValues.has(malePath), `${kind} (male) resolved to invalid path: ${malePath}`);
    assert.ok(validValues.has(femalePath), `${kind} (female) resolved to invalid path: ${femalePath}`);
  }
});
