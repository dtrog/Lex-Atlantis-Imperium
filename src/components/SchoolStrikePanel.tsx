import { useState } from 'react';
import type { CampaignState, DynastyHeir } from '../game/types';
import * as madchenExecutions from '../game/madchenExecutions';
import * as jungeTargetOps from '../game/jungeTargetOps';
import { strikeTargetDetail } from '../game/jungenBoardUi';

/**
 * Wave 114 / 116 — the shared Strike Palette, one compact panel per school.
 * Everyone is fair game: citizens, beasts, pets, family, the psychiatrist.
 * The schools hold disjoint blades: the Mädchen answer with assassinate and
 * humiliate; the Jungen with Zersetzung and torture. Only a graduate
 * (· Elite) may strike. The darkness die is open to any enrolled Junge, once
 * per cycle, and refuses after the roll.
 *
 * The engine exports live in madchenExecutions.ts and jungeTargetOps.ts; the
 * bridges below only resolve them at call time. The engine prices the work
 * and writes the ledger; this panel marks the target and prints the verdict.
 */

export type SchoolStrikeMethod = 'assassinate' | 'zersetzung' | 'torture' | 'humiliate';

export type SchoolStrikeResult = { ok: boolean; message: string };

/** Engine-side strike signature (Lanes A/B): returns the next campaign state. */
export type SchoolStrikeFn = (
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  method: SchoolStrikeMethod
) => { state: CampaignState; ok: boolean; message: string };

/** Engine-side darkness die signature (Lane A), mirroring rollMadchenBloodlust. */
export type SchoolDarknessRollFn = (
  campaign: CampaignState,
  heirId: string
) => { state: CampaignState; ok: boolean; message: string };

export type SchoolTarget = { id: string; name: string; detail?: string; kind?: string };

export type SchoolTargetListFn = (
  campaign: CampaignState,
  heirId: string
) => SchoolTarget[];

// Wave 115 correction: the schools hold disjoint blades. The Mädchen may only
// execute/assassinate and humiliate; the Jungen may only torture and break
// (Zersetzung).
const SCHOOL_METHODS: { id: SchoolStrikeMethod; label: string; schools: 'madchen' | 'junge' }[] = [
  { id: 'assassinate', label: 'Assassinate', schools: 'madchen' },
  { id: 'humiliate', label: 'Humiliate', schools: 'madchen' },
  { id: 'torture', label: 'Torture', schools: 'junge' },
  { id: 'zersetzung', label: 'Zersetzung', schools: 'junge' },
];

// ── Engine bridges ──────────────────────────────────────────────────────────
// Wave 114: the exports below land in Lanes A (jungenEngine) and B
// (madchenOperations). The `as unknown as` casts keep this file compiling
// both before and after the exports exist, so the UI ships ahead of the
// engines and the whole lane lands in one wave.

export function madchenStrikeFn(): SchoolStrikeFn | undefined {
  return (madchenExecutions as unknown as { madchenStrike?: SchoolStrikeFn }).madchenStrike;
}

export function jungeStrikeFn(): SchoolStrikeFn | undefined {
  return (jungeTargetOps as unknown as { jungeStrike?: SchoolStrikeFn }).jungeStrike;
}

export function jungeDarknessRollFn(): SchoolDarknessRollFn | undefined {
  return (jungeTargetOps as unknown as { rollJungeDarkness?: SchoolDarknessRollFn }).rollJungeDarkness;
}

export function madchenTargetListFn(): SchoolTargetListFn | undefined {
  return (madchenExecutions as unknown as { madchenTargetList?: SchoolTargetListFn }).madchenTargetList;
}

export function jungeTargetListFn(): SchoolTargetListFn | undefined {
  return (jungeTargetOps as unknown as { jungeTargetList?: SchoolTargetListFn }).jungeTargetList;
}

/**
 * Fallback roster until the engine's jungeTargetList / madchenTargetList
 * land: everyone the Imperator named — citizens, beasts, pets, family, the
 * psychiatrist himself. Every one of them is fair game.
 */
export function localSchoolTargets(campaign: CampaignState, heirId: string): SchoolTarget[] {
  const targets: SchoolTarget[] = [];
  const seen = new Set<string>();
  const add = (t: SchoolTarget) => {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      targets.push(t);
    }
  };
  for (const agent of campaign.autonomousAgents) {
    add({ id: agent.id, name: agent.name, detail: agent.designation || 'Citizen' });
  }
  for (const pet of campaign.pets) {
    add({
      id: pet.id,
      name: pet.name,
      detail: pet.origin === 'Pet' ? 'Beast · pet' : 'Wild beast',
    });
  }
  for (const heir of campaign.dynasty.heirs) {
    if (heir.id !== heirId) add({ id: heir.id, name: heir.name, detail: 'Family' });
  }
  if (campaign.dynasty.spouseName) {
    add({ id: 'spouse', name: campaign.dynasty.spouseName, detail: 'Consort' });
  }
  if (campaign.familyPsychiatrist?.hired) {
    add({ id: 'family-psychiatrist', name: 'The Family Psychiatrist', detail: 'Household' });
  }
  return targets;
}

function StrikeRow({
  heir,
  school,
  targets,
  elite,
  onStrike,
  onNotice,
  onRollDie,
}: {
  heir: DynastyHeir;
  school: 'madchen' | 'jungen';
  targets: SchoolTarget[];
  elite: boolean;
  onStrike: (heirId: string, targetId: string, method: SchoolStrikeMethod) => SchoolStrikeResult;
  onNotice: (message: string) => void;
  onRollDie?: (heirId: string) => void;
}) {
  const [targetId, setTargetId] = useState<string>(targets[0]?.id ?? '');
  const chosen = targets.some((t) => t.id === targetId) ? targetId : targets[0]?.id ?? '';
  const eliteWord = school === 'madchen' ? 'Mädchen · Elite' : 'Junge · Elite';
  const rankWord = school === 'madchen' ? 'Mädchen' : 'Junge';
  // SCHOOL_METHODS holds the engine's singular school key ('junge'); the panel
  // prop is the plural surface name ('jungen'). Translate once so the Junge
  // blades (torture, zersetzung) actually render for the shadow school.
  const methodSchool = school === 'jungen' ? 'junge' : 'madchen';
  return (
    <div
      className={
        school === 'jungen'
          ? 'rounded border border-[#5c3a72]/60 bg-[#1e1d26] p-2.5 space-y-2'
          : 'rounded border border-[#3A2B36] bg-[#130F16] p-2.5 space-y-2'
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-display text-xs text-[#EAE1D0]">{heir.name}</strong>
        <span
          className={`text-[10px] uppercase tracking-wider ${
            elite ? (school === 'jungen' ? 'text-[#22ccb8]' : 'text-[#F5DBA0]') : 'text-[#B4A999]'
          }`}
        >
          {elite ? eliteWord : rankWord}
        </span>
        <label
          className={`ml-auto flex items-center gap-1.5 text-[10px] font-display uppercase tracking-wider ${
            school === 'jungen' ? 'text-[#22ccb8]' : 'text-[#C89B54]'
          }`}
        >
          Target&nbsp;
          <select
            data-testid={`${school}-strike-target-${heir.id}`}
            value={chosen}
            onChange={(ev) => setTargetId(ev.target.value)}
            className={
              school === 'jungen'
                ? 'bg-[#10121d] border border-[#5c3a72]/60 rounded px-2 py-1 text-[#EAE1D0] text-xs'
                : 'bg-[#120F14] border border-[#4A3E33] rounded px-2 py-1 text-[#EAE1D0] text-xs'
            }
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {strikeTargetDetail(t)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {SCHOOL_METHODS.filter((m) => m.schools === methodSchool).map((m) => (
          <button
            key={m.id}
            type="button"
            data-testid={`${school}-strike-${m.id}-${heir.id}`}
            disabled={!elite || targets.length === 0}
            title={
              !elite
                ? `Only a ${eliteWord} takes the palette.`
                : `Order ${m.label} against the marked target — the engine prices the work.`
            }
            onClick={() => {
              const res = onStrike(heir.id, chosen, m.id);
              onNotice(res.message);
            }}
            className={
              school === 'jungen'
                ? 'px-2 py-1 rounded border border-[#5c3a72] bg-[#1e1d26] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed'
                : 'px-2 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed'
            }
          >
            {m.label}
          </button>
        ))}
      </div>
      {targets.length === 0 && (
        <p className="text-[10px] text-[#B4A999]">
          No target is measured yet — the roster is empty, and the palette holds its breath.
        </p>
      )}
      {onRollDie && (
        <button
          type="button"
          data-testid={`${school}-darkness-roll-${heir.id}`}
          title="Roll the darkness die — the shadow answers with 6–12. Any enrolled Junge may keep rolling within the cycle."
          onClick={() => onRollDie(heir.id)}
          className="w-full px-2.5 py-1 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] hover:bg-[#5c3a72] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          🎲 Darkness roll · +6–12
        </button>
      )}
    </div>
  );
}

export default function SchoolStrikePanel({
  campaign,
  school,
  onStrike,
  onRollDie,
}: {
  campaign: CampaignState;
  school: 'madchen' | 'jungen';
  onStrike?: (heirId: string, targetId: string, method: SchoolStrikeMethod) => SchoolStrikeResult;
  onRollDie?: (heirId: string) => void;
}) {
  const [notice, setNotice] = useState('');
  if (!onStrike) return null;
  const executors =
    school === 'madchen'
      ? campaign.dynasty.heirs.filter((h) => h.madchen?.enrolled)
      : campaign.dynasty.heirs.filter((h) => h.jungen?.enrolled);
  if (executors.length === 0) return null;
  const isElite = (heir: DynastyHeir) =>
    school === 'madchen' ? Boolean(heir.madchen?.graduated) : Boolean(heir.jungen?.graduated);
  const targetList =
    school === 'madchen' ? (madchenTargetListFn() ?? localSchoolTargets) : (jungeTargetListFn() ?? localSchoolTargets);
  return (
    <section
      data-testid={`${school}-strike-panel`}
      className={
        school === 'jungen'
          ? 'gothic-panel rounded-lg p-4 space-y-3 border border-[#5c3a72] bg-[#10121d]'
          : 'gothic-panel rounded-lg p-4 space-y-3 border border-[#5C3148]'
      }
    >
      <div>
        <h3
          className={`font-display text-sm uppercase tracking-wider ${
            school === 'jungen' ? 'text-[#EAE1D0]' : 'text-[#E6C7F5]'
          }`}
        >
          {school === 'madchen' ? 'The Strike Palette · Atlantis Mädchen' : 'The Shadow Palette · Atlantis Jungen'}
        </h3>
        <p className="text-[11px] text-[#B4A999] mt-1">
          {school === 'madchen' ? (
            <>
              Anyone is fair game — citizens, beasts, pets, family, the psychiatrist. Two blades answer:{' '}
              <strong className="text-[#E6C7F5]">assassinate and humiliate</strong>. Only a Mädchen · Elite may
              strike. The engine prices the work; the ledger judges.
            </>
          ) : (
            <>
              Anyone is fair game — citizens, beasts, pets, family, the psychiatrist. Two blades answer:{' '}
              <strong className="text-[#22ccb8]">Zersetzung and torture</strong> — and only a Junge · Elite may
              strike. Any enrolled Junge may roll the darkness die as often as he likes within a cycle. The engine prices the work;
              the ledger judges.
            </>
          )}
        </p>
      </div>
      {notice && (
        <p
          data-testid={`${school}-strike-notice`}
          className={
            school === 'jungen'
              ? 'text-xs text-[#EAE1D0] border-l-2 border-[#22ccb8] pl-2'
              : 'text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-2'
          }
        >
          {notice}
        </p>
      )}
      <div className="space-y-2">
        {executors.map((heir) => (
          <StrikeRow
            key={heir.id}
            heir={heir}
            school={school}
            targets={targetList(campaign, heir.id)}
            elite={isElite(heir)}
            onStrike={onStrike}
            onNotice={setNotice}
            onRollDie={school === 'jungen' ? onRollDie : undefined}
          />
        ))}
      </div>
    </section>
  );
}
