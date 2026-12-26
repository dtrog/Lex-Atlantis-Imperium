import { useState } from 'react';
import type { CycleDigest } from './CycleLedgerDigest';
import type {
  CampaignState,
  DynastyHeir,
  JungenMindRiteKind,
  JungenMissionMethod,
  SubstanceId,
} from '../game/types';
import {
  JUNGEN_DARKNESS_MAX,
  JUNGEN_HEAT_COOL_PER_CYCLE,
  JUNGEN_PSYCHIATRIST_FEE_DA,
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  JUNGEN_SPLICE_MUTAGENS,
  JUNGEN_TRAINING_CYCLES,
  hasJungenPotential,
  heirJungenDarkness,
  jungeHeatBill,
  jungenGraduationReady,
  jungenHeatLedgerLine,
  jungenInterrogationBookedLabel,
  jungenInterrogationYieldLabel,
  jungenInterrogationYieldScale,
  jungenLedgerSonLine,
  jungenPsychiatristLedgerLine,
  jungenRankLabel,
  jungenRiteTargets,
  jungenSpliceDonors,
  type JungenRiteProof,
  type JungenRiteTarget,
} from '../game/jungenEngine';
import {
  jungenDoseOptions,
  jungenGangView,
  jungenGraduationHint,
  jungenRiteSteps,
  type JungenDoseOption,
  type JungenGangView,
  type JungenRiteStep,
} from '../game/jungenBoardUi';
import JungenMissionBoardPanel from './JungenMissionBoardPanel';
import type { JungenMissionEvent } from '../game/jungenAudio';
import SchoolStrikePanel, {
  type SchoolStrikeMethod,
  type SchoolStrikeOptions,
  type SchoolStrikeResult,
} from './SchoolStrikePanel';
import { ThreadGlyph } from './ThreadGlyph';
import { JUNGEN_DARKNESS_GRADIENT, jungenTierColour } from '../game/jungenPalette';
import { jungenLedgerShareLine, jungenShadowTier } from '../game/jungenStory';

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

const JUNGE_RITE_TARGET_KIND_LABEL: Record<string, string> = {
  citizen: 'Citizen',
  beast: 'Beast',
  pet: 'Pet',
  heir: 'Family',
  spouse: 'Consort',
  psychiatrist: 'Household',
  prisoner: 'Prisoner',
  slave: 'Slave',
  guard: 'Guard',
};

const RITE_SELECT_CLASS =
  'w-full rounded border border-[#5c3a72] bg-[#1e1d26] px-1.5 py-1 text-[10px] text-[#EAE1D0] disabled:opacity-40';

function jungeRiteTargetKey(target: JungenRiteTarget): string {
  return target.kind + ':' + target.id;
}

/**
 * Wave 118 — a mind rite is sealed on a real target, not a mirror drill.
 * The picker gathers the proof the engine checks (a named target / prisoner /
 * donor + subject + mutagen) and only then enables the next-rite button.
 */
function JungeRiteProofPicker({
  campaign,
  heir,
  step,
  onSeal,
}: {
  campaign: CampaignState;
  heir: DynastyHeir;
  step: JungenRiteStep;
  onSeal: (proof: JungenRiteProof) => void;
}) {
  const [targetKey, setTargetKey] = useState('');
  const [donorId, setDonorId] = useState('');
  const [subjectKey, setSubjectKey] = useState('');
  const [mutagenId, setMutagenId] = useState('');

  const splicing = step.kind === 'splicing';
  const targets = jungenRiteTargets(campaign, heir.id, step.kind);
  const donors = splicing ? jungenSpliceDonors(campaign) : [];
  const mutagens = splicing ? JUNGEN_SPLICE_MUTAGENS : [];
  const target = targets.find((t) => jungeRiteTargetKey(t) === targetKey);
  const donor = donors.find((d) => d.id === donorId);
  const subject = targets.find((t) => jungeRiteTargetKey(t) === subjectKey);
  const mutagen = mutagens.find((m) => m.id === mutagenId);
  // Wave 131 — the prisoner's option prints the yield this Junge's darkness
  // will actually book: base 40 at darkness 30 becomes 41 (×1.030).
  const darkness = heirJungenDarkness(heir);

  let proof: JungenRiteProof | null = null;
  if (!splicing && target) {
    if (step.kind === 'zersetzung') proof = { targetId: target.id, targetName: target.name };
    else if (step.kind === 'torture') proof = { victimId: target.id, targetName: target.name };
    else if (step.kind === 'interrogation') {
      proof = {
        prisonerId: target.id,
        targetName: target.name,
        infoYield: target.infoValue ?? 0,
      };
    }
  } else if (splicing && donor && subject && mutagen) {
    if (subject.kind === 'prisoner' || subject.kind === 'slave') {
      proof = {
        beastId: donor.id,
        subjectId: subject.id,
        subjectKind: subject.kind,
        mutagenId: mutagen.id,
        targetName: subject.name,
      };
    }
  }

  const noProof =
    step.kind === 'interrogation' && targets.length === 0
      ? 'No prisoner with intelligence to yield is in the cells — the interrogation rite needs a living prisoner who still holds secrets.'
      : splicing && targets.length === 0
        ? 'The splicing rite needs a human subject: a prisoner or a slave in the house rolls.'
        : '';
  const hint =
    step.kind === 'zersetzung'
      ? 'Choose the target whose mind this Zersetzung will turn.'
      : step.kind === 'torture'
        ? 'Choose the body this torture will take.'
        : step.kind === 'interrogation'
          ? 'Choose the prisoner this interrogation will break.'
          : 'Choose the beast donor, the human subject and the mutagen.';

  return (
    <div
      data-testid={'jungen-rite-picker-' + heir.id}
      data-rite-kind={step.kind}
      className="rounded border border-[#5c3a72]/70 bg-[#10121d] p-2 space-y-2"
    >
      <p className="text-[10px] font-display uppercase tracking-wider text-[#22ccb8]">
        {step.label} · the proof
      </p>
      <p className="text-[10px] leading-snug text-[#B4A999]">{noProof || hint}</p>
      {noProof ? null : !splicing ? (
        <>
        <select
          data-testid={'jungen-rite-target-' + heir.id}
          aria-label={step.label + ' target'}
          value={targetKey}
          onChange={(event) => setTargetKey(event.target.value)}
          className={RITE_SELECT_CLASS}
        >
          <option value="">Choose a target…</option>
          {targets.map((t) => (
            <option key={jungeRiteTargetKey(t)} value={jungeRiteTargetKey(t)}>
              {t.name} · {JUNGE_RITE_TARGET_KIND_LABEL[t.kind] ?? t.kind}
              {step.kind === 'interrogation'
                ? ' · yields ' + jungenInterrogationYieldLabel(t.infoValue ?? 0, darkness)
                : ''}
            </option>
          ))}
        </select>
        {step.kind === 'interrogation' && (
          <p
            data-testid={'jungen-interrogation-yield-' + heir.id}
            className="text-[10px] font-mono-num text-[#22ccb8]"
          >
            {target
              ? 'Interrogation yield: ' + jungenInterrogationYieldLabel(target.infoValue ?? 0, darkness) + '.'
              : `Darkness ${darkness} scales the yield ×${jungenInterrogationYieldScale(darkness).toFixed(3)} — each point above 10 adds 1.5/1000.`}
          </p>
        )}
        </>
      ) : (
        <>
          <label className="block text-[10px] text-[#B4A999]">
            Beast donor
            <select
              data-testid={'jungen-rite-donor-' + heir.id}
              value={donorId}
              onChange={(event) => setDonorId(event.target.value)}
              className={RITE_SELECT_CLASS}
            >
              <option value="">Choose a beast donor…</option>
              {donors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.kind} · tier {d.tier}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[10px] text-[#B4A999]">
            Human subject
            <select
              data-testid={'jungen-rite-subject-' + heir.id}
              value={subjectKey}
              onChange={(event) => setSubjectKey(event.target.value)}
              className={RITE_SELECT_CLASS}
            >
              <option value="">Choose a prisoner or slave…</option>
              {targets.map((t) => (
                <option key={jungeRiteTargetKey(t)} value={jungeRiteTargetKey(t)}>
                  {t.name} · {JUNGE_RITE_TARGET_KIND_LABEL[t.kind] ?? t.kind}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[10px] text-[#B4A999]">
            Mutagen dose
            <select
              data-testid={'jungen-rite-mutagen-' + heir.id}
              value={mutagenId}
              onChange={(event) => setMutagenId(event.target.value)}
              className={RITE_SELECT_CLASS}
            >
              <option value="">Choose a mutagen…</option>
              {mutagens.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.costPerTier} DA per donor tier
                </option>
              ))}
            </select>
          </label>
          {donor && mutagen && (
            <p className="text-[10px] font-mono-num text-[#22ccb8]">
              {mutagen.name} on a tier-{donor.tier} {donor.kind}: {mutagen.costPerTier * donor.tier} DA. The
              subject is consumed.
            </p>
          )}
        </>
      )}
      <button
        type="button"
        data-testid={'jungen-rite-next-' + heir.id}
        data-rite-kind={step.kind}
        disabled={!proof}
        onClick={() => {
          if (proof) onSeal(proof);
        }}
        className="w-full px-2.5 py-1.5 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:bg-[#5c3a72] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Seal the {step.label} rite · darkness +{step.rise}
      </button>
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
  onPerformJungenRite?: (heirId: string, kind: JungenMindRiteKind, proof?: JungenRiteProof) => JungenPanelResult;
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
  const heat = Math.min(JUNGEN_DARKNESS_MAX, Math.max(0, Math.round(heir.jungen?.heat ?? 0)));
  const heatBill = jungeHeatBill(heat);
  const purse = typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const canPayFee = purse >= JUNGEN_PSYCHIATRIST_FEE_DA;
  const feeShortfall = Math.max(0, JUNGEN_PSYCHIATRIST_FEE_DA - purse);
  const ops = Array.isArray(heir.jungen?.operations) ? heir.jungen!.operations : [];
  const interrogationBooked = heir.jungen?.mindRites?.interrogation;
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
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">Heat</span>
        <span data-testid={`jungen-heat-${heir.id}`} className="ml-auto text-[11px] font-mono-num text-[#EAE1D0]">
          {heat}/100
        </span>
      </div>
      <div
        data-testid={`jungen-heat-meter-${heir.id}`}
        role="meter"
        aria-label={`${heir.name} heat`}
        aria-valuemin={0}
        aria-valuemax={JUNGEN_DARKNESS_MAX}
        aria-valuenow={heat}
        className="h-1 rounded bg-[#1e1d26] overflow-hidden"
      >
        <div className="h-full bg-[#5c3a72]" style={{ width: `${heat}%` }} />
      </div>
      <p
        data-testid={`jungen-heat-bill-${heir.id}`}
        data-heat-bill={heatBill}
        className="text-[10px] font-mono-num text-[#A39887]"
      >
        {heatBill > 0
          ? `Heat bill at cycle settle: ${heatBill} DA (${Math.min(purse, heatBill)} DA from a purse of ${purse}); heat cools ${JUNGEN_HEAT_COOL_PER_CYCLE}.`
          : `No heat bill at cycle settle - heat cools ${JUNGEN_HEAT_COOL_PER_CYCLE} per cycle.`}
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
      {interrogationBooked && (
        <p
          data-testid={`jungen-interrogation-booked-${heir.id}`}
          className="text-[10px] font-mono-num text-[#A39887]"
        >
          Interrogation booked: {jungenInterrogationBookedLabel(interrogationBooked)}
        </p>
      )}
      {!graduated && nextStep && onPerformJungenRite && (
        <JungeRiteProofPicker
          key={nextStep.kind}
          campaign={campaign}
          heir={heir}
          step={nextStep}
          onSeal={(proof) => {
            const res = onPerformJungenRite(heir.id, nextStep.kind, proof);
            if (res) onNotice(res.message);
          }}
        />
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
        <span data-testid={`jungen-treat-fee-${heir.id}`} className="text-[10px] font-mono-num text-[#B4A999]">
          fee {JUNGEN_PSYCHIATRIST_FEE_DA} DA · purse {purse} DA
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
              : canPayFee
                ? `A psychiatrist session eases the darkness by d6+3 (up to four sessions) and costs ${JUNGEN_PSYCHIATRIST_FEE_DA} DA.`
                : `The psychiatrist charges ${JUNGEN_PSYCHIATRIST_FEE_DA} DA a session; the purse is ${feeShortfall} DA short.`
          }
          onClick={() => {
            const res = onTreatJungen(heir.id);
            if (res) onNotice(res.message);
          }}
          className="w-full px-2.5 py-1 rounded border border-[#5c3a72] bg-[#1e1d26] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Psychiatrist session — {JUNGEN_PSYCHIATRIST_FEE_DA} DA
        </button>
      )}
      {onTreatJungen && !canPayFee && (
        <p data-testid={`jungen-treat-shortfall-${heir.id}`} className="text-[10px] text-[#ffcf78]">
          {feeShortfall} DA short of the {JUNGEN_PSYCHIATRIST_FEE_DA} DA session fee.
        </p>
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
  onLayJungenGroundwork,
  onResolveJungenMission,
  onMissionCue,
  onReopenCycleDigest,
}: {
  /** Wave 146 — reopen the last settled cycle digest kept with the campaign. */
  onReopenCycleDigest?: (digest: CycleDigest) => void;
  campaign: CampaignState;
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  /** Wave 114 / 116 — roll the Jungen darkness die (6–12; any enrolled Junge, repeatable within the cycle). */
  onRollJungeDarkness?: (heirId: string) => void;
  /** Wave 114 / 116 / 119 — order a strike: the Jungen answer only Zersetzung and torture, and only a Junge · Elite may strike. Zersetzung carries the chosen technique and gang brother. */
  onJungeStrike?: (
    heirId: string,
    targetId: string,
    method: SchoolStrikeMethod,
    options?: SchoolStrikeOptions
  ) => SchoolStrikeResult;
  /** Wave 116 — seal the next mind rite in the fixed order (performJungenRite). */
  onPerformJungenRite?: (heirId: string, kind: JungenMindRiteKind, proof?: JungenRiteProof) => JungenPanelResult;
  /** Wave 116 — add an enrolled brother to a Junge's gang (max four). */
  onAddJungenGangBrother?: (heirId: string, brotherId: string) => JungenPanelResult;
  /** Wave 116 — dose a Junge from the black cabinet (doseJungeVice). */
  onDoseJungeVice?: (heirId: string, substance: SubstanceId) => JungenPanelResult;
  /** Wave 116 — write this cycle's mission board to the save (ensureJungenMissionBoard). */
  onEnsureJungenMissionBoard?: (jungeId: string) => JungenPanelResult;
  /** Wave 116 — sweeten one petition so it jumps the queue (outbidJungenMission). */
  onOutbidJungenMission?: (jungeId: string, missionId: string) => JungenPanelResult;
  /** Wave 197 — lay groundwork around one target for a better roll (applyJungenMissionGroundwork). */
  onLayJungenGroundwork?: (jungeId: string, missionId: string, targetId: string) => JungenPanelResult;
  /** Wave 116 — answer the leading petition with a method for every target (resolveJungenMission). */
  onResolveJungenMission?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenPanelResult;
  /** Wave 132 — a board selection cue from the panel (jungenMissionCueFor). */
  onMissionCue?: (event: JungenMissionEvent) => void;

}) {
  const [notice, setNotice] = useState('');
  const boys = campaign.dynasty.heirs.filter((h) => h.gender === 'male');
  const enrolled = boys.filter((b) => b.jungen?.enrolled);
  const candidates = boys.filter((b) => !b.jungen?.enrolled);
  // Wave 135 — the shadow ledger of the cycle now open: totals plus each son's
  // own heat and psychiatrist lines, read straight from the persisted ledger.
  const cycleNow = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const shadowLedger =
    campaign.jungenCycleLedger && Math.floor(campaign.jungenCycleLedger.cycle) === cycleNow
      ? campaign.jungenCycleLedger
      : null;
  const ledgerTotals = shadowLedger
    ? [
        shadowLedger.heat ? jungenHeatLedgerLine(shadowLedger.heat) : '',
        shadowLedger.psychiatrist ? jungenPsychiatristLedgerLine(shadowLedger.psychiatrist) : '',
      ].filter((line) => line.length > 0)
    : [];
  // Wave 138 — the heaviest shareholder is named here as on the bronze face.
  const ledgerShareLine = shadowLedger ? jungenLedgerShareLine(campaign) : null;
  // Wave 146 — the digest kept with the campaign can be reopened from here.
  const reopenableDigest =
    campaign.lastCycleDigest && campaign.lastCycleDigest.cycle === cycleNow ? campaign.lastCycleDigest : null;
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
      {shadowLedger && (
        <details data-testid="jungen-ledger" className="rounded border border-[#5c3a72]/60 bg-[#10121d] p-2">
          <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#22ccb8]">
            Shadow ledger · cycle {shadowLedger.cycle}
          </summary>
          {ledgerTotals.length > 0 && (
            <p data-testid="jungen-ledger-total" className="mt-1 text-[11px] text-[#C7C0B2]">
              {ledgerTotals.join(' ')}
            </p>
          )}
          {ledgerShareLine && (
            <p data-testid="jungen-ledger-share" className="mt-1 text-[11px] text-[#EAE1D0]">
              {ledgerShareLine}
            </p>
          )}
          {shadowLedger.sons && shadowLedger.sons.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {shadowLedger.sons.map((son) => (
                <li
                  key={son.heirId}
                  data-testid={`jungen-ledger-son-${son.heirId}`}
                  className="text-[11px] text-[#C6BAA6]"
                >
              {jungenLedgerSonLine(son, boys.find((b) => b.id === son.heirId)?.name ?? '')}
                </li>
              ))}
            </ul>
          )}
          {reopenableDigest && onReopenCycleDigest && (
            <button
              type="button"
              data-testid="jungen-reopen-digest"
              onClick={() => onReopenCycleDigest(reopenableDigest)}
              className="mt-2 rounded border border-[#6E5327] bg-[#16121B] px-3 py-1.5 font-display text-[10px] uppercase tracking-wider text-[#F5DBA0] hover:border-[#C89B54] transition-colors"
            >
              Reopen the cycle {reopenableDigest.cycle} digest
            </button>
          )}
        </details>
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
        onLayJungenGroundwork={onLayJungenGroundwork}
        onResolveJungenMission={onResolveJungenMission}
        onMissionCue={onMissionCue}
      />
    </section>
  );
}
