/**
 * The four bloods of the Atlantis Mädchen. Training gives her the blade; four
 * sealed blood rites prove she can use it in front of the city and make her
 * Elite. First Blood is always the Ludi Unterkind bout; Second and Third Blood
 * are single named rite-bouts that slay a whole victim set; Fourth Blood is the
 * near-berserk rampage that resolves on its own and graduates her.
 */
import type {
  ArenaRecord,
  CampaignState,
  DynastyHeir,
  MadchenGloryOpponentClass,
  MadchenOpponentClass,
  SpectacleVerdict,
  SpectatorBout,
} from './types';
import { madchenBloodlust } from './madchenOperations';

/**
 * Wave 103 (E4) — crowd favour added to `arenaRecord.crowdFervor` when the
 * verdict is a slay of a beast or a pet (requested class OR pending request).
 */
export const MADCHEN_BEAST_PET_SLAY_GLORY = 2;

/**
 * Wave 104 (blood-rites) — the bloodlust at which an enrolled, three-rites-
 * complete Mädchen rampages. Reaching this is the Fourth Blood trigger; the
 * rampage itself (`src/game/madchenRampage.ts`) is what seals rite 4.
 */
export const MADCHEN_RAMPAGE_BLOODLUST = 90;

function gloryClassOf(value: unknown): MadchenGloryOpponentClass | undefined {
  return value === 'beasts' || value === 'pets' ? value : undefined;
}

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
  /** Only Fourth Blood is gated on a raw stat; rites 1–3 are milestone bouts. */
  bloodlust?: number;
}

/** The four-blood ladder: milestone bouts, not a fatality/humiliation currency. */
export const MADCHEN_BLOOD_RITES: readonly MadchenBloodRiteDefinition[] = [
  { number: 1, id: 'first-blood', title: 'First Blood', charge: "Defeat the arena's male Unterkind in the Ludi Unterkind bout." },
  { number: 2, id: 'second-blood', title: 'Second Blood', charge: 'Slay two Unterkind in a single bout — a double execution.' },
  { number: 3, id: 'third-blood', title: 'Third Blood', charge: 'Slay a beast and three Unterkind together in a single bout.' },
  { number: 4, id: 'fourth-blood', title: 'Fourth Blood', charge: 'Near-berserk (bloodlust ≥ 90), her rampage resolves and she graduates Elite.', bloodlust: MADCHEN_RAMPAGE_BLOODLUST },
];

/** The Ludi supplies a male child if the house has none on its Eugenics roll. */
export const MADCHEN_FIRST_BLOOD_FALLBACK = { id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male' as const };

export function madchenFirstBloodOpponent(campaign: CampaignState): { id: string; name: string; gender: 'male'; fromRoster: boolean } {
  const male = (campaign.unterkind ?? []).find((u) => u.gender === 'male');
  return male
    ? { id: male.id, name: male.name, gender: 'male', fromRoster: true }
    : { ...MADCHEN_FIRST_BLOOD_FALLBACK, fromRoster: false };
}

/**
 * Wave 105 — the named victim set of a rite bout. Second Blood is Mädchen vs
 * two Unterkind; Third Blood adds the arena beast to three Unterkind. These
 * are the only bouts that carry the `bloodRite` marker settlement reads.
 */
export interface MadchenRiteBoutSetup {
  bloodRite: 2 | 3;
  victims: Array<{ kind: 'unterkind' | 'beast'; id: string; name: string; gender?: 'male' | 'female' }>;
}

/** The Ludi supplies branded orphans when the house has too few Unterkind on the roll. */
const MADCHEN_RITE_ORPHAN_NAMES = ['Unterkind Orphan I', 'Unterkind Orphan II', 'Unterkind Orphan III'];
export const MADCHEN_RITE_BEAST_FALLBACK = { id: 'arena_rite_beast', name: 'Arena Beast' };

/**
 * The one resolver the blood-rite CTA and the launcher share: what the next
 * bout must field. Rite 1 (the single male Unterkind) and the Fourth Blood
 * rampage return null — their paths are unchanged.
 */
export function madchenRiteBoutSetup(campaign: CampaignState, heirId: string): MadchenRiteBoutSetup | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled) return null;
  const next = nextMadchenBloodRite(heir);
  if (!next || (next.number !== 2 && next.number !== 3)) return null;
  const needUnterkind = next.number === 2 ? 2 : 3;
  const roster = (campaign.unterkind ?? []).filter((u) => u && typeof u.id === 'string' && u.id.length > 0);
  const beasts = (campaign.pets ?? []).filter(
    (p) => p && typeof p.id === 'string' && p.id.length > 0 && typeof p.name === 'string' && p.name.length > 0
  );
  // A synthetic victim must never share an id with a real roster entry: the
  // settlement removes by id and would otherwise take the wrong child/beast.
  const taken = new Set<string>([...roster.map((u) => u.id), ...beasts.map((p) => p.id)]);
  const freshId = (base: string): string => {
    let candidate = base;
    for (let n = 2; taken.has(candidate); n += 1) candidate = `${base}_${n}`;
    taken.add(candidate);
    return candidate;
  };
  const victims: MadchenRiteBoutSetup['victims'] = roster.slice(0, needUnterkind).map((u) => ({
    kind: 'unterkind' as const,
    id: u.id,
    name: u.name,
    gender: u.gender === 'female' ? ('female' as const) : ('male' as const),
  }));
  for (let i = victims.length; i < needUnterkind; i += 1) {
    victims.push({
      kind: 'unterkind',
      id: freshId(`arena_rite_orphan_${i + 1}`),
      name: MADCHEN_RITE_ORPHAN_NAMES[i] ?? `Unterkind Orphan ${i + 1}`,
      gender: i % 2 === 0 ? 'male' : 'female',
    });
  }
  if (next.number === 3) {
    // Third Blood's beast is the house's own beast when it keeps one; the
    // Ludi supplies an arena beast (synthetic id) when the pens are empty.
    const beast = beasts[0];
    victims.push(
      beast
        ? { kind: 'beast', id: beast.id, name: beast.name }
        : { kind: 'beast', id: freshId(MADCHEN_RITE_BEAST_FALLBACK.id), name: MADCHEN_RITE_BEAST_FALLBACK.name }
    );
  }
  return { bloodRite: next.number, victims };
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

/** The one requirement each blood asks of the arena or of the girl herself. */
export function madchenBloodRites(heir: Pick<DynastyHeir, 'madchen'>): MadchenBloodRiteMissionView[] {
  const record = madchenBloodRiteRecord(heir);
  const bloodlust = madchenBloodlust(heir as DynastyHeir);
  const milestoneRequirement = (sealed: boolean, label: string): MadchenBloodRiteRequirementView => ({
    label,
    current: sealed ? 1 : 0,
    required: 1,
    met: sealed,
  });
  return MADCHEN_BLOOD_RITES.map((def) => {
    const completed = record.completed >= def.number;
    const requirements: MadchenBloodRiteRequirementView[] =
      def.number === 1
        ? [milestoneRequirement(record.completed >= 1, 'Slay the male Unterkind')]
        : def.number === 2
          ? [milestoneRequirement(record.completed >= 2, 'Slay two Unterkind in one bout')]
          : def.number === 3
            ? [milestoneRequirement(record.completed >= 3, 'Slay a beast and three Unterkind in one bout')]
            : [
                {
                  label: 'Bloodlust',
                  current: bloodlust,
                  required: def.bloodlust ?? MADCHEN_RAMPAGE_BLOODLUST,
                  met: bloodlust >= (def.bloodlust ?? MADCHEN_RAMPAGE_BLOODLUST),
                },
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
 *
 * Wave 103 (E4): a slay against a beast or pet (explicit `opponentClass` or the
 * heir's pending arena request) also adds MADCHEN_BEAST_PET_SLAY_GLORY to the
 * arena's crowd favour. Any settled bout consumes the pending request latch.
 *
 * Wave 104 (blood-rites): rites 2 and 3 advance only when `bout.bloodRite`
 * marks the named rite bout AND the verdict is a slay — never from the ordinary
 * single-victim slay/humiliation tally, which now feeds the legacy `fatalities`
 * / `humiliations` counters only. Rite 4 advances only from the rampage.
 */
export function recordMadchenBloodRiteBout(
  campaign: CampaignState,
  heirId: string,
  verdict: SpectacleVerdict | undefined,
  boutId?: string,
  opponentClass?: MadchenOpponentClass,
  bout?: Pick<SpectatorBout, 'bloodRite' | 'victims'>,
): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || heir.madchen.firstBloodCycle === undefined) return campaign;
  const record = madchenBloodRiteRecord(heir);
  if (boutId && record.lastBoutId === boutId) return campaign;
  const pending = heir.madchen.arenaRequests?.pending;
  const creditClass =
    opponentClass !== undefined
      ? gloryClassOf(opponentClass)
      : gloryClassOf(pending?.gloryClass) ?? gloryClassOf(pending?.class);
  const beastOrPetSlay = verdict === 'slay' && creditClass !== undefined;
  let nextArenaRecord: ArenaRecord | undefined;
  if (beastOrPetSlay) {
    const base = campaign.arenaRecord ?? { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 0 };
    nextArenaRecord = {
      ...base,
      crowdFervor: Math.max(0, Math.min(100, (base.crowdFervor ?? 0) + MADCHEN_BEAST_PET_SLAY_GLORY)),
    };
  }
  const fatalities = record.fatalities + (verdict === 'slay' ? 1 : 0);
  const humiliations = record.humiliations + (verdict === 'humiliate' ? 1 : 0);
  // Rite-bout milestones seal rites 2 and 3; the rampage seals 4. `completed`
  // is floored by `record.completed`, so a rite can never move backwards.
  let completed = record.completed;
  if (verdict === 'slay') {
    // Wave 105 — the marker alone is not enough: the bout must have fielded
    // the rite's own victim set (2 Unterkind; 1 beast + 3 Unterkind). Legacy
    // marker-only calls (no victims array) keep the old behaviour.
    const victimsMatch = (rite: 2 | 3): boolean => {
      if (!bout?.victims || bout.victims.length === 0) return true;
      const unterkind = bout.victims.filter((v) => v.kind === 'unterkind').length;
      const beast = bout.victims.filter((v) => v.kind === 'beast').length;
      return rite === 2 ? unterkind === 2 && beast === 0 : unterkind === 3 && beast === 1;
    };
    if (bout?.bloodRite === 2 && victimsMatch(2)) completed = Math.max(completed, 2);
    else if (bout?.bloodRite === 3 && victimsMatch(3)) completed = Math.max(completed, 3);
  }
  return {
    ...campaign,
    ...(nextArenaRecord ? { arenaRecord: nextArenaRecord } : {}),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => {
        if (h.id !== heirId) return h;
        const nextMadchen = { ...h.madchen!, bloodRites: { completed, fatalities, humiliations, lastBoutId: boutId } };
        if (h.madchen!.arenaRequests) {
          const { pending: _settled, ...requests } = h.madchen!.arenaRequests;
          nextMadchen.arenaRequests = requests;
        }
        return { ...h, madchen: nextMadchen };
      }),
    },
  };
}
