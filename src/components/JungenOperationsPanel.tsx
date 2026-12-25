import { useState } from 'react';
import type {
  CampaignState,
  DynastyHeir,
  JungenMindRiteKind,
  JungenMissionMethod,
  SubstanceId,
} from '../game/types';
import {
  JUNGEN_DARKNESS_MAX,
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  JUNGEN_TRAINING_CYCLES,
  hasJungenPotential,
  heirJungenDarkness,
  jungenGraduationReady,
  jungenRankLabel,
} from '../game/jungenEngine';
import {
  jungenDoseOptions,
  jungenGangView,
  jungenGraduationHint,
  jungenRiteSteps,
  type JungenDoseOption,
  type JungenGangView,
} from '../game/jungenBoardUi';
import JungenMissionBoardPanel from './JungenMissionBoardPanel';
import SchoolStrikePanel, { type SchoolStrikeMethod, type SchoolStrikeResult } from './SchoolStrikePanel';
import { ThreadGlyph } from './ThreadGlyph';
import { JUNGEN_DARKNESS_GRADIENT, jungenTierColour } from '../game/jungenPalette';
import { jungenShadowTier } from '../game/jungenStory';

/**
 * Wave 110 / 116 — The Atlantis Jungen (the Concilium Umbrae), below the House &
 * Heirs roster. One Shadow Palette strip (the darkness die plus the two Junge
 * strike methods: Zersetzung and torture), collapsed ledgers for the drilled
 * sons and the candidate pool, the four ordered mind rites with the next-rite
 * button, the gang (max four), the black cabinet's dosing tray, and the
 * mission board for graduates. All rules live in jungenEngine.ts,
 * jungeTargetOps.ts, jungenOperations.ts and jungenMissionBoard.ts — this
 * panel only renders and calls back.
 */

export type JungenPanelResult = { ok: boolean; message: string } | void;

function JungenGangBlock({
  heir,
  gang,
  onAddJungenGangBrother,
  onNotice,
}: {
  heir: DynastyHeir;
  gang: JungenGangView;
  onAddJungenGangBrother?: (heirId: string, brotherId: string) => JungenPanelResult;
  onNotice: (message: string) => void;
}) {
  const [choice, setChoice] = useState('');
  const chosen = gang.eligible.some((e) => e.id === choice) ? choice : gang.eligible[0]?.id ?? '';
  return (
    <div data-testid={`jungen-gang-${heir.id}`} className="rounded border border-[#5c3a72]/50 bg-[#10121d] p-2 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-display uppercase tracking-wider text-[#22ccb8]">Gang</span>
        <span data-testid={`jungen-gang-count-${heir.id}`} className="ml-auto text-[10px] font-mono-num text-[#B4A999]">
          {gang.size}/{gang.max}
        </span>
      </div>
      <p data-testid={`jungen-gang-members-${heir.id}`} className="flex flex-wrap gap-1.5 text-[10px] text-[#C7B89D]">
        {gang.members.length > 0
          ? gang.members.map((member) => (
              <span
                key={member.id}
                data-testid={`jungen-gang-member-${member.id}`}
                className="px-1.5 py-0.5 rounded border border-[#5c3a72]/60 bg-[#10121d]"
              >
                {member.name}{member.rank === 'Not of the Jungen' ? '' : ` · ${member.rank}`}
              </span>
            ))
          : 'No brothers walk with him yet.'}
      </p>
      <p className="text-[10px] text-[#A39887]">A Junge walks with at most four brothers.</p>
      {onAddJungenGangBrother &&
        (gang.full ? (
          <p data-testid={`jungen-gang-full-${heir.id}`} className="text-[10px] text-[#ffcf78]">
            The gang is four strong — no fifth brother.
          </p>
        ) : gang.eligible.length === 0 ? (
          <p data-testid={`jungen-gang-none-${heir.id}`} className="text-[10px] text-[#A39887]">
            No other enrolled brother is free to join.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              data-testid={`jungen-gang-select-${heir.id}`}
              value={chosen}
              onChange={(ev) => setChoice(ev.target.value)}
              className="bg-[#10121d] border border-[#5c3a72]/60 rounded px-2 py-1 text-[#EAE1D0] text-[10px]"
            >
              {gang.eligible.map((brother) => (
                <option key={brother.id} value={brother.id}>
                  {brother.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid={`jungen-gang-add-${heir.id}`}
              disabled={!chosen}
              onClick={() => {
                const res = onAddJungenGangBrother(heir.id, chosen);
                if (res) onNotice(res.message);
              }}
              className="px-2.5 py-1 rounded border border-[#d4a44a] bg-[#10121d] text-[#d4a44a] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add brother
            </button>
          </div>
        ))}
    </div>
  );
}

function JungenDoseBlock({
  heir,
  options,
  onDoseJungeVice,
  onNotice,
}: {
  heir: DynastyHeir;
  options: JungenDoseOption[];
  onDoseJungeVice?: (heirId: string, substance: SubstanceId) => JungenPanelResult;
  onNotice: (message: string) => void;
}) {
  return (
    <div data-testid={`jungen-dose-${heir.id}`} className="rounded border border-[#5c3a72]/50 bg-[#10121d] p-2 space-y-1.5">
      <p className="text-[10px] font-display uppercase tracking-wider text-[#22ccb8]">
        The black cabinet · one dose a cycle
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {options.map((option) => (
          <button
            key={option.substance}
            type="button"
            data-testid={`jungen-dose-${option.substance}-${heir.id}`}
            data-dose-available={option.available ? 'true' : 'false'}
            disabled={!option.available || !onDoseJungeVice}
            title={
              option.reason ||
              `${option.label}: stock ${option.stock} · ${option.cost} DA · darkness +${option.darkness}, psyche ${option.psyche}, dependence +${option.dependence} — bends the ${option.rite} rite.`
            }
            onClick={() => {
              if (!onDoseJungeVice) return;
              const res = onDoseJungeVice(heir.id, option.substance);
              if (res) onNotice(res.message);
            }}
            className="px-2 py-1.5 rounded border border-[#5c3a72] bg-[#1e1d26] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed text-left"
          >
            <span className="block">
              {option.label} · +{option.darkness} darkness
            </span>
            <span className="block normal-case tracking-normal text-[9px] text-[#B4A999]">
              {option.usedThisCycle
                ? 'dosed this cycle'
                : option.stock <= 0
                  ? 'no stock'
                  : `${option.cost} DA · stock ${option.stock}`}{' '}
              · feeds {option.rite}
            </span>
          </button>
        ))}
      </div>
      <p className="text-[9px] text-[#A39887]">
        A dose raises his darkness and bends the next rite — the black cabinet's own price.
      </p>
    </div>
  );
}

function JungenCard({
  campaign,
  heir,
  onEnrollJungen,
  onTreatJungen,
  onPerformJungenRite,
  onAddJungenGangBrother,
  onDoseJungeVice,
  onNotice,
}: {
  campaign: CampaignState;
  heir: DynastyHeir;
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  onPerformJungenRite?: (heirId: string, kind: JungenMindRiteKind) => JungenPanelResult;
  onAddJungenGangBrother?: (heirId: string, brotherId: string) => JungenPanelResult;
  onDoseJungeVice?: (heirId: string, substance: SubstanceId) => JungenPanelResult;
  onNotice: (message: string) => void;
}) {
  const check = hasJungenPotential(heir);
  const enrolled = Boolean(heir.jungen?.enrolled);

  if (!enrolled) {
    return (
      <div
        data-testid={`jungen-heir-${heir.id}`}
        data-jungen-state="candidate"
        className="rounded border border-[#5c3a72]/60 bg-[#1e1d26] p-2.5 space-y-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-display text-xs text-[#EAE1D0]">{heir.name}</strong>
          <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">Son of the house</span>
          <span
            data-testid={`jungen-rank-${heir.id}`}
            className="ml-auto text-[10px] uppercase tracking-wider text-[#B4A999]"
          >
            {check.potential ? 'Candidate' : 'Not of the Jungen'}
          </span>
        </div>
        <p
          data-testid={`jungen-potential-reason-${heir.id}`}
          className={`text-[10px] leading-snug ${check.potential ? 'text-[#B9AC9A]' : 'text-[#ffcf78]'}`}
        >
          {check.reason}
        </p>
        {onEnrollJungen && (
          <button
            type="button"
            data-testid={`jungen-enrol-${heir.id}`}
            disabled={!check.potential}
            title={check.reason}
            onClick={() => {
              const res = onEnrollJungen(heir.id);
              if (res) onNotice(res.message);
            }}
            className="w-full px-2.5 py-1.5 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:bg-[#5c3a72] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Enrol in the Concilium Umbrae
          </button>
        )}
      </div>
    );
  }

  const darkness = heirJungenDarkness(heir);
  const drills = Math.min(JUNGEN_TRAINING_CYCLES, Math.max(0, heir.jungen?.trainingCycles ?? 0));
  const graduated = Boolean(heir.jungen?.graduated);
  const rank = jungenRankLabel(heir) ?? 'Junge';
  const sessions = Math.min(
    JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
    Math.max(0, heir.jungen?.psychiatristSessions ?? 0)
  );
  const atCap = sessions >= JUNGEN_PSYCHIATRIST_MAX_SESSIONS;
  const tier = jungenShadowTier(darkness);
  const tierColour = jungenTierColour(tier.id);
  const darknessPercent = Math.min(100, Math.max(0, (darkness / JUNGEN_DARKNESS_MAX) * 100));
  const pastThreshold = darkness >= JUNGEN_SHADOW_SEIZURE_THRESHOLD;
  const ops = Array.isArray(heir.jungen?.operations) ? heir.jungen!.operations : [];
  const steps = jungenRiteSteps(heir);
  const nextStep = steps.find((step) => step.next) ?? null;
  const hint = jungenGraduationHint(heir);
  const ready = jungenGraduationReady(heir);
  const gang = jungenGangView(campaign, heir.id);
  const doseOptions = jungenDoseOptions(campaign, heir.id);

  return (
    <div
      data-testid={`jungen-heir-${heir.id}`}
      data-jungen-state={graduated ? 'elite' : 'enrolled'}
      className="rounded border border-[#5c3a72]/60 bg-[#1e1d26] p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-display text-sm text-[#EAE1D0]">{heir.name}</strong>
        <span
          data-testid={`jungen-rank-${heir.id}`}
          className={`text-[10px] uppercase tracking-wider ${graduated ? 'text-[#22ccb8]' : 'text-[#B4A999]'}`}
        >
          {rank}
        </span>
        <span
          data-testid={`jungen-training-${heir.id}`}
          className="ml-auto font-mono-num text-[11px] text-[#C7B89D]"
        >
          Drills {drills}/{JUNGEN_TRAINING_CYCLES}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">Darkness</span>
        <span
          data-testid={`jungen-darkness-tier-${heir.id}`}
          data-tier={tier.id}
          className="inline-flex items-center gap-1 text-[10px] font-display uppercase tracking-wider text-[#C7B89D]"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: tierColour }}
          />
          {tier.label}
        </span>
        <span
          data-testid={`jungen-darkness-${heir.id}`}
          className="ml-auto text-[11px] font-mono-num"
          style={{ color: pastThreshold ? '#22ccb8' : '#EAE1D0' }}
        >
          {darkness}/{JUNGEN_DARKNESS_MAX}
        </span>
      </div>
      <div className="relative pt-4">
        <div
          data-testid={`jungen-darkness-bar-${heir.id}`}
          role="meter"
          aria-label={`${heir.name} darkness`}
          aria-valuemin={0}
          aria-valuemax={JUNGEN_DARKNESS_MAX}
          aria-valuenow={darkness}
          aria-valuetext={`${tier.label} · ${darkness}/${JUNGEN_DARKNESS_MAX}`}
          className="relative h-2 rounded bg-[#1e1d26] overflow-hidden"
        >
          <div
            data-testid={`jungen-darkness-fill-${heir.id}`}
            className="h-full transition-all"
            style={{ width: `${darknessPercent}%`, background: JUNGEN_DARKNESS_GRADIENT }}
          />
          {darkness > 0 && (
            <div
              data-testid={`jungen-darkness-sliver-${heir.id}`}
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-px bg-[#22ccb8]"
              style={{ left: `calc(${darknessPercent}% - 1px)` }}
            />
          )}
        </div>
        <div
          data-testid={`jungen-darkness-threshold-${heir.id}`}
          title={`Shadow seizure threshold ${JUNGEN_SHADOW_SEIZURE_THRESHOLD}`}
          className="pointer-events-none absolute top-0 -translate-x-1/2 drop-shadow-[0_1px_0_#04060b]"
          style={{ left: `${JUNGEN_SHADOW_SEIZURE_THRESHOLD}%` }}
        >
          <ThreadGlyph
            height={16}
            className="block"
            threadColor="#5c3a72"
            knotColor="#22ccb8"
            title={`The thread at ${JUNGEN_SHADOW_SEIZURE_THRESHOLD} — the shadow's seizure ceiling`}
          />
        </div>
      </div>
      <p className="text-[10px] font-mono-num text-[#A39887]">
        Threshold {JUNGEN_SHADOW_SEIZURE_THRESHOLD} —{' '}
        {pastThreshold ? 'the shadow is at the ledge: he seizes without leave.' : 'below the ledge, for now.'}
      </p>
      <div className="flex flex-wrap gap-1.5" data-testid={`jungen-mind-rites-${heir.id}`}>
        {steps.map((step) => (
          <span
            key={step.kind}
            data-testid={`jungen-mind-rite-${step.kind}-${heir.id}`}
            data-rite-state={step.sealed ? 'sealed' : 'unsealed'}
            data-rite-order={step.order}
            data-rite-rise={step.rise}
            title={`Rite ${step.order} of ${steps.length} · darkness +${step.rise}`}
            className={`px-1.5 py-0.5 rounded border text-[10px] font-display uppercase tracking-wider ${
              step.sealed
                ? 'border-[#22ccb8]/60 bg-[#10121d] text-[#22ccb8]'
                : step.next
                  ? 'border-[#5c3a72] bg-[#10121d] text-[#EAE1D0]'
                  : 'border-[#1e1d26] bg-[#10121d] text-[#9D9184]'
            }`}
          >
            {step.sealed ? '✓' : '◇'} {step.order}. {step.label} · {step.sealed ? 'sealed' : 'unsealed'} · +{step.rise}
          </span>
        ))}
      </div>
      {!graduated && nextStep && onPerformJungenRite && (
        <button
          type="button"
          data-testid={`jungen-rite-next-${heir.id}`}
          data-rite-kind={nextStep.kind}
          onClick={() => {
            const res = onPerformJungenRite(heir.id, nextStep.kind);
            if (res) onNotice(res.message);
          }}
          className="w-full px-2.5 py-1.5 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:bg-[#5c3a72]"
        >
          Seal the {nextStep.label} rite · darkness +{nextStep.rise}
        </button>
      )}
      {!graduated && hint && (
        <p
          data-testid={`jungen-graduation-hint-${heir.id}`}
          data-graduation-ready={ready ? 'true' : 'false'}
          className={`text-[10px] leading-snug ${ready ? 'text-[#22ccb8]' : 'text-[#A39887]'}`}
        >
          {hint}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span data-testid={`jungen-psychiatrist-${heir.id}`} className="text-[10px] font-mono-num text-[#B4A999]">
          Psychiatrist sessions {sessions}/{JUNGEN_PSYCHIATRIST_MAX_SESSIONS}
        </span>
      </div>
      {onTreatJungen && (
        <button
          type="button"
          data-testid={`jungen-treat-${heir.id}`}
          disabled={atCap}
          title={
            atCap
              ? `The psychiatrist has spent ${JUNGEN_PSYCHIATRIST_MAX_SESSIONS} sessions on ${heir.name} — the root cannot be reached.`
              : 'A psychiatrist session eases the darkness by d6+3 (up to four sessions).'
          }
          onClick={() => {
            const res = onTreatJungen(heir.id);
            if (res) onNotice(res.message);
          }}
          className="w-full px-2.5 py-1 rounded border border-[#5c3a72] bg-[#1e1d26] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Psychiatrist session
        </button>
      )}
      {graduated && (
        <p data-testid={`jungen-graduated-${heir.id}`} className="text-[10px] text-[#22ccb8]">
          Four mind drills and all four mind rites sealed — Junge · Elite of the Concilium Umbrae.
        </p>
      )}
      <JungenGangBlock
        heir={heir}
        gang={gang}
        onAddJungenGangBrother={onAddJungenGangBrother}
        onNotice={onNotice}
      />
      <JungenDoseBlock heir={heir} options={doseOptions} onDoseJungeVice={onDoseJungeVice} onNotice={onNotice} />
      {ops.length > 0 && (
        <p className="text-[10px] text-[#A39887] font-mono-num">
          Ops: {ops.slice(-4).map((o) => `${o.kind} ${o.success ? '✓' : '✗'} ${o.targetName}`).join(' · ')}
        </p>
      )}
    </div>
  );
}

export default function JungenOperationsPanel({
  campaign,
  onEnrollJungen,
  onTreatJungen,
  onRollJungeDarkness,
  onJungeStrike,
  onPerformJungenRite,
  onAddJungenGangBrother,
  onDoseJungeVice,
  onEnsureJungenMissionBoard,
  onOutbidJungenMission,
  onResolveJungenMission,
}: {
  campaign: CampaignState;
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  /** Wave 114 / 116 — roll the Jungen darkness die (6–12; any enrolled Junge, repeatable within the cycle). */
  onRollJungeDarkness?: (heirId: string) => void;
  /** Wave 114 / 116 — order a strike: the Jungen answer only Zersetzung and torture, and only a Junge · Elite may strike. */
  onJungeStrike?: (heirId: string, targetId: string, method: SchoolStrikeMethod) => SchoolStrikeResult;
  /** Wave 116 — seal the next mind rite in the fixed order (performJungenRite). */
  onPerformJungenRite?: (heirId: string, kind: JungenMindRiteKind) => JungenPanelResult;
  /** Wave 116 — add an enrolled brother to a Junge's gang (max four). */
  onAddJungenGangBrother?: (heirId: string, brotherId: string) => JungenPanelResult;
  /** Wave 116 — dose a Junge from the black cabinet (doseJungeVice). */
  onDoseJungeVice?: (heirId: string, substance: SubstanceId) => JungenPanelResult;
  /** Wave 116 — write this cycle's mission board to the save (ensureJungenMissionBoard). */
  onEnsureJungenMissionBoard?: (jungeId: string) => JungenPanelResult;
  /** Wave 116 — sweeten one petition so it jumps the queue (outbidJungenMission). */
  onOutbidJungenMission?: (jungeId: string, missionId: string) => JungenPanelResult;
  /** Wave 116 — answer the leading petition with a method for every target (resolveJungenMission). */
  onResolveJungenMission?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenPanelResult;
}) {
  const [notice, setNotice] = useState('');
  const boys = campaign.dynasty.heirs.filter((h) => h.gender === 'male');
  const enrolled = boys.filter((b) => b.jungen?.enrolled);
  const candidates = boys.filter((b) => !b.jungen?.enrolled);
  if (boys.length === 0) return null;
  return (
    <section
      data-testid="jungen-panel"
      className="gothic-panel rounded-lg p-4 space-y-3 border border-[#5c3a72] bg-[#10121d]"
    >
      <div>
        <div className="flex items-center gap-2">
          <ThreadGlyph
            height={18}
            className="shrink-0"
            threadColor="#5c3a72"
            knotColor="#22ccb8"
            title="The thread: closed eye, needle and knot"
          />
          <h3 className="font-display text-sm uppercase tracking-wider text-[#EAE1D0]">
            The Concilium Umbrae · Atlantis Jungen
          </h3>
        </div>
        <p className="text-[11px] text-[#C7B89D] mt-1">
          A son of mind is taken into the shadow council and drilled in the mind. Four cycles of drills and four
          mind rites — <strong className="text-[#22ccb8]">Zersetzung, torture, interrogation, splicing</strong>, sealed
          in that order — make him <strong className="text-[#22ccb8]">Junge · Elite</strong>. Every rite raises his
          darkness; at {JUNGEN_SHADOW_SEIZURE_THRESHOLD} the shadow takes him and he breaks a mind without your leave.
          Only an Elite may strike, and the Concilium's two blades answer:{' '}
          <strong className="text-[#22ccb8]">Zersetzung and torture</strong>. A graduate may also answer the petitions
          of the mission board.
        </p>
      </div>
      {notice && (
        <p data-testid="jungen-panel-notice" className="text-xs text-[#EAE1D0] border-l-2 border-[#22ccb8] pl-2">
          {notice}
        </p>
      )}
      {onJungeStrike && enrolled.length > 0 && (
        <SchoolStrikePanel school="jungen" campaign={campaign} onStrike={onJungeStrike} onRollDie={onRollJungeDarkness} />
      )}
      {enrolled.length > 0 && (
        <details data-testid="jungen-shadow-work" className="rounded border border-[#5c3a72]/60 bg-[#10121d] p-2">
          <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#22ccb8]">
            🕯 Shadow work · {enrolled.length} drilled son{enrolled.length === 1 ? '' : 's'}
          </summary>
          <div className="grid gap-3 lg:grid-cols-2 mt-2">
            {enrolled.map((heir) => (
              <JungenCard
                key={heir.id}
                campaign={campaign}
                heir={heir}
                onEnrollJungen={onEnrollJungen}
                onTreatJungen={onTreatJungen}
                onPerformJungenRite={onPerformJungenRite}
                onAddJungenGangBrother={onAddJungenGangBrother}
                onDoseJungeVice={onDoseJungeVice}
                onNotice={setNotice}
              />
            ))}
          </div>
        </details>
      )}
      {candidates.length > 0 && (
        <details
          data-testid="jungen-candidates"
          open={enrolled.length === 0}
          className="rounded border border-[#5c3a72]/60 bg-[#10121d] p-2"
        >
          <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#EAE1D0]">
            Sons of the house · {candidates.length} candidate{candidates.length === 1 ? '' : 's'}
          </summary>
          <div className="grid gap-3 lg:grid-cols-2 mt-2">
            {candidates.map((heir) => (
              <JungenCard
                key={heir.id}
                campaign={campaign}
                heir={heir}
                onEnrollJungen={onEnrollJungen}
                onTreatJungen={onTreatJungen}
                onPerformJungenRite={onPerformJungenRite}
                onAddJungenGangBrother={onAddJungenGangBrother}
                onDoseJungeVice={onDoseJungeVice}
                onNotice={setNotice}
              />
            ))}
          </div>
        </details>
      )}
      <JungenMissionBoardPanel
        campaign={campaign}
        onEnsureJungenMissionBoard={onEnsureJungenMissionBoard}
        onOutbidJungenMission={onOutbidJungenMission}
        onResolveJungenMission={onResolveJungenMission}
      />
    </section>
  );
}
