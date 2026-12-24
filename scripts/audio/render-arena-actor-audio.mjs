#!/usr/bin/env node
// scripts/audio/render-arena-actor-audio.mjs
//
// Renders the Wave 2 arena actor voice pack (public/audio/arena/*.m4a) from
// the live procedural recipes in src/game/arenaAudio.ts.
//
// Pipeline:
//   1. esbuild bundles src/game/arenaAudio.ts for the browser and a tiny
//      definitions module for Node.
//   2. Headless Chrome runs scripts/audio/arena-render-harness.js, which gives
//      each cue a fresh module instance wired to an OfflineAudioContext, plays
//      it through arenaAudio.playArenaCue and posts 16-bit mono WAV + metrics.
//   3. afconvert encodes AAC in an .m4a container (96 kbps, VBR).
//   4. Each m4a is decoded back with afconvert and measured; afinfo output is
//      captured as evidence; manifest.json (bytes, md5, duration, peak, rms) is
//      written next to the samples.
//
// Usage: node scripts/audio/render-arena-actor-audio.mjs
// Requirements: macOS afconvert/afinfo, Google Chrome, esbuild (devDependency).
// No ffmpeg / sox / npm packages beyond esbuild are used.

import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import esbuild from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');
const harnessSource = path.join(here, 'arena-render-harness.js');
const outDir = path.join(repoRoot, 'public/audio/arena');
const evidenceDir = path.join(repoRoot, 'artifacts/immersive-cast-audio/wave2-arena-actor');
const chromeBin = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const RENDER_TIMEOUT_MS = 240000;

function fail(message) {
  console.error('[arena-audio] ' + message);
  process.exitCode = 1;
}

function db(value) {
  if (!(value > 0)) return null;
  return Math.round(20 * Math.log10(value) * 100) / 100;
}

function parseWavFloat32(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('not a RIFF/WAVE file');
  }
  let offset = 12;
  let fmt = null;
  let data = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      fmt = {
        formatTag: buffer.readUInt16LE(body),
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        bitsPerSample: buffer.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      data = buffer.subarray(body, Math.min(buffer.length, body + size));
    }
    offset = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error('WAV missing fmt/data chunk');
  let samples;
  // 3 = IEEE float; 65534 = WAVE_FORMAT_EXTENSIBLE (afconvert's LEF32 output).
  if ((fmt.formatTag === 3 || fmt.formatTag === 65534) && fmt.bitsPerSample === 32) {
    samples = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length - (data.length % 4)));
  } else if (fmt.formatTag === 1 && fmt.bitsPerSample === 16) {
    samples = new Float32Array(data.length / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = data.readInt16LE(i * 2) / 32768;
  } else {
    throw new Error('unsupported decoded format ' + JSON.stringify(fmt));
  }
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a >= 0.999) clipped += 1;
    sum += v * v;
  }
  return { ...fmt, frames: samples.length, peak, rms: Math.sqrt(sum / Math.max(1, samples.length)), clipped };
}

async function waitForExit(child) {
  if (child.exitCode !== null) return;
  await new Promise((resolve) => {
    child.once('exit', resolve);
    try {
      child.kill('SIGTERM');
    } catch {
      // already gone
    }
  });
}

async function main() {
  const work = await mkdtemp(path.join(tmpdir(), 'arena-actor-audio-'));
  let server;
  let chrome;
  try {
    // 1. Definitions (catalog durations + cue/file pairs) for the harness.
    const defsBuild = await esbuild.build({
      stdin: {
        contents:
          "export { ARENA_SFX_CUES } from './src/game/arenaAudio';\nexport { ARENA_ACTOR_SAMPLE_DEFS } from './src/game/arenaActorAudio';\n",
        resolveDir: repoRoot,
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'node',
      target: 'node20',
      logLevel: 'silent',
    });
    const defsPath = path.join(work, 'defs.mjs');
    await writeFile(defsPath, defsBuild.outputFiles[0].text);
    const defs = await import(pathToFileURL(defsPath).href);
    const cueById = new Map(defs.ARENA_SFX_CUES.map((cue) => [cue.id, cue]));
    const jobs = defs.ARENA_ACTOR_SAMPLE_DEFS.map((def) => {
      const cue = cueById.get(def.cue);
      if (!cue) throw new Error('sample definition refers to unknown cue ' + def.cue);
      return { cue: def.cue, file: def.file, durationMs: cue.durationMs };
    });
    console.log('[arena-audio] jobs: ' + jobs.length);

    // 2. Browser bundle of the real procedural engine.
    await esbuild.build({
      entryPoints: [path.join(repoRoot, 'src/game/arenaAudio.ts')],
      bundle: true,
      format: 'esm',
      platform: 'browser',
      target: ['es2020'],
      outfile: path.join(work, 'arena-audio.bundle.js'),
      logLevel: 'silent',
    });
    await writeFile(path.join(work, 'harness.js'), await readFile(harnessSource, 'utf8'));
    const page = [
      '<!doctype html><html><head><meta charset="utf-8"><title>arena actor audio render</title></head><body>',
      '<script>window.__ARENA_RENDER_JOBS = ' + JSON.stringify(jobs) + ';</script>',
      '<script type="module" src="./harness.js"></script>',
      '</body></html>',
    ].join('\n');
    await writeFile(path.join(work, 'index.html'), page);

    // 3. Static server + POST /done receiver.
    let settleDone;
    const done = new Promise((resolve, reject) => {
      settleDone = { resolve, reject };
    });
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
    server = createServer((req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'POST' && url.pathname === '/done') {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          res.writeHead(204);
          res.end();
          settleDone.resolve(Buffer.concat(chunks).toString('utf8'));
        });
        return;
      }
      const name = url.pathname === '/' ? 'index.html' : path.basename(url.pathname);
      const file = path.join(work, name);
      readFile(file)
        .then((body) => {
          res.writeHead(200, { 'content-type': types[path.extname(name)] || 'application/octet-stream' });
          res.end(body);
        })
        .catch(() => {
          res.writeHead(404);
          res.end('not found');
        });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const url = 'http://127.0.0.1:' + port + '/';

    chrome = spawn(
      chromeBin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--mute-audio',
        '--user-data-dir=' + path.join(work, 'chrome-profile'),
        url,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    let chromeLog = '';
    chrome.stderr.on('data', (chunk) => {
      chromeLog += chunk.toString();
    });
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('headless render timed out after ' + RENDER_TIMEOUT_MS + 'ms')), RENDER_TIMEOUT_MS),
    );
    let raw;
    try {
      raw = await Promise.race([done, timeout]);
    } catch (error) {
      throw new Error(String(error) + '\nchrome stderr tail:\n' + chromeLog.slice(-1800));
    }
    await waitForExit(chrome);
    chrome = null;
    server.close();
    server = null;

    const results = JSON.parse(raw);
    const failures = results.filter((entry) => entry.error || entry.fatal);
    if (failures.length > 0) {
      throw new Error('render failures:\n' + JSON.stringify(failures, null, 2));
    }
    console.log('[arena-audio] rendered ' + results.length + ' wav buffers');

    await mkdir(outDir, { recursive: true });
    await mkdir(evidenceDir, { recursive: true });

    const manifestFiles = [];
    const afinfoParts = [];
    const decodeDir = path.join(work, 'decoded');

    for (const job of jobs) {
      const result = results.find((entry) => entry.cue === job.cue);
      if (!result || !result.wavBase64) throw new Error('missing render result for ' + job.cue);
      const wavPath = path.join(work, result.file.replace(/\.m4a$/, '.wav'));
      const wav = Buffer.from(result.wavBase64, 'base64');
      await writeFile(wavPath, wav);
      const m4aPath = path.join(outDir, result.file);

      const enc = spawnSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', '-q', '127', '-s', '3', wavPath, m4aPath], {
        encoding: 'utf8',
      });
      if (enc.status !== 0) {
        throw new Error('afconvert failed for ' + job.cue + ': ' + (enc.stderr || enc.stdout));
      }

      const info = spawnSync('afinfo', [m4aPath], { encoding: 'utf8' });
      if (info.status !== 0) throw new Error('afinfo failed for ' + result.file + ': ' + info.stderr);
      afinfoParts.push('### ' + result.file + '\n' + info.stdout.trim() + '\n');

      // Decode round-trip: confirm the delivered AAC keeps the cue's dynamics and never clips.
      await mkdir(decodeDir, { recursive: true });
      const decodedPath = path.join(decodeDir, result.file.replace(/\.m4a$/, '.wav'));
      const dec = spawnSync('afconvert', ['-f', 'WAVE', '-d', 'LEF32@44100', m4aPath, decodedPath], { encoding: 'utf8' });
      if (dec.status !== 0) throw new Error('afconvert decode failed for ' + result.file + ': ' + (dec.stderr || dec.stdout));
      const decoded = parseWavFloat32(await readFile(decodedPath));

      const encoded = await readFile(m4aPath);
      const md5 = crypto.createHash('md5').update(encoded).digest('hex');
      manifestFiles.push({
        cue: result.cue,
        file: result.file,
        bytes: encoded.length,
        md5,
        durationSeconds: Math.round((result.frames / result.sampleRate) * 1000) / 1000,
        frames: result.frames,
        sampleRate: result.sampleRate,
        peakDbfs: db(decoded.peak),
        rmsDbfs: db(decoded.rms),
        clippedSamples: decoded.clipped,
        sourcePeakDbfs: db(result.peak),
        sourceRmsDbfs: db(result.rms),
      });
    }

    const totalBytes = manifestFiles.reduce((sum, entry) => sum + entry.bytes, 0);
    const manifest = {
      schema: 'lex-atlantis/arena-actor-audio@1',
      generator: 'scripts/audio/render-arena-actor-audio.mjs',
      description:
        'Wave 2 pre-rendered actor voice samples (hero, imperator, lion, hound), rendered offline from ARENA_SFX_RECIPES. Optional overlay: arenaAudio falls back to procedural synthesis whenever a sample is absent or not yet decoded.',
      format: { container: 'm4a', codec: 'AAC', sampleRate: 44100, channels: 1, bitrateBps: 96000, bitrateMode: 'VBR' },
      count: manifestFiles.length,
      totalBytes,
      files: manifestFiles,
    };
    await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await writeFile(path.join(evidenceDir, 'afinfo.txt'), afinfoParts.join('\n'));
    await writeFile(
      path.join(evidenceDir, 'render-report.json'),
      JSON.stringify(
        {
          schema: 'lex-atlantis/arena-actor-audio-render-report@1',
          samples: manifestFiles.map(({ cue, file, bytes, md5, durationSeconds, peakDbfs, rmsDbfs, clippedSamples, sourcePeakDbfs }) => ({
            cue,
            file,
            bytes,
            md5,
            durationSeconds,
            peakDbfs,
            rmsDbfs,
            clippedSamples,
            sourcePeakDbfs,
          })),
          totalBytes,
          maxDecodedPeakDbfs: Math.max(...manifestFiles.map((entry) => entry.peakDbfs)),
          totalClippedSamples: manifestFiles.reduce((sum, entry) => sum + entry.clippedSamples, 0),
        },
        null,
        2,
      ) + '\n',
    );

    console.log('[arena-audio] wrote ' + manifestFiles.length + ' m4a files (' + totalBytes + ' bytes) to public/audio/arena');
    for (const entry of manifestFiles) {
      console.log(
        '  ' + entry.file.padEnd(24) + String(entry.bytes).padStart(7) + ' B  ' + entry.durationSeconds.toFixed(3) + ' s  peak ' + entry.peakDbfs + ' dBFS  rms ' + entry.rmsDbfs + ' dBFS  clipped ' + entry.clippedSamples,
      );
    }
  } finally {
    if (chrome) await waitForExit(chrome);
    if (server) server.close();
    await rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  fail(error && error.stack ? error.stack : String(error));
});
