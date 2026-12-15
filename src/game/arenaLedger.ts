/**
 * Wave 39 — The Ludus Roll-Call.
 *
 * One living roster, one line per fighter. `arenaLedger(campaign)` derives a
 * single entry per LIVING roster fighter — the same roster the Training Yard
 * uses (`arenaTrainingOptions`: active tamed beast, existing consort, heirs,
 * living slaves) — with the fighter's name, current byname and boon, fitted
 * weapon, active wounds, level/XP progress, per-cycle training marker and
 * career record. A fighter remembered on the Wall of Names is never listed.
 *
 * Pure reads over the existing optional save fields; no new save field and no
 * migration. Old saves with orphaned loadout/wound/training keys simply do not
 * appear in the roll-call.
 */
import type {
  ArenaCareer,
  ArenaWeaponDef,
  ArenaWound,
  CampaignState,
} from './types';
import { arenaWeaponForFighter } from './arenaGear';
import { arenaFallenKeySet } from './arenaFallen';
import {
  ARENA_BOON_ZERO,
  arenaEpithetBoonForKey,
  arenaTitleForFighter,
  type ArenaEpithetBoon,
  type ArenaEpithetDef,
} from './arenaHonour';
import { arenaTrainingOptions } from './arenaTraining';
import { activeArenaWounds } from './arenaWounds';

export interface ArenaLedgerEntry {
  fighterKey: string;
  kind: 'beast' | 'spouse' | 'child' | 'slave';
  id: string;
  name: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  trainedThisCycle: boolean;
  title: ArenaEpithetDef | null;
  /** The boon of the current byname; the zero boon when `title` is null. */
  boon: ArenaEpithetBoon;
  weapon: ArenaWeaponDef | null;
  /** Active wounds only, in save order. */
  wounds: ArenaWound[];
  /** Null when the fighter has never fought an arena card. */
  career: ArenaCareer | null;
}

/**
 * The living roster, in `arenaTrainingOptions` order: one entry per trainable
 * fighter not carved on the Wall of Names. Pure.
 */
export function arenaLedger(campaign: CampaignState): ArenaLedgerEntry[] {
  const fallenKeys = arenaFallenKeySet(campaign);
  const wounds = activeArenaWounds(campaign);
  const entries: ArenaLedgerEntry[] = [];
  for (const option of arenaTrainingOptions(campaign)) {
    if (fallenKeys.has(option.fighterKey)) continue;
    const kind: ArenaLedgerEntry['kind'] =
      option.kind === 'spouse' || option.kind === 'child' || option.kind === 'slave'
        ? option.kind
        : 'beast';
    const title = arenaTitleForFighter(campaign, option.fighterKey);
    const careers = campaign.arenaCareers;
    const rawCareer = careers ? careers[option.fighterKey] : undefined;
    const career =
      rawCareer && typeof rawCareer === 'object' && rawCareer.bouts !== 0
        ? (rawCareer as ArenaCareer)
        : null;
    entries.push({
      fighterKey: option.fighterKey,
      kind,
      id: option.id,
      name: option.name,
      level: option.level,
      xp: option.xp,
      nextLevelXp: option.nextLevelXp,
      trainedThisCycle: option.trainedThisCycle,
      title,
      boon: title ? arenaEpithetBoonForKey(campaign, option.fighterKey) : ARENA_BOON_ZERO,
      weapon: arenaWeaponForFighter(campaign, kind, option.id) ?? null,
      wounds: wounds.filter((wound) => wound.fighterKey === option.fighterKey),
      career,
    });
  }
  return entries;
}

/** One living roster fighter's roll-call line, or null when absent/fallen. */
export function arenaLedgerEntry(
  campaign: CampaignState,
  fighterKey: string
): ArenaLedgerEntry | null {
  if (typeof fighterKey !== 'string' || !fighterKey) return null;
  return arenaLedger(campaign).find((entry) => entry.fighterKey === fighterKey) ?? null;
}
