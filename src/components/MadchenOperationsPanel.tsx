import { useState } from 'react';
import type { CampaignState } from '../game/types';
import {
  MADCHEN_OPERATIONS,
  madchenBloodlust,
  madchenBloodlustTier,
  madchenFirstBloodCycle,
  madchenHeat,
  madchenOperationReadiness,
  type MadchenOperationKind,
} from '../game/madchenOperations';

/**
 * The Mädchen's deeper game, below the House & Heirs roster: the meter won on
 * the sand, then the cell's ladder of sabotage, bombing and assassination.
 * All numbers come from madchenOperations.ts; this panel only asks and reports.
 */
export default function MadchenOperationsPanel({
  campaign,
  onExecute,
}: {
  campaign: CampaignState;
  onExecute: (heirId: string, kind: MadchenOperationKind, targetId: string) => { ok: boolean; message: string };
}) {
  const girls = campaign.dynasty.heirs.filter((h) => h.madchen?.enrolled);
  const targets = campaign.nations.filter((n) => n.id !== 'imperium' && n.regulatorAlive);
  const [targetId, setTargetId] = useState<string>(targets[0]?.id ?? '');
  const [notice, setNotice] = useState('');
  if (girls.length === 0) return null;
  const chosenTarget = targets.some((n) => n.id === targetId) ? targetId : targets[0]?.id ?? '';
  return (
    <section data-testid="madchen-operations-panel" className="gothic-panel rounded-lg p-4 space-y-3 border border-[#5C3148]">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5]">Mädchen Dossier · From First Blood to the Knife</h3>
          <p className="text-[11px] text-[#B4A999] mt-1">
            A graduated Mädchen must first win in the arena to open her bloodlust ledger. Each covert success
            spends bloodlust, raises her heat, and carries her to the next rung: sabotage, bombing, assassination.
          </p>
        </div>
        <label className="ml-auto text-[11px] text-[#C89B54] font-display uppercase tracking-wider">
          Target&nbsp;
          <select
            data-testid="madchen-op-target"
            value={chosenTarget}
            onChange={(ev) => setTargetId(ev.target.value)}
            className="bg-[#120F14] border border-[#4A3E33] rounded px-2 py-1 text-[#EAE1D0] text-xs"
          >
            {targets.map((n) => (
              <option key={n.id} value={n.id}>{n.name} · {n.regulatorName}</option>
            ))}
          </select>
        </label>
      </div>
      {notice && <p data-testid="madchen-op-notice" className="text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-2">{notice}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {girls.map((heir) => {
          const value = madchenBloodlust(heir);
          const tier = madchenBloodlustTier(value);
          const firstBlood = madchenFirstBloodCycle(heir);
          const heat = madchenHeat(heir);
          const ops = heir.madchen?.operations ?? [];
          return (
            <div key={heir.id} className="rounded border border-[#3A2B36] bg-[#130F16] p-3 space-y-2">
              <div className="flex items-center gap-2">
                <strong className="font-display text-sm text-[#EAE1D0]">{heir.name}</strong>
                <span className="text-[10px] uppercase tracking-wider" style={{ color: tier.colour }}>{tier.label}</span>
                <span className="ml-auto text-[11px] font-mono-num" style={{ color: tier.colour }} data-testid={`madchen-bloodlust-value-${heir.id}`}>{value}/100</span>
              </div>
              <div className="h-2 rounded bg-[#261E23] overflow-hidden" aria-hidden="true">
                <div className="h-full transition-all" style={{ width: `${value}%`, background: tier.colour }} />
              </div>
              <p className="text-[10px] text-[#A39887] font-mono-num">
                {firstBlood === null ? 'First blood: not yet — win an arena bout' : `First blood: cycle ${firstBlood}`}
                {' · '}Heat {heat}/100 · {heir.madchen?.graduated ? 'Graduated' : 'In training'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MADCHEN_OPERATIONS.map((def) => {
                  const ready = madchenOperationReadiness(campaign, heir.id, def.kind, chosenTarget);
                  return (
                    <button
                      key={def.kind}
                      type="button"
                      data-testid={`madchen-op-${def.kind}-${heir.id}`}
                      disabled={!ready.ok}
                      title={ready.ok ? `${def.description} ${ready.reason}.` : ready.reason}
                      onClick={() => {
                        const res = onExecute(heir.id, def.kind, chosenTarget);
                        setNotice(res.message);
                      }}
                      className="px-2.5 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {def.label} · {def.cost} DA
                    </button>
                  );
                })}
              </div>
              {ops.length > 0 && (
                <p className="text-[10px] text-[#A39887] font-mono-num">
                  Ops: {ops.slice(-4).map((o) => `${o.kind} ${o.success ? '✓' : '✗'} ${o.targetName}`).join(' · ')}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
