// Offline render harness for the Wave 2 arena actor audio pack.
// Driven by scripts/audio/render-arena-actor-audio.mjs in headless Chrome:
// each cue gets a fresh arenaAudio module instance wired to its own
// OfflineAudioContext, so every sample is the live procedural recipe rendered offline.
// Input: window.__ARENA_RENDER_JOBS = [{ cue, file, durationMs }]
// Output: POST /done with JSON [{ cue, file, sampleRate, frames, seconds, peak, rms, wavBase64 }]
const SAMPLE_RATE = 44100;
const jobs = Array.isArray(window.__ARENA_RENDER_JOBS) ? window.__ARENA_RENDER_JOBS : [];
// Deterministic pitch: playCueInternal jitter stays neutral for reproducible samples.
Math.random = () => 0.5;

function encodeWavMono16(samples, sampleRate) {
  const dataLength = samples.length * 2;
  const bytes = new Uint8Array(44 + dataLength);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataLength, true);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff), true);
  }
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function renderOne(job) {
  const totalSeconds = job.durationMs / 1000;
  const frames = Math.ceil(SAMPLE_RATE * (totalSeconds + 0.12));
  const ctx = new OfflineAudioContext(1, frames, SAMPLE_RATE);
  // audioEngine.getAudioContext() resumes a 'suspended' context; an offline
  // context must stay untouched until startRendering(), so present it as running.
  Object.defineProperty(ctx, 'state', { get: () => 'running', configurable: true });
  window.AudioContext = function ArenaOfflineAudioContextShim() { return ctx; };
  window.webkitAudioContext = undefined;
  const url = './arena-audio.bundle.js?cue=' + encodeURIComponent(job.cue);
  const mod = await import(url);
  if (!mod || !mod.arenaAudio) throw new Error('arenaAudio export missing from bundle');
  mod.arenaAudio.unlock();
  mod.arenaAudio.playArenaCue(job.cue, { volume: 1 });
  const rendered = await ctx.startRendering();
  const channel = rendered.getChannelData(0);
  let peak = 0;
  let sumSquares = 0;
  for (let i = 0; i < channel.length; i++) {
    const value = channel[i];
    const magnitude = Math.abs(value);
    if (magnitude > peak) peak = magnitude;
    sumSquares += value * value;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, channel.length));
  const wav = encodeWavMono16(channel, SAMPLE_RATE);
  return {
    cue: job.cue,
    file: job.file,
    sampleRate: SAMPLE_RATE,
    frames: channel.length,
    seconds: channel.length / SAMPLE_RATE,
    peak,
    rms,
    wavBase64: bytesToBase64(wav),
  };
}

(async () => {
  const results = [];
  for (const job of jobs) {
    try {
      results.push(await renderOne(job));
    } catch (error) {
      results.push({ cue: job.cue, file: job.file, error: String((error && error.stack) || error) });
    }
  }
  await fetch('/done', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(results) });
})().catch(async (error) => {
  try {
    await fetch('/done', { method: 'POST', body: JSON.stringify([{ fatal: String((error && error.stack) || error) }]) });
  } catch {
    // nothing left to report to
  }
});
