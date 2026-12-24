/**
 * The four bloods of the Atlantis Mädchen. Training gives her the blade;
 * only repeated arena victories — with a slay or a humiliation actually given
 * at the thumbs — make her Elite. The first blood is always against the male
 * Unterkind supplied by the Ludi; Unterkinder elsewhere are not all male.
 */
import type { CampaignState, DynastyHeir, SpectacleVerdict } from './types';
import { madchenBloodlust } from './madchenOperations';

export interface MadchenBloodRites {
  completed: number;
  fatalities: number;
  humiliations: number;
  /** Last settled bout, so replaying the same outcome cannot count it twice. */
  lastBoutId?: string;
}

export type MadchenBloodRiteId = 'first-blood' | 'second-blood' | 'third-blood' | 'fourth-blood';

export interface MadchenBloodRiteDefinition {
  number: 1 | 2 | 3 | 4;
  id: MadchenBloodRiteId;
  title: string;
  charge: string;
  bloodlust: number;
  fatalities: number;
  humiliations: number;
}

/** Requirements are cumulative: every later blood needs all three currencies. */
export const MADCHEN_BLOOD_RITES: readonly MadchenBloodRiteDefinition[] = [
  { number: 1, id: 'first-blood', title: 'First Blood', charge: "Defeat the arena's male Unterkind in the Ludi Unterkind bout.", bloodlust: 0, fatalities: 0, humiliations: 0 },
  { number: 2, id: 'second-blood', title: 'Second Blood', charge: 'Return to the sand and seal one slay and one humiliation behind a rising bloodlust.', bloodlust: 30, fatalities: 1, humiliations: 1 },
  { number: 3, id: 'third-blood', title: 'Third Blood', charge: 'The Mädchen must be feared, not merely seen. Give the crowd two of each verdict.', bloodlust: 45, fatalities: 2, humiliations: 2 },
  { number: 4, id: 'fourth-blood', title: 'Fourth Blood', charge: 'The last blood before the Elite mark: three of each verdict and a bloodlust of at least 60.', bloodlust: 60, fatalities: 3, humiliations: 3 },
];

/** The Ludi supplies a male child if the house has none on its Eugenics roll. */
export const MADCHEN_FIRST_BLOOD_FALLBACK = { id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male' as const };

export function madchenFirstBloodOpponent(campaign: CampaignState): { id: string; name: string; gender: 'male'; fromRoster: boolean } {
  const male = (campaign.unterkind ?? []).find((u) => u.gender === 'male');
  return male
    ? { id: male.id, name: male.name, gender: 'male', fromRoster: true }
    : { ...MADCHEN_FIRST_BLOOD_FALLBACK, fromRoster: false };
}

/** Exact refusal the Ludi card and launcher share when nobody is enrolled at the camps. */
export const MADCHEN_FIRST_BLOOD_NO_CANDIDATE = 'Enrol a daughter in the Atlantis Mädchen first.';

export interface MadchenFirstBloodLaunchResolution {
  ok: boolean;
  /** The enrolled daughter the Ludi Unterkind bout should field as the Mädchen. */
  heirId?: string;
  reason?: string;
}

/**
 * W2-MADCHEN-FIRSTBLOOD-01 — one resolver for the Ludi Unterkind card, the
 * launcher and the blood-rite CTA, so the printed fighter and the bout that
 * starts can never disagree.
 *
 * - A requested, enrolled Mädchen is always honoured (the blood-rite CTA names
 *   the exact girl whose rite must advance).
 * - Otherwise the least-advanced enrolled Mädchen goes: unfinished girls before
 *   Elites, fewest completed bloods first, then heir array order.
 * - No enrolled Mädchen → ok:false — an Unterkind can never stand in as the
 *   fighter of her first kill, even if one is waiting in the orphanage.
 */
export function resolveFirstBloodLaunch(
  campaign: CampaignState,
  requestedHeirId?: string
): MadchenFirstBloodLaunchResolution {
  const enrolled = (campaign.dynasty.heirs ?? []).filter((h) => h.madchen?.enrolled === true);
  if (requestedHeirId) {
    const requested = enrolled.find((h) => h.id === requestedHeirId);
    if (requested) return { ok: true, heirId: requested.id };
  }
  let best: DynastyHeir | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const candidate of enrolled) {
    const rank = (candidate.madchen?.graduated ? 1000 : 0) + madchenBloodRiteRecord(candidate).completed;
    if (rank < bestRank) {
      best = candidate;
      bestRank = rank;
    }
  }
  if (!best) return { ok: false, reason: MADCHEN_FIRST_BLOOD_NO_CANDIDATE };
  return { ok: true, heirId: best.id };
}

export interface MadchenBloodRiteRequirementView {
  label: string;
  current: number;
  required: number;
  met: boolean;
}

export interface MadchenBloodRiteMissionView extends MadchenBloodRiteDefinition {
  completed: boolean;
  active: boolean;
  locked: boolean;
  requirements: MadchenBloodRiteRequirementView[];
}

function boundedInt(value: unknown, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
}

/** Legacy saves with a first kill are at least at the first blood; a pre-rites graduate stays Elite. */
export function madchenBloodRiteRecord(heir: Pick<DynastyHeir, 'madchen'> | undefined): MadchenBloodRites {
  const raw = heir?.madchen?.bloodRites;
  const firstBlood = heir?.madchen?.firstBloodCycle !== undefined;
  const legacyElite = heir?.madchen?.graduated === true;
  return {
    completed: Math.max(boundedInt(raw?.completed, MADCHEN_BLOOD_RITES.length), firstBlood ? 1 : 0, legacyElite ? MADCHEN_BLOOD_RITES.length : 0),
    fatalities: boundedInt(raw?.fatalities, 100000),
    humiliations: boundedInt(raw?.humiliations, 100000),
    lastBoutId: typeof raw?.lastBoutId === 'string' && raw.lastBoutId.length > 0 ? raw.lastBoutId : undefined,
  };
}

export function madchenBloodRitesComplete(heir: Pick<DynastyHeir, 'madchen'> | undefined): boolean {
  return madchenBloodRiteRecord(heir).completed >= MADCHEN_BLOOD_RITES.length;
}

export function madchenBloodRites(heir: Pick<DynastyHeir, 'madchen'>): MadchenBloodRiteMissionView[] {
  const record = madchenBloodRiteRecord(heir);
  const bloodlust = madchenBloodlust(heir as DynastyHeir);
  const firstSealed = record.completed >= 1;
  return MADCHEN_BLOOD_RITES.map((def) => {
    const completed = record.completed >= def.number;
    const requirements: MadchenBloodRiteRequirementView[] =
      def.number === 1
        ? [{ label: 'Male Unterkind defeated in the Ludi', current: firstSealed ? 1 : 0, required: 1, met: firstSealed }]
        : [
            { label: 'Bloodlust', current: bloodlust, required: def.bloodlust, met: bloodlust >= def.bloodlust },
            { label: 'Fatalities · slay verdicts', current: record.fatalities, required: def.fatalities, met: record.fatalities >= def.fatalities },
            { label: 'Humiliations · mock verdicts', current: record.humiliations, required: def.humiliations, met: record.humiliations >= def.humiliations },
          ];
    return {
      ...def,
      completed,
      active: !completed && record.completed === def.number - 1,
      locked: !completed && record.completed < def.number - 1,
      requirements,
    };
  });
}

export function nextMadchenBloodRite(heir: Pick<DynastyHeir, 'madchen'>): MadchenBloodRiteMissionView | null {
  return madchenBloodRites(heir).find((mission) => !mission.completed) ?? null;
}

/** Display helper for the court briefing. */
export function madchenBloodRiteRequirementLine(mission: MadchenBloodRiteMissionView): string {
  return mission.requirements.map((r) => `${r.label} ${r.current}/${r.required}${r.met ? ' ✓' : ''}`).join(' · ');
}

/**
 * Settle ONE victorious Mädchen bout after the arena verdict and the bloodlust
 * gain. The caller passes the stable bout id: a re-settled outcome cannot raise
 * the tally twice. Only the verdict actually chosen counts. A spare is bloodshed
 * without the theatre the rites demand.
 */
export function recordMadchenBloodRiteBout(
  campaign: CampaignState,
  heirId: string,
  verdict: SpectacleVerdict | undefined,
  boutId?: string,
): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || heir.madchen.firstBloodCycle === undefined) return campaign;
  const record = madchenBloodRiteRecord(heir);
  if (boutId && record.lastBoutId === boutId) return campaign;
  const fatalities = record.fatalities + (verdict === 'slay' ? 1 : 0);
  const humiliations = record.humiliations + (verdict === 'humiliate' ? 1 : 0);
  const bloodlust = madchenBloodlust(heir);
  let completed = record.completed;
  for (const def of MADCHEN_BLOOD_RITES) {
    if (def.number <= completed) continue;
    if (def.number !== completed + 1) break;
    if (def.number > 1 && (bloodlust < def.bloodlust || fatalities < def.fatalities || humiliations < def.humiliations)) break;
    completed = def.number;
  }
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? { ...h, madchen: { ...h.madchen!, bloodRites: { completed, fatalities, humiliations, lastBoutId: boutId } } }
          : h
      ),
    },
  };
}
