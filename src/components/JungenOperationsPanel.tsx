import { useState } from 'react';
import type { CampaignState, DynastyHeir, JungenMindRiteKind } from '../game/types';
import {
  JUNGEN_DARKNESS_MAX,
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  JUNGEN_TRAINING_CYCLES,
  hasJungenPotential,
  heirJungenDarkness,
  jungenRankLabel,
} from '../game/jungenEngine';
import SchoolStrikePanel, { type SchoolStrikeMethod, type SchoolStrikeResult } from './SchoolStrikePanel';

/**
 * Wave 110 — The Atlantis Jungen (the Concilium Umbrae), below the House & Heirs
 * roster. Wave 114 keeps it compact: one Shadow Palette strip (the darkness
 * die plus the four-method strike palette on any target), then collapsed
 * ledgers for the drilled sons and the candidate pool. All rules live in
 * jungenEngine.ts — this panel only renders and calls back.
 */

export type JungenPanelResult = { ok: boolean; message: string } | void;

const MIND_RITES: { kind: JungenMindRiteKind; label: string }[] = [
  { kind: 'zersetzung', label: 'Zersetzung' },
  { kind: 'torture', label: 'Torture' },
  { kind: 'interrogation', label: 'Interrogation' },
  { kind: 'splicing', label: 'Splicing' },
];

function darknessColour(darkness: number): string {
  if (darkness >= JUNGEN_SHADOW_SEIZURE_THRESHOLD) return '#F08E8E';
  if (darkness >= 60) return '#E6B58C';
  return '#C9A85A';
}

function JungenCard({
  heir,
  onEnrollJungen,
  onTreatJungen,
  onNotice,
}: {
  heir: DynastyHeir;
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  onNotice: (message: string) => void;
}) {
  const check = hasJungenPotential(heir);
  const enrolled = Boolean(heir.jungen?.enrolled);

  if (!enrolled) {
    return (
      <div
        data-testid={`jungen-heir-${heir.id}`}
        data-jungen-state="candidate"
        className="rounded border border-[#4D3A2C] bg-[#110E0C] p-2.5 space-y-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-display text-xs text-[#F5DBA0]">{heir.name}</strong>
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
          className={`text-[10px] leading-snug ${check.potential ? 'text-[#B9AC9A]' : 'text-[#E6B58C]'}`}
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
            className="w-full px-2.5 py-1.5 rounded border border-[#D4A44A] bg-[#3A2916] text-[#FFE3AC] text-[10px] font-display uppercase tracking-wider hover:bg-[#4C361B] disabled:opacity-40 disabled:cursor-not-allowed"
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
  const rites = heir.jungen?.mindRites;
  const colour = darknessColour(darkness);
  const pastThreshold = darkness >= JUNGEN_SHADOW_SEIZURE_THRESHOLD;
  const ops = Array.isArray(heir.jungen?.operations) ? heir.jungen!.operations : [];

  return (
    <div
      data-testid={`jungen-heir-${heir.id}`}
      data-jungen-state={graduated ? 'elite' : 'enrolled'}
      className="rounded border border-[#3A2B36] bg-[#130F16] p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-display text-sm text-[#EAE1D0]">{heir.name}</strong>
        <span
          data-testid={`jungen-rank-${heir.id}`}
          className={`text-[10px] uppercase tracking-wider ${graduated ? 'text-[#F5DBA0]' : 'text-[#B4A999]'}`}
        >
          {rank}
        </span>
        <span
          data-testid={`jungen-training-${heir.id}`}
          className="ml-auto font-mono-num text-[11px] text-[#F5DBA0]"
        >
          Drills {drills}/{JUNGEN_TRAINING_CYCLES}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">Darkness</span>
        <span
          data-testid={`jungen-darkness-${heir.id}`}
          className="ml-auto text-[11px] font-mono-num"
          style={{ color: colour }}
        >
          {darkness}/{JUNGEN_DARKNESS_MAX}
        </span>
      </div>
      <div
        data-testid={`jungen-darkness-bar-${heir.id}`}
        role="meter"
        aria-label={`${heir.name} darkness`}
        aria-valuemin={0}
        aria-valuemax={JUNGEN_DARKNESS_MAX}
        aria-valuenow={darkness}
        className="relative h-2 rounded bg-[#261E23] overflow-hidden"
      >
        <div className="h-full transition-all" style={{ width: `${(darkness / JUNGEN_DARKNESS_MAX) * 100}%`, background: colour }} />
        <div
          data-testid={`jungen-darkness-threshold-${heir.id}`}
          title={`Shadow seizure threshold ${JUNGEN_SHADOW_SEIZURE_THRESHOLD}`}
          className="absolute top-0 bottom-0 w-px bg-[#F08E8E]"
          style={{ left: `${JUNGEN_SHADOW_SEIZURE_THRESHOLD}%` }}
        />
      </div>
      <p className="text-[10px] font-mono-num text-[#A39887]">
        Threshold {JUNGEN_SHADOW_SEIZURE_THRESHOLD} —{' '}
        {pastThreshold ? 'the shadow is at the ledge: he seizes without leave.' : 'below the ledge, for now.'}
      </p>
      <div className="flex flex-wrap gap-1.5" data-testid={`jungen-mind-rites-${heir.id}`}>
        {MIND_RITES.map((rite) => {
          const sealed = Boolean(rites?.[rite.kind]?.sealed);
          return (
            <span
              key={rite.kind}
              data-testid={`jungen-mind-rite-${rite.kind}-${heir.id}`}
              data-rite-state={sealed ? 'sealed' : 'unsealed'}
              className={`px-1.5 py-0.5 rounded border text-[10px] font-display uppercase tracking-wider ${
                sealed
                  ? 'border-[#8E6B36] bg-[#252014] text-[#F5DBA0]'
                  : 'border-[#302A26] bg-[#161216] text-[#9D9184]'
              }`}
            >
              {sealed ? '✓' : '◇'} {rite.label} · {sealed ? 'sealed' : 'unsealed'}
            </span>
          );
        })}
      </div>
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
          className="w-full px-2.5 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Psychiatrist session
        </button>
      )}
      {graduated && (
        <p data-testid={`jungen-graduated-${heir.id}`} className="text-[10px] text-[#89D7A6]">
          Four mind drills complete — Junge · Elite of the Concilium Umbrae.
        </p>
      )}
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
}: {
  campaign: CampaignState;
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  /** Wave 114 — roll the Atlantis Jungen darkness die (6–12, refuses before graduation). */
  onRollJungeDarkness?: (heirId: string) => void;
  /** Wave 114 — order a four-method strike (assassinate / Zersetzung / torture / humiliate) on any target. */
  onJungeStrike?: (heirId: string, targetId: string, method: SchoolStrikeMethod) => SchoolStrikeResult;
}) {
  const [notice, setNotice] = useState('');
  const boys = campaign.dynasty.heirs.filter((h) => h.gender === 'male');
  const enrolled = boys.filter((b) => b.jungen?.enrolled);
  const candidates = boys.filter((b) => !b.jungen?.enrolled);
  if (boys.length === 0) return null;
  return (
    <section
      data-testid="jungen-panel"
      className="gothic-panel rounded-lg p-4 space-y-3 border border-[#5C3148]"
    >
      <div>
        <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
          The Concilium Umbrae · Atlantis Jungen
        </h3>
        <p className="text-[11px] text-[#C7B89D] mt-1">
          A son of mind is taken into the shadow council and drilled in the mind: four cycles make him{' '}
          <strong className="text-[#F5DBA0]">Junge · Elite</strong>. Every rite raises his darkness; at{' '}
          {JUNGEN_SHADOW_SEIZURE_THRESHOLD} the shadow takes him and he breaks a mind without your leave. Now
          anyone is fair game — citizens, beasts, pets, family, the psychiatrist himself — and four methods answer:{' '}
          <strong className="text-[#E6C7F5]">assassinate, Zersetzung, torture, humiliate</strong>.
        </p>
      </div>
      {notice && (
        <p data-testid="jungen-panel-notice" className="text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-2">
          {notice}
        </p>
      )}
      {onJungeStrike && enrolled.length > 0 && (
        <SchoolStrikePanel school="jungen" campaign={campaign} onStrike={onJungeStrike} onRollDie={onRollJungeDarkness} />
      )}
      {enrolled.length > 0 && (
        <details data-testid="jungen-shadow-work" className="rounded border border-[#3A2B36] bg-[#0F0C12] p-2">
          <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#E6C7F5]">
            🕯 Shadow work · {enrolled.length} drilled son{enrolled.length === 1 ? '' : 's'}
          </summary>
          <div className="grid gap-3 lg:grid-cols-2 mt-2">
            {enrolled.map((heir) => (
              <JungenCard
                key={heir.id}
                heir={heir}
                onEnrollJungen={onEnrollJungen}
                onTreatJungen={onTreatJungen}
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
          className="rounded border border-[#A46B3A] bg-[#18110D] p-2"
        >
          <summary className="cursor-pointer text-[11px] font-display uppercase tracking-wider text-[#F5DBA0]">
            Sons of the house · {candidates.length} candidate{candidates.length === 1 ? '' : 's'}
          </summary>
          <div className="grid gap-3 lg:grid-cols-2 mt-2">
            {candidates.map((heir) => (
              <JungenCard
                key={heir.id}
                heir={heir}
                onEnrollJungen={onEnrollJungen}
                onTreatJungen={onTreatJungen}
                onNotice={setNotice}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
