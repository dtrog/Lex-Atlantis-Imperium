/**
 * Wave 104 (blood-rites) — the Fourth Blood rampage.
 *
 * When an enrolled, still-ungraduated Mädchen has sealed the first three bloods
 * and her bloodlust reaches `MADCHEN_RAMPAGE_BLOODLUST` (90), the next cycle
 * resolves ONE scripted rampage: a deterministic draw of victims from the city's
 * citizens, the consort, her siblings and the household pets, each slain or
 * humiliated with the usual deed / relationship / heat / suspicion consequences.
 * When the rampage settles she graduates to Elite — the Fourth Blood — and her
 * `bloodRites.completed` is raised to 4. Wave 118: the Fourth Blood alone is no
 * longer the Elite mark — the seal is handed to `graduateMadchenIfReady`, the
 * one doctrine gate (four drill cycles and four bloods). A girl short of four
 * drills keeps the sealed Fourth Blood and waits for her remaining training
 * cycles; a girl who has them graduates here and is paid the 30 DA purse under
 * the `graduated` latch, exactly once.
 *
 * The draw is seeded (no `Math.random`), so a given campaign state always
 * rampages the same way; `opts.roll` overrides the master roll for tests.
 */
import { hashUnit } from './madchenKeeper';
import { graduateMadchenIfReady } from './madchenEngine';
import { madchenBloodlust } from './madchenOperations';
import { MADCHEN_RAMPAGE_BLOODLUST, madchenBloodRiteRecord } from './madchenBloodRites';
import { recordDeed } from './deedsEngine';
import { consumeSentient } from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import { consortTarget } from './spouseDynamics';
import type { CampaignState, DeedKind, DynastyHeir } from './types';

/** Imperial suspicion added per rampage victim (the city takes notice). */
export const MADCHEN_RAMPAGE_SUSPICION = 6;
/** Heat added to the rampaging girl per victim. */
export const MADCHEN_RAMPAGE_HEAT = 5;
/** Household fear added when a spouse, sibling or pet is slain (or a spouse/sibling humiliated). */
export const MADCHEN_RAMPAGE_FEAR = 8;
/** The most victims a single rampage draws. */
export const MADCHEN_RAMPAGE_MAX_VICTIMS = 4;

export type MadchenRampageVictimKind = 'citizen' | 'spouse' | 'heir' | 'pet';
export type MadchenRampageFate = 'slay' | 'humiliate';

export interface MadchenRampageVictim {
  kind: MadchenRampageVictimKind;
  id: string;
  name: string;
  fate: MadchenRampageFate;
}

export interface MadchenRampageRecord {
  heirId: string;
  heirName: string;
  victims: MadchenRampageVictim[];
}

export interface MadchenRampageOptions {
  /** 0–1 master roll; deterministic via `hashUnit` when omitted. */
  roll?: number;
}

/** The anonymous citizens a berserk Mädchen can seize in the streets. */
const RAMPAGE_CITIZENS = ['a Subura fishmonger', 'a Cloaca fuller', 'a Potter\u2019s Row potter', 'a Forum baker'];

const clampUnit = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.min(0.999999, value)) : 0;

const clampHeat = (value: number): number => Math.max(0, Math.min(100, value));

function deedKindFor(victim: MadchenRampageVictim): DeedKind {
  if (victim.kind === 'spouse') return victim.fate === 'slay' ? 'familicide' : 'spouse_beater';
  if (victim.kind === 'heir') return victim.fate === 'slay' ? 'fratricide' : 'torture';
  return victim.fate === 'slay' ? 'execution' : 'torture';
}

function deedNoteFor(victim: MadchenRampageVictim, heirName: string): string {
  const act = victim.fate === 'slay' ? 'slew' : 'humiliated';
  return `${heirName}, near-berserk, ${act} ${victim.name} (${victim.kind}).`;
}

/** The victim pool, in a fixed order: citizens, consort, siblings, then pets. */
function rampangePool(
  campaign: CampaignState,
  heir: DynastyHeir
): Array<{ kind: MadchenRampageVictimKind; id: string; name: string }> {
  const pool: Array<{ kind: MadchenRampageVictimKind; id: string; name: string }> = [];
  RAMPAGE_CITIZENS.forEach((name, i) => pool.push({ kind: 'citizen', id: `rampage_citizen_${i + 1}`, name }));
  const consort = consortTarget(campaign);
  if (consort) pool.push({ kind: 'spouse', id: consort.id, name: consort.name });
  for (const sibling of campaign.dynasty.heirs) {
    if (sibling.id === heir.id) continue;
    pool.push({ kind: 'heir', id: sibling.id, name: sibling.name });
  }
  for (const pet of campaign.pets) pool.push({ kind: 'pet', id: pet.id, name: pet.name });
  return pool;
}

/** Deterministic victim draw: seed-ranked, then a seeded slay/humiliate per pick. */
function pickVictims(
  pool: Array<{ kind: MadchenRampageVictimKind; id: string; name: string }>,
  master: number,
  seed: string
): MadchenRampageVictim[] {
  const ranked = pool
    .map((candidate, i) => ({ candidate, rank: hashUnit(`${seed}|victim|${i}|${candidate.kind}|${candidate.id}`) }))
    .sort((a, b) => a.rank - b.rank);
  const count = Math.min(pool.length, Math.max(1, 1 + Math.floor(master * MADCHEN_RAMPAGE_MAX_VICTIMS)));
  return ranked.slice(0, count).map(({ candidate, rank }) => ({
    kind: candidate.kind,
    id: candidate.id,
    name: candidate.name,
    fate: hashUnit(`${seed}|fate|${candidate.kind}|${candidate.id}|${rank}`) < 0.5 ? 'slay' : 'humiliate',
  }));
}

/** Apply one victim's deed / relationship / heat / suspicion consequences. */
function applyVictim(state: CampaignState, heir: DynastyHeir, victim: MadchenRampageVictim): CampaignState {
  let next: CampaignState = {
    ...state,
    imperialSuspicion: state.imperialSuspicion + MADCHEN_RAMPAGE_SUSPICION,
  };
  next = {
    ...next,
    dynasty: {
      ...next.dynasty,
      heirs: next.dynasty.heirs.map((h) =>
        h.id === heir.id
          ? { ...h, madchen: { ...h.madchen!, heat: clampHeat((h.madchen?.heat ?? 0) + MADCHEN_RAMPAGE_HEAT) } }
          : h
      ),
    },
  };
  next = recordDeed(next, deedKindFor(victim), deedNoteFor(victim, heir.name));
  if (victim.fate === 'slay') {
    if (victim.kind === 'spouse') {
      next = consumeSentient(next, victim.id, 'spouse', `slain in ${heir.name}'s rampage`);
    } else if (victim.kind === 'heir') {
      next = consumeSentient(next, victim.id, 'heir', `slain in ${heir.name}'s rampage`);
    } else if (victim.kind === 'pet') {
      next = {
        ...next,
        pets: next.pets.filter((p) => p.id !== victim.id),
        activePetId: next.activePetId === victim.id ? null : next.activePetId,
      };
      next = recordRemains(next, { name: victim.name, kind: 'other', cause: `slain in ${heir.name}'s rampage` });
    }
    if (victim.kind === 'spouse' || victim.kind === 'heir' || victim.kind === 'pet') {
      next = { ...next, dynasty: { ...next.dynasty, fear: (next.dynasty.fear ?? 0) + MADCHEN_RAMPAGE_FEAR } };
    }
  } else if (victim.kind === 'spouse' || victim.kind === 'heir') {
    next = { ...next, dynasty: { ...next.dynasty, fear: (next.dynasty.fear ?? 0) + MADCHEN_RAMPAGE_FEAR } };
  }
  return next;
}

/** Resolve every eligible rampage this cycle and return the state plus a record. */
export function runMadchenRampage(
  campaign: CampaignState,
  opts?: MadchenRampageOptions
): { state: CampaignState; rampages: MadchenRampageRecord[] } {
  let state = campaign;
  const rampages: MadchenRampageRecord[] = [];
  for (const heir of campaign.dynasty.heirs) {
    const madchen = heir.madchen;
    if (!madchen?.enrolled || madchen.graduated) continue;
    if (madchenBloodRiteRecord(heir).completed < 3) continue;
    if (madchenBloodlust(heir) < MADCHEN_RAMPAGE_BLOODLUST) continue;
    const seed = `${campaign.cycle}|${heir.id}|madchen-rampage`;
    const master = opts && typeof opts.roll === 'number' ? clampUnit(opts.roll) : hashUnit(seed);
    const victims = pickVictims(rampangePool(state, heir), master, seed);
    let next = state;
    for (const victim of victims) next = applyVictim(next, heir, victim);
    // The Fourth Blood is the rampage's own resolution — it seals the fourth
    // blood and nothing more. Whether that earns the Elite mark (and the 30 DA
    // graduation purse) is the doctrine gate's call: four drill cycles AND all
    // four bloods. A girl still short of drills keeps her sealed blood and
    // finishes her training; the graduated latch pays the purse exactly once.
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) =>
          h.id === heir.id
            ? {
                ...h,
                madchen: {
                  ...h.madchen!,
                  bloodRites: { ...madchenBloodRiteRecord(h), completed: 4 },
                },
              }
            : h
        ),
      },
    };
    next = graduateMadchenIfReady(next, heir.id);
    state = next;
    rampages.push({ heirId: heir.id, heirName: heir.name, victims });
  }
  return { state, rampages };
}

/** Cycle-step form: resolve rampages and return only the resulting state. */
export function stepMadchenRampage(campaign: CampaignState, opts?: MadchenRampageOptions): CampaignState {
  return runMadchenRampage(campaign, opts).state;
}
