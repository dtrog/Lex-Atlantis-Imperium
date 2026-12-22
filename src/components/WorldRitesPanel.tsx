import React, { useEffect, useId, useReducer, useRef, useState } from 'react';
import type { CampaignState } from '../game/types';
import { audioEngine } from '../game/audio';
import { arenaAudio } from '../game/arenaAudio';
import {
  BROKERS_SCALE_COPY,
  GUTTER_CLEAN_COPY,
  formatRiteClamps,
  gutterCutOffer,
  sentenceOffer,
  whisperOffer,
  type GutterCutOffer,
  type GutterCutStatus,
  type RiteClamp,
  type SentenceOffer,
  type SentenceStatus,
  type WhisperOffer,
  type WhisperStatus,
} from '../game/worldRites';
import {
  createWorldRitesMachineState,
  riteFocusTargets,
  worldRitesMachineReducer,
  type ConfirmRite,
} from '../game/worldRitesMachine';

/**
 * W2-H — The Three Dark Verbs.
 *
 * The in-world dossier blocks for the three rites:
 *   – The Gutter's Cut  at the Broker's Scale   (`entity_brokers_scale`)
 *   – The Sentence      at the Carnifex's Dais  (`entity_office_executioner`)
 *   – The Whisper       against a rival legation (`entity_rival_<rivalId>`)
 *
 * Presentational + audio cues only: every number and gate is read from the
 * pure `worldRites` offer builders (which measure the live engines' applied
 * deltas on a copy and expose both nominal and applied values), and the
 * parent/App owns the engine calls. Gutter is one-click; Sentence and Whisper
 * are two-step (arm → confirm) so an irreversible act is never a misclick —
 * that lifecycle lives in the pure `worldRitesMachine` reducer. Inline
 * feedback is announced through a live region.
 */

/** The pickable 3D entity id for the Broker's Scale (the lead adds the pickable). */
export const BROKERS_SCALE_ENTITY_ID = 'entity_brokers_scale';
/** The existing Executioner pavilion entity. */
export const EXECUTIONER_ENTITY_ID = 'entity_office_executioner';
/** Rival holo-rig entities are `entity_rival_<rivalId>`. */
export const RIVAL_ENTITY_PREFIX = 'entity_rival_';

/**
 * Optional outcome returned by the wiring callbacks. App's handlers return
 * `{ ok, message }` so the panel can show the engine's exact result inline;
 * plain `void` callbacks are tolerated (the panel then assumes success and
 * uses its own fallback copy).
 */
export interface WorldRiteActionResult {
  ok: boolean;
  message: string;
}

export type WorldRiteOutcome = WorldRiteActionResult | void;

export interface WorldRitesPanelProps {
  campaign: CampaignState;
  /** Selected 3D entity id. `entity_brokers_scale`, `entity_office_executioner` and `entity_rival_*` focus a rite. */
  selectedEntityId?: string | null;
  /** Existing world callback — the Cut is performed through the civic duty engine. */
  onPerformCivicDuty: (dutyId: string, choiceId: string) => WorldRiteOutcome;
  /** New: sentence the first war captive (`performOfficePractice('executioner','public_example',subjectId)`). */
  onWorldSentence?: (subjectId: string) => WorldRiteOutcome;
  /** New: whisper against a rival (`applyZersetzung(rivalId,'rival_faction','rumor_seeding')`). */
  onWorldWhisper?: (rivalId: string) => WorldRiteOutcome;
  /** Optional compact always-on variant: show all three rites regardless of `selectedEntityId`. */
  alwaysOn?: boolean;
  className?: string;
}

type RiteKey = 'gutter' | 'sentence' | 'whisper';

interface RiteFeedback {
  rite: RiteKey;
  tone: 'success' | 'error';
  text: string;
}

// ---------------------------------------------------------------------------
// Copy — the authored rite copy (W2-H spec). Kept here, close to the markup.
// ---------------------------------------------------------------------------

const DARK_RITE_COPY = {
  gutter: {
    kicker: "Dark Rite · The Cut",
    place: "The Broker's Scale",
    title: "The Gutter's Cut",
    aside: 'The ledger looks away.',
    action: 'Take the cut',
  },
  sentence: {
    kicker: 'Dark Rite · The Sentence',
    place: "The Carnifex's Dais",
    title: "The Sentence at the Carnifex's Dais",
    body: 'A war captive stands upon the marble. The axe has waited since dawn.',
    action: 'Pronounce the sentence',
    confirm: 'Let the axe fall',
    cancel: 'Hold the axe',
  },
  whisper: {
    kicker: 'Dark Rite · The Whisper',
    place: 'The Legation',
    title: 'The Whisper against the Legation',
    body: 'A whisper is cheaper than an army. The court will never trace whose mouth it left.',
    action: 'Whisper it',
    confirm: 'Seal the whisper',
    cancel: 'Withdraw the whisper',
  },
} as const;

const SENTENCE_OFFICE_COPY =
  'The axe sleeps. Hold the office of the Executioner — or the Imperium — to sentence here.';
const SENTENCE_SPENT_COPY = 'The sentence is sealed this cycle.';
const SENTENCE_NO_SUBJECT_COPY = 'No war captive stands upon the marble.';
const WHISPER_OFFICE_COPY =
  'Only the Custos Umbrae, the Speculator, or the Imperium can whisper against a legation.';
const WHISPER_NO_RIVAL_COPY = 'No rival legation stands to whisper against.';
const WHISPER_UNKNOWN_RIVAL_COPY = 'No such legation answers the whisper.';
const WHISPER_STAGE_COPY = 'The court is not yet dark enough for whispers.';
const MISSING_CALLBACK_COPY = 'This rite is not yet sealed into the world.';
const THROWN_COPY = 'The rite could not be completed.';

const GUTTER_PILL: Record<GutterCutStatus, string> = {
  ready: 'Ready',
  sealed: 'Sealed this cycle',
  locked: 'Locked',
  unavailable: 'Unavailable',
};

const SENTENCE_PILL: Record<SentenceStatus, string> = {
  ready: 'Ready',
  office: 'Office required',
  spent: 'Sealed this cycle',
  no_subject: 'No captive',
  unavailable: 'Unavailable',
};

const WHISPER_PILL: Record<WhisperStatus, string> = {
  ready: 'Ready',
  stage: 'Stage locked',
  office: 'Office required',
  purse: 'Purse too light',
  no_rival: 'No legation',
  unknown_rival: 'Unknown legation',
  unavailable: 'Unavailable',
};

const PILL_READY = 'border-[#3EE8D2]/50 bg-[#0E2422] text-[#7CE0C9]';
const PILL_GATED = 'border-[#8C3B3B]/70 bg-[#261418] text-[#F08E8E]';
const PILL_MUTED = 'border-[#3B322B] bg-[#17141C] text-[#A39887]';
const CHIP =
  'inline-flex items-center rounded-sm border border-[#3B322B] bg-[#121016] px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-wide text-[#E0B04E]';
const DARK_BUTTON =
  'inline-flex items-center justify-center rounded border border-[#8C3B3B] bg-[#1F1215] px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#F08E8E] hover:border-[#C25050] hover:bg-[#2A171B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F08E8E] disabled:cursor-not-allowed disabled:opacity-45';
const GOLD_BUTTON =
  'inline-flex items-center justify-center rounded border border-[#D4A44A]/70 bg-[#2A2114] px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0] hover:border-[#F5DBA0] hover:bg-[#382B19] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5DBA0] disabled:cursor-not-allowed disabled:opacity-45';
const GHOST_BUTTON =
  'inline-flex items-center justify-center rounded border border-[#4A3E33] bg-[#141118] px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#C6BAA6] hover:border-[#8B7B63] hover:text-[#F5DBA0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0B04E]';

// ---------------------------------------------------------------------------
// Pure formatting helpers
// ---------------------------------------------------------------------------

function signed(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  return `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
}

function pillClass(ready: boolean): string {
  return ready ? PILL_READY : PILL_GATED;
}

/**
 * `+6 DA`, `trust −5`, `+10 XP`, `Ethics −2`, `Dominance +2` — the deltas the
 * engine actually applies. When a nominal effect was clamped to 0 the chip is
 * still shown (`trust 0`) so the effect list never silently omits a priced bite.
 */
function gutterDeltaParts(offer: GutterCutOffer): string[] {
  const parts: string[] = [];
  if (offer.dinarii !== 0 || offer.appliedDinarii !== 0) {
    parts.push(`${signed(offer.appliedDinarii)} DA`);
  }
  if (offer.trust !== 0 || offer.appliedTrust !== 0) parts.push(`trust ${signed(offer.appliedTrust)}`);
  if (offer.xp !== 0 || offer.appliedXp !== 0) parts.push(`${signed(offer.appliedXp)} XP`);
  if (offer.ethical !== 0 || offer.appliedEthical !== 0) {
    parts.push(`Ethics ${signed(offer.appliedEthical)}`);
  }
  if (offer.dominance !== 0 || offer.appliedDominance !== 0) {
    parts.push(`Dominance ${signed(offer.appliedDominance)}`);
  }
  return parts;
}

function sentenceDeltaParts(offer: SentenceOffer): string[] {
  const parts: string[] = [
    offer.appliedRemovesSubject ? 'removed' : 'not removed',
    `Dominance ${signed(offer.appliedDominance)}`,
    `Tyranny ${signed(offer.appliedTyranny)}`,
    `Ethics ${signed(offer.appliedEthical)}`,
    `Suspicion ${signed(offer.appliedSuspicion)}`,
    `Stability ${signed(offer.appliedStability)}`,
  ];
  if (offer.appliedRemainsAdded > 0) parts.push('a body for the Libitinarius');
  return parts;
}

function whisperDeltaParts(offer: WhisperOffer): string[] {
  return [
    `${offer.appliedDinarii} DA`,
    `influence ${signed(-offer.appliedInfluenceDrop)}`,
    `Shadow ${signed(offer.appliedShadow)}`,
  ];
}

/** The rite an entity focuses, if any. `entity_rival_*` yields its rival id too. */
function riteFocus(selectedEntityId?: string | null): { rite: RiteKey; rivalId?: string } | null {
  if (selectedEntityId === BROKERS_SCALE_ENTITY_ID) return { rite: 'gutter' };
  if (selectedEntityId === EXECUTIONER_ENTITY_ID) return { rite: 'sentence' };
  if (typeof selectedEntityId === 'string' && selectedEntityId.startsWith(RIVAL_ENTITY_PREFIX)) {
    const rivalId = selectedEntityId.slice(RIVAL_ENTITY_PREFIX.length);
    if (rivalId) return { rite: 'whisper', rivalId };
  }
  return null;
}

function normaliseOutcome(outcome: WorldRiteOutcome, fallback: string): { ok: boolean; message: string } {
  if (outcome && typeof outcome === 'object' && typeof outcome.ok === 'boolean') {
    const message =
      typeof outcome.message === 'string' && outcome.message.trim().length > 0 ? outcome.message : fallback;
    return { ok: outcome.ok, message };
  }
  return { ok: true, message: fallback };
}

/** Audio is a nicety: a muted/unsupported context must never break the rite. */
function safeCue(run: () => void): void {
  try {
    run();
  } catch {
    // The rite still happened.
  }
}

function playWhisperCue(): void {
  safeCue(() => {
    const engine = audioEngine as unknown as { playWhisper?: () => void };
    if (typeof engine.playWhisper === 'function') engine.playWhisper.call(audioEngine);
    else audioEngine.playClick();
  });
}

// ---------------------------------------------------------------------------
// Small presentational pieces
// ---------------------------------------------------------------------------

const DeltaChips: React.FC<{ parts: string[]; label: string; describedBy?: string }> = ({
  parts,
  label,
  describedBy,
}) => (
  <ul aria-label={label} aria-describedby={describedBy} className="flex flex-wrap gap-1.5">
    {parts.map((part) => (
      <li key={part} className={CHIP}>
        {part}
      </li>
    ))}
  </ul>
);

/**
 * One concise line for every delta the engine clamped, e.g.
 * `Clamped at the standing bound: trust −1 (nominal −5, clamped).`
 * Rendered next to the applied chips; the authored `detail` paragraph is
 * labelled "nominal" at the same time so the two never contradict silently.
 */
const ClampNote: React.FC<{ id: string; testId: string; clamps: RiteClamp[] }> = ({
  id,
  testId,
  clamps,
}) => {
  if (clamps.length === 0) return null;
  return (
    <p id={id} data-testid={testId} className="text-[10px] leading-snug text-[#F0B27A]">
      Clamped at the standing bound: {formatRiteClamps(clamps)}.
    </p>
  );
};

/** Marks an engine-authored paragraph that still carries the nominal numbers. */
const NominalTag: React.FC = () => (
  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#F0B27A]">
    Authored detail (nominal):{' '}
  </span>
);

const RiteHeading: React.FC<{
  id: string;
  kicker: string;
  place: string;
  title: string;
  statusLabel: string;
  statusClass: string;
}> = ({ id, kicker, place, title, statusLabel, statusClass }) => (
  <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F08E8E]">{kicker}</span>
      <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-wider ${statusClass}`}>
        {statusLabel}
      </span>
    </div>
    <div className="space-y-0.5">
      <div className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#C89B54]">{place}</div>
      <h4 id={id} className="font-display text-[15px] font-bold leading-tight text-[#F5DBA0]">
        {title}
      </h4>
    </div>
  </>
);

// ---------------------------------------------------------------------------
// The panel
// ---------------------------------------------------------------------------

export const WorldRitesPanel: React.FC<WorldRitesPanelProps> = ({
  campaign,
  selectedEntityId = null,
  onPerformCivicDuty,
  onWorldSentence,
  onWorldWhisper,
  alwaysOn = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const focus = riteFocus(selectedEntityId);
  const showGutter = alwaysOn || focus?.rite === 'gutter';
  const showSentence = alwaysOn || focus?.rite === 'sentence';
  const showWhisper = alwaysOn || focus?.rite === 'whisper';
  const rivalId = focus?.rite === 'whisper' ? focus.rivalId : undefined;

  // Pure reads — no campaign writes. The offer builders run the real engines
  // on a copy to measure applied deltas; the thrown-away state is never kept.
  const gutter = gutterCutOffer(campaign);
  const sentence = sentenceOffer(campaign);
  const whisper = whisperOffer(campaign, rivalId);

  const sentenceKey = sentence.offer ? sentence.offer.subjectId : null;
  const whisperKey = whisper.offer ? `${whisper.offer.rivalId}:${whisper.offer.influenceBefore}` : null;

  // The two-step confirm lifecycle lives in a pure reducer (worldRitesMachine):
  // arm → confirm / cancel / Escape / auto-disarm, plus focus-restore requests.
  const [machine, dispatch] = useReducer(
    worldRitesMachineReducer,
    {
      selectionKey: selectedEntityId ?? null,
      sentenceKey,
      whisperKey,
    },
    createWorldRitesMachineState
  );
  const confirm = machine.armed;
  const [feedback, setFeedback] = useState<RiteFeedback | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const handledFocusNonce = useRef(0);
  const lastSelection = useRef<string | null | undefined>(selectedEntityId);

  // A new selection is a new rite: drop stale inline feedback. (The machine's
  // `sync` event drops the armed confirm and requests focus.)
  useEffect(() => {
    if (lastSelection.current === selectedEntityId) return;
    lastSelection.current = selectedEntityId;
    setFeedback(null);
  }, [selectedEntityId]);

  // Feed the pure machine the current selection + offer keys. If an armed
  // confirm's target moves (sealed, spent, captive gone, rival influence
  // changed) or the selection changes, the reducer auto-disarms and asks for
  // focus back on the action control.
  useEffect(() => {
    dispatch({ type: 'sync', selectionKey: selectedEntityId ?? null, sentenceKey, whisperKey });
  }, [selectedEntityId, sentenceKey, whisperKey]);

  // Move focus onto the confirm control so Enter twice cannot accidentally
  // fall through to something else.
  useEffect(() => {
    if (confirm) confirmRef.current?.focus();
  }, [confirm]);

  // Restore focus whenever the machine asks for it: cancel, Escape, a confirm
  // (success or a refusal), or an auto-disarm when the selection/campaign
  // moves under an armed confirm. `riteFocusTargets` orders the candidates:
  // the requested rite's action control, then the newly selected rite's action
  // control (cross-rite selection change), then the rite container
  // (articles are tabIndex=-1) when a successful Sentence's action is gone —
  // so focus never drops to <body>.
  useEffect(() => {
    if (!machine.focus) return;
    // Handle each request exactly once: a later selection change (which changes
    // `focus?.rite` below) must not replay an old focus request.
    if (machine.focus.nonce === handledFocusNonce.current) return;
    handledFocusNonce.current = machine.focus.nonce;
    const selectedRite = focus?.rite ?? null;
    for (const target of riteFocusTargets(uid, machine.focus.rite, selectedRite)) {
      const element = document.getElementById(target.id);
      if (!element) continue;
      if (target.kind === 'action') {
        if (element instanceof HTMLElement && !(element as HTMLButtonElement).disabled) {
          element.focus();
          return;
        }
        continue;
      }
      const article = element.closest('article');
      if (article instanceof HTMLElement) {
        article.focus();
        return;
      }
    }
  }, [machine.focus, uid, focus?.rite]);

  // Escape disarms and asks the machine for focus back on the action control.
  useEffect(() => {
    if (!machine.armed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      dispatch({ type: 'escape' });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [machine.armed]);

  if (!showGutter && !showSentence && !showWhisper) return null;

  // -- actions --------------------------------------------------------------

  const takeCut = () => {
    const offer = gutter.offer;
    if (!offer) return;
    if (typeof onPerformCivicDuty !== 'function') {
      setFeedback({ rite: 'gutter', tone: 'error', text: MISSING_CALLBACK_COPY });
      return;
    }
    const fallback = `${offer.outcome} (${gutterDeltaParts(offer).join(', ')})`;
    let result: { ok: boolean; message: string };
    try {
      result = normaliseOutcome(onPerformCivicDuty(offer.dutyId, offer.choiceId), fallback);
    } catch {
      result = { ok: false, message: THROWN_COPY };
    }
    setFeedback({ rite: 'gutter', tone: result.ok ? 'success' : 'error', text: result.message });
    if (result.ok) safeCue(() => audioEngine.playCoins());
  };

  const armSentence = () => {
    const offer = sentence.offer;
    if (!offer) return;
    setFeedback(null);
    dispatch({ type: 'arm', rite: 'sentence', key: offer.subjectId });
    safeCue(() => audioEngine.playClick());
  };

  const letAxeFall = () => {
    const offer = sentence.offer;
    if (!offer) return;
    if (typeof onWorldSentence !== 'function') {
      setFeedback({ rite: 'sentence', tone: 'error', text: MISSING_CALLBACK_COPY });
      dispatch({ type: 'cancel' });
      return;
    }
    const fallback =
      `The axe has fallen. ${offer.subjectName} is gone; a body waits for the Libitinarius. ` +
      `(${sentenceDeltaParts(offer).join(' · ')})`;
    let result: { ok: boolean; message: string };
    try {
      result = normaliseOutcome(onWorldSentence(offer.subjectId), fallback);
    } catch {
      result = { ok: false, message: THROWN_COPY };
    }
    setFeedback({ rite: 'sentence', tone: result.ok ? 'success' : 'error', text: result.message });
    // Every confirm ends the armed state and asks for focus back on the
    // action control (or the rite container once the sentence is spent).
    dispatch({ type: 'confirm', rite: 'sentence', key: offer.subjectId });
    if (result.ok) {
      safeCue(() => arenaAudio.playArenaHorn('start'));
      safeCue(() => audioEngine.playSealStamp());
    }
  };

  const armWhisper = () => {
    const offer = whisper.offer;
    if (!offer) return;
    setFeedback(null);
    dispatch({ type: 'arm', rite: 'whisper', key: `${offer.rivalId}:${offer.influenceBefore}` });
    safeCue(() => audioEngine.playClick());
  };

  const sealWhisper = () => {
    const offer = whisper.offer;
    if (!offer) return;
    if (typeof onWorldWhisper !== 'function') {
      setFeedback({ rite: 'whisper', tone: 'error', text: MISSING_CALLBACK_COPY });
      dispatch({ type: 'cancel' });
      return;
    }
    const fallback =
      `The whisper is planted. ${offer.leaderName}'s influence falls from ${offer.influenceBefore} to ` +
      `${offer.influenceAfter}; Shadow ${signed(offer.appliedShadow)}.`;
    let result: { ok: boolean; message: string };
    try {
      result = normaliseOutcome(onWorldWhisper(offer.rivalId), fallback);
    } catch {
      result = { ok: false, message: THROWN_COPY };
    }
    setFeedback({ rite: 'whisper', tone: result.ok ? 'success' : 'error', text: result.message });
    dispatch({ type: 'confirm', rite: 'whisper', key: `${offer.rivalId}:${offer.influenceBefore}` });
    if (result.ok) playWhisperCue();
  };

  const cancelConfirm = () => {
    dispatch({ type: 'cancel' });
  };

  // -- gate copy ------------------------------------------------------------

  const gutterReason = gutter.offer ? '' : gutter.reason || GUTTER_CLEAN_COPY;

  const sentenceGate = !sentence.offer
    ? sentence.status === 'office'
      ? { line: SENTENCE_OFFICE_COPY, detail: sentence.reason }
      : sentence.status === 'spent'
        ? { line: SENTENCE_SPENT_COPY, detail: sentence.reason }
        : sentence.status === 'no_subject'
          ? { line: SENTENCE_NO_SUBJECT_COPY, detail: sentence.reason }
          : { line: sentence.reason || 'The axe sleeps.', detail: '' }
    : null;

  const whisperGate = !whisper.offer
    ? whisper.status === 'office'
      ? { line: WHISPER_OFFICE_COPY, detail: whisper.reason }
      : whisper.status === 'stage'
        ? { line: WHISPER_STAGE_COPY, detail: whisper.reason }
        : whisper.status === 'purse'
          ? { line: whisper.reason || 'Requires 60 DA.', detail: '' }
          : whisper.status === 'no_rival'
            ? { line: WHISPER_NO_RIVAL_COPY, detail: whisper.reason }
            : whisper.status === 'unknown_rival'
              ? { line: WHISPER_UNKNOWN_RIVAL_COPY, detail: whisper.reason }
              : { line: whisper.reason || 'The whisper cannot be read.', detail: '' }
    : null;

  // One live region, mounted from the first render (so a screen reader is
  // already watching it when a feedback line arrives); sr-only until then.
  const feedbackNode = (
    <div
      data-testid="world3d-rite-feedback"
      data-tone={feedback ? feedback.tone : 'idle'}
      role="status"
      aria-live={feedback?.tone === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={
        feedback
          ? `rounded-md border px-3 py-2 ${
              feedback.tone === 'success'
                ? 'border-[#3EE8D2]/50 bg-[#0E1A1B] text-[#EAE1D0]'
                : 'border-[#8C3B3B] bg-[#1F1215] text-[#F0D7A8]'
            }`
          : 'sr-only'
      }
    >
      {feedback && (
        <>
          <div className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#C89B54]">
            {feedback.tone === 'success' ? 'The rite is sealed' : 'The rite is refused'}
          </div>
          <p className="mt-0.5 text-[11px] leading-snug">{feedback.text}</p>
        </>
      )}
    </div>
  );

  const sentenceWired = typeof onWorldSentence === 'function';
  const whisperWired = typeof onWorldWhisper === 'function';
  const gutterWired = typeof onPerformCivicDuty === 'function';

  // -- markup ---------------------------------------------------------------

  return (
    <section
      data-testid="world-rites-panel"
      aria-labelledby={`${uid}-title`}
      className={`gothic-panel rounded-lg p-3.5 space-y-3 ${className}`.trim()}
    >
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">
            Dark Rites · The Three Verbs
          </div>
          <span className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#A39887]">
            Applied engine deltas &middot; clamped prices marked
          </span>
        </div>
        <h3 id={`${uid}-title`} className="font-display text-base font-bold leading-tight text-[#F5DBA0]">
          The Three Dark Verbs
        </h3>
        <p className="text-[11px] leading-snug text-[#A39887]">
          Three ways to make the city remember you: the Cut that pays, the Sentence that echoes, the
          Whisper that leaves no fingerprints. Each offer shows the change the engine will actually
          apply on this campaign; where a standing bound (0&ndash;100 counters, influence clamped at
          0, a missing origin nation) reduces the nominal price, the authored nominal detail and the
          clamped note stay visible beside the applied chips.
        </p>
      </header>

      {showGutter && (
        <article
          data-testid="world3d-rite-gutter"
          data-rite="gutter"
          data-status={gutter.status}
          aria-labelledby={`${uid}-gutter-title`}
          tabIndex={-1}
          className={`rounded-md border bg-[#0D0B10]/90 p-3 space-y-2 ${
            focus?.rite === 'gutter' ? 'border-[#8C3B3B]' : 'border-[#3B322B]'
          }`}
        >
          <RiteHeading
            id={`${uid}-gutter-title`}
            kicker={DARK_RITE_COPY.gutter.kicker}
            place={DARK_RITE_COPY.gutter.place}
            title={DARK_RITE_COPY.gutter.title}
            statusLabel={GUTTER_PILL[gutter.status]}
            statusClass={pillClass(gutter.status === 'ready')}
          />
          <p className="text-[11px] italic leading-snug text-[#C6BAA6]">{BROKERS_SCALE_COPY}</p>

          {gutter.offer ? (
            <>
              <div className="space-y-1.5 rounded border border-[#3B322B] bg-[#141118] px-2.5 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <div
                    data-testid="world3d-rite-gutter-label"
                    className="font-display text-[13px] font-bold leading-tight text-[#F5DBA0]"
                  >
                    {gutter.offer.label}
                  </div>
                  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#7CE0C9]">
                    {gutter.offer.roleName} · {gutter.offer.dutyVerb}
                  </span>
                </div>
                <p
                  data-testid="world3d-rite-gutter-detail"
                  data-nominal={gutter.offer.clamped ? 'true' : 'false'}
                  className="text-[11px] leading-snug text-[#D5CCB9]"
                >
                  {gutter.offer.clamped && <NominalTag />}
                  {gutter.offer.detail}
                </p>
                <DeltaChips
                  parts={gutterDeltaParts(gutter.offer)}
                  label="Applied Gutter's Cut effects"
                  describedBy={gutter.offer.clamped ? `${uid}-gutter-clamped` : undefined}
                />
                <ClampNote
                  id={`${uid}-gutter-clamped`}
                  testId="world3d-rite-gutter-clamped"
                  clamps={gutter.offer.clamps}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] italic text-[#8B7B63]">{DARK_RITE_COPY.gutter.aside}</span>
                <button
                  type="button"
                  id={`${uid}-gutter-action`}
                  data-testid="world3d-rite-gutter-action"
                  onClick={takeCut}
                  disabled={!gutterWired}
                  title={gutterWired ? undefined : MISSING_CALLBACK_COPY}
                  className={GOLD_BUTTON}
                >
                  {DARK_RITE_COPY.gutter.action}
                </button>
              </div>
              {!gutterWired && (
                <p className="text-[10px] text-[#8B7B63]">{MISSING_CALLBACK_COPY}</p>
              )}
            </>
          ) : (
            <div
              data-testid="world3d-rite-gutter-reason"
              className="rounded border border-[#2E3244] bg-[#111018] px-2.5 py-2 space-y-1"
            >
              <p className="text-[11px] leading-snug text-[#C6BAA6]">{gutterReason}</p>
              {gutter.status === 'locked' && (
                <p className="text-[10px] leading-snug text-[#8B7B63]">
                  Rank a little further and the Scale will weigh your cut. The scale is cold until then.
                </p>
              )}
            </div>
          )}
        </article>
      )}

      {showSentence && (
        <article
          data-testid="world3d-rite-sentence"
          data-rite="sentence"
          data-status={sentence.status}
          aria-labelledby={`${uid}-sentence-title`}
          tabIndex={-1}
          className={`rounded-md border bg-[#0D0B10]/90 p-3 space-y-2 ${
            focus?.rite === 'sentence' ? 'border-[#8C3B3B]' : 'border-[#3B322B]'
          }`}
        >
          <RiteHeading
            id={`${uid}-sentence-title`}
            kicker={DARK_RITE_COPY.sentence.kicker}
            place={DARK_RITE_COPY.sentence.place}
            title={DARK_RITE_COPY.sentence.title}
            statusLabel={SENTENCE_PILL[sentence.status]}
            statusClass={pillClass(sentence.status === 'ready')}
          />
          <p className="text-[11px] italic leading-snug text-[#C6BAA6]">{DARK_RITE_COPY.sentence.body}</p>

          {sentence.offer ? (
            <>
              <div className="space-y-1.5 rounded border border-[#3B322B] bg-[#141118] px-2.5 py-2">
                <div
                  data-testid="world3d-rite-sentence-label"
                  className="font-display text-[13px] font-bold leading-tight text-[#F5DBA0]"
                >
                  {sentence.offer.label}
                </div>
                <p className="text-[10px] font-mono-num text-[#9BB8FF]">{sentence.offer.subjectDetail}</p>
                <p
                  data-testid="world3d-rite-sentence-detail"
                  data-nominal={sentence.offer.clamped ? 'true' : 'false'}
                  className="text-[11px] leading-snug text-[#D5CCB9]"
                >
                  {sentence.offer.clamped && <NominalTag />}
                  {sentence.offer.detail}
                </p>
                <DeltaChips
                  parts={sentenceDeltaParts(sentence.offer)}
                  label="Applied Sentence effects"
                  describedBy={sentence.offer.clamped ? `${uid}-sentence-clamped` : undefined}
                />
                <ClampNote
                  id={`${uid}-sentence-clamped`}
                  testId="world3d-rite-sentence-clamped"
                  clamps={sentence.offer.clamps}
                />
                <p
                  data-testid="world3d-rite-sentence-effect"
                  data-nominal={sentence.offer.clamped ? 'true' : 'false'}
                  className="text-[10px] leading-snug text-[#8B7B63]"
                >
                  {sentence.offer.clamped && <NominalTag />}
                  {sentence.offer.effect}
                </p>
              </div>

              {confirm?.rite === 'sentence' && confirm.key === sentence.offer.subjectId ? (
                <div
                  role="group"
                  aria-label={`Confirm the sentence on ${sentence.offer.subjectName}`}
                  className="space-y-2 rounded border border-[#8C3B3B] bg-[#1F1215] px-2.5 py-2"
                >
                  <p className="text-[11px] leading-snug text-[#F0D7A8]">
                    The axe is raised over <strong className="font-display text-[#F5DBA0]">{sentence.offer.subjectName}</strong>.
                    This cannot be undone.
                  </p>
                  <p className="text-[10px] leading-snug text-[#C6BAA6]">
                    {sentence.offer.clamped && <NominalTag />}
                    {sentence.offer.detail}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      ref={confirmRef}
                      type="button"
                      data-testid="world3d-rite-sentence-confirm"
                      onClick={letAxeFall}
                      className={DARK_BUTTON}
                    >
                      {DARK_RITE_COPY.sentence.confirm}
                    </button>
                    <button
                      type="button"
                      data-testid="world3d-rite-sentence-cancel"
                      onClick={cancelConfirm}
                      className={GHOST_BUTTON}
                    >
                      {DARK_RITE_COPY.sentence.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    id={`${uid}-sentence-action`}
                    data-testid="world3d-rite-sentence-action"
                    onClick={armSentence}
                    disabled={!sentenceWired}
                    title={sentenceWired ? undefined : MISSING_CALLBACK_COPY}
                    className={GOLD_BUTTON}
                  >
                    {DARK_RITE_COPY.sentence.action}
                  </button>
                </div>
              )}
              {!sentenceWired && <p className="text-[10px] text-[#8B7B63]">{MISSING_CALLBACK_COPY}</p>}
            </>
          ) : (
            sentenceGate && (
              <div
                data-testid="world3d-rite-sentence-reason"
                className="rounded border border-[#2E3244] bg-[#111018] px-2.5 py-2 space-y-1"
              >
                <p className="text-[11px] leading-snug text-[#C6BAA6]">{sentenceGate.line}</p>
                {sentenceGate.detail && sentenceGate.detail !== sentenceGate.line && (
                  <p className="text-[10px] leading-snug text-[#8B7B63]">{sentenceGate.detail}</p>
                )}
              </div>
            )
          )}
        </article>
      )}

      {showWhisper && (
        <article
          data-testid="world3d-rite-whisper"
          data-rite="whisper"
          data-status={whisper.status}
          aria-labelledby={`${uid}-whisper-title`}
          tabIndex={-1}
          className={`rounded-md border bg-[#0D0B10]/90 p-3 space-y-2 ${
            focus?.rite === 'whisper' ? 'border-[#6E487D]' : 'border-[#3B322B]'
          }`}
        >
          <RiteHeading
            id={`${uid}-whisper-title`}
            kicker={DARK_RITE_COPY.whisper.kicker}
            place={DARK_RITE_COPY.whisper.place}
            title={DARK_RITE_COPY.whisper.title}
            statusLabel={WHISPER_PILL[whisper.status]}
            statusClass={pillClass(whisper.status === 'ready')}
          />
          <p className="text-[11px] italic leading-snug text-[#C6BAA6]">{DARK_RITE_COPY.whisper.body}</p>

          {whisper.offer ? (
            <>
              <div className="space-y-1.5 rounded border border-[#3B322B] bg-[#141118] px-2.5 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <div
                    data-testid="world3d-rite-whisper-label"
                    className="font-display text-[13px] font-bold leading-tight text-[#F5DBA0]"
                  >
                    {whisper.offer.label} — {whisper.offer.leaderName}
                  </div>
                  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#E6C7F5]">
                    {whisper.offer.rivalName}
                  </span>
                </div>
                <p className="text-[10px] font-mono-num text-[#C6BAA6]">
                  {whisper.offer.leaderTitle ? `${whisper.offer.leaderTitle} · ` : ''}
                  influence {whisper.offer.influenceBefore} → {whisper.offer.influenceAfter}
                </p>
                <p
                  data-testid="world3d-rite-whisper-detail"
                  data-nominal={whisper.offer.clamped ? 'true' : 'false'}
                  className="text-[11px] leading-snug text-[#D5CCB9]"
                >
                  {whisper.offer.clamped && <NominalTag />}
                  {whisper.offer.detail}
                </p>
                <DeltaChips
                  parts={whisperDeltaParts(whisper.offer)}
                  label="Applied Whisper effects"
                  describedBy={whisper.offer.clamped ? `${uid}-whisper-clamped` : undefined}
                />
                <ClampNote
                  id={`${uid}-whisper-clamped`}
                  testId="world3d-rite-whisper-clamped"
                  clamps={whisper.offer.clamps}
                />
                {whisper.offer.disenfranchisedAfter && (
                  <p
                    data-testid="world3d-rite-whisper-disenfranchise"
                    className="text-[10px] font-semibold uppercase tracking-wider text-[#F08E8E]"
                  >
                    At {whisper.offer.influenceAfter} influence the legation stands DISENFRANCHISED.
                  </p>
                )}
                <p className="text-[10px] leading-snug text-[#8B7B63]">{whisper.offer.techniqueDescription}</p>
              </div>

              {confirm?.rite === 'whisper' && confirm.key === whisperKey ? (
                <div
                  role="group"
                  aria-label={`Confirm the whisper against ${whisper.offer.leaderName}`}
                  className="space-y-2 rounded border border-[#6E487D] bg-[#1A1220] px-2.5 py-2"
                >
                  <p className="text-[11px] leading-snug text-[#F0D7A8]">
                    The whisper is prepared against{' '}
                    <strong className="font-display text-[#F5DBA0]">{whisper.offer.leaderName}</strong>. The court
                    will never trace whose mouth it left.
                  </p>
                  <p className="text-[10px] leading-snug text-[#C6BAA6]">
                    {whisper.offer.clamped && <NominalTag />}
                    {whisper.offer.detail}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      ref={confirmRef}
                      type="button"
                      data-testid="world3d-rite-whisper-confirm"
                      onClick={sealWhisper}
                      className={DARK_BUTTON}
                    >
                      {DARK_RITE_COPY.whisper.confirm}
                    </button>
                    <button
                      type="button"
                      data-testid="world3d-rite-whisper-cancel"
                      onClick={cancelConfirm}
                      className={GHOST_BUTTON}
                    >
                      {DARK_RITE_COPY.whisper.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    id={`${uid}-whisper-action`}
                    data-testid="world3d-rite-whisper-action"
                    onClick={armWhisper}
                    disabled={!whisperWired}
                    title={whisperWired ? undefined : MISSING_CALLBACK_COPY}
                    className={GOLD_BUTTON}
                  >
                    {DARK_RITE_COPY.whisper.action}
                  </button>
                </div>
              )}
              {!whisperWired && <p className="text-[10px] text-[#8B7B63]">{MISSING_CALLBACK_COPY}</p>}
            </>
          ) : (
            whisperGate && (
              <div
                data-testid="world3d-rite-whisper-reason"
                className="rounded border border-[#2E3244] bg-[#111018] px-2.5 py-2 space-y-1"
              >
                <p className="text-[11px] leading-snug text-[#C6BAA6]">{whisperGate.line}</p>
                {whisperGate.detail && whisperGate.detail !== whisperGate.line && (
                  <p className="text-[10px] leading-snug text-[#8B7B63]">{whisperGate.detail}</p>
                )}
              </div>
            )
          )}
        </article>
      )}

      {feedbackNode}
    </section>
  );
};

export default WorldRitesPanel;
