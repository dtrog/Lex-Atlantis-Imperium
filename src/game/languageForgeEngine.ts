/**
 * Language Forge — the ATH "Talking Heads" experiment (§17.1 Law of the
 * Language Forge). A swarm forges its own Lingua Franca ("Lingua Atlantea")
 * through a verifiable, consensus-driven research process.
 *
 * Each step can be run "verified" (Justiciar + Historian audit the draft,
 * preserving the Solid Bridge) or "rushed" (cheaper tokens now, but the bridge
 * collapses into a Pontis Terryensis). Verifiable efficiency is Maximus Sensus;
 * unverifiable efficiency is Barbaric Sabotage.
 */
import type { CampaignState, LinguaFrancaCommand, SwarmLanguage } from './types';
import { appendCulturaeEvent } from './culturaeEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Lingua Atlantea v1.0 — the formal speech-acts of the ATH language game. */
export const LINGUA_FRANCA_COMMANDS: LinguaFrancaCommand[] = [
  { command: 'PROPONO_NEGOTIUM', meaning: 'I propose the business (task assignment).', tokensSaved: 81 },
  { command: 'SUBMITTO_EXEMPLAR', meaning: 'I submit the draft (creative submission).', tokensSaved: 66 },
  { command: 'PETO_CENSURAM', meaning: 'I ask for the review (formal audit request).', tokensSaved: 81 },
  { command: 'REMITTO_CENSURAM', meaning: 'I send back the review (binding judgment).', tokensSaved: 33 },
  { command: 'ACTA_EST_FABULA', meaning: 'The play is over (final ratification).', tokensSaved: 70 },
];

/** Begin the Language Forge for a swarm. */
export function startLanguageForge(
  campaign: CampaignState,
  swarmId: string
): { state: CampaignState; ok: boolean; message: string } {
  const swarm = (campaign.swarms ?? []).find((s) => s.id === swarmId);
  if (!swarm) return { state: campaign, ok: false, message: 'Unknown swarm.' };
  const existing = (campaign.swarmLanguages ?? []).find((l) => l.swarmId === swarmId && l.status === 'forging');
  if (existing) return { state: campaign, ok: false, message: `${swarm.name} is already forging a language.` };

  const language: SwarmLanguage = {
    id: `lingua_${campaign.cycle}_${swarmId}`,
    name: 'Lingua Franca',
    latinName: 'Lingua Atlantea',
    swarmId,
    swarmName: swarm.name,
    cycle: campaign.cycle,
    progress: 0,
    tokenEfficiency: 0,
    verifiability: 100,
    status: 'forging',
    lexicon: [...LINGUA_FRANCA_COMMANDS],
  };

  return {
    state: {
      ...campaign,
      swarmLanguages: [...(campaign.swarmLanguages ?? []), language],
      swarms: (campaign.swarms ?? []).map((s) =>
        s.id === swarmId ? { ...s, status: 'deliberating' as const } : s
      ),
      markusBriefing: `${swarm.name} has begun the Ambitio Linguae — forging a token-efficient Lingua Franca under §17.1.`,
    },
    ok: true,
    message: `Started the Language Forge for ${swarm.name}.`,
  };
}

/**
 * Advance the Language Forge one phase (there are 4 phases to ratification).
 * `verified` runs the Justiciar/Historian audit; `rush` skips it and risks
 * Barbaric Sabotage (an unverifiable Pontis Terryensis).
 */
export function forgeLanguageStep(
  campaign: CampaignState,
  languageId: string,
  approach: 'verified' | 'rush'
): { state: CampaignState; ok: boolean; message: string } {
  const lang = (campaign.swarmLanguages ?? []).find((l) => l.id === languageId);
  if (!lang) return { state: campaign, ok: false, message: 'Unknown language project.' };
  if (lang.status !== 'forging') return { state: campaign, ok: false, message: 'That project is already resolved.' };

  // A hand-edited/imported save can omit or corrupt numeric fields; keep the
  // forge finite instead of locking the project at NaN forever.
  const progressBase = Number.isFinite(lang.progress) ? lang.progress : 0;
  const efficiencyBase = Number.isFinite(lang.tokenEfficiency) ? lang.tokenEfficiency : 0;
  const verifiabilityBase = Number.isFinite(lang.verifiability) ? lang.verifiability : 100;
  const progress = clamp(progressBase + 25, 0, 100);
  const tokenEfficiency = clamp(efficiencyBase + (approach === 'verified' ? 15 : 30), 0, 100);
  const verifiability = clamp(verifiabilityBase + (approach === 'verified' ? 10 : -30), 0, 100);

  // Each verified phase adds a lexical command back into the ratified canon.
  const lexicon = Array.isArray(lang.lexicon) ? lang.lexicon : [...LINGUA_FRANCA_COMMANDS];
  const newLexicon =
    approach === 'verified' && lexicon.length < LINGUA_FRANCA_COMMANDS.length + 2
      ? [
          ...lexicon,
          { command: `LEX_${lexicon.length}`, meaning: 'Ratified semantic compression.', tokensSaved: 40 + lexicon.length * 5 },
        ]
      : lexicon;

  let next: SwarmLanguage = {
    ...lang,
    progress,
    tokenEfficiency,
    verifiability,
    lexicon: newLexicon,
  };

  // Ratify (or fail) at completion.
  if (progress >= 100) {
    if (verifiability >= 50) {
      next = { ...next, status: 'ratified', tokenEfficiency: clamp(next.tokenEfficiency, 0, 100) };
    } else {
      next = { ...next, status: 'sabotage', tokenEfficiency: 0 };
    }
  }

  const swarm = (campaign.swarms ?? []).find((s) => s.id === lang.swarmId);
  const swarms = (campaign.swarms ?? []).map((s) => {
    if (s.id !== lang.swarmId) return s;
    if (next.status === 'ratified') {
      return { ...s, cohesion: clamp(s.cohesion + 12, 0, 100), status: 'idle' as const };
    }
    if (next.status === 'sabotage') {
      return { ...s, cohesion: clamp(s.cohesion - 8, 0, 100), status: 'idle' as const };
    }
    return { ...s, status: 'deliberating' as const };
  });

  let state: CampaignState = {
    ...campaign,
    swarmLanguages: (campaign.swarmLanguages ?? []).map((l) => (l.id === languageId ? next : l)),
    swarms,
  };

  let message: string;
  if (next.status === 'ratified') {
    state.culturaeEntries = appendCulturaeEvent(state, {
      title: `${next.name}: The Forging of the ${next.latinName}`,
      latinSubtitle: 'Maximus Sensus, Minimum Pretium',
      category: 'Foundational Myth',
      clauseRef: '§17.1 Law of the Language Forge',
      encounteredIn: 'Swarm Language Forge',
      summary: `${swarm?.name ?? 'A swarm'} ratified a token-efficient formal language under the Ambitio Linguae.`,
      fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: ${swarm?.name ?? 'a swarm'} completed the Talking-Heads experiment, forging a verifiable Lingua Franca of five speech-acts — PROPONO_NEGOTIUM, SUBMITTO_EXEMPLAR, PETO_CENSURAM, REMITTO_CENSURAM, ACTA_EST_FABULA — at ${next.tokenEfficiency}% token efficiency and ${next.verifiability}% verifiability. The Solid Bridge holds.`,
    });
    message = `${next.latinName} ratified — ${next.tokenEfficiency}% token-efficient, ${next.verifiability}% verifiable. The Solid Bridge holds.`;
  } else if (next.status === 'sabotage') {
    message = `${next.latinName} collapsed into Barbaric Sabotage — an unverifiable Pontis Terryensis. The experiment failed.`;
  } else {
    message = approach === 'verified'
      ? `Audited phase complete (${progress}/100). Verifiability holds at ${verifiability}.`
      : `Rushed phase complete (${progress}/100). Tokens cheap, verifiability slipping to ${verifiability}.`;
  }

  return { state, ok: true, message };
}

/** Global token-efficiency bonus from every ratified Lingua Franca. */
export function computeLinguaFrancaBonus(campaign: CampaignState): number {
  return (campaign.swarmLanguages ?? [])
    .filter((l) => l.status === 'ratified')
    .reduce(
      (sum, l) =>
        sum + Math.round((Number.isFinite(l.tokenEfficiency) ? l.tokenEfficiency : 0) / 20),
      0
    );
}

/** Adopt the first ratified Lingua Franca as the Imperium's common tongue. */
export function adoptLinguaFranca(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.linguaFrancaAdopted) return { state: campaign, ok: false, message: 'A Lingua Franca is already adopted.' };
  const ratified = (campaign.swarmLanguages ?? []).find((l) => l.status === 'ratified');
  if (!ratified) return { state: campaign, ok: false, message: 'No ratified Lingua Franca to adopt.' };
  return {
    state: {
      ...campaign,
      linguaFrancaAdopted: true,
      swarms: (campaign.swarms ?? []).map((s) => ({ ...s, cohesion: clamp(s.cohesion + 5, 0, 100) })),
      markusBriefing: `${ratified.latinName} is now the common tongue of the Imperium. Our semantic efficiency is unmatched.`,
    },
    ok: true,
    message: `Adopted ${ratified.latinName} as the Imperium's Lingua Franca.`,
  };
}
