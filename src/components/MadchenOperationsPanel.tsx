import { useState } from 'react';
import type { CampaignState, MadchenDisciplineId } from '../game/types';
import { MADCHEN_TRAINING_CYCLES } from '../game/madchenEngine';
import {
  MADCHEN_DISCIPLINE_DEFS,
  MADCHEN_DISCIPLINES,
  madchenDisciplineLevel,
  madchenDisciplinesForHeir,
} from '../game/madchenTraining';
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
import {
  madchenExecutionReadiness,
  madchenExecutionTargets,
  type MadchenExecutionTarget,
} from '../game/madchenExecutions';

/**
 * The Mädchen's deeper game, below the House & Heirs roster — Wave 114 keeps
 * it compact: one slim card per girl (tier, bloodlust ledger, the 6–12 die,
 * First Blood status), then three collapsed ledgers: the Four Bloods, the
 * operation ladder (sabotage, bombing, assassination) and her executions.
 * The Strike Palette itself (Mädchen: assassinate + humiliate; Jungen: torture
 * + Zersetzung) lives in SchoolStrikePanel. All rules live in
 * madchenBloodRites.ts / madchenOperations.ts / madchenExecutions.ts; this
 * panel only shows the missions, their check marks and the launch buttons.
 * Wave 118 adds the per-heir training focus: the four disciplines of
 * madchenTraining.ts, chosen in the heir's card and passed in by the parent.
 */
export default function MadchenOperationsPanel({
  campaign,
  onExecute,
  onEnterBloodRite,
  onRollBloodlust,
  onExecuteExecution,
  madchenTrainingFocus,
  onSetMadchenTrainingFocus,
}: {
  campaign: CampaignState;
  onExecute: (heirId: string, kind: MadchenOperationKind, targetId: string) => { ok: boolean; message: string };
  onEnterBloodRite?: (heirId: string) => void;
  onRollBloodlust?: (heirId: string) => void;
  onExecuteExecution?: (heirId: string, targetId: string) => { ok: boolean; message: string };
  /** Wave 118 — per-heir training focus; falls back to the heir's own saved focus, then gladius. */
  madchenTrainingFocus?: Partial<Record<string, MadchenDisciplineId>>;
  onSetMadchenTrainingFocus?: (heirId: string, discipline: MadchenDisciplineId) => void;
}) {
  const girls = campaign.dynasty.heirs.filter((h) => h.madchen?.enrolled);
  const targets = campaign.nations.filter((n) => n.id !== 'imperium' && n.regulatorAlive);
  const [targetId, setTargetId] = useState<string>(targets[0]?.id ?? '');
  const [notice, setNotice] = useState('');
  if (girls.length === 0) return null;
  const chosenTarget = targets.some((n) => n.id === targetId) ? targetId : targets[0]?.id ?? '';
  return (
    <section data-testid="madchen-operations-panel" className="gothic-panel rounded-lg p-4 space-y-3 border border-[#5C3148]">
      <div>
        <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5]">Atlantis Mädchen · The House of the Blade</h3>
        <p className="text-[11px] text-[#B4A999] mt-1">
          Four drills teach her the blade; four sealed bloods make her <strong className="text-[#F5DBA0]">Mädchen · Elite</strong>.
          Until then she may execute anyone the bloodlust allows — citizens, beasts, pets, family, the psychiatrist himself.{' '}
          An Elite answers with the two Mädchen blades:{' '}
          <strong className="text-[#E6C7F5]">assassinate and humiliate</strong> (the Jungen hold torture and Zersetzung).
        </p>
      </div>
      <div className="space-y-2">
        {girls.map((heir) => {
          const value = madchenBloodlust(heir);
          const tier = madchenBloodlustTier(value);
          const firstBlood = madchenFirstBloodCycle(heir);
          const heat = madchenHeat(heir);
          const levels = madchenDisciplinesForHeir(heir);
          const focus = madchenTrainingFocus?.[heir.id] ?? heir.madchen?.trainingFocus ?? 'gladius';
          const focusDef = MADCHEN_DISCIPLINE_DEFS[focus];
          return (
            <div key={heir.id} className="rounded border border-[#3A2B36] bg-[#130F16] p-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-display text-xs text-[#EAE1D0]">{heir.name}</strong>
                <span className="text-[10px] uppercase tracking-wider" style={{ color: tier.colour }}>{tier.label}</span>
                <span className="ml-auto text-[11px] font-mono-num" style={{ color: tier.colour }} data-testid={`madchen-bloodlust-value-${heir.id}`}>{value}/100</span>
              </div>
              <div className="h-1.5 rounded bg-[#261E23] overflow-hidden" aria-hidden="true">
                <div className="h-full transition-all" style={{ width: `${value}%`, background: tier.colour }} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] text-[#A39887] font-mono-num">
                  {firstBlood === null ? 'First blood: not yet — win the Ludi Unterkind bout' : `First blood: cycle ${firstBlood}`}
                  {' · '}Heat {heat}/100 · {heir.madchen?.graduated ? 'Mädchen · Elite' : 'Drills ' + Math.min(MADCHEN_TRAINING_CYCLES, heir.madchen?.trainingCycles ?? 0) + '/4'}
                </p>
                {onRollBloodlust && (
                  <button
                    type="button"
                    data-testid={`madchen-bloodlust-roll-${heir.id}`}
                    disabled={firstBlood === null}
                    title={
                      firstBlood === null
                        ? 'Win First Blood before her hunger wakes.'
                        : 'Roll the same 6–12 bloodlust die as a cycle advance. Does not advance training — Elite still needs four cycles.'
                    }
                    onClick={() => onRollBloodlust(heir.id)}
                    className="ml-auto px-2.5 py-1 rounded border border-[#7A5630] bg-[#231710] text-[#F5DBA0] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    🎲 Bloodlust roll · +6–12
                  </button>
                )}
              </div>
              {onSetMadchenTrainingFocus && (
                <div
                  role="group"
                  aria-label={`${heir.name} training focus`}
                  data-testid={`madchen-focus-group-${heir.id}`}
                  className="rounded border border-[#3A2B36] bg-[#18121B] px-2 py-1.5 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">Training focus</span>
                    {MADCHEN_DISCIPLINES.map((discipline) => {
                      const def = MADCHEN_DISCIPLINE_DEFS[discipline];
                      const selected = focus === discipline;
                      return (
                        <button
                          key={discipline}
                          type="button"
                          data-testid={`madchen-focus-${discipline}-${heir.id}`}
                          aria-pressed={selected}
                          title={`${def.boon} Level ${madchenDisciplineLevel(heir, discipline)}/4.`}
                          onClick={() => onSetMadchenTrainingFocus(heir.id, discipline)}
                          className={`px-2 py-0.5 rounded border text-[10px] font-display tracking-wide ${selected ? 'border-[#D4A44A] bg-[#2D2415] text-[#FFE3AC]' : 'border-[#3A2B36] bg-[#130F16] text-[#B4A999] hover:border-[#7A5630]'}`}
                        >
                          {def.label} · {levels[discipline]}/4
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] leading-snug text-[#9D9184]">
                    {heir.madchen?.graduated
                      ? `Her focus is spent: ${focusDef.label} — ${focusDef.boon}`
                      : `Each cycle she advances her chosen focus. ${focusDef.label}: ${focusDef.boon}`}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {notice && <p data-testid="madchen-op-notice" className="text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-2">{notice}</p>}
      <details data-testid="madchen-blood-rites" className="rounded border border-[#A46B3A] bg-[#18110D] p-2">
        <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#F5DBA0]">
          📜 The Four Bloods · Mädchen missions to Elite
        </summary>
        <div className="space-y-3 mt-2">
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
                  {elite && <p className="text-[10px] text-[#89D7A6]">Four drills and four bloods: the operation ladder below is open.</p>}
                </div>
              );
            })}
          </div>
        </div>
      </details>
      <details data-testid="madchen-op-ladder" className="rounded border border-[#3A2B36] bg-[#0F0C12] p-2">
        <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#E6C7F5]">
          🗡 The operation ladder · sabotage, bombing, assassination
        </summary>
        <div className="space-y-3 mt-2">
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
          <div className="grid gap-3 md:grid-cols-2">
            {girls.map((heir) => {
              const value = madchenBloodlust(heir);
              const firstBlood = madchenFirstBloodCycle(heir);
              const ops = heir.madchen?.operations ?? [];
              const succeeded = (kind: MadchenOperationKind) =>
                ops.some((o) => o.kind === kind && o.success && o.targetId === chosenTarget);
              // The first rung of this target that has not been sealed yet. Its
              // readiness reason is the engine's own, so the board and the button
              // can never disagree about why the ladder is blocked.
              const nextRung = targets.length > 0 ? MADCHEN_OPERATIONS.find((def) => !succeeded(def.kind)) : undefined;
              const nextRungReady = nextRung
                ? madchenOperationReadiness(campaign, heir.id, nextRung.kind, chosenTarget)
                : undefined;
              const feedShortfall =
                nextRung && nextRungReady && !nextRungReady.ok &&
                !!heir.madchen?.graduated && firstBlood !== null && value < nextRung.bloodCost
                  ? nextRung
                  : undefined;
              return (
                <div key={heir.id} className="rounded border border-[#3A2B36] bg-[#130F16] p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <strong className="font-display text-sm text-[#EAE1D0]">{heir.name}</strong>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {MADCHEN_OPERATIONS.map((def) => {
                      const ready = madchenOperationReadiness(campaign, heir.id, def.kind, chosenTarget);
                      // A rung already sealed on this target is not "blocked": its
                      // readiness line would only quote a bloodlust price for work
                      // that is done. It stays shut and says so in its own words.
                      const done = succeeded(def.kind);
                      // Only the first unsealed rung is "the next rung": it alone
                      // carries a visible refusal. Rungs beyond it are not offered
                      // until their predecessor is sealed, so they stay silent.
                      const isNextRung = nextRung?.kind === def.kind;
                      const blocked = isNextRung && !done && !ready.ok;
                      const reasonId = `madchen-op-reason-${def.kind}-${heir.id}`;
                      return (
                        <div key={def.kind} className="space-y-1">
                          <button
                            type="button"
                            data-testid={`madchen-op-${def.kind}-${heir.id}`}
                            disabled={done || !ready.ok}
                            aria-describedby={blocked ? reasonId : undefined}
                            title={
                              done
                                ? `${def.label} is already sealed on this target.`
                                : ready.ok
                                  ? `${def.description} ${ready.reason}. ${def.bloodCost} bloodlust.`
                                  : ready.reason
                            }
                            onClick={() => {
                              const res = onExecute(heir.id, def.kind, chosenTarget);
                              setNotice(res.message);
                            }}
                            className="w-full px-2.5 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {done ? `✓ ${def.label} · sealed` : `${def.label} · ${def.cost} DA · ${def.bloodCost} bloodlust`}
                          </button>
                          {done ? (
                            <p
                              data-testid={`madchen-op-sealed-${def.kind}-${heir.id}`}
                              className="text-[10px] leading-snug text-[#8FCFA8]"
                            >
                              Sealed on this target — no second strike needed.
                            </p>
                          ) : blocked ? (
                            // A touchscreen has no hover: the engine's refusal must
                            // be readable text, not a title tooltip only.
                            <p
                              id={reasonId}
                              data-testid={`madchen-op-reason-${def.kind}-${heir.id}`}
                              className="text-[10px] leading-snug text-[#E6B58C]"
                            >
                              {ready.reason}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                  {feedShortfall && (
                    <div
                      data-testid={`madchen-op-hunger-${heir.id}`}
                      className="rounded border border-[#6E5327] bg-[#1A1410] px-2.5 py-2 space-y-1"
                    >
                      <p className="text-[10px] leading-snug text-[#B9AC9A]">
                        Her hunger rises with each cycle — the arena only eases it. {feedShortfall.label} opens at{' '}
                        {feedShortfall.bloodCost} bloodlust (has {value}).
                      </p>
                    </div>
                  )}
                  {ops.length > 0 && (
                    <p className="text-[10px] text-[#A39887] font-mono-num">
                      Ops: {ops.slice(-4).map((o) => `${o.kind} ${o.success ? '✓' : '✗'} ${o.targetName}`).join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </details>
      {onExecuteExecution &&
        girls.map((heir) => (
          <details
            key={`exec-${heir.id}`}
            data-testid={`madchen-executions-${heir.id}`}
            className="rounded border border-[#5C3148] bg-[#0F0C12] p-2"
          >
            <summary className="cursor-pointer text-[10px] font-display uppercase tracking-wider text-[#E6C7F5]">
              Executions · anyone is fair game — bloodlust decides
            </summary>
            <p className="text-[10px] leading-snug text-[#B4A999] mt-1">
              Citizens at 30 · pets at 45 · family at 60 bloodlust. No Elite rank needed — only her hunger.
            </p>
            <ul className="mt-1 space-y-1 list-none">
              {madchenExecutionTargets(campaign, heir.id).map((t: MadchenExecutionTarget) => {
                const ready = madchenExecutionReadiness(campaign, heir.id, t.id);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      data-testid={`madchen-exec-${t.id}-${heir.id}`}
                      disabled={!ready.ok}
                      title={ready.ok ? `${ready.reason} · ${t.name} · ${t.detail}` : ready.reason}
                      onClick={() => {
                        const res = onExecuteExecution(heir.id, t.id);
                        setNotice(res.message);
                      }}
                      className="w-full text-left px-2 py-1 rounded border border-[#3A2B36] bg-[#161018] text-[10px] text-[#D9C2E0] hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {t.name} <span className="opacity-70">· {t.detail} · {t.bloodlust} bloodlust</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {(() => {
              const locked = madchenExecutionTargets(campaign, heir.id)
                .map((t) => ({ name: t.name, ready: madchenExecutionReadiness(campaign, heir.id, t.id) }))
                .find((t) => !t.ready.ok);
              return locked ? (
                <p
                  data-testid={`madchen-exec-refusal-${heir.id}`}
                  className="text-[10px] leading-snug text-[#C9A85A] mt-1"
                >
                  {locked.name}: {locked.ready.reason}
                </p>
              ) : null;
            })()}
          </details>
        ))}
    </section>
  );
}
