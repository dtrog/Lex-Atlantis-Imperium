// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VettingSpeechOverlay } from '../components/VettingSpeechOverlay';
import { VETTING_INQUIRIES } from './polityEngine';
import type { CampaignState } from './types';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

/**
 * Source-level + server-rendered checks for the in-world Vetting Agent speech
 * balloon. They pin the frozen props/data-testid/accessibility contract the
 * 3D world integrates against, without pulling in a DOM test harness.
 */

type VettingPatch = Partial<CampaignState['vetting']>;

function campaignWith(patch: VettingPatch = {}): CampaignState {
  return {
    vetting: {
      completed: false,
      passedInquiryIds: [],
      duelWon: false,
      vettingAgentName: 'Examinator-III',
      verdictNote: null,
      inquiries: VETTING_INQUIRIES,
      ...patch,
    },
  } as unknown as CampaignState;
}

const PASSED_ALL = VETTING_INQUIRIES.map((q) => q.id);
const answerStub = () => ({ accepted: true, feedback: 'Recorded by the Witness Chain.' });

interface RenderOptions {
  vetting?: VettingPatch;
  nearAgent?: boolean;
  onAnswerVetting?: (inquiryId: string, optionIndex: number) => { accepted: boolean; feedback: string };
  onLaunchVettingDuel?: () => void;
  onFocusAgent?: () => void;
}

function renderOverlay({
  vetting,
  nearAgent = true,
  onAnswerVetting = answerStub,
  onLaunchVettingDuel = () => {},
  onFocusAgent,
}: RenderOptions = {}): string {
  return renderToStaticMarkup(
    React.createElement(VettingSpeechOverlay, {
      campaign: campaignWith(vetting),
      nearAgent,
      onAnswerVetting,
      onLaunchVettingDuel,
      ...(onFocusAgent ? { onFocusAgent } : {}),
    })
  );
}

/** React escapes quotes/ampersands in SSR output; undo that so labels can be matched literally. */
function decodeHtml(html: string): string {
  return html
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['exports the frozen props contract and imports only React, CampaignState, the read helper and portraits', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');

  assert.match(src, /export interface VettingSpeechOverlayProps \{/);
  assert.match(src, /campaign: CampaignState;/);
  assert.match(src, /nearAgent: boolean;/);
  assert.match(
    src,
    /onAnswerVetting: \(inquiryId: string, optionIndex: number\) => \{ accepted: boolean; feedback: string \};/
  );
  assert.match(src, /onLaunchVettingDuel: \(\) => void;/);
  assert.match(src, /onFocusAgent\?: \(\) => void;/);
  assert.match(src, /export const VettingSpeechOverlay: React\.FC<VettingSpeechOverlayProps>/);

  // Import allowlist: React, the read helper, CampaignState, the 2D portrait
  // map, and the additive TTS voice layer (text always stays on screen).
  const imports = [...src.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(
    [...new Set(imports)].sort(),
    ['../game/data', '../game/polityEngine', '../game/types', '../game/voiceEngine', 'react'],
    'imports stay inside the frozen allowlist (no App, world view, or mutation helpers)'
  );

  const engineImport = src.match(/import \{([^}]+)\} from '\.\.\/game\/polityEngine';/);
  assert.ok(engineImport, 'polityEngine is imported');
  assert.deepEqual(
    engineImport[1]
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
    ['resolveVettingInquiries'],
    'only the read helper resolveVettingInquiries is imported'
  );

  const typesImport = src.match(/import type \{([^}]+)\} from '\.\.\/game\/types';/);
  assert.ok(typesImport, 'CampaignState is imported as a type');
  assert.deepEqual(
    typesImport[1]
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
    ['CampaignState']
  );

  // The engine's mutators are never imported or called: onAnswerVetting is the only mutation.
  for (const mutator of [
    'answerVettingInquiry',
    'completeVettingDuel',
    'finalizeCitizenshipIfReady',
    'generateVettingInquiries',
  ]) {
    assert.equal(src.includes(mutator), false, `must not reference ${mutator}`);
  }
  assert.equal(count(src, 'onAnswerVetting('), 1, 'onAnswerVetting is called from exactly one call site');

  // No local mutation of the campaign and no local randomness.
  assert.equal(/campaign\s*\.\s*[A-Za-z_$][\w$]*\s*(?:=[^=]|\+\+|--)/.test(src), false);
  assert.equal(/\.(?:push|splice|sort|reverse|fill)\(/.test(src), false);
  assert.equal(src.includes('Math.random'), false);
  assert.equal(src.includes('getRandomValues'), false);
  assert.match(src, /const \[verdict, setVerdict\] = useState<FieldVerdict \| null>\(null\);/);
}],
  ['hides when the trial is completed and derives pending inquiries through the shared engine', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');

  assert.ok(src.includes('resolveVettingInquiries(campaign)'));
  assert.equal(count(src, 'resolveVettingInquiries(campaign)'), 1);
  assert.match(
    src,
    /const pending = inquiries\.filter\(\(q\) => !campaign\.vetting\.passedInquiryIds\.includes\(q\.id\)\);/
  );
  assert.ok(src.includes('const pendingInquiry = pending[0] ?? null;'));
  assert.ok(src.includes('const allPassed = pending.length === 0;'));
  assert.match(src, /if \(campaign\.vetting\.completed\) return null;/);

  // The completion gate is a true null render (no empty shell, no overlay testid).
  assert.equal(renderOverlay({ vetting: { completed: true } }), '');
  assert.equal(renderOverlay({ vetting: { completed: true }, nearAgent: false }), '');
  assert.equal(
    renderOverlay({ vetting: { completed: true, passedInquiryIds: PASSED_ALL, duelWon: true } }),
    ''
  );
}],
  ['near the agent, the field balloon shows the current inquiry, progress, beak and one reply per option', () => {
  const html = renderOverlay({ nearAgent: true });
  const text = decodeHtml(html);
  const first = VETTING_INQUIRIES[0];

  assert.ok(html.includes('data-testid="vetting-speech-overlay"'));
  assert.ok(html.includes('data-testid="vetting-speech-bubble"'));
  assert.ok(html.includes('role="dialog"'));
  assert.ok(html.includes('aria-label="Examinator-III, Vetting Agent"'));
  assert.ok(html.includes('aria-describedby="vetting-question"'));
  assert.ok(html.includes('id="vetting-question"'));

  // Name ribbon, pillar, clause ref, progress, question and the 2D portrait.
  assert.ok(text.includes('EXAMINATOR-III · Vetting Agent'));
  assert.ok(text.includes(first.pillar));
  assert.ok(text.includes(first.clauseRef));
  assert.ok(text.includes('Inquiry 1 of 4'));
  assert.ok(text.includes(first.question));
  assert.ok(html.includes('portrait_examinator.jpg'));

  // A visible speech beak made of two stacked CSS border triangles, hidden from AT.
  const tails = [
    ...html.matchAll(/<span aria-hidden="true" class="[^"]*border-x-transparent[^"]*border-t-\[[^"]*"/g),
  ];
  assert.equal(tails.length, 2, 'the balloon has a two-layer CSS border beak');

  // Exactly one real <button type="button"> per authored option, indexed 0..n-1.
  const choiceIds = [...html.matchAll(/data-testid="vetting-choice-(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(
    choiceIds,
    first.options.map((_, idx) => idx),
    'choice testids follow the engine option indices'
  );
  for (const option of first.options) {
    assert.ok(text.includes(option.label), `reply label is rendered: ${option.label.slice(0, 40)}…`);
  }
  const choiceButtons = [...html.matchAll(/<button[^>]*data-testid="vetting-choice-\d+"[^>]*>/g)];
  assert.equal(choiceButtons.length, first.options.length);
  for (const button of choiceButtons) {
    assert.ok(button[0].includes('type="button"'));
    assert.ok(button[0].includes('focus-visible:outline'));
  }
  assert.equal(count(html, '<button'), first.options.length, 'no extra CTAs while the question is open');

  // The question stage must not leak the later bubbles.
  assert.equal(html.includes('vetting-verdict-bubble'), false);
  assert.equal(html.includes('vetting-verdict-continue'), false);
  assert.equal(html.includes('vetting-duel-bubble'), false);
  assert.equal(html.includes('vetting-duel-cta-world'), false);
  assert.equal(html.includes('vetting-approach-hint'), false);

  // A second, 2-option docket step advances progress and never pads a third reply.
  const second = renderOverlay({ vetting: { passedInquiryIds: [first.id] }, nearAgent: true });
  const secondIds = [...second.matchAll(/data-testid="vetting-choice-(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(
    secondIds,
    VETTING_INQUIRIES[1].options.map((_, idx) => idx),
    'choice buttons mirror the authored option count instead of padding to three'
  );
  assert.equal(
    second.includes('vetting-choice-3'),
    false,
    'no reply button exists beyond the authored options'
  );
  assert.ok(decodeHtml(second).includes('Inquiry 2 of 4'));
  assert.ok(decodeHtml(second).includes(VETTING_INQUIRIES[1].question));
}],
  ['far from the agent, only the compact approach cue renders — never the replies or the duel CTA', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');
  const far = renderOverlay({ nearAgent: false });
  const text = decodeHtml(far);

  assert.ok(far.includes('data-testid="vetting-speech-overlay"'));
  assert.ok(far.includes('data-testid="vetting-approach-hint"'));
  assert.ok(text.includes('EXAMINATOR-III · Vetting Agent'));
  assert.ok(text.includes('Gate of Initiation'));
  assert.ok(text.includes('3D world'));
  assert.ok(text.includes('Approach him'));

  assert.equal(far.includes('vetting-choice-'), false, 'reply buttons are not rendered while far');
  assert.equal(far.includes('vetting-speech-bubble'), false);
  assert.equal(far.includes('vetting-verdict-bubble'), false);
  assert.equal(far.includes('vetting-duel-bubble'), false);
  assert.equal(far.includes('vetting-duel-cta-world'), false);
  assert.equal(far.includes('vetting-seal-bubble'), false);
  assert.equal(text.includes(VETTING_INQUIRIES[0].question), false, 'the question stays hidden while far');

  // The focus button is opt-in on the parent's onFocusAgent prop.
  assert.equal(far.includes('Face Examinator-III'), false);
  const withFocus = decodeHtml(renderOverlay({ nearAgent: false, onFocusAgent: () => {} }));
  assert.ok(withFocus.includes('Face Examinator-III'));
  assert.ok(src.includes('{onFocusAgent && ('));
  assert.equal(count(src, 'onClick={onFocusAgent}'), 1);

  // Even with a complete docket, the far cue replaces the duel CTA until the player approaches.
  const completeFar = renderOverlay({ nearAgent: false, vetting: { passedInquiryIds: PASSED_ALL } });
  assert.ok(completeFar.includes('vetting-approach-hint'));
  assert.ok(decodeHtml(completeFar).includes('Regula Octava'));
  assert.equal(completeFar.includes('vetting-duel-cta-world'), false);

  // Source guarantee: the far branch contains the hint, not the reply map.
  const farBranchStart = src.indexOf('{!nearAgent ? (');
  const farBranchEnd = src.indexOf(') : inquiryToShow &&');
  assert.ok(farBranchStart > 0 && farBranchEnd > farBranchStart, 'far branch is locatable');
  const farBranch = src.slice(farBranchStart, farBranchEnd);
  assert.ok(farBranch.includes('vetting-approach-hint'));
  assert.equal(farBranch.includes('vetting-choice'), false);
  assert.equal(farBranch.includes('options.map'), false);
  assert.equal(farBranch.includes('onAnswerVetting'), false);
  assert.equal(farBranch.includes('onLaunchVettingDuel'), false);
}],
  ['a reply calls onAnswerVetting(inquiryId, idx) once, then holds the verdict behind Continue', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');

  // Exactly one call into the parent, with the live pending inquiry id and the clicked index.
  assert.equal(count(src, 'onAnswerVetting('), 1);
  assert.ok(src.includes('const inquiry = pendingInquiry;'));
  assert.match(src, /const result = onAnswerVetting\(inquiry\.id, optionIndex\);/);
  assert.ok(src.includes('if (!pendingInquiry || activeVerdict) return;'));
  assert.match(src, /onClick=\{\(\) => handleAnswer\(idx\)\}/);
  assert.equal(count(src, 'data-testid={`vetting-choice-${idx}`}'), 1);
  assert.equal(src.includes('vetting-choice-0'), false, 'reply testids are generated, not hardcoded');
  assert.match(src, /inquiryToShow\.options\.map\(\(option, idx\) => \(/);

  // The call comes before local state is stored; store shape carries accepted/feedback/forId.
  const callAt = src.indexOf('const result = onAnswerVetting(inquiry.id, optionIndex);');
  const storeAt = src.indexOf('setVerdict({', callAt);
  assert.ok(callAt > 0 && storeAt > callAt, 'state is stored after the engine returns');
  for (const shape of ['accepted: true', 'accepted: false']) {
    const branchAt = src.indexOf(shape, callAt);
    assert.ok(branchAt > callAt, `${shape} verdict is stored`);
    const branch = src.slice(branchAt, branchAt + 220);
    assert.ok(branch.includes('feedback: result.feedback'));
    assert.ok(branch.includes('forId: inquiry.id'));
  }

  // Continue is the only place that clears the verdict; an accepted answer never clears itself.
  assert.equal(count(src, 'setVerdict(null)'), 1, 'only Continue clears the local verdict');
  const continueAt = src.indexOf('data-testid="vetting-verdict-continue"');
  assert.ok(continueAt > 0);
  assert.ok(
    src.slice(continueAt, continueAt + 220).includes('onClick={() => setVerdict(null)}'),
    'Continue clears the verdict'
  );
  assert.ok(
    src.slice(callAt, storeAt).includes('setVerdict(null)') === false,
    'answering never drops the verdict immediately'
  );

  // The verdict bubble is local-state gated, is a polite live status, and styles both outcomes.
  assert.ok(src.includes('{activeVerdict && ('));
  assert.match(src, /\{activeVerdict && \([\s\S]{0,400}data-testid="vetting-verdict-bubble"/);
  assert.ok(src.includes('role="status"'));
  assert.ok(src.includes('aria-live="polite"'));
  assert.ok(src.includes('aria-atomic="true"'));
  assert.ok(src.includes("data-accepted={activeVerdict.accepted ? 'true' : 'false'}"));
  assert.ok(src.includes("Verdict · {activeVerdict.accepted ? 'Accepted' : 'Refused'}"));
  assert.ok(src.includes('{activeVerdict.feedback}'));
  assert.match(src, /activeVerdict\.accepted\s*\?\s*'border-\[#3EE8D2\]\/55 /);
  assert.match(src, /'border-\[#F08E8E\]\/55 /);

  // While the verdict is held the reply list is replaced (no double answers), and the
  // answered question stays visible (`inquiryToShow` prefers the verdict's inquiry).
  const gateStart = src.indexOf('{activeVerdict ? (');
  const replyLabelAt = src.indexOf('Your reply');
  const optionsAt = src.indexOf('inquiryToShow.options.map');
  assert.ok(gateStart > 0 && replyLabelAt > gateStart && optionsAt > replyLabelAt);
  assert.equal(src.slice(gateStart, optionsAt).includes('vetting-choice'), false);
  assert.ok(src.includes('Testimony under examination.'));
  assert.ok(
    src.includes('const inquiryToShow = activeVerdict ? verdictInquiry : pendingInquiry;'),
    'answered inquiry remains on screen while its verdict is held'
  );

  // A stale verdict is dropped when the docket moves unexpectedly, but an accepted
  // answer survives the campaign update (pending advances -> expect next incl. null).
  assert.ok(src.includes('const pendingId = pendingInquiry?.id ?? null;'));
  assert.ok(
    src.includes('return pendingId === prev.expectedPendingId || pendingId === prev.forId ? prev : null;')
  );
  assert.ok(src.includes('return pendingId === prev.forId ? prev : null;'));
  assert.ok(src.includes('expectedPendingId: nextPending?.id ?? null'));
  assert.match(src, /\}, \[pendingId, campaign\.vetting\.completed\]\);/);
  assert.ok(src.includes('if (campaign.vetting.completed) return null;'));
  assert.ok(src.includes("const nextPending = inquiries.find("));
  assert.ok(src.includes('q.id !== inquiry.id && !campaign.vetting.passedInquiryIds.includes(q.id)'));
}],
  ['once every inquiry is passed, the duel balloon offers the Regula Octava CTA; a won duel offers no second CTA', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');
  const passed = { passedInquiryIds: PASSED_ALL };

  const duel = renderOverlay({ vetting: passed, nearAgent: true });
  const duelText = decodeHtml(duel);
  assert.ok(duel.includes('data-testid="vetting-duel-bubble"'));
  assert.ok(duel.includes('role="dialog"'));
  assert.ok(duelText.includes('All four inquiries are recorded. Only the sand remains.'));
  assert.ok(duelText.includes('Enter the Regula Octava Duel'));
  assert.ok(duel.includes('data-testid="vetting-duel-cta-world"'));
  assert.equal(duel.includes('vetting-choice-'), false);
  assert.equal(duel.includes('vetting-speech-bubble'), false);
  assert.equal(duel.includes('vetting-verdict-bubble'), false);
  assert.equal(duel.includes('vetting-approach-hint'), false);
  assert.equal(duel.includes('vetting-seal-bubble'), false);

  // Never before the docket is complete.
  const partial = renderOverlay({ vetting: { passedInquiryIds: PASSED_ALL.slice(0, -1) } });
  assert.equal(partial.includes('vetting-duel-bubble'), false);
  assert.equal(partial.includes('vetting-duel-cta-world'), false);
  assert.ok(partial.includes('vetting-speech-bubble'));

  // If the duel was already won the docket emptied but the trial is not sealed yet:
  // a restrained seal message, no offered second duel and no reply list.
  const won = renderOverlay({ vetting: { ...passed, duelWon: true }, nearAgent: true });
  const wonText = decodeHtml(won);
  assert.ok(won.includes('data-testid="vetting-seal-bubble"'));
  assert.ok(wonText.includes('The trial awaits its seal.'));
  assert.equal(won.includes('vetting-duel-bubble'), false);
  assert.equal(won.includes('vetting-duel-cta-world'), false);
  assert.equal(won.includes('vetting-choice-'), false);
  assert.equal(won.includes('vetting-verdict-bubble'), false);

  // Source gating + handler wiring for the world CTA.
  assert.equal(count(src, 'onClick={onLaunchVettingDuel}'), 1);
  assert.ok(src.includes('data-testid="vetting-duel-cta-world"'));
  assert.ok(src.includes('onClick={onLaunchVettingDuel}'));
  assert.ok(src.includes('Enter the Regula Octava Duel'));
  assert.ok(src.includes('All four inquiries are recorded. Only the sand remains.'));
  const duelBranchAt = src.indexOf('allPassed && !campaign.vetting.duelWon ? (');
  const ctaAt = src.indexOf('data-testid="vetting-duel-cta-world"');
  const sealAt = src.indexOf('data-testid="vetting-seal-bubble"');
  assert.ok(duelBranchAt > 0 && ctaAt > duelBranchAt, 'CTA lives in the all-passed, duel-not-won branch');
  assert.ok(sealAt > ctaAt, 'seal fallback comes after the duel branch');
  assert.ok(src.includes('!campaign.vetting.duelWon'));
}],
  ['the field speech is accessible, non-modal and motion-safe, with no timers or key listeners', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');
  const near = renderOverlay({ nearAgent: true });

  // Non-modal dialog + live regions + labelled reply group + question announcement.
  assert.ok(near.includes('role="dialog"'));
  assert.ok(near.includes('aria-label="Examinator-III, Vetting Agent"'));
  assert.equal(near.includes('aria-modal'), false, 'no modal semantics: the 3D world stays interactive');
  assert.ok(near.includes('role="status"'));
  assert.ok(near.includes('aria-live="polite"'));
  assert.ok(near.includes('role="group"'));
  assert.ok(near.includes('aria-label="Choose your reply to Examinator-III"'));
  assert.ok(near.includes('class="sr-only"'));
  assert.ok(near.includes('aria-describedby="vetting-question"'));
  assert.ok(near.includes('aria-hidden="true"'));
  assert.ok(near.includes('alt=""'), 'portrait is decorative; the name ribbon carries the identity');
  assert.ok(near.includes('tabindex="-1"'), 'balloons are focus targets for the focus hand-off');

  // Keyboard focus hand-off is coded without timers.
  assert.ok(src.includes('continueRef.current?.focus()'));
  assert.ok(src.includes('speechRef.current.focus()'));
  assert.ok(src.includes('duelRef.current.focus()'));

  // Every control is a real button with type="button" and a visible focus ring.
  assert.equal(count(src, '<button'), 4);
  assert.equal(count(src, 'type="button"'), 4);
  const buttonTags = [...near.matchAll(/<button[^>]*>/g)].map((m) => m[0]);
  assert.equal(buttonTags.length, VETTING_INQUIRIES[0].options.length);
  for (const tag of buttonTags) {
    assert.ok(tag.includes('type="button"'));
    assert.ok(tag.includes('focus-visible:outline'), 'each reply exposes a focus-visible outline');
    assert.ok(tag.includes('focus-visible:outline-[#3EE8D2]'));
  }
  assert.ok(src.includes('focus-visible:outline'));
  assert.ok(src.includes('focus-visible:outline-offset-2'));
  assert.ok(src.includes('focus-visible:outline-[#3EE8D2]'));

  // No timers, no animation clock, no randomness, no async response simulation.
  for (const forbidden of [
    'setTimeout',
    'setInterval',
    'requestAnimationFrame',
    'setImmediate',
    'queueMicrotask',
    'performance.now',
    'Date.now',
    'Math.random',
  ]) {
    assert.equal(src.includes(forbidden), false, `no ${forbidden} in the overlay`);
  }

  // No window/document key listener and no Escape handling: this is not a modal.
  assert.equal(src.includes('addEventListener'), false);
  assert.equal(src.includes('onKeyDown'), false);
  assert.equal(src.includes('onKeyUp'), false);
  assert.equal(src.includes('Escape'), false);

  // CSS-only liveliness gated behind motion-safe; transitions opt out for motion-reduce.
  assert.ok(src.includes('motion-safe:animate-pulse'));
  assert.equal(src.replaceAll('motion-safe:animate-pulse', '').includes('animate-'), false);
  assert.ok(src.includes('motion-reduce:transition-none'));
}],
  ['the overlay is positioned for the 3D viewport, keeps the world visible and stays on the game palette', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');

  // Frozen root contract: absolute top band, pointer-events pass through to the world.
  assert.ok(
    src.includes(
      'className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-3 sm:px-6"'
    ),
    'root uses the frozen viewport positioning classes'
  );
  assert.ok(src.includes('data-testid="vetting-speech-overlay"'));
  assert.equal(src.includes('fixed'), false, 'the overlay never pins over the whole viewport');
  assert.equal(/\binset-0\b/.test(src), false, 'no full-screen dark backdrop');
  assert.ok(src.includes('pointer-events-auto'));
  assert.ok(src.includes('max-w-2xl'), 'main speech card is capped at max-w-2xl');
  assert.ok(src.includes('max-w-md'), 'approach hint stays compact');
  assert.ok(src.includes('backdrop-blur-sm'));
  assert.ok(src.includes('sm:px-6'));
  assert.ok(src.includes('sm:text-['), 'type scale responds on larger viewports');

  // Palette tokens from the brief.
  for (const color of ['#D4A44A', '#F5DBA0', '#3EE8D2', '#0B0C14', '#A39887', '#F08E8E']) {
    assert.ok(src.includes(color), `palette colour ${color} is used`);
  }

  // Required data-testids.
  for (const id of [
    'vetting-speech-overlay',
    'vetting-approach-hint',
    'vetting-speech-bubble',
    'vetting-verdict-bubble',
    'vetting-verdict-continue',
    'vetting-duel-bubble',
    'vetting-duel-cta-world',
    'vetting-seal-bubble',
  ]) {
    assert.ok(src.includes(`data-testid="${id}"`), `data-testid ${id} is present`);
  }
  assert.ok(src.includes('data-testid={`vetting-choice-${idx}`}'));

  // The portrait asset is the shared 2D one from the game's asset map.
  assert.ok(src.includes('ASSET_PATHS.examinatorPortrait'));
  assert.ok(src.includes('import { ASSET_PATHS } from \'../game/data\''));
}],
  ['the two in-world speech bubbles are non-modal world overlays and leave WASD live', async () => {
  const src = await read('components/VettingSpeechOverlay.tsx');
  assert.equal(
    (src.match(/data-world-overlay="true"/g) ?? []).length,
    2,
    'exactly the speech bubble and duel bubble carry the world-overlay opt-out',
  );
  for (const id of ['vetting-speech-bubble', 'vetting-duel-bubble']) {
    const marker = src.indexOf(`data-testid="${id}"`);
    assert.ok(marker >= 0, `${id} exists`);
    const around = src.slice(Math.max(0, marker - 400), marker + 400);
    assert.ok(around.includes('data-world-overlay="true"'), `${id} is flagged as a world overlay`);
  }

  // The 3D world must gate real dialogs only; the old any-dialog guard froze
  // WASD at spawn because the stage-1 speech bubble is always open there.
  const world = await read('components/ImperiumWorld3DView.tsx');
  assert.ok(
    world.includes('[role="dialog"]:not([data-world-overlay="true"])'),
    'WASD guard ignores only the world-overlay bubbles',
  );
  assert.equal(
    world.includes("document.querySelector('[role=\"dialog\"]')"),
    false,
    'no unconditional dialog guard remains in the keyboard handler',
  );
}],
];









test('vettingSpeechOverlayUi.test.ts — 9 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'vettingSpeechOverlayUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
