// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VOICE_CASTINGS,
  VOICE_DEFAULT_SPEAKER,
  VOICE_LIMITS,
  VOICE_PRIORITY,
  VOICE_SPEAKERS,
  VoiceDirector,
  estimateSpeechMs,
  getInstalledVoices,
  getVoiceCasting,
  getVoiceDiagnostics,
  normalizeVoicePriority,
  normalizeVoiceSpeaker,
  pickVoice,
  sanitizeVoiceText,
  splitVoiceText,
  voiceEngine,
  voiceSpeakerForBarkerSpeaker,
  type VoicePort,
  type VoiceServerAdapter,
  type VoiceSpeaker,
} from './voiceEngine';
import { audioEngine } from './audio';

// ---------------------------------------------------------------------------
// Fakes: a window.speechSynthesis that records and is driven by the test
// ---------------------------------------------------------------------------

const SAMPLE_VOICES: VoicePort[] = [
  { name: 'Daniel', lang: 'en-GB', voiceURI: 'com.apple.voice.compact.en-GB.Daniel', localService: true },
  { name: 'Samantha', lang: 'en-US', voiceURI: 'com.apple.voice.compact.en-US.Samantha', localService: true },
  { name: 'Google UK English Female', lang: 'en-GB', voiceURI: 'Google UK English Female', localService: false },
  { name: 'Google UK English Male', lang: 'en-GB', voiceURI: 'Google UK English Male', localService: false },
  { name: 'Microsoft David - English (United States)', lang: 'en-US', voiceURI: 'Microsoft David', localService: true },
  { name: 'Fred', lang: 'en-US', voiceURI: 'com.apple.voice.compact.en-US.Fred', localService: true },
  { name: 'Alex', lang: 'en-US', voiceURI: 'com.apple.voice.compact.en-US.Alex', localService: true },
  { name: 'Thomas', lang: 'fr-FR', voiceURI: 'com.apple.voice.compact.fr-FR.Thomas', localService: true },
];

class FakeUtterance {
  text: string;
  lang = '';
  voice: VoicePort | null = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event?: unknown) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

class FakeSynth {
  voices: VoicePort[];
  spoken: FakeUtterance[] = [];
  cancels = 0;
  active: FakeUtterance | null = null;
  constructor(voices: VoicePort[] = SAMPLE_VOICES) {
    this.voices = voices;
  }
  getVoices(): VoicePort[] {
    return this.voices;
  }
  speak(utterance: FakeUtterance): void {
    this.spoken.push(utterance);
    this.active = utterance;
  }
  cancel(): void {
    this.cancels += 1;
    this.active = null;
  }
  start(): void {
    this.active?.onstart?.();
  }
  end(): void {
    const current = this.active;
    this.active = null;
    current?.onend?.();
  }
  fail(error = 'synthesis-failed'): void {
    const current = this.active;
    this.active = null;
    current?.onerror?.({ error });
  }
}

function installWindow(synth: FakeSynth | null, options: { withUtterance?: boolean } = {}): () => void {
  const scope = globalThis as unknown as { window?: unknown };
  const win: Record<string, unknown> = {};
  if (synth) win.speechSynthesis = synth;
  if (synth && options.withUtterance !== false) win.SpeechSynthesisUtterance = FakeUtterance;
  scope.window = win;
  audioEngine.setMuted(false);
  return () => {
    try {
      voiceEngine.stop();
    } catch {
      // ignore
    }
    delete scope.window;
    audioEngine.setMuted(false);
  };
}

function tick(ms = 4): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate: () => boolean, timeoutMs = 500): Promise<void> {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) throw new Error('waitFor timed out');
    await tick(2);
  }
}

// ---------------------------------------------------------------------------
// Pure tables and helpers
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['casting table covers the eight named voices with sane Web Speech ranges', () => {
  assert.deepEqual([...VOICE_SPEAKERS], [
    'examinator',
    'markus',
    'medicus',
    'imperator',
    'praeco',
    'libitinarius',
    'veteran',
    'narrator',
  ]);
  assert.equal(Object.keys(VOICE_CASTINGS).length, VOICE_SPEAKERS.length);
  const names = new Set<string>();
  for (const id of VOICE_SPEAKERS) {
    const casting = VOICE_CASTINGS[id];
    assert.equal(casting.id, id);
    assert.ok(casting.name.length > 1 && casting.role.length > 2 && casting.direction.length > 10, `${id} metadata`);
    assert.ok(casting.rate >= 0.6 && casting.rate <= 1.4, `${id} rate ${casting.rate}`);
    assert.ok(casting.pitch >= 0.3 && casting.pitch <= 1.4, `${id} pitch ${casting.pitch}`);
    assert.ok(casting.volume > 0.5 && casting.volume <= 1, `${id} volume ${casting.volume}`);
    assert.ok(casting.pauseAfterMs >= 80 && casting.pauseAfterMs <= 450, `${id} pause`);
    assert.ok(casting.lang.startsWith('en-'), `${id} language`);
    assert.ok(casting.voiceHints.length >= 2, `${id} voice hints`);
    names.add(casting.name);
  }
  assert.equal(names.size, VOICE_SPEAKERS.length, 'display names are distinct');
  // Direction is audible in the numbers: the throne is lowest/slowest, the praeco fastest/brightest.
  assert.ok(VOICE_CASTINGS.imperator.pitch < VOICE_CASTINGS.praeco.pitch);
  assert.ok(VOICE_CASTINGS.imperator.rate < VOICE_CASTINGS.praeco.rate);
  assert.ok(VOICE_CASTINGS.libitinarius.rate < VOICE_CASTINGS.examinator.rate);
  assert.equal(VOICE_DEFAULT_SPEAKER, 'narrator');
  assert.equal(getVoiceCasting('Examinator-III').id, 'examinator');
  assert.equal(getVoiceCasting('not-a-character').id, 'narrator');
}],
  ['character aliases normalize to castings; crowd is not a TTS speaker', () => {
  const expected: Array<[unknown, VoiceSpeaker]> = [
    ['Examinator-III', 'examinator'],
    ['the vetting agent', 'examinator'],
    ['Markus Vellus', 'markus'],
    ['Chancellor Markus Vellus', 'markus'],
    ['Medicus Animi', 'medicus'],
    ['Imperator Aurelian Prime', 'imperator'],
    ['praeco', 'praeco'],
    ['Barker', 'praeco'],
    ['Libitinarius', 'libitinarius'],
    ['Undertaker of the Marble', 'libitinarius'],
    ['Veteran Citizen', 'veteran'],
    ['narrator', 'narrator'],
    [undefined, 'narrator'],
    [42, 'narrator'],
    ['', 'narrator'],
  ];
  for (const [input, id] of expected) {
    assert.equal(normalizeVoiceSpeaker(input), id, `${String(input)} → ${id}`);
  }
  assert.equal(voiceSpeakerForBarkerSpeaker('praeco'), 'praeco');
  assert.equal(voiceSpeakerForBarkerSpeaker('imperator'), 'imperator');
  assert.equal(voiceSpeakerForBarkerSpeaker('crowd'), null, 'crowd is arenaAudio territory');
  assert.equal(voiceSpeakerForBarkerSpeaker(''), null);
  assert.equal(normalizeVoicePriority('HIGH'), 'high');
  assert.equal(normalizeVoicePriority('interrupt'), 'interrupt');
  assert.equal(normalizeVoicePriority('nonsense'), 'normal');
  assert.equal(normalizeVoicePriority(undefined), 'normal');
  assert.ok(VOICE_PRIORITY.low < VOICE_PRIORITY.normal);
  assert.ok(VOICE_PRIORITY.normal < VOICE_PRIORITY.high);
  assert.ok(VOICE_PRIORITY.high < VOICE_PRIORITY.interrupt);
}],
  ['pickVoice prefers the first installed hint plus the casting language', () => {
  const pick = (id: VoiceSpeaker): string | null => pickVoice(SAMPLE_VOICES, VOICE_CASTINGS[id])?.name ?? null;
  assert.equal(pick('examinator'), 'Daniel');
  assert.equal(pick('markus'), 'Daniel');
  assert.equal(pick('imperator'), 'Google UK English Male');
  assert.equal(pick('praeco'), 'Google UK English Male');
  assert.equal(pick('libitinarius'), 'Fred');
  assert.equal(pick('medicus'), 'Samantha');
  assert.equal(pick('narrator'), 'Samantha');
  // veteran prefers Microsoft David when it is the first hint; Daniel wins on exact language here.
  assert.equal(pick('veteran'), 'Daniel');
  assert.equal(pickVoice(SAMPLE_VOICES, VOICE_CASTINGS.examinator)?.lang, 'en-GB');
}],
  ['pickVoice falls back to the language group, then the first voice, and null on empty', () => {
  const examinator = VOICE_CASTINGS.examinator;
  assert.equal(pickVoice([], examinator), null);
  assert.equal(pickVoice(null, examinator), null);
  assert.equal(pickVoice(undefined, examinator), null);
  // No hints at all: exact language wins.
  const plain = [
    { name: 'US', lang: 'en-US' },
    { name: 'GB', lang: 'en-GB' },
    { name: 'French', lang: 'fr-FR' },
  ];
  assert.equal(pickVoice(plain, examinator)?.name, 'GB');
  // Same language family but no exact match.
  assert.equal(pickVoice([{ name: 'US', lang: 'en-US' }, { name: 'French', lang: 'fr-FR' }], examinator)?.name, 'US');
  // Nothing English: keep deterministic first-voice order rather than returning null.
  assert.equal(pickVoice([{ name: 'Thomas', lang: 'fr-FR' }, { name: 'Klaus', lang: 'de-DE' }], examinator)?.name, 'Thomas');
  // Malformed entries never throw and are skipped where possible.
  const messy = [null as unknown as VoicePort, { nope: true } as VoicePort, { name: 'Daniel', lang: 'en-GB' }];
  assert.equal(pickVoice(messy, examinator)?.name, 'Daniel');
  // A wrong-language hint must not beat an exact-language voice.
  const decoy = [
    { name: 'Daniel (Deutsch)', lang: 'de-DE' },
    { name: 'Google UK English Male', lang: 'en-GB' },
  ];
  assert.equal(pickVoice(decoy, examinator)?.name, 'Google UK English Male');
  const decoyNoHint = [
    { name: 'Daniel (Deutsch)', lang: 'de-DE' },
    { name: 'Plain English', lang: 'en-GB' },
  ];
  assert.equal(pickVoice(decoyNoHint, examinator)?.name, 'Plain English');
}],
  ['sanitizeVoiceText strips markup, collapses whitespace and caps at a boundary', () => {
  assert.equal(sanitizeVoiceText(null), '');
  assert.equal(sanitizeVoiceText(42), '');
  assert.equal(sanitizeVoiceText('   '), '');
  assert.equal(sanitizeVoiceText('  <b>Hail</b>\n\n  Caesar &amp; Rome&nbsp;!  '), 'Hail Caesar & Rome !');
  assert.equal(sanitizeVoiceText('<script>alert(1)</script>Watch the sand.'), 'Watch the sand.');
  assert.equal(sanitizeVoiceText('A\u0000B\u0007C'), 'A B C');
  const long = 'A sentence about the arena. '.repeat(40);
  const capped = sanitizeVoiceText(long, 80);
  assert.ok(capped.length <= 80, `capped length ${capped.length}`);
  assert.ok(capped.endsWith('…'));
  assert.ok(!capped.includes('  '));
  // Non-finite caps fall back to the default limit instead of throwing.
  assert.equal(sanitizeVoiceText('short', Number.NaN), 'short');
}],
  ['splitVoiceText packs sentences under the limit, respects quotes and hard-splits giant runs', () => {
  assert.deepEqual(splitVoiceText(''), []);
  assert.deepEqual(splitVoiceText('   '), []);
  assert.deepEqual(splitVoiceText(null), []);
  const packed = splitVoiceText('Hail, citizen. The Gate is open.', 80);
  assert.deepEqual(packed, ['Hail, citizen. The Gate is open.']);
  const split = splitVoiceText('Hail, citizen. The Gate is open.', 25);
  assert.deepEqual(split, ['Hail, citizen.', 'The Gate is open.']);
  assert.deepEqual(splitVoiceText('“Halt.” Then walk.', 12), ['“Halt.”', 'Then walk.']);
  assert.deepEqual(splitVoiceText('x'.repeat(120), 50), ['x'.repeat(50), 'x'.repeat(50), 'x'.repeat(20)]);
  const long = 'The Lex is a mirror, not a ladder. ' + 'Every clause is a stone in the wall. '.repeat(5) + 'The sand judges what the ink cannot.';
  const chunks = splitVoiceText(long, 80);
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.ok(chunk.length > 0 && chunk.length <= 80, `chunk length ${chunk.length}`);
  }
  assert.equal(chunks.join(' '), long.replace(/\s+/g, ' ').trim(), 'splitting is lossless');
}],
  ['estimateSpeechMs is bounded and scales with length and rate', () => {
  assert.ok(estimateSpeechMs('short', 1) >= 700);
  assert.ok(estimateSpeechMs('short', 1) <= 30_000);
  assert.ok(estimateSpeechMs('x'.repeat(1200), 1) <= 30_000);
  assert.ok(estimateSpeechMs('x'.repeat(200), 1) > estimateSpeechMs('x'.repeat(200), 1.5));
  assert.ok(estimateSpeechMs('x'.repeat(200), 1) > estimateSpeechMs('x'.repeat(20), 1));
  assert.equal(estimateSpeechMs(null), estimateSpeechMs(''));
  assert.ok(Number.isFinite(estimateSpeechMs('x'.repeat(100), Number.NaN)));
}],
  ['speak casts the selected character: rate, pitch, volume, language and chosen voice', () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector();
  try {
    assert.equal(director.isSupported(), true);
    const line = 'Hail, citizen. The Gate of Initiation is open.';
    assert.equal(director.speak(line, { speaker: 'examinator', gapAfterMs: 0 }), true);
    assert.equal(synth.spoken.length, 1);
    const utterance = synth.spoken[0];
    const casting = VOICE_CASTINGS.examinator;
    assert.equal(utterance.text, line);
    assert.equal(utterance.lang, casting.lang);
    assert.equal(utterance.rate, casting.rate);
    assert.equal(utterance.pitch, casting.pitch);
    assert.equal(utterance.volume, casting.volume);
    assert.equal(utterance.voice?.name, 'Daniel');

    const diagnostics = director.getDiagnostics();
    assert.equal(diagnostics.supported, true);
    assert.equal(diagnostics.speaking, true);
    assert.equal(diagnostics.currentSpeaker, 'examinator');
    assert.equal(diagnostics.currentText, line);
    assert.equal(diagnostics.voiceCount, SAMPLE_VOICES.length);
    assert.equal(diagnostics.selectedVoices.examinator, 'Daniel');
    assert.equal(diagnostics.counters.spoken, 1);

    // volumeScale multiplies the casting volume for a quieter, secondary line.
    synth.end();
    director.speak('Death to the house of Aurelian!', { speaker: 'praeco', volumeScale: 0.5, gapAfterMs: 0 });
    assert.equal(synth.spoken.length, 2);
    assert.equal(synth.spoken[1].rate, VOICE_CASTINGS.praeco.rate);
    assert.equal(synth.spoken[1].pitch, VOICE_CASTINGS.praeco.pitch);
    assert.equal(synth.spoken[1].volume, 0.5);
  } finally {
    director.stop();
    restore();
  }
}],
  ['queue speaks FIFO, lets high priority jump ahead, and interrupt cancels current + queue', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector();
  try {
    director.speak('First line.', { speaker: 'narrator', gapAfterMs: 0 });
    director.speak('Second line.', { speaker: 'narrator', gapAfterMs: 0 });
    director.speak('Third — urgent.', { speaker: 'praeco', priority: 'high', gapAfterMs: 0 });
    assert.equal(synth.spoken.length, 1);
    assert.equal(synth.spoken[0].text, 'First line.');

    synth.end();
    await tick();
    assert.equal(synth.spoken.length, 2, 'high priority jumped the queue');
    assert.equal(synth.spoken[1].text, 'Third — urgent.');
    synth.end();
    await tick();
    assert.equal(synth.spoken.length, 3);
    assert.equal(synth.spoken[2].text, 'Second line.');
    synth.end();
    await tick();

    const ended: Array<[string, boolean]> = [];
    director.speak('Later line.', { onEnd: (ok) => ended.push(['later', ok]), gapAfterMs: 0 });
    assert.equal(synth.spoken[3].text, 'Later line.');
    const cancelsBefore = synth.cancels;
    assert.equal(
      director.speak('Verdict — refused.', { speaker: 'examinator', priority: 'interrupt', gapAfterMs: 0 }),
      true,
    );
    assert.ok(synth.cancels > cancelsBefore, 'interrupt called cancel()');
    assert.equal(synth.spoken[synth.spoken.length - 1].text, 'Verdict — refused.');
    assert.equal(director.getQueueLength(), 0);
    assert.deepEqual(ended, [['later', false]], 'interrupted line is settled with completed=false');
    assert.equal(director.getDiagnostics().currentSpeaker, 'examinator');
    assert.ok(director.getDiagnostics().counters.interrupted >= 1);
  } finally {
    director.stop();
    restore();
  }
}],
  ['dedupe skips a line already speaking or queued; dedupeKey overrides the text', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector();
  try {
    assert.equal(director.speak('The sand remembers.', { gapAfterMs: 0 }), true);
    assert.equal(director.speak('The sand remembers.', { gapAfterMs: 0 }), false);
    assert.equal(director.speak('Different words, same key.', { dedupeKey: 'verdict-1', gapAfterMs: 0 }), true);
    assert.equal(director.speak('Again, same key.', { dedupeKey: 'verdict-1', gapAfterMs: 0 }), false);
    assert.equal(director.getQueueLength(), 1);
    assert.equal(director.getDiagnostics().counters.deduped, 2);
    synth.end();
    await tick();
    assert.equal(synth.spoken[1].text, 'Different words, same key.');
    synth.end();
    await tick();
    assert.equal(director.speak('The sand remembers.', { gapAfterMs: 0 }), true, 're-speaking after it ends is allowed');
  } finally {
    director.stop();
    restore();
  }
}],
  ['a full queue rejects low priority lines and evicts its lowest priority for a higher one', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector({ maxQueue: 2 });
  try {
    director.speak('Now speaking.', { gapAfterMs: 0 });
    director.speak('Normal A.', {});
    director.speak('Normal B.', {});
    assert.equal(director.speak('Low C.', { priority: 'low' }), false);
    assert.equal(director.speak('High D.', { priority: 'high', gapAfterMs: 0 }), true);
    assert.equal(director.getQueueLength(), 2);
    assert.equal(director.speak('High E.', { priority: 'high', gapAfterMs: 0 }), true);
    assert.equal(director.getQueueLength(), 2);
    const counters = director.getDiagnostics().counters;
    assert.equal(counters.dropped, 3, 'Low C rejected + Normal A and Normal B evicted');

    synth.end();
    await tick();
    assert.equal(synth.spoken[1].text, 'High D.');
    synth.end();
    await tick();
    assert.equal(synth.spoken[2].text, 'High E.');
  } finally {
    director.stop();
    restore();
  }
}],
  ['long text is split into sentence-sized utterances; onStart/onEnd fire once for the line', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector({ segmentChars: 80 });
  const started: number[] = [];
  const ended: boolean[] = [];
  try {
    const text =
      'The Lex is a mirror, not a ladder. ' +
      'Every clause is a stone in the wall. '.repeat(5) +
      'The sand judges what the ink cannot.';
    assert.equal(
      director.speak(text, {
        speaker: 'narrator',
        gapAfterMs: 0,
        onStart: () => started.push(1),
        onEnd: (completed) => ended.push(completed),
      }),
      true,
    );
    assert.equal(synth.spoken.length, 1, 'segments are emitted one at a time');
    let guard = 0;
    while (director.isSpeaking() && guard < 30) {
      synth.start();
      synth.end();
      await tick();
      guard += 1;
    }
    assert.ok(synth.spoken.length >= 2, `expected multiple segments, got ${synth.spoken.length}`);
    for (const utterance of synth.spoken) {
      assert.ok(utterance.text.length > 0 && utterance.text.length <= 80, `segment ${utterance.text.length}`);
    }
    assert.equal(synth.spoken.map((u) => u.text).join(' '), text, 'segments rebuild the original line');
    assert.deepEqual(started, [1], 'onStart fires once');
    assert.deepEqual(ended, [true], 'onEnd fires once');
    assert.equal(director.getDiagnostics().counters.completed, 1);
  } finally {
    director.stop();
    restore();
  }
}],
  ['a browser synthesis error skips the line, records the error and advances the queue', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector();
  try {
    director.speak('Line that fails.', { gapAfterMs: 0 });
    director.speak('Line that follows.', { gapAfterMs: 0 });
    synth.fail('not-allowed');
    await tick();
    assert.equal(synth.spoken.length, 2);
    assert.equal(synth.spoken[1].text, 'Line that follows.');
    const diagnostics = director.getDiagnostics();
    assert.equal(diagnostics.counters.errors, 1);
    assert.equal(diagnostics.lastError, 'not-allowed');
    assert.equal(diagnostics.currentSpeaker, 'narrator');
  } finally {
    director.stop();
    restore();
  }
}],
  ['zero installed voices: speak still attempts the browser default; the watchdog advances a silent browser', async () => {
  const synth = new FakeSynth([]);
  const restore = installWindow(synth);
  const director = new VoiceDirector({ watchdogMs: 15 });
  try {
    assert.equal(director.getDiagnostics().voiceCount, 0);
    assert.equal(director.speak('First silent line.', { speaker: 'medicus', gapAfterMs: 0 }), true);
    assert.equal(synth.spoken.length, 1);
    assert.equal(synth.spoken[0].voice, null, 'no voice is forced when none are installed');
    assert.equal(synth.spoken[0].rate, VOICE_CASTINGS.medicus.rate);
    assert.equal(director.speak('Second silent line.', { speaker: 'medicus', gapAfterMs: 0 }), true);
    await tick(40);
    assert.equal(synth.spoken.length, 2, 'watchdog advanced the stuck queue');
    assert.ok(director.getDiagnostics().counters.timeouts >= 1);
    assert.match(String(director.getDiagnostics().lastError), /watchdog/);
  } finally {
    director.stop();
    restore();
  }
}],
  ['audioEngine mute cancels active speech, refuses new lines, and unmute restores speaking', () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  try {
    voiceEngine.stop();
    audioEngine.setMuted(false);
    assert.equal(voiceEngine.speak('Hear the Lex.', { speaker: 'examinator', gapAfterMs: 0 }), true);
    assert.equal(synth.spoken.length, 1);
    const cancelsBefore = synth.cancels;
    audioEngine.setMuted(true);
    assert.ok(synth.cancels > cancelsBefore, 'mute cancels the line already speaking');
    const muted = voiceEngine.getDiagnostics();
    assert.equal(muted.muted, true);
    assert.equal(muted.speaking, false);
    assert.equal(voiceEngine.isSpeaking(), false);
    assert.equal(voiceEngine.speak('Silenced line.'), false);
    assert.ok(voiceEngine.getDiagnostics().counters.unavailable >= 1);
    audioEngine.setMuted(false);
    assert.equal(voiceEngine.speak('The Lex resumes.', { speaker: 'narrator', gapAfterMs: 0 }), true);
    assert.equal(synth.spoken.length, 2);
  } finally {
    voiceEngine.stop();
    audioEngine.setMuted(false);
    restore();
  }
}],
  ['unlock() primes the browser with a silent utterance inside a gesture; diagnostics report state', () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  const director = new VoiceDirector();
  try {
    assert.equal(director.unlock(), true);
    assert.equal(synth.spoken.length, 1);
    assert.equal(synth.spoken[0].text, '.');
    assert.ok(synth.spoken[0].volume <= 0.001);
    director.speak('A line for diagnostics.', { speaker: 'veteran', gapAfterMs: 0 });
    const diagnostics = director.getDiagnostics();
    assert.equal(diagnostics.supported, true);
    assert.equal(diagnostics.muted, false);
    assert.equal(diagnostics.speaking, true);
    assert.equal(diagnostics.currentSpeaker, 'veteran');
    assert.equal(diagnostics.currentText, 'A line for diagnostics.');
    assert.equal(diagnostics.serverAdapter, null);
    assert.equal(diagnostics.selectedVoices.veteran, 'Daniel');
    assert.equal(diagnostics.counters.spoken, 1);
    assert.equal(getInstalledVoices().length, SAMPLE_VOICES.length);
    const voices = getInstalledVoices();
    (voices[0] as { name?: string }).name = 'mutated';
    assert.equal(getInstalledVoices()[0].name, 'Daniel', 'installed voices are defensive copies');
  } finally {
    director.stop();
    restore();
  }
}],
  ['no window, no speechSynthesis and no constructor are all safe no-ops', () => {
  const scope = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.prototype.hasOwnProperty.call(scope, 'window');
  const prior = scope.window;
  try {
    delete scope.window;
    assert.equal(typeof scope.window, 'undefined');
    const bare = new VoiceDirector();
    assert.equal(bare.isSupported(), false);
    assert.equal(bare.speak('Nobody hears this.'), false);
    assert.equal(bare.unlock(), false);
    const diagnostics = bare.getDiagnostics();
    assert.equal(diagnostics.supported, false);
    assert.equal(diagnostics.voiceCount, 0);
    assert.equal(diagnostics.counters.unavailable, 1);
    assert.equal(diagnostics.selectedVoices.narrator, null);
    assert.deepEqual(bare.getInstalledVoices(), []);
    assert.doesNotThrow(() => bare.stop());
    assert.equal(bare.isSpeaking(), false);
    assert.doesNotThrow(() => getVoiceDiagnostics());
    assert.equal(getVoiceDiagnostics().supported, false);

    scope.window = {};
    const emptyWindow = new VoiceDirector();
    assert.equal(emptyWindow.isSupported(), false);
    assert.equal(emptyWindow.speak('Still nobody.'), false);

    scope.window = { speechSynthesis: new FakeSynth() };
    const noCtor = new VoiceDirector();
    assert.equal(noCtor.isSupported(), false);
    assert.equal(noCtor.speak('No constructor.'), false);

    // A speechSynthesis object that throws is contained.
    scope.window = {
      speechSynthesis: {
        getVoices: () => {
          throw new Error('blocked');
        },
        speak: () => {
          throw new Error('blocked');
        },
        cancel: () => {
          throw new Error('blocked');
        },
      },
      SpeechSynthesisUtterance: FakeUtterance,
    };
    const hostile = new VoiceDirector();
    assert.equal(hostile.isSupported(), true);
    assert.doesNotThrow(() => hostile.speak('Hostile host.'));
    assert.doesNotThrow(() => hostile.stop());
    assert.deepEqual(hostile.getInstalledVoices(), []);
  } finally {
    if (hadWindow) scope.window = prior;
    else delete scope.window;
    audioEngine.setMuted(false);
  }
}],
  ['server adapter: used when browser speech is unavailable, plays the clip and records diagnostics', async () => {
  const scope = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.prototype.hasOwnProperty.call(scope, 'window');
  const prior = scope.window;
  delete scope.window;
  const calls: Array<{ text: string; speaker: string; rate: number }> = [];
  let clipPlays = 0;
  const adapter: VoiceServerAdapter = {
    id: 'test-server-tts',
    synthesize: async (request) => {
      calls.push({ text: request.text, speaker: request.speaker, rate: request.rate });
      return { audioUrl: 'blob:test-tts' };
    },
  };
  const director = new VoiceDirector({
    host: {
      playClip: () => {
        clipPlays += 1;
        return { done: Promise.resolve(true), stop: () => {} };
      },
    },
  });
  try {
    assert.equal(director.isSupported(), false);
    assert.equal(director.speak('No browser here.', { speaker: 'imperator' }), false, 'no adapter yet → no-op');
    director.setServerAdapter(adapter);
    assert.equal(director.getServerAdapterId(), 'test-server-tts');
    assert.equal(director.speak('Vox server test.', { speaker: 'imperator', gapAfterMs: 0 }), true);
    await tick(8);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].speaker, 'imperator');
    assert.equal(calls[0].rate, VOICE_CASTINGS.imperator.rate);
    assert.equal(calls[0].text, 'Vox server test.');
    assert.equal(clipPlays, 1);
    const diagnostics = director.getDiagnostics();
    assert.equal(diagnostics.serverAdapter, 'test-server-tts');
    assert.equal(diagnostics.counters.serverCalls, 1);
    assert.equal(diagnostics.counters.completed, 1);
    assert.equal(diagnostics.speaking, false);
    assert.equal(director.isSpeaking(), false);

    // Adapter resolving null with no browser fallback: graceful, no stuck queue.
    director.setServerAdapter({ id: 'null-adapter', synthesize: async () => null });
    assert.equal(director.speak('No clip, no browser.', { gapAfterMs: 0 }), true);
    await tick(8);
    assert.equal(director.getDiagnostics().counters.serverFailures, 1);
    assert.equal(director.isSpeaking(), false);
    assert.equal(director.getQueueLength(), 0);
  } finally {
    director.stop();
    if (hadWindow) scope.window = prior;
    else delete scope.window;
    audioEngine.setMuted(false);
  }
}],
  ['server adapter: browser remains the default path; server failure falls back to browser speech', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  let serverCalls = 0;
  const director = new VoiceDirector();
  try {
    director.setServerAdapter({
      id: 'flaky-server',
      synthesize: async () => {
        serverCalls += 1;
        throw new Error('offline');
      },
    });
    // Browser is available and preferServer is not set → the adapter is never touched.
    assert.equal(director.speak('Browser first.', { speaker: 'markus', gapAfterMs: 0 }), true);
    assert.equal(serverCalls, 0);
    assert.equal(synth.spoken.length, 1);
    synth.end();
    await tick();

    // preferServer → adapter is tried, rejects, and the browser speaks the same line.
    assert.equal(director.speak('Server first.', { speaker: 'markus', preferServer: true, gapAfterMs: 0 }), true);
    await tick(8);
    assert.equal(serverCalls, 1);
    assert.equal(synth.spoken.length, 2);
    assert.equal(synth.spoken[1].text, 'Server first.');
    assert.ok(director.getDiagnostics().counters.serverFailures >= 1);
    assert.equal(director.getDiagnostics().currentSpeaker, 'markus');
  } finally {
    director.stop();
    restore();
  }
}],
  ['a slow server adapter times out to browser speech; a late clip is ignored', async () => {
  const synth = new FakeSynth();
  const restore = installWindow(synth);
  let resolveClip: (clip: { audioUrl: string } | null) => void = () => {};
  const pending = new Promise<{ audioUrl: string } | null>((resolve) => {
    resolveClip = resolve;
  });
  let clipPlays = 0;
  const director = new VoiceDirector({
    watchdogMs: 60,
    host: {
      playClip: () => {
        clipPlays += 1;
        return { done: Promise.resolve(true), stop: () => {} };
      },
    },
  });
  try {
    director.setServerAdapter({ id: 'slow-server', synthesize: () => pending });
    assert.equal(
      director.speak('Slow server line.', { speaker: 'markus', preferServer: true, gapAfterMs: 0 }),
      true,
    );
    await waitFor(() => synth.spoken.length === 1);
    assert.equal(synth.spoken[0].text, 'Slow server line.');
    assert.equal(director.getDiagnostics().counters.serverFailures, 1);
    assert.equal(director.isSpeaking(), true, 'browser fallback is speaking');

    // The adapter resolves after the watchdog already switched to the browser.
    resolveClip({ audioUrl: 'blob:late-clip' });
    await tick(8);
    assert.equal(clipPlays, 0, 'a late server clip never plays on top of the browser fallback');
    assert.equal(director.isSpeaking(), true);
    synth.end();
    await tick();
    assert.equal(director.isSpeaking(), false);
  } finally {
    director.stop();
    restore();
  }
}],
];







// ---------------------------------------------------------------------------
// Browser speech path (fake window.speechSynthesis)
// ---------------------------------------------------------------------------










// ---------------------------------------------------------------------------
// Feature detection / graceful no-op
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Optional server-TTS adapter hook (no network in this module)
// ---------------------------------------------------------------------------




test('voiceEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'voiceEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
