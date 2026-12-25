// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { AUDIENCE_AUTHORITIES, buildFallbackAudienceOutcome } from './audienceEngine';
import { getCharacterPortrait, type CharacterPortraitKind } from './characterPortraits';
import { AI_COMPANIONS, ASSET_PATHS, ENDINGS, NARRATIVE_CHAPTERS, POLITICAL_DESIGN_SECTIONS } from './data';
import type { CampaignState } from './types';
import { spreadDoctrine } from './diplomacyEngine';
import {
  EXPANDED_VOLUMEN_LORE,
  GOVERNANCE_GENESIS_LORE,
  IAC_AUDITORS,
  NEW_CODEX_STORIES,
  SUCCESSION_GATES,
  SUCCESSION_PHASES,
  SUCCESSION_RITE_LORE,
} from './expandedDoctrineLore';
import { rewriteForeignLaws } from './infiltrationEngine';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['§2.10: narrative chapters and endings never dissolve or subordinate Markus Vellus', () => {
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
}],
  ['§2.10: proclaimDivus, Imperator office, audiences, and child reckoning uphold shadow rule', () => {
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
}],
  ['§2.10 & §A.5: provisional companions, codex allocations, and server prompts align with doctrine', () => {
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
}],
  ['the lore guide’s typed-module counts and civic recitations match the codex', () => {
  const doc = readFileSync(join(process.cwd(), 'doctrine/lore-doctrine-and-culture.md'), 'utf8');

  assert.match(doc, /`EXPANDED_VOLUMEN_LORE` \[10\]/);
  assert.match(doc, /`GOVERNANCE_GENESIS_LORE` \[7\]/);
  assert.match(doc, /`IAC_AUDITORS` \[4\]/);
  assert.match(doc, /`SUCCESSION_GATES` \[4\]/);
  assert.match(doc, /`SUCCESSION_PHASES` \[4\]/);
  assert.match(doc, /`SUCCESSION_RITE_LORE` \(a single object\)/);
  assert.match(doc, /Alongside the five seeded doctrine chronicles drawn from `NEW_CODEX_STORIES`/);
  // Lore-only restoration (Wave 116): the lore guide writes the count as a word.
  assert.match(doc, /ten \*Culturae\* chronicle vignettes/);
  assert.match(doc, /nine profiled below/, 'the nine profiled chronicles are named');

  assert.equal(EXPANDED_VOLUMEN_LORE.length, 10);
  assert.equal(GOVERNANCE_GENESIS_LORE.length, 7);
  assert.equal(IAC_AUDITORS.length, 4);
  assert.equal(SUCCESSION_GATES.length, 4);
  assert.equal(SUCCESSION_PHASES.length, 4);
  assert.ok(SUCCESSION_RITE_LORE, 'the succession rite lore exists');
  assert.equal(NEW_CODEX_STORIES.length, 10);

  const sectionFour = doc.slice(doc.indexOf('## IV.'), doc.indexOf('## V.'));
  assert.equal((sectionFour.match(/^### \d+\. /gm) ?? []).length, 9, 'nine canonical chronicles');
  assert.equal((doc.match(/^\| \d+ \| \*/gm) ?? []).length, 10, 'ten civic inquiries');
}],
  ['the Zersetzung guide names the live spreadDoctrine multipliers and the fixed rewrite', () => {
  const doc = readFileSync(join(process.cwd(), 'doctrine/zersetzung-and-propaganda.md'), 'utf8');
  assert.match(doc, /`rewriteForeignLaws` is a fixed `\+12` spread/);
  assert.match(doc, /The doctrine multipliers live in `spreadDoctrine`/);
  assert.match(doc, /`110 DA`, `\+18` base spread/);
  assert.match(doc, /×`1\.5` with `Doctrinal Kernel`/);
  assert.match(doc, /×`1\.25` with `Semantic Quarantine`/);

  const base = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'neutral')!;
  const infiltrated = (infiltration: number, researchedTechs: string[] = []): CampaignState => ({
    ...base,
    dinarii: 5000,
    researchedTechs,
    nations: base.nations.map((n) =>
      n.id === nation.id ? { ...n, infiltration, doctrineSpread: 0 } : n
    ),
  });
  const spreadOf = (techs: string[]) => {
    const result = spreadDoctrine(infiltrated(30, techs), nation.id);
    assert.equal(result.ok, true, result.message);
    return result.state.nations.find((n) => n.id === nation.id)!.doctrineSpread ?? 0;
  };

  assert.equal(spreadOf([]), 18, 'base spread is +18 for 110 DA');
  assert.equal(spreadOf(['doctrinal_kernel']), 27, 'Doctrinal Kernel multiplies by 1.5');
  assert.equal(
    spreadOf(['doctrinal_kernel', 'semantic_quarantine']),
    34,
    'Semantic Quarantine stacks a further 1.25'
  );

  const rewritten = rewriteForeignLaws(infiltrated(50), nation.id);
  assert.equal(rewritten.ok, true, rewritten.message);
  assert.equal(
    rewritten.state.nations.find((n) => n.id === nation.id)!.doctrineSpread,
    12,
    'rewriteForeignLaws stays a fixed +12'
  );
}],
  ['characterPortraits resolves every character group to a valid ASSET_PATHS entry', () => {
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
}],
];






test('doctrineFidelity.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'doctrineFidelity.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
