/**
 * Pure lore + live-ledger helpers for The Nocturne (Tavern & Vice Domus):
 * the vaulted tap-room and vice den on the main island's south-west lane.
 *
 * No DOM, no Three.js, no save writes. The ledger reads the real
 * `campaign.tavernState`, `campaign.viceState` and household dependence
 * counters; imported JSON is untrusted, so every missing or corrupt field
 * degrades to a labelled blank instead of NaN.
 */
import type { CampaignState, SubstanceId } from './types';

export const NOCTURNE_NAME = 'The Nocturne · Tavern & Vice Domus';
export const NOCTURNE_TAPSTER_NAME = 'The Nocturne · Tapster';

/**
 * World XZ of the hall on the main island (walk mask: centre (0, 1), radius
 * 15.2). The court is 3.8 × 2.8 with its open front facing +z (south), which
 * keeps every corner inside the mask and clear of the domus, Broker's Scale,
 * Marble and the arena. Pinned by nocturneStory.test.ts.
 */
export const NOCTURNE_SITE = {
  x: -5.7,
  z: 12.0,
  width: 3.8,
  depth: 2.8,
} as const;

/** The hall's ground footprint (court slab, world XZ). */
export const NOCTURNE_FOOTPRINT = {
  minX: NOCTURNE_SITE.x - NOCTURNE_SITE.width / 2,
  maxX: NOCTURNE_SITE.x + NOCTURNE_SITE.width / 2,
  minZ: NOCTURNE_SITE.z - NOCTURNE_SITE.depth / 2,
  maxZ: NOCTURNE_SITE.z + NOCTURNE_SITE.depth / 2,
} as const;

/** Local XZ offset of the Tapster behind the bar (relative to NOCTURNE_SITE). */
export const NOCTURNE_TAPSTER_OFFSET = { x: 0.85, z: -0.78 } as const;

/** Proximity radius around the hall centre for the Tapster's in-world cue. */
export const NOCTURNE_INTERACT_RADIUS = 4.2;

/** The dossier ledger is capped at five lines. */
export const NOCTURNE_LEDGER_LINE_CAP = 5;

export const NOCTURNE_SUBSTANCE_ORDER: readonly SubstanceId[] = ['soma', 'nectar', 'dust'];

export const NOCTURNE_SUBSTANCE_LABELS: Record<SubstanceId, string> = {
  soma: 'Soma',
  nectar: 'Nectar',
  dust: 'Dust',
};

/** Mirrors viceEngine's SUBSTANCE_META base prices; only a corruption fallback. */
const FALLBACK_PRICE: Record<SubstanceId, number> = { soma: 18, nectar: 35, dust: 70 };

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as LooseRecord)
    : null;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function boundedInt(value: unknown, min: number, max: number, fallback: number): number {
  return Math.max(min, Math.min(max, Math.round(finiteNumber(value, fallback))));
}

/** A 0–100 dependence counter, corrupt values treated as 0. */
function dependence(value: unknown): number {
  return boundedInt(value, 0, 100, 0);
}

export interface NocturneSubstanceView {
  id: SubstanceId;
  label: string;
  /** True when this substance has an object on the vice ledger. */
  listed: boolean;
  stock: number;
  price: number;
  quality: number;
}

export interface NocturneLedger {
  /** A complete, finite tavern ledger exists (`tavernState` is readable). */
  tavernOpen: boolean;
  tavernStock: number;
  regulars: number;
  pricePerDrink: number;
  till: number;
  /** True when `viceState.substances` is an object on the vice ledger. */
  viceListed: boolean;
  dealers: number;
  heat: number;
  comfortDistrict: boolean;
  substances: Record<SubstanceId, NocturneSubstanceView>;
  hasSpouse: boolean;
  spouseAlcoholism: number;
  spouseDrugAddiction: number;
  /** Household members with a positive alcoholism / drugAddiction counter. */
  alcoholDependents: number;
  drugDependents: number;
  /** Spouse (one) + heirs + living slaves. */
  householdSize: number;
}

const TAVERN_LEDGER_KEYS = ['stock', 'pricePerDrink', 'regulars', 'revenue'] as const;

/**
 * Read the live tavern, vice and household state into one display-safe ledger.
 * Missing `tavernState`/`viceState` reports unlicensed lanes (not defaults that
 * would mint fake stock); a corrupt number never reaches the UI as NaN.
 */
export function nocturneLedger(campaign: CampaignState): NocturneLedger {
  const raw = campaign as unknown as LooseRecord | null | undefined;
  const rawTavern = asRecord(raw?.tavernState);
  const tavernOpen =
    rawTavern !== null &&
    TAVERN_LEDGER_KEYS.every(
      (key) => typeof rawTavern[key] === 'number' && Number.isFinite(rawTavern[key] as number),
    );

  const rawVice = asRecord(raw?.viceState);
  const rawSubstances = rawVice ? asRecord(rawVice.substances) : null;
  const viceListed = rawSubstances !== null;

  const readSubstance = (id: SubstanceId): NocturneSubstanceView => {
    const record = rawSubstances ? asRecord(rawSubstances[id]) : null;
    const listed = record !== null;
    return {
      id,
      label: NOCTURNE_SUBSTANCE_LABELS[id],
      listed,
      stock: listed ? boundedInt(record!.stock, 0, 9999, 0) : 0,
      price: listed ? boundedInt(record!.price, 0, 9999, FALLBACK_PRICE[id]) : FALLBACK_PRICE[id],
      quality: listed ? boundedInt(record!.quality, 0, 100, 0) : 0,
    };
  };

  const spouse = asRecord(raw?.spouseState);
  const dynasty = asRecord(raw?.dynasty);
  const heirList = Array.isArray(dynasty?.heirs) ? (dynasty!.heirs as unknown[]) : [];
  const slaveList = Array.isArray(raw?.slaves) ? (raw!.slaves as unknown[]) : [];
  const livingSlaves = slaveList.filter((slave) => {
    const record = asRecord(slave);
    return record !== null && finiteNumber(record.health, 0) > 0;
  });
  const hasSpouse =
    spouse !== null || Boolean(dynasty?.spouseName) || Boolean(dynasty?.spouseAgentId);
  const members: unknown[] = [...(spouse ? [spouse] : []), ...heirList, ...livingSlaves];
  const countHabit = (key: 'alcoholism' | 'drugAddiction') =>
    members.filter((member) => dependence(asRecord(member)?.[key]) > 0).length;

  return {
    tavernOpen,
    tavernStock: tavernOpen ? boundedInt(rawTavern!.stock, 0, 2000, 0) : 0,
    regulars: tavernOpen ? boundedInt(rawTavern!.regulars, 0, 200, 0) : 0,
    pricePerDrink: tavernOpen ? boundedInt(rawTavern!.pricePerDrink, 1, 40, 8) : 0,
    till: tavernOpen ? Math.max(0, Math.round(finiteNumber(rawTavern!.revenue, 0))) : 0,
    viceListed,
    dealers: rawVice ? boundedInt(rawVice.dealers, 0, 12, 0) : 0,
    heat: rawVice ? boundedInt(rawVice.heat, 0, 100, 0) : 0,
    comfortDistrict: rawVice?.comfortDistrict === true,
    substances: {
      soma: readSubstance('soma'),
      nectar: readSubstance('nectar'),
      dust: readSubstance('dust'),
    },
    hasSpouse,
    spouseAlcoholism: dependence(spouse?.alcoholism),
    spouseDrugAddiction: dependence(spouse?.drugAddiction),
    alcoholDependents: countHabit('alcoholism'),
    drugDependents: countHabit('drugAddiction'),
    householdSize: members.length,
  };
}

export type NocturneLedgerLineId = 'soma' | 'nectar' | 'dust' | 'taproom' | 'dependence';
export type NocturneLedgerLineKind = 'substance' | 'taproom' | 'dependence';

export interface NocturneLedgerLine {
  id: NocturneLedgerLineId;
  kind: NocturneLedgerLineKind;
  text: string;
}

function substanceLine(view: NocturneSubstanceView, ledger: NocturneLedger): string {
  if (!ledger.viceListed) return `${view.label} — no vice ledger yet`;
  if (!view.listed) return `${view.label} — no supply listed on the vice ledger`;
  if (view.stock <= 0) return `${view.label} — dry · ${view.price} DA · quality ${view.quality}`;
  return `${view.label} — ${view.stock} ${view.stock === 1 ? 'dose' : 'doses'} · ${view.price} DA · quality ${view.quality}`;
}

function taproomLine(ledger: NocturneLedger): string {
  if (!ledger.tavernOpen) return 'Tap-room — unlicensed · the cellar book is still blank';
  const cellar =
    ledger.tavernStock <= 0
      ? 'cellar dry'
      : `cellar ${ledger.tavernStock} ${ledger.tavernStock === 1 ? 'drink' : 'drinks'}`;
  return `Tap-room — licensed · ${ledger.regulars} regulars · ${cellar} · ${ledger.pricePerDrink} DA a cup · till ${ledger.till} DA`;
}

function dependenceLine(ledger: NocturneLedger): string {
  if (ledger.householdSize === 0) {
    return 'Household — no spouse, heirs or living slaves on the ledger';
  }
  const spouse = ledger.hasSpouse
    ? `spouse alcoholism ${ledger.spouseAlcoholism}/100 · drug addiction ${ledger.spouseDrugAddiction}/100`
    : 'no spouse recorded';
  return `Household — ${ledger.alcoholDependents} alcohol-dependent · ${ledger.drugDependents} drug-dependent · ${spouse} · ${ledger.householdSize} ${ledger.householdSize === 1 ? 'soul' : 'souls'}`;
}

/** Exactly five live lines: Soma, Nectar, Dust, the tap-room, the household. */
export function nocturneLedgerLines(campaign: CampaignState): NocturneLedgerLine[] {
  const ledger = nocturneLedger(campaign);
  return [
    ...NOCTURNE_SUBSTANCE_ORDER.map((id) => ({
      id,
      kind: 'substance' as const,
      text: substanceLine(ledger.substances[id], ledger),
    })),
    { id: 'taproom' as const, kind: 'taproom' as const, text: taproomLine(ledger) },
    { id: 'dependence' as const, kind: 'dependence' as const, text: dependenceLine(ledger) },
  ];
}

/** One-line dossier stat bar for the hall (live, and safe on a blank ledger). */
export function nocturneStatsLine(campaign: CampaignState): string {
  const l = nocturneLedger(campaign);
  const tap = l.tavernOpen
    ? `Tap-room licensed · ${l.regulars} regulars · cellar ${l.tavernStock}`
    : 'Tap-room unlicensed';
  return `${tap} · Soma ${l.substances.soma.stock} / Nectar ${l.substances.nectar.stock} / Dust ${l.substances.dust.stock} · ${l.dealers} dealers · heat ${l.heat}`;
}

/** One-line dossier stat bar for the keeper. */
export function nocturneTapsterStatsLine(campaign: CampaignState): string {
  const l = nocturneLedger(campaign);
  const habits = l.alcoholDependents + l.drugDependents;
  return `Keeper of the tap-room · ${habits} in the household with a habit · ${l.regulars} regulars · ${l.dealers} dealers on the lane`;
}

/**
 * The Tapster's deterministic quip — the same line feeds the dossier block and
 * the proximity bubble, so the hall speaks with one voice as the ledger moves.
 */
export function tapsterLine(campaign: CampaignState): string {
  const l = nocturneLedger(campaign);
  if (!l.tavernOpen) {
    return 'No licence, no cellar, no cups. Seal the tavern charter and I will pour this lane a proper evening.';
  }
  if (l.spouseAlcoholism >= 60) {
    return 'Your consort has been at my counter more than you have. I keep pouring — and I keep the tab.';
  }
  if (l.heat >= 60) {
    return 'The watch has been asking about the still again. Drink quickly, and do not stare at the blue bottles.';
  }
  if (l.alcoholDependents + l.drugDependents >= 2) {
    return 'I count the cups and the empty phials. The household counts who comes home changed.';
  }
  if (l.dealers === 0) {
    return 'The street dealers have gone to ground. What is left in the cellar is all the city gets tonight.';
  }
  const totalDoses =
    l.substances.soma.stock + l.substances.nectar.stock + l.substances.dust.stock;
  if (totalDoses === 0) {
    return 'Dry shelves and a hot still — a strange silence for the Nocturne. Restock the cellar and I will pour the lane its courage back.';
  }
  if (l.substances.dust.stock > 0) {
    return 'Soma for the nerves, Nectar for the courage, Dust for the night you will not remember. What will it be?';
  }
  return 'Soma for the nerves, Nectar for the courage. The dust shelf is bare tonight, but the cup is honest.';
}

/** Building dossier copy: the hall, its licence, the street and the household. */
export function nocturneBlurb(campaign: CampaignState): string {
  const l = nocturneLedger(campaign);
  const charter = l.tavernOpen
    ? `Its charter is sealed: ${l.regulars} regulars drink at ${l.pricePerDrink} DA a cup from a cellar of ${l.tavernStock} and a till of ${l.till} DA.`
    : 'No charter is sealed yet: the cellar book is blank and the tap-room waits on the household ledger.';
  const street = l.viceListed
    ? `${l.dealers} street dealers work the lane at heat ${l.heat}${l.comfortDistrict ? '; the comfort district is open' : '; the comfort district is shut'}. ${l.substances.soma.stock} Soma, ${l.substances.nectar.stock} Nectar and ${l.substances.dust.stock} Dust sit on the vice ledger.`
    : 'The vice ledger has not been struck yet — no dealers, no substances, no heat.';
  const habits = l.alcoholDependents + l.drugDependents;
  const habit =
    habits > 0
      ? `${habits} in the household ${habits === 1 ? 'carries' : 'carry'} a recorded dependence.`
      : 'No one under the household roof carries a recorded dependence.';
  return `A gothic vaulted hall on the south-west lane: six stone columns, oxblood banners, a copper still coiling behind the bar, cyan dice-lattice over the tables. ${charter} ${street} ${habit}`;
}

/** Keeper dossier copy: who keeps the still, and what the ledger says tonight. */
export function nocturneTapsterBlurb(campaign: CampaignState): string {
  const l = nocturneLedger(campaign);
  const house = l.tavernOpen
    ? `Tonight the tap-room is licensed, ${l.regulars} regulars are drinking, and the cellar holds ${l.tavernStock}.`
    : 'Tonight the hall stands open but unlicensed, and the cellar book is still blank.';
  return `Hooded in charcoal and brass, the Tapster keeps the Nocturne's copper still, its shelves of Soma, Nectar and Dust, and the quiet ledger of who drinks what. ${house} ${tapsterLine(campaign)}`;
}
