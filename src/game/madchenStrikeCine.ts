/**
 * Wave 108 — the Mädchen's strike cinema.
 *
 * `MadchenStrikeCinematic3D` is a short 3D stage in the citadel's night: the
 * Mädchen steps out, the knife falls, and how much of the victim is left is
 * read from her bloodlust. This module is the pure half: it turns the result
 * of an execution or a covert operation into the scene the stage plays.
 *
 *  - a failure is a miss (no blood),
 *  - a success is a kill: blood (< 30) → wound (30–59) → dismember (60–84) →
 *    decapitate (85+).
 *
 * Nothing here mutates the campaign; the engine already wrote the outcome.
 */
import type { CampaignState } from './types';
import { madchenExecutionTargets } from './madchenExecutions';
import { madchenOperationDef, type MadchenOperationKind } from './madchenOperations';

export type MadchenStrikeVictimKind = 'citizen' | 'family' | 'pet' | 'beast' | 'authority' | 'unknown';

export type MadchenStrikeSeverity = 'miss' | 'blood' | 'wound' | 'dismember' | 'decapitate';

export interface MadchenStrikeScene {
  /** Unique per action so the stage restarts for the next one. */
  id: string;
  killerName: string;
  victimName: string;
  victimKind: MadchenStrikeVictimKind;
  outcome: 'success' | 'failure';
  bloodlust: number;
  severity: MadchenStrikeSeverity;
  title: string;
  lines: string[];
}

/** Bloodlust gates for the wound ladder. */
export const MADCHEN_STRIKE_SEVERITY_AT = { blood: 30, wound: 60, dismember: 85 } as const;

export const MADCHEN_STRIKE_SEVERITY_LABEL: Record<MadchenStrikeSeverity, string> = {
  miss: 'the knife misses',
  blood: 'a clean cut',
  wound: 'the blade bites deep',
  dismember: 'an arm comes off',
  decapitate: 'the head leaves the neck',
};

export function madchenStrikeSeverity(bloodlust: number, success: boolean): MadchenStrikeSeverity {
  if (!success) return 'miss';
  const b = Number.isFinite(bloodlust) ? bloodlust : 0;
  if (b >= MADCHEN_STRIKE_SEVERITY_AT.dismember) return 'decapitate';
  if (b >= MADCHEN_STRIKE_SEVERITY_AT.wound) return 'dismember';
  if (b >= MADCHEN_STRIKE_SEVERITY_AT.blood) return 'wound';
  return 'blood';
}

function sceneFor(
  killerName: string,
  victimName: string,
  victimKind: MadchenStrikeVictimKind,
  success: boolean,
  bloodlust: number,
  title: string,
  lines: string[]
): MadchenStrikeScene {
  const severity = madchenStrikeSeverity(bloodlust, success);
  return {
    id: `${killerName}|${victimName}|${success ? 'ok' : 'fail'}|${severity}|${bloodlust}`,
    killerName,
    victimName,
    victimKind,
    outcome: success ? 'success' : 'failure',
    bloodlust,
    severity,
    title,
    lines: [...lines, `Bloodlust ${bloodlust} · ${MADCHEN_STRIKE_SEVERITY_LABEL[severity]}`],
  };
}

/** The scene for an execution attempt (civilian, family, pet). */
export function madchenStrikeSceneForExecution(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  success: boolean
): MadchenStrikeScene | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return null;
  const target = madchenExecutionTargets(campaign, heirId).find((t) => t.id === targetId);
  const bloodlust = heir.madchen?.bloodlust ?? 0;
  const victimKind: MadchenStrikeVictimKind =
    !target
      ? 'unknown'
      : target.kind === 'heir' || target.kind === 'spouse'
        ? 'family'
        : target.kind === 'pet'
          ? 'pet'
          : 'citizen';
  const victimName = target?.name ?? 'the victim';
  const title = success
    ? victimKind === 'family'
      ? 'The house closes its own account'
      : victimKind === 'pet'
        ? 'A pet is not a person'
        : 'A name is struck from the street'
    : 'The blade goes wide';
  return sceneFor(heir.name, victimName, victimKind, success, bloodlust, title, [
    `${heir.name} → ${victimName}`,
    success ? 'The Mädchen walks away clean.' : 'The victim stumbles away; the Mädchen swears she will return.',
  ]);
}

/** The scene for a covert operation attempt (sabotage, bombing, assassination, …). */
export function madchenStrikeSceneForOperation(
  campaign: CampaignState,
  heirId: string,
  kind: MadchenOperationKind,
  targetId: string,
  success: boolean
): MadchenStrikeScene | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return null;
  const def = madchenOperationDef(kind);
  const nation = campaign.nations.find((n) => n.id === targetId);
  const victimName = nation?.name ?? def.label;
  const victimKind: MadchenStrikeVictimKind =
    kind === 'assassination' || kind === 'garrison_turn' || kind === 'spectacle_execution'
      ? 'authority'
      : 'citizen';
  const bloodlust = heir.madchen?.bloodlust ?? 0;
  const title = success ? `${def.label} — the Mädchen's work` : `${def.label} — the Mädchen returns empty-handed`;
  return sceneFor(heir.name, victimName, victimKind, success, bloodlust, title, [
    `${heir.name} → ${victimName} · ${def.label}`,
    success ? 'The deed is done before the watch turns the corner.' : 'The target lives, and the city will remember the attempt.',
  ]);
}
