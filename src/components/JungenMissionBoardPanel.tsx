/**
 * Wave 116 — the Atlantis Jungen mission board, on screen at last.
 *
 * One card per enrolled son. Until he has earned Junge · Elite the engine's
 * lock reason is printed; from Elite on, the four petitions of the cycle show
 * in queue order (the purse decides), each with its targets, its methods and
 * the house's outbid. All rules live in jungenMissionBoard.ts — this panel
 * only renders the view from jungenBoardUi.ts and calls back.
 */
import { useState } from 'react';
import type { CampaignState, DynastyHeir, JungenMissionMethod, JungenMissionOffer } from '../game/types';
import {
  JUNGEN_MISSION_ESCALATION_DARKNESS,
  JUNGEN_MISSION_ESCALATION_HEAT,
  JUNGEN_MISSION_GROUNDWORK_CHANCE,
  JUNGEN_MISSION_GROUNDWORK_COST,
  JUNGEN_MISSION_GROUNDWORK_MAX,
  JUNGEN_MISSION_HEAT_MAX,
  JUNGEN_MISSION_METHODS,
  JUNGEN_MISSION_METHOD_TABLE,
  JUNGEN_MISSION_PATRON_LABELS,
  JUNGEN_MISSION_PERKS,
} from '../game/jungenMissionBoard';
import {
  defaultJungenMissionMethods,
  jungenBoardView,
  type JungenBoardOfferView,
} from '../game/jungenBoardUi';
import { jungenRankLabel } from '../game/jungenEngine';
import { ThreadGlyph } from './ThreadGlyph';
import type { JungenMissionEvent } from '../game/jungenAudio';

export type JungenBoardPanelResult = { ok: boolean; message: string } | void;

export interface JungenMissionBoardPanelProps {
  campaign: CampaignState;
  /** Persist this cycle's board (ensureJungenMissionBoard) for one Junge. */
  onEnsureJungenMissionBoard?: (jungeId: string) => JungenBoardPanelResult;
  /** Sweeten one petition so it jumps the queue (outbidJungenMission). */
  onOutbidJungenMission?: (jungeId: string, missionId: string) => JungenBoardPanelResult;
  /** Wave 197 — the player's extra action: lay groundwork around one target for a better roll. */
  onLayJungenGroundwork?: (jungeId: string, missionId: string, targetId: string) => JungenBoardPanelResult;
  /** Answer the leading petition with a method per target (resolveJungenMission). */
  onResolveJungenMission?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenBoardPanelResult;
  /** Wave 132 — choosing a method or the escalate toggle on a petition (a board select cue). */
  onMissionCue?: (event: JungenMissionEvent) => void;
}

function patronLabel(patronClass: string): string {
  return (JUNGEN_MISSION_PATRON_LABELS as Record<string, string>)[patronClass] ?? patronClass;
}

function OfferCard({
  view,
  jungeId,
  jungeName,
  onOutbid,
  onLayGroundwork,
  onResolve,
  onNotice,
  onMissionCue,
}: {
  view: JungenBoardOfferView;
  jungeId: string;
  jungeName: string;
  onOutbid?: (jungeId: string, missionId: string) => JungenBoardPanelResult;
  onLayGroundwork?: (jungeId: string, missionId: string, targetId: string) => JungenBoardPanelResult;
  onResolve?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenBoardPanelResult;
  onNotice: (message: string) => void;
  onMissionCue?: (event: JungenMissionEvent) => void;
}) {
  const offer: JungenMissionOffer = view.offer;
  const [methods, setMethods] = useState<Record<string, JungenMissionMethod>>(() =>
    defaultJungenMissionMethods(offer)
  );
  const [escalate, setEscalate] = useState(false);
  const targets = Array.isArray(offer.targets) ? offer.targets : [];
  const resolved = view.resolved;
  const blocked = resolved || !view.canServe;
  const statusText = resolved ? 'answered' : view.leading ? 'leads the queue' : 'waits in the queue';
  return (
    <article
      data-testid={`jungen-board-offer-${offer.id}`}
      data-board-state={resolved ? 'resolved' : view.leading ? 'leading' : 'queued'}
      className={`rounded border p-2.5 space-y-2 ${
        view.leading ? 'border-[#22ccb8] bg-[#1e1d26]' : 'border-[#5c3a72]/50 bg-[#10121d]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span data-testid={`jungen-board-rank-${offer.id}`} className="text-[10px] font-mono-num text-[#22ccb8]">
          #{view.rank} · {statusText}
        </span>
        <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">
          {patronLabel(offer.patronClass)} · {offer.patronName}
        </span>
        <span data-testid={`jungen-board-bid-${offer.id}`} className="ml-auto text-[10px] font-mono-num text-[#EAE1D0]">
          Bid {view.bid} DA{offer.sweetener ? ` (sweetened +${offer.sweetener})` : ''}
        </span>
      </div>
      <div>
        <strong className="font-display text-xs text-[#EAE1D0]">{offer.title}</strong>
        <p className="text-[11px] text-[#C7B89D] mt-0.5 leading-snug">{offer.brief}</p>
      </div>
      <p data-testid={`jungen-board-reward-${offer.id}`} className="text-[10px] font-mono-num text-[#B9AC9A]">
        Purse: {view.rewardLine}
      </p>
      <ul data-testid={`jungen-board-targets-${offer.id}`} className="space-y-1">
        {targets.map((target, targetIndex) => {
          const method = methods[target.id] ?? 'talk';
          const spec = JUNGEN_MISSION_METHOD_TABLE[method];
          const netRow = view.expectedNet[targetIndex * JUNGEN_MISSION_METHODS.length + JUNGEN_MISSION_METHODS.indexOf(method)];
          const groundworkCount = view.groundwork[target.id] ?? 0;
          return (
            <li key={target.id} className="flex flex-wrap items-center gap-2 text-[10px] text-[#B9AC9A]">
              <span className="text-[#EAE1D0]">
                {target.name} · {target.role} · resolve {target.resolve}
              </span>
              <label className="ml-auto flex items-center gap-1.5 text-[10px] font-display uppercase tracking-wider text-[#22ccb8]">
                Method&nbsp;
                <select
                  data-testid={`jungen-board-method-${offer.id}-${target.id}`}
                  data-expected-net={netRow ? String(Math.round(netRow.net * 100) / 100) : ''}
                  value={method}
                  disabled={blocked}
                  title={spec ? `${spec.description} · expected net ${netRow ? netRow.net.toFixed(1) : '?'} DA · chance ${Math.round((netRow ? netRow.chance : spec.chance) * 100)}% · ${spec.cost} DA · darkness +${spec.darkness}` : ''}
                  onChange={(ev) => {
                    const next = ev.target.value as JungenMissionMethod;
                    setMethods((prev) => ({ ...prev, [target.id]: next }));
                    onMissionCue?.('select');
                  }}
                  className="bg-[#10121d] border border-[#5c3a72]/60 rounded px-2 py-1 text-[#EAE1D0] text-[10px]"
                >
                  {JUNGEN_MISSION_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {JUNGEN_MISSION_METHOD_TABLE[m].label}
                    </option>
                  ))}
                </select>
                <span
                  data-testid={`jungen-board-net-${offer.id}-${target.id}`}
                  className="text-[9px] font-mono-num text-[#B9AC9A] normal-case tracking-normal"
                >
                  {netRow ? netRow.net.toFixed(1) : '0.0'} DA net
                </span>
              </label>
              <span className="flex w-full items-center gap-1.5 text-[9px] font-mono-num text-[#B9AC9A]">
                <span data-testid={`jungen-board-groundwork-count-${offer.id}-${target.id}`}>
                  groundwork {groundworkCount}/{JUNGEN_MISSION_GROUNDWORK_MAX}
                </span>
                {onLayGroundwork && (
                  <button
                    type="button"
                    data-testid={`jungen-board-groundwork-${offer.id}-${target.id}`}
                    disabled={blocked || groundworkCount >= JUNGEN_MISSION_GROUNDWORK_MAX}
                    title={
                      groundworkCount >= JUNGEN_MISSION_GROUNDWORK_MAX
                        ? 'The groundwork is already laid this cycle.'
                        : `Lay the groundwork: ${JUNGEN_MISSION_GROUNDWORK_COST} DA for +${Math.round(JUNGEN_MISSION_GROUNDWORK_CHANCE * 100)}% to this target's roll.`
                    }
                    onClick={() => {
                      const res = onLayGroundwork(jungeId, offer.id, target.id);
                      if (res) onNotice(res.message);
                    }}
                    className="px-1.5 py-0.5 rounded border border-[#5c3a72] bg-[#10121d] text-[#EAE1D0] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Lay groundwork · {JUNGEN_MISSION_GROUNDWORK_COST} DA
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <label className="flex items-center gap-2 text-[10px] text-[#C7B89D]">
        <input
          type="checkbox"
          data-testid={`jungen-board-escalate-${offer.id}`}
          checked={escalate}
          disabled={blocked}
          onChange={(ev) => {
            setEscalate(ev.target.checked);
            onMissionCue?.('select');
          }}
        />
        Beyond the letter of the errand: +{JUNGEN_MISSION_ESCALATION_DARKNESS} darkness, +{JUNGEN_MISSION_ESCALATION_HEAT} heat
      </label>
      {view.resolution && (
        <p
          data-testid={`jungen-board-resolution-${offer.id}`}
          className="text-[11px] text-[#22ccb8] border-l-2 border-[#22ccb8] pl-2"
        >
          {view.resolution.summary}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {onOutbid && (
          <button
            type="button"
            data-testid={`jungen-board-outbid-${offer.id}`}
            disabled={resolved || view.leading}
            title={
              resolved
                ? 'This petition has already been answered.'
                : view.leading
                  ? 'This petition already leads the queue.'
                  : `Sweeten the bid by ${view.shortfall} DA to jump the queue.`
            }
            onClick={() => {
              const res = onOutbid(jungeId, offer.id);
              if (res) onNotice(res.message);
            }}
            className="px-2.5 py-1 rounded border border-[#5c3a72] bg-[#10121d] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Outbid · +{view.shortfall} DA
          </button>
        )}
        {onResolve && (
          <button
            type="button"
            data-testid={`jungen-board-resolve-${offer.id}`}
            disabled={blocked}
            title={resolved ? 'This petition has already been answered.' : view.serveReason || `Send ${jungeName} to answer this petition.`}
            onClick={() => {
              const res = onResolve(jungeId, offer.id, methods, escalate);
              if (res) onNotice(res.message);
            }}
            className="ml-auto px-2.5 py-1 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:bg-[#5c3a72] hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Answer with the chosen methods
          </button>
        )}
      </div>
      {!resolved && !view.canServe && view.serveReason && (
        <p data-testid={`jungen-board-serve-reason-${offer.id}`} className="text-[10px] text-[#ffcf78]">
          {view.serveReason}
        </p>
      )}
    </article>
  );
}

function BoardJungeCard({
  campaign,
  heir,
  onEnsure,
  onOutbid,
  onLayGroundwork,
  onResolve,
  onNotice,
  onMissionCue,
}: {
  campaign: CampaignState;
  heir: DynastyHeir;
  onEnsure?: (jungeId: string) => JungenBoardPanelResult;
  onOutbid?: (jungeId: string, missionId: string) => JungenBoardPanelResult;
  onLayGroundwork?: (jungeId: string, missionId: string, targetId: string) => JungenBoardPanelResult;
  onResolve?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenBoardPanelResult;
  onNotice: (message: string) => void;
  onMissionCue?: (event: JungenMissionEvent) => void;
}) {
  const view = jungenBoardView(campaign, heir.id);
  const rank = jungenRankLabel(heir) ?? 'Junge';
  return (
    <div
      data-testid={`jungen-board-junge-${heir.id}`}
      className="rounded border border-[#5c3a72]/50 bg-[#1e1d26] p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-display text-sm text-[#EAE1D0]">{heir.name}</strong>
        <span className="text-[10px] uppercase tracking-wider text-[#B4A999]">{rank}</span>
        <span data-testid={`jungen-board-heat-${heir.id}`} className="ml-auto text-[10px] font-mono-num text-[#ffcf78]">
          Heat {view.heat}/{JUNGEN_MISSION_HEAT_MAX}
        </span>
      </div>
      {!view.lock.ok ? (
        <p data-testid={`jungen-board-lock-${heir.id}`} className="text-[10px] text-[#ffcf78]">
          {view.lock.reason}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {onEnsure ? (
              view.boardDrawn ? (
                <span data-testid={`jungen-board-drawn-${heir.id}`} className="text-[10px] font-mono-num text-[#22ccb8]">
                  Board drawn for cycle {campaign.cycle} · {view.resolvedCount}/{view.total} answered
                </span>
              ) : (
                <button
                  type="button"
                  data-testid={`jungen-board-draw-${heir.id}`}
                  onClick={() => {
                    const res = onEnsure(heir.id);
                    if (res) onNotice(res.message);
                  }}
                  className="px-2.5 py-1 rounded border border-[#5c3a72] bg-[#4a2c5e] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] hover:bg-[#5c3a72]"
                >
                  Draw the board · cycle {campaign.cycle}
                </button>
              )
            ) : (
              <span className="text-[10px] font-mono-num text-[#B4A999]">
                {view.resolvedCount}/{view.total} answered this cycle
              </span>
            )}
          </div>
          {view.perks.length > 0 && (
            <div data-testid={`jungen-board-perks-${heir.id}`} className="flex flex-wrap gap-1.5">
              {view.perks.map((perk) => (
                <span
                  key={perk}
                  data-testid={`jungen-board-perk-${heir.id}-${perk}`}
                  title={(JUNGEN_MISSION_PERKS as Record<string, { description?: string }>)[perk]?.description ?? ''}
                  className="px-1.5 py-0.5 rounded border border-[#5c3a72] bg-[#10121d] text-[10px] font-display uppercase tracking-wider text-[#22ccb8]"
                >
                  {(JUNGEN_MISSION_PERKS as Record<string, { label?: string }>)[perk]?.label ?? perk}
                </span>
              ))}
            </div>
          )}
          <div data-testid={`jungen-board-queue-${heir.id}`} className="space-y-2">
            {view.offers.map((offerView) => (
              <OfferCard
                key={offerView.offer.id}
                view={offerView}
                jungeId={heir.id}
                jungeName={heir.name}
                onOutbid={onOutbid}
                onLayGroundwork={onLayGroundwork}
                onResolve={onResolve}
                onNotice={onNotice}
                onMissionCue={onMissionCue}
              />
            ))}
          </div>
          {view.resolutions.length > 0 && (
            <details data-testid={`jungen-board-history-${heir.id}`} className="text-[10px] text-[#A39887]">
              <summary className="cursor-pointer font-display uppercase tracking-wider text-[#C7B89D]">
                Answered this cycle · {view.resolutions.length}
              </summary>
              <ul className="mt-1 space-y-1">
                {view.resolutions.map((resolution, index) => (
                  <li key={`${resolution.missionId}-${index}`}>{resolution.summary}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

export default function JungenMissionBoardPanel({
  campaign,
  onEnsureJungenMissionBoard,
  onOutbidJungenMission,
  onLayJungenGroundwork,
  onResolveJungenMission,
  onMissionCue,
}: JungenMissionBoardPanelProps) {
  // Wave 132 — the board selection cue comes from the panel itself; the
  // App plays the petition cue returned by jungenMissionCueFor(event).
  const [notice, setNotice] = useState('');
  const enrolled = campaign.dynasty.heirs.filter((h) => h.jungen?.enrolled);
  if (enrolled.length === 0) return null;
  return (
    <section
      data-testid="jungen-mission-board"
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
            The Mission Board · Atlantis Jungen
          </h3>
        </div>
        <p className="text-[11px] text-[#C7B89D] mt-1">
          The Concilium Umbrae's petitions, four to a cycle: an Authority errand, a rival's dirty work, a
          neighbour's grudge. The purse decides the queue — sweeten a bid to jump it, then answer the leading
          petition with a method for every target. Only a <strong className="text-[#22ccb8]">Junge · Elite</strong>{' '}
          may serve; the board keeps his heat, and the city remembers every answered name.
        </p>
      </div>
      {notice && (
        <p data-testid="jungen-board-notice" className="text-xs text-[#EAE1D0] border-l-2 border-[#22ccb8] pl-2">
          {notice}
        </p>
      )}
      <div className="space-y-3">
        {enrolled.map((heir) => (
          <BoardJungeCard
            key={heir.id}
            campaign={campaign}
            heir={heir}
            onEnsure={onEnsureJungenMissionBoard}
            onOutbid={onOutbidJungenMission}
            onLayGroundwork={onLayJungenGroundwork}
            onResolve={onResolveJungenMission}
            onNotice={setNotice}
            onMissionCue={onMissionCue}
          />
        ))}
      </div>
    </section>
  );
}
