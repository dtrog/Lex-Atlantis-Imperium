import React, { useEffect, useRef, useState } from 'react';
import { ASSET_PATHS } from '../game/data';
import { resolveVettingInquiries } from '../game/polityEngine';
import type { CampaignState } from '../game/types';
import { voiceEngine } from '../game/voiceEngine';

export interface VettingSpeechOverlayProps {
  campaign: CampaignState;
  /** True while the sovereign avatar is close to Examinator-III in the 3D world. */
  nearAgent: boolean;
  /** Same deterministic engine the Polity panel uses. Return shape is exact. */
  onAnswerVetting: (inquiryId: string, optionIndex: number) => { accepted: boolean; feedback: string };
  /** Launches the Regula Octava 3D AP duel. */
  onLaunchVettingDuel: () => void;
  /** Optional: request the world camera jump to the Examinator landmark. */
  onFocusAgent?: () => void;
}

type DocketInquiry = ReturnType<typeof resolveVettingInquiries>[number];

interface FieldVerdict {
  accepted: boolean;
  feedback: string;
  /** The inquiry this verdict answers; kept so the answered question stays on screen until Continue. */
  forId: string;
  /**
   * The pending inquiry id this verdict expects the docket to show once the
   * parent has applied an accepted answer (`null` = the docket is complete).
   * Only used to drop a verdict if the docket moves for some unrelated reason.
   */
  expectedPendingId: string | null;
}

const OPTION_NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2]';

const CARD_FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A44A]/70';

const GLASS_CARD =
  'relative rounded-2xl border border-[#D4A44A]/55 bg-[#0B0C14]/93 backdrop-blur-sm shadow-[0_22px_60px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(245,219,160,0.12)]';

/** FF7-style field name ribbon pinned to the top edge of the speech balloon. */
function NameRibbon({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute left-4 z-10 inline-flex items-center gap-1.5 rounded-[3px] border border-[#D4A44A]/70 bg-[#141008] font-display font-bold uppercase tracking-[0.22em] text-[#F5DBA0] shadow-[0_3px_12px_rgba(0,0,0,0.65)] sm:left-5 ${
        small
          ? '-top-[10px] px-2 py-[2px] text-[8.5px]'
          : '-top-[11px] px-2 py-[3px] text-[9px] sm:text-[10px]'
      }`}
    >
      <span
        aria-hidden="true"
        className="inline-block h-1.5 w-1.5 rotate-45 bg-[#3EE8D2] motion-safe:animate-pulse"
      />
      EXAMINATOR-III · Vetting Agent
    </span>
  );
}

/** Two stacked CSS border triangles = the balloon's beak, pointing at the speaker. */
function SpeechTail({
  edgeClass,
  fillClass,
  small = false,
}: {
  edgeClass: string;
  fillClass: string;
  small?: boolean;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-x-transparent ${
          small ? 'border-x-[11px] border-t-[13px]' : 'border-x-[13px] border-t-[15px]'
        } ${edgeClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-full -mt-[2px] h-0 w-0 -translate-x-1/2 border-x-transparent ${
          small ? 'border-x-[9px] border-t-[11px]' : 'border-x-[11px] border-t-[13px]'
        } ${fillClass}`}
      />
    </>
  );
}

function ExaminatorAvatar({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block shrink-0 ${small ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11'}`}
    >
      <img
        src={ASSET_PATHS.examinatorPortrait}
        alt=""
        draggable={false}
        className="h-full w-full rounded-full border border-[#D4A44A]/60 object-cover object-top shadow-[0_0_18px_rgba(212,164,74,0.25)]"
      />
      <span className="absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full border border-[#0B0C14] bg-[#3EE8D2] motion-safe:animate-pulse" />
    </span>
  );
}

/**
 * In-world field speech overlay for Examinator-III's Trial of Spirit.
 *
 * Style touchstone: FF7-style field speech — a compact, dark translucent
 * balloon with a pinned name ribbon, a CSS beak pointing at the speaker,
 * serif dialogue and a tight stacked reply list. Only the balloons capture
 * pointer events, so the walkable 3D city stays visible around them.
 *
 * Reads the docket through the same deterministic engine as the Polity panel
 * and never mutates the campaign: `onAnswerVetting` is the only mutation entry
 * point. One reply renders per authored option (some inquiries have two,
 * some three): `data-testid="vetting-choice-${idx}"`, idx 0..n-1.
 *
 * data-testids: `vetting-speech-overlay` (root), `vetting-approach-hint`,
 * `vetting-speech-bubble`, `vetting-choice-${idx}`, `vetting-verdict-bubble`
 * (+ `data-accepted`), `vetting-verdict-continue`, `vetting-duel-bubble`,
 * `vetting-duel-cta-world`, `vetting-seal-bubble` (duel-won edge state).
 */
export const VettingSpeechOverlay: React.FC<VettingSpeechOverlayProps> = ({
  campaign,
  nearAgent,
  onAnswerVetting,
  onLaunchVettingDuel,
  onFocusAgent,
}) => {
  const inquiries = resolveVettingInquiries(campaign);
  const pending = inquiries.filter((q) => !campaign.vetting.passedInquiryIds.includes(q.id));
  const pendingInquiry = pending[0] ?? null;
  const pendingId = pendingInquiry?.id ?? null;
  const allPassed = pending.length === 0;
  const totalInquiries = inquiries.length;
  const pendingNumber = pendingInquiry
    ? inquiries.findIndex((q) => q.id === pendingInquiry.id) + 1
    : 0;

  const [verdict, setVerdict] = useState<FieldVerdict | null>(null);
  const continueRef = useRef<HTMLButtonElement | null>(null);
  const speechRef = useRef<HTMLDivElement | null>(null);
  const duelRef = useRef<HTMLButtonElement | null>(null);
  const hadVerdictRef = useRef(false);

  // Resolve the local verdict against the current docket before rendering.
  const verdictInquiry = verdict ? inquiries.find((q) => q.id === verdict.forId) ?? null : null;
  const activeVerdict = verdict && verdictInquiry ? verdict : null;
  // While a verdict is held the answered question stays in the balloon; once
  // Continue clears it the next pending inquiry takes its place.
  const inquiryToShow = activeVerdict ? verdictInquiry : pendingInquiry;
  const inquiryNumber = inquiryToShow
    ? inquiries.findIndex((q) => q.id === inquiryToShow.id) + 1
    : 0;

  // A verdict must outlive the campaign update that follows an accepted answer:
  // the pending list advances immediately, but the bubble keeps the verdict
  // until Continue is pressed. Only an unrelated docket move, or completion,
  // clears it.
  useEffect(() => {
    setVerdict((prev) => {
      if (!prev) return prev;
      if (campaign.vetting.completed) return null;
      if (prev.accepted) {
        return pendingId === prev.expectedPendingId || pendingId === prev.forId ? prev : null;
      }
      return pendingId === prev.forId ? prev : null;
    });
  }, [pendingId, campaign.vetting.completed]);

  // Keyboard focus follows the exchange: Continue when a verdict appears, then
  // the next balloon / duel prompt once it is dismissed. No initial autofocus.
  useEffect(() => {
    if (activeVerdict) {
      continueRef.current?.focus();
    } else if (hadVerdictRef.current) {
      if (speechRef.current) speechRef.current.focus();
      else if (duelRef.current) duelRef.current.focus();
    }
    hadVerdictRef.current = activeVerdict !== null;
  }, [activeVerdict]);

  // Voice the Trial like a scene: Examinator reads the current question (and
  // the duel call) exactly once per inquiry; the verdict line is spoken by the
  // answer callback in App with interrupt priority. TTS is a no-op where the
  // host has no voices, and the text always stays on screen.
  useEffect(() => {
    if (!nearAgent || activeVerdict) return;
    if (pendingInquiry) {
      voiceEngine.speak(pendingInquiry.question, {
        speaker: 'examinator',
        priority: 'high',
        dedupeKey: `vet:q:${pendingInquiry.id}`,
      });
    } else if (allPassed && !campaign.vetting.duelWon) {
      voiceEngine.speak(
        'All four inquiries are recorded. Only the sand remains. Enter the Regula Octava duel.',
        { speaker: 'examinator', priority: 'high', dedupeKey: 'vet:duel' },
      );
    }
  }, [nearAgent, pendingId, activeVerdict, allPassed, campaign.vetting.duelWon]);

  useEffect(() => {
    if (!nearAgent && voiceEngine.getDiagnostics().currentSpeaker === 'examinator') {
      voiceEngine.stop();
    }
  }, [nearAgent]);

  useEffect(
    () => () => {
      if (voiceEngine.getDiagnostics().currentSpeaker === 'examinator') voiceEngine.stop();
    },
    [],
  );

  const handleAnswer = (optionIndex: number) => {
    if (!pendingInquiry || activeVerdict) return;
    const inquiry = pendingInquiry;
    const result = onAnswerVetting(inquiry.id, optionIndex);
    if (result.accepted) {
      const nextPending = inquiries.find(
        (q) => q.id !== inquiry.id && !campaign.vetting.passedInquiryIds.includes(q.id)
      );
      setVerdict({
        accepted: true,
        feedback: result.feedback,
        forId: inquiry.id,
        expectedPendingId: nextPending?.id ?? null,
      });
      return;
    }
    setVerdict({
      accepted: false,
      feedback: result.feedback,
      forId: inquiry.id,
      expectedPendingId: inquiry.id,
    });
  };

  if (campaign.vetting.completed) return null;

  return (
    <div
      data-testid="vetting-speech-overlay"
      className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-3 sm:px-6"
    >
      {!nearAgent ? (
        /* ── Far from the Examinator: one compact approach cue, never the replies ── */
        <div
          data-testid="vetting-approach-hint"
          role="complementary"
          aria-label="Examinator-III awaits at the Gate of Initiation"
          className="pointer-events-auto relative w-full max-w-md rounded-2xl border border-[#D4A44A]/45 bg-[#0B0C14]/93 px-4 pb-3.5 pt-5 shadow-[0_16px_44px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:max-w-lg"
        >
          <NameRibbon small />
          <SpeechTail edgeClass="border-t-[#D4A44A]/45" fillClass="border-t-[#0D0E18]" small />
          <div className="flex items-start gap-3">
            <ExaminatorAvatar small />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-[12.5px] leading-snug text-[#EDE3CF] sm:text-[13.5px]">
                {pendingInquiry
                  ? 'Examinator-III is waiting at the Gate of Initiation. Approach him in the 3D world to face the Trial of Spirit.'
                  : !campaign.vetting.duelWon
                    ? 'The four inquiries are recorded. Approach Examinator-III at the Gate of Initiation to enter the Regula Octava.'
                    : 'The trial awaits its seal. Approach Examinator-III at the Gate of Initiation in the 3D world.'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                {onFocusAgent && (
                  <button
                    type="button"
                    onClick={onFocusAgent}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#D4A44A]/55 bg-[#171208]/85 px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0] transition-colors duration-150 hover:border-[#3EE8D2]/70 hover:bg-[#101E22] hover:text-[#B9F7EC] motion-reduce:transition-none ${FOCUS_RING}`}
                  >
                    <span aria-hidden="true" className="text-[11px] leading-none">
                      ◎
                    </span>
                    Face Examinator-III
                  </button>
                )}
                {pendingInquiry && (
                  <span className="font-mono-num text-[10px] uppercase tracking-[0.18em] text-[#A39887]">
                    Inquiry {pendingNumber} of {totalInquiries} awaits
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : inquiryToShow && (activeVerdict || !allPassed) ? (
        /* ── Near the Examinator: the question balloon, then the verdict balloon ── */
        <div className="pointer-events-none relative flex w-full max-w-2xl flex-col">
          <div
            ref={speechRef}
            role="dialog"
            aria-label="Examinator-III, Vetting Agent"
            aria-describedby={activeVerdict ? undefined : 'vetting-question'}
            tabIndex={-1}
            data-world-overlay="true"
            data-testid="vetting-speech-bubble"
            className={`pointer-events-auto w-full outline-none ${GLASS_CARD} ${CARD_FOCUS}`}
          >
            <NameRibbon />
            <SpeechTail edgeClass="border-t-[#D4A44A]/55" fillClass="border-t-[#0D0E18]" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-[#D4A44A]/55"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[#D4A44A]/55"
            />
            <p className="sr-only" role="status" aria-live="polite">
              Inquiry {inquiryNumber} of {totalInquiries}: {inquiryToShow.pillar}.
            </p>
            <div className="px-4 pb-4 pt-6 sm:px-5 sm:pb-5">
              <div className="flex items-start gap-3">
                <ExaminatorAvatar />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#3EE8D2]/35 bg-[#0A2224]/80 px-2 py-[2px] font-display text-[9px] font-bold uppercase tracking-[0.16em] text-[#7CE0C9]">
                      {inquiryToShow.pillar}
                    </span>
                    <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#A39887] sm:text-[11px]">
                      Inquiry {inquiryNumber} of {totalInquiries}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono-num text-[10px] leading-snug tracking-[0.04em] text-[#A39887]">
                    {inquiryToShow.clauseRef}
                  </p>
                </div>
              </div>

              <h2
                id="vetting-question"
                className="mt-3 font-serif text-[16.5px] leading-[1.42] text-[#F5EAD6] drop-shadow-[0_1px_0_rgba(0,0,0,0.55)] sm:text-[19px]"
              >
                {inquiryToShow.question}
              </h2>

              {activeVerdict ? (
                <p className="mt-3 flex items-center gap-2 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#A39887]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 rotate-45 bg-[#D4A44A]/80"
                  />
                  Testimony under examination.
                </p>
              ) : (
                <div className="mt-3.5">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span aria-hidden="true" className="h-px w-4 bg-[#D4A44A]/60" />
                    <p className="font-mono-num text-[10px] uppercase tracking-[0.24em] text-[#D4A44A]/90">
                      Your reply
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Choose your reply to Examinator-III"
                    className="grid gap-1.5"
                  >
                    {inquiryToShow.options.map((option, idx) => (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`vetting-choice-${idx}`}
                        onClick={() => handleAnswer(idx)}
                        className={`group flex w-full items-start gap-2.5 rounded-lg border border-[#D4A44A]/25 bg-[#11131D]/90 px-3 py-2 text-left font-serif text-[12.5px] leading-[1.42] text-[#EDE3CF] transition-colors duration-150 hover:border-[#3EE8D2]/70 hover:bg-[#12202A] focus-visible:border-[#3EE8D2] motion-reduce:transition-none sm:text-[13.5px] ${FOCUS_RING}`}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-[2px] inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#D4A44A]/45 bg-[#1A1409] font-display text-[9px] font-bold leading-none text-[#F5DBA0] transition-colors duration-150 group-hover:border-[#3EE8D2]/70 group-hover:text-[#3EE8D2] motion-reduce:transition-none sm:mt-[3px]"
                        >
                          {OPTION_NUMERALS[idx] ?? idx + 1}
                        </span>
                        <span className="min-w-0 flex-1">{option.label}</span>
                        <span
                          aria-hidden="true"
                          className="mt-[1px] shrink-0 font-mono-num text-[11px] leading-none text-[#D4A44A]/70 transition-colors duration-150 group-hover:text-[#3EE8D2] motion-reduce:transition-none sm:mt-[2px]"
                        >
                          ▸
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {activeVerdict && (
            <div
              data-testid="vetting-verdict-bubble"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              data-accepted={activeVerdict.accepted ? 'true' : 'false'}
              className={`pointer-events-auto relative mt-3.5 w-full rounded-2xl border backdrop-blur-sm shadow-[0_18px_45px_rgba(0,0,0,0.6)] ${
                activeVerdict.accepted
                  ? 'border-[#3EE8D2]/55 bg-[#07161A]/94'
                  : 'border-[#F08E8E]/55 bg-[#1B0C10]/94'
              }`}
            >
              <SpeechTail
                edgeClass={
                  activeVerdict.accepted ? 'border-t-[#3EE8D2]/55' : 'border-t-[#F08E8E]/55'
                }
                fillClass={activeVerdict.accepted ? 'border-t-[#07161A]' : 'border-t-[#1B0C10]'}
              />
              <div className="px-4 pb-4 pt-3.5 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p
                    className={`flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.22em] ${
                      activeVerdict.accepted ? 'text-[#3EE8D2]' : 'text-[#F08E8E]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-1.5 w-1.5 rotate-45 ${
                        activeVerdict.accepted ? 'bg-[#3EE8D2]' : 'bg-[#F08E8E]'
                      }`}
                    />
                    Verdict · {activeVerdict.accepted ? 'Accepted' : 'Refused'}
                  </p>
                  <p className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#A39887]">
                    {activeVerdict.accepted
                      ? allPassed
                        ? 'All inquiries recorded'
                        : 'Recorded in the Witness Chain'
                      : 'The Lex demands another answer'}
                  </p>
                </div>
                <p className="mt-2 font-serif text-[14px] leading-relaxed text-[#F5EAD6] sm:text-[15.5px]">
                  {activeVerdict.feedback}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#A39887]">
                    {activeVerdict.accepted
                      ? allPassed
                        ? 'The Regula Octava awaits'
                        : 'Next inquiry awaits'
                      : 'Answer again after you continue'}
                  </p>
                  <button
                    ref={continueRef}
                    type="button"
                    data-testid="vetting-verdict-continue"
                    onClick={() => setVerdict(null)}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING} ${
                      activeVerdict.accepted
                        ? 'border-[#3EE8D2]/70 bg-[#0E3034] text-[#B9F7EC] hover:bg-[#154248]'
                        : 'border-[#F08E8E]/60 bg-[#39171C] text-[#FFD9D9] hover:bg-[#4A1D23]'
                    }`}
                  >
                    Continue
                    <span aria-hidden="true">▸</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : allPassed && !campaign.vetting.duelWon ? (
        /* ── Docket complete: the Regula Octava call to arms ── */
        <div
          data-testid="vetting-duel-bubble"
          data-world-overlay="true"
          role="dialog"
          aria-label="Examinator-III, Vetting Agent — Regula Octava"
          tabIndex={-1}
          className={`pointer-events-auto w-full max-w-2xl outline-none ${GLASS_CARD} ${CARD_FOCUS}`}
        >
          <NameRibbon />
          <SpeechTail edgeClass="border-t-[#D4A44A]/55" fillClass="border-t-[#0D0E18]" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-[#D4A44A]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[#D4A44A]/55"
          />
          <div className="px-4 pb-4 pt-6 sm:px-5 sm:pb-5">
            <div className="flex items-start gap-3">
              <ExaminatorAvatar />
              <div className="min-w-0 flex-1">
                <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#3EE8D2]">
                  Regula Octava · Final Rite
                </p>
                <p className="mt-1 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-[#F5DBA0] sm:text-sm">
                  Trial of Spirit · {totalInquiries} of {totalInquiries} inquiries recorded
                </p>
              </div>
            </div>
            <h2 className="mt-3 font-serif text-[17px] leading-snug text-[#F5EAD6] sm:text-[20px]">
              All four inquiries are recorded. Only the sand remains.
            </h2>
            <p className="mt-2 font-serif text-[12.5px] leading-relaxed text-[#C6BAA6] sm:text-[13.5px]">
              The Gate of Initiation opens onto Gladiatorum Sodalitas. Take up the Regula Octava
              against the Arena Automaton — a duel of blood and steel in the 3D tactical arena.
            </p>
            <div className="mt-3.5 flex flex-col items-stretch gap-2.5 sm:items-start">
              <button
                ref={duelRef}
                type="button"
                data-testid="vetting-duel-cta-world"
                onClick={onLaunchVettingDuel}
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[#F5DBA0]/80 bg-gradient-to-b from-[#E3B862] to-[#C08B36] px-6 py-3 font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#140F07] shadow-[0_8px_28px_rgba(212,164,74,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] transition-colors duration-150 hover:from-[#F5DBA0] hover:to-[#D4A44A] motion-reduce:transition-none sm:w-auto sm:text-[13px] ${FOCUS_RING}`}
              >
                <span aria-hidden="true" className="inline-block h-2 w-2 rotate-45 bg-[#8C262E]" />
                Enter the Regula Octava Duel
                <span aria-hidden="true">▸</span>
              </button>
              <p className="font-mono-num text-[10px] leading-relaxed uppercase tracking-[0.14em] text-[#A39887]">
                The Trial record stays open in the Polity docket.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* ── Corrupt/edge state: docket empty and duel won, yet not sealed — rest restrained ── */
        <div
          data-testid="vetting-seal-bubble"
          role="status"
          aria-live="polite"
          className="pointer-events-auto relative w-full max-w-xl rounded-2xl border border-[#D4A44A]/35 bg-[#0B0C14]/93 px-4 pb-4 pt-6 shadow-[0_16px_44px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:px-5"
        >
          <NameRibbon small />
          <SpeechTail edgeClass="border-t-[#D4A44A]/35" fillClass="border-t-[#0D0E18]" small />
          <div className="flex items-start gap-3">
            <ExaminatorAvatar small />
            <div className="min-w-0 flex-1">
              <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#A39887]">
                Regula Octava · Seal pending
              </p>
              <h2 className="mt-1.5 font-serif text-[17px] leading-snug text-[#F5EAD6] sm:text-[19px]">
                The trial awaits its seal.
              </h2>
              <p className="mt-1.5 font-serif text-[12px] leading-relaxed text-[#A39887] sm:text-[13px]">
                The inquiries and the Regula Octava are both recorded. Return to the Polity to
                review the trial record.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
