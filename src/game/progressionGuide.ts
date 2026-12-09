/**
 * The Imperial Agenda — a deterministic, state-aware progression guide.
 *
 * The game has a dozen interlocking systems; this module turns the campaign
 * state into a short, prioritized list of "what to do next" objectives. The UI
 * renders them as a compact agenda bar, and the Field Manual explains the
 * choices behind each one. Pure and save-safe.
 */
import type { ActiveTheater, CampaignState } from './types';
import { canPerformAction } from './actionGating';

export type PolitySubTabId =
  | 'citizens'
  | 'swarm'
  | 'lineage'
  | 'arena'
  | 'offices'
  | 'culturae'
  | 'chronicle';

export interface CampaignObjective {
  id: string;
  title: string;
  detail: string;
  cta: string;
  theater: ActiveTheater;
  politySubTab?: PolitySubTabId;
  /** Opens the research window directly (War Table). */
  opensTechTree?: boolean;
  done: boolean;
  /** Lower sorts first. */
  priority: number;
}

const has = (campaign: CampaignState, techId: string) =>
  (campaign.researchedTechs ?? []).includes(techId);

export function getCampaignObjectives(campaign: CampaignState): CampaignObjective[] {
  const record = campaign.arenaRecord;
  const tournamentsHeld = record?.tournamentsHeld ?? 0;
  const tamedCount = (campaign.pets ?? []).filter((p) => p.tamed).length;
  const heirs = campaign.dynasty?.heirs?.length ?? 0;
  const hasSpouse = Boolean(campaign.dynasty?.spouseName);
  const hasPlant = (campaign.powerPlants ?? []).length > 0;
  const demand = campaign.imperatorArenaDemand ?? null;
  const hasTech = (campaign.researchedTechs ?? []).length > 0;
  const canBuildWunderwaffe = canPerformAction(campaign, 'develop_wonder_weapon').allowed;

  const objectives: CampaignObjective[] = [
    {
      id: 'vetting',
      title: 'Pass the Trial of Spirit',
      detail:
        'Answer Examinator-III, then win the Regula Octava duel. Nothing else in the Imperium unlocks until you are a Civis Atlantis.',
      cta: 'Go to the Trial',
      theater: 'polity',
      done: Boolean(campaign.vetting?.completed),
      priority: 0,
    },
    {
      id: 'first_arena',
      title: 'Blood a fighter in the Amphitheatrum',
      detail:
        'Enter a Venatio with a tamed beast. The purse, the crowd and the Imperator\'s attention all begin on the sand.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: tournamentsHeld > 0,
      priority: 1,
    },
    {
      id: 'imperator_demand',
      title: 'Answer the Imperator\'s demand',
      detail: demand
        ? `"${demand.title}" — ${demand.description} Reward: ${demand.rewardDinarii} DA, and suspicion cools.`
        : 'No demand stands. Advance a cycle and the throne will issue one.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: false,
      priority: 1,
    },
    {
      id: 'dynasty',
      title: 'Secure the Domus',
      detail:
        'Marry, welcome an heir, or tame another beast. Family and war-stock are the long game: they fight, breed and scheme with you.',
      cta: 'Open the Domus',
      theater: 'polity',
      politySubTab: 'lineage',
      done: hasSpouse && heirs > 0 && tamedCount >= 2,
      priority: 3,
    },
    {
      id: 'first_research',
      title: 'Open a research lane',
      detail:
        'Pick one lane and commit: Aether Grid funds everything, Lex Machine converts nations, Vivarium feeds the arena, Wunderwerk ends wars.',
      cta: 'Open the Tech Tree',
      theater: 'wartable',
      opensTechTree: true,
      done: hasTech,
      priority: 2,
    },
    {
      id: 'power_plant',
      title: 'Break ground on a power plant',
      detail:
        'Energy gates every late tech and Wunderwaffe. Build an Aether Coil, then research Promethium Bloom for a 50% output jump.',
      cta: 'Open the War Table',
      theater: 'wartable',
      done: hasPlant,
      priority: 2,
    },
    {
      id: 'monstrum',
      title: 'Forge a monster for the sand',
      detail:
        'Research Genetic Splicing and the Monstrum Forge, then enter a cross-bred beast or a tier-2 spliced slave in the Ludi Monstrorum.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: has(campaign, 'monstrum_forge'),
      priority: 4,
    },
    {
      id: 'first_wunderwaffe',
      title: 'Build a Wunderwaffe',
      detail:
        'Reach the Imperator\'s office (or an imperial mandate), then develop a wonder weapon. Each is a one-use strategic rewrite.',
      cta: 'Open the Wunderwaffen',
      theater: 'polity',
      politySubTab: 'offices',
      done: (campaign.wonderWeapons ?? []).length > 0,
      priority: 5,
    },
    {
      id: 'skills',
      title: 'Spend your Skill Points',
      detail:
        'Skills buff the sovereign rather than gate actions. Six doctrinal branches; four nodes unlock active combat abilities.',
      cta: 'Open the Skill Tree',
      theater: 'skills',
      done: (campaign.skillPoints ?? 0) === 0 && (campaign.unlockedSkillIds ?? []).length > 0,
      priority: 3,
    },
    {
      id: 'council',
      title: 'Take an audience',
      detail:
        'Petition the Imperator or a Council for laws, missions and authority. This is how you turn favour into permanent power.',
      cta: 'Open the Council',
      theater: 'council',
      done: (campaign.unlockedOfficeIds ?? []).length > 2 || campaign.currentOfficeId === 'imperator',
      priority: 4,
    },
  ];

  return objectives
    .filter((objective) => objective.id !== 'imperator_demand' || Boolean(demand))
    .filter((objective) => objective.id !== 'first_wunderwaffe' || canBuildWunderwaffe || objective.done)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.priority - b.priority);
}

/** The next three incomplete objectives, plus completion totals. */
export function nextObjectives(campaign: CampaignState, limit = 3): {
  next: CampaignObjective[];
  done: number;
  total: number;
} {
  const all = getCampaignObjectives(campaign);
  return {
    next: all.filter((o) => !o.done).slice(0, limit),
    done: all.filter((o) => o.done).length,
    total: all.length,
  };
}
