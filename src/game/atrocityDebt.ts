/**
 * Debitum Cruentum — the deferred-consequence queue. Wicked acts plant an
 * "atrocity debt" that does not hurt immediately but comes due one or more
 * cycles later, when the families, the missing and the wronged remember.
 *
 * The queue can settle all six reprisal families (`torture`, `purge`,
 * `eugenics`, `slavery`, `propaganda`, `betrayal`) with typed reprisals;
 * `settleAtrocityDebt` handles every kind. Current depositors are coercive
 * interrogation (`tortureEngine`), eugenics culls (`eugenicsEngine`) and slave
 * killing (`slaveEconomyEngine`); purge, propaganda and betrayal are settled
 * by the queue whenever future call sites deposit them.
 *
 * This is the evil-path mirror of the good path's maintenance obligations:
 * virtue must be funded every cycle or it decays; vice accrues silently and
 * then cashes in all at once as reprisal.
 */
import type { AtrocityDebtEntry, CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe 0 so forged or corrupt saves cannot poison the economy. */
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export type AtrocityKind = AtrocityDebtEntry['kind'];

/**
 * Queue a deferred consequence. `severity` is clamped to 0..100; a harsher act
 * both lands harder and comes due sooner (never before the very next cycle).
 */
export function depositAtrocityDebt(
  campaign: CampaignState,
  kind: AtrocityKind,
  severity: number,
  label: string
): CampaignState {
  const sev = clamp(num(severity), 0, 100);
  const debts = campaign.atrocityDebts ?? [];
  const entry: AtrocityDebtEntry = {
    id: `atrocity_${campaign.cycle}_${kind}_${debts.length}`,
    kind,
    severity: sev,
    dueCycle: campaign.cycle + 1 + Math.floor(sev / 40),
    label,
  };
  return { ...campaign, atrocityDebts: [...debts, entry] };
}

/**
 * Resolve every debt whose due cycle has arrived, applying a TYPED reprisal and
 * removing the entry. Returns the new state plus a human-readable reprisal line
 * per triggered debt (empty when nothing is due).
 */
export function settleAtrocityDebt(campaign: CampaignState): {
  state: CampaignState;
  reprisals: string[];
} {
  const debts = campaign.atrocityDebts ?? [];
  const due = debts.filter((d) => num(d.dueCycle) <= num(campaign.cycle));
  const remaining = debts.filter((d) => num(d.dueCycle) > num(campaign.cycle));

  let oppositionPower = num(campaign.oppositionPower);
  let imperialSuspicion = num(campaign.imperialSuspicion);
  let spouseState = campaign.spouseState ?? null;
  const reprisals: string[] = [];

  for (const entry of due) {
    const sev = clamp(num(entry.severity), 0, 100);
    switch (entry.kind) {
      case 'torture':
        oppositionPower += Math.round(sev / 4);
        imperialSuspicion += Math.round(sev / 10);
        reprisals.push('A torture debt came due: the families remember.');
        break;
      case 'purge':
        oppositionPower += Math.round(sev / 3);
        if (spouseState) {
          spouseState = {
            ...spouseState,
            grievance: clamp(num(spouseState.grievance) + Math.round(sev / 2), 0, 100),
          };
        }
        reprisals.push('A purge debt came due: the disappeared are mourned in the streets.');
        break;
      case 'eugenics':
        oppositionPower += Math.round(sev / 4);
        reprisals.push('An eugenics debt came due: the culled are remembered as martyrs.');
        break;
      case 'slavery':
        oppositionPower += Math.round(sev / 5);
        reprisals.push('A slavery debt came due: the chained rise in rumor and revolt.');
        break;
      case 'propaganda':
        imperialSuspicion += Math.round(sev / 6);
        reprisals.push('A propaganda debt came due: the lies curdle into suspicion.');
        break;
      case 'betrayal':
        oppositionPower += Math.round(sev / 2);
        reprisals.push('A betrayal debt came due: allies no longer trust your word.');
        break;
    }
  }

  const state: CampaignState = {
    ...campaign,
    oppositionPower: clamp(Math.round(oppositionPower), 0, 100),
    imperialSuspicion: clamp(Math.round(imperialSuspicion), 0, 100),
    spouseState,
    atrocityDebts: remaining,
  };
  return { state, reprisals };
}
