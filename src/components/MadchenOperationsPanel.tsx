import { useState } from 'react';
import type { CampaignState } from '../game/types';
import { MADCHEN_TRAINING_CYCLES } from '../game/madchenEngine';
import {
  MADCHEN_OPERATIONS,
  madchenBloodlust,
  madchenBloodlustTier,
  madchenFirstBloodCycle,
  madchenHeat,
  madchenOperationReadiness,
  type MadchenOperationKind,
} from '../game/madchenOperations';
import { madchenBloodRites, nextMadchenBloodRite } from '../game/madchenBloodRites';

/**
 * The Mädchen's deeper game, below the House & Heirs roster: four drills give
 * her the blade, four bloods (slay + humiliation verdicts behind rising
 * bloodlust) make her Elite, then come sabotage, bombing and assassination.
 * All rules live in madchenBloodRites.ts / madchenOperations.ts; this panel
 * only shows the missions, their check marks and the launch button.
 */
export default function MadchenOperationsPanel({
  campaign,
  onExecute,
  onEnterBloodRite,
}: {
  campaign: CampaignState;
  onExecute: (heirId: string, kind: MadchenOperationKind, targetId: string) => { ok: boolean; message: string };
  onEnterBloodRite?: (heirId: string) => void;
}) {
  const girls = campaign.dynasty.heirs.filter((h) => h.madchen?.enrolled);
  const targets = campaign.nations.filter((n) => n.id !== 'imperium' && n.regulatorAlive);
  const [targetId, setTargetId] = useState<string>(targets[0]?.id ?? '');
  const [notice, setNotice] = useState('');
  if (girls.length === 0) return null;
  const chosenTarget = targets.some((n) => n.id === targetId) ? targetId : targets[0]?.id ?? '';
  return (
    <section data-testid="madchen-operations-panel" className="gothic-panel rounded-lg p-4 space-y-4 border border-[#5C3148]">
      <div data-testid="madchen-blood-rites" className="rounded border border-[#A46B3A] bg-[#18110D] p-3 space-y-3">
        <div>
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">The Four Bloods · Mädchen Missions to Elite</h3>
          <p className="text-[11px] text-[#C7B89D] mt-1">
            Four drills give her the blade. Four bloods make her <strong className="text-[#F5DBA0]">Mädchen · Elite</strong>:
            first blood against the Ludi&apos;s <strong>male Unterkind</strong>, then Second, Third and Fourth Blood,
            each demanding higher bloodlust with one more slay and one more humiliation. Drills stop at
            {' '}{MADCHEN_TRAINING_CYCLES}/{MADCHEN_TRAINING_CYCLES} until all four are sealed. Only an Elite may run sabotage, bombing and assassination.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {girls.map((heir) => {
            const missions = madchenBloodRites(heir);
            const next = nextMadchenBloodRite(heir);
            const sealed = missions.filter((m) => m.completed).length;
            const drills = Math.min(MADCHEN_TRAINING_CYCLES, heir.madchen?.trainingCycles ?? 0);
            const elite = Boolean(heir.madchen?.graduated);
            return (
              <div key={heir.id} data-testid={`madchen-blood-rite-missions-${heir.id}`} className="rounded border border-[#4D3A2C] bg-[#110E0C] p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-display text-xs text-[#F5DBA0]">{heir.name}</strong>
                  <span data-testid={`madchen-blood-rite-progress-${heir.id}`} className="font-mono-num text-[11px] text-[#F5DBA0]">Bloods {sealed}/4 · Drills {drills}/{MADCHEN_TRAINING_CYCLES}</span>
                  <span className={`ml-auto text-[10px] uppercase tracking-wider ${elite ? 'text-[#F5DBA0]' : 'text-[#B4A999]'}`}>{elite ? 'Mädchen · Elite' : next ? `Next: ${next.title}` : 'Drills pending'}</span>
                </div>
                <ol className="space-y-1.5 list-none">
                  {missions.map((mission) => (
                    <li
                      key={mission.id}
                      data-testid={`madchen-blood-rite-${mission.number}-${heir.id}`}
                      data-blood-rite-state={mission.completed ? 'sealed' : mission.active ? 'active' : 'locked'}
                      className={`rounded border px-2 py-1.5 ${mission.completed ? 'border-[#8E6B36] bg-[#252014]' : mission.active ? 'border-[#D4A44A] bg-[#1D1710]' : 'border-[#302A26] opacity-65'}`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-display uppercase tracking-wider">
                        <span className={mission.completed ? 'text-[#F5DBA0]' : mission.active ? 'text-[#FFE3AC]' : 'text-[#9D9184]'}>
                          {mission.completed ? '✓' : mission.locked ? '◇' : '◆'} {mission.number}. {mission.title}
                        </span>
                        <span className="ml-auto font-mono-num normal-case text-[10px] text-[#B4A999]">{mission.completed ? 'Sealed' : mission.active ? 'Active mission' : 'Locked'}</span>
                      </div>
                      <p className="text-[10px] leading-snug text-[#B9AC9A] mt-0.5">{mission.charge}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[10px] font-mono-num">
                        {mission.requirements.map((req) => (
                          <span key={req.label} className={req.met ? 'text-[#89D7A6]' : 'text-[#E6B58C]'} title={`${req.current} of ${req.required}`}>
                            {req.met ? '✓' : '○'} {req.label} <strong>{req.current}/{req.required}</strong>
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ol>
                {next && onEnterBloodRite && (
                  <button
                    type="button"
                    data-testid={`madchen-blood-rite-enter-${heir.id}`}
                    onClick={() => onEnterBloodRite(heir.id)}
                    className="w-full px-2.5 py-1.5 rounded border border-[#D4A44A] bg-[#3A2916] text-[#FFE3AC] text-[10px] font-display uppercase tracking-wider hover:bg-[#4C361B]"
                  >
                    {next.number === 1 ? 'To the sand · win First Blood' : `To the sand · seek ${next.title}`}
                  </button>
                )}
                {!next && !elite && (
                  <p className="text-[10px] text-[#B4A999]">All four bloods are sealed. Finish the remaining {Math.max(0, MADCHEN_TRAINING_CYCLES - drills)} drill(s) to become Elite.</p>
                )}
                {elite && <p className="text-[10px] text-[#89D7A6]">Four drills and four bloods: the operative ladder below is open.</p>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5]">Mädchen Dossier · From First Blood to the Knife</h3>
          <p className="text-[11px] text-[#B4A999] mt-1">
            Once she is Elite, each covert success spends bloodlust, raises her heat, and carries her to the next rung: sabotage, bombing, assassination.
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
                {firstBlood === null ? 'First blood: not yet — win the Ludi Unterkind bout' : `First blood: cycle ${firstBlood}`}
                {' · '}Heat {heat}/100 · {heir.madchen?.graduated ? 'Mädchen · Elite' : 'Drills ' + Math.min(MADCHEN_TRAINING_CYCLES, heir.madchen?.trainingCycles ?? 0) + '/4'}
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
                      title={ready.ok ? `${def.description} ${ready.reason}. ${def.bloodCost} bloodlust.` : ready.reason}
                      onClick={() => {
                        const res = onExecute(heir.id, def.kind, chosenTarget);
                        setNotice(res.message);
                      }}
                      className="px-2.5 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {def.label} · {def.cost} DA · {def.bloodCost} bloodlust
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
