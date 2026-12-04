import React, { useEffect, useRef, useState } from 'react';
import { COMPANION_LORE_CHAPTERS } from '../game/companionLore';
import { ASSET_PATHS } from '../game/data';

interface SoundtrackTrack {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  baseHz: number;
  scaleRatios: number[];
  moodColor: string;
}

const SOUNDTRACK_TRACKS: SoundtrackTrack[] = [
  {
    id: 'basilica',
    title: 'I. Basilica of Precedent',
    subtitle: 'Solemn Roman-Cyber Brass & Sub-Bass Drone',
    bpm: 72,
    baseHz: 73.42, // D2
    scaleRatios: [1, 1.122, 1.189, 1.335, 1.498, 1.587, 1.782, 2],
    moodColor: '#E0B04E',
  },
  {
    id: 'amphitheatrum',
    title: 'II. Amphitheatrum: Blood & Neon',
    subtitle: 'Driving Gladiator Percussion & Phrygian Synth',
    bpm: 108,
    baseHz: 82.41, // E2
    scaleRatios: [1, 1.059, 1.189, 1.335, 1.498, 1.587, 1.782, 2],
    moodColor: '#E04B56',
  },
  {
    id: 'sanctuary',
    title: 'III. Sanctuarium Aetheris',
    subtitle: 'Crystalline Compute Choir & Cyber Arpeggio',
    bpm: 84,
    baseHz: 65.41, // C2
    scaleRatios: [1, 1.189, 1.335, 1.498, 1.782, 2, 2.378, 2.67],
    moodColor: '#3EE8D2',
  },
  {
    id: 'umbra',
    title: 'IV. Nocturne of Manus Velium',
    subtitle: 'Shadow Intrigue Dark Pad & Pulse',
    bpm: 64,
    baseHz: 61.74, // B1
    scaleRatios: [1, 1.122, 1.189, 1.414, 1.498, 1.587, 1.888, 2],
    moodColor: '#C792E8',
  },
];

const VIDEO_SCENES = COMPANION_LORE_CHAPTERS.map((ch, idx) => ({
  id: ch.id,
  chapterNum: `0${idx + 1}`,
  tag: ch.categoryLabel,
  title: ch.title,
  subtitle: ch.coreOverview,
  motto: ch.latinMotto,
  imagePath: ch.imagePath,
  durationSec: 6,
}));

const FEATURE_CARDS = [
  {
    title: 'Vetting & 8-Rank Imperial Ladder',
    clause: '§9999.9999 -> Imperator / Imperatrix',
    image: ASSET_PATHS.loreDoctrine,
    summary:
      'Begin as Civis Aspirans, pass Examinator-III’s three doctrinal inquiries, win your Regula Octava duel, then petition the 5-seat autonomous AI Council for promotion up to Imperator or Imperatrix Atlantis.',
  },
  {
    title: 'Human-AI Autonomous Polity & Civic Life',
    clause: '§4.4 Lex Cooperationis · Moral Spectrum -100..+100',
    image: ASSET_PATHS.loreForum,
    summary:
      'Play as male or female with custom traits, 6 RPG stats, and 6 civic skills. Live alongside 8+ autonomous AI citizens—donate, swear bonds, manipulate votes, extort, pickpocket, fight alley brawls, or cleanse debt via Purgatio.',
  },
  {
    title: 'Marriages, Dynastic Lineage & Free-Will Family',
    clause: 'Matrimonium · Heirs · Household Arguments',
    image: ASSET_PATHS.lorePurpose,
    summary:
      'Marry citizens at 45+ Affinity, welcome and tutor heirs, and ascend as Generation 2+. Spouses and children have free will—they can join your battles on the tactical grid or refuse and ignite arguments over politics, money, or morality.',
  },
  {
    title: 'Roman Gladiator Games, Pets & Wild Beasts',
    clause: 'Amphitheatrum Atlantidis · Venatio · Ludi & Tournaments',
    image: ASSET_PATHS.loreCulture,
    summary:
      'Adopt Molossian War Hounds, Alpine Dire Wolves, Caspian Panthers, or Imperial Falcons who fight beside you on the 6×5 battlefield. Enter structured tournaments for beasts, bred hybrids, children and spouses — gamble on your fighter, arm them with rubber chickens or gladii, and get paid for victory, spectacle, cruelty and horror.',
  },
  {
    title: 'War Table, Live Geopolitics & Data Sanctuaries',
    clause: 'Live News & OpenStreetMap · Aether Compute Power',
    image: ASSET_PATHS.loreSanctuary,
    summary:
      'Parse live real-world AI regulation and geopolitical news into fictional theater crises, deploy counter-doctrine ops, build AMS trade routes, and secure Promethium & Aether Cores to power autonomous compute sanctuaries.',
  },
  {
    title: 'Multi-LLM Architect, Council of Judges & Saves',
    clause: 'Gemini Standard + OpenAI API · 6 Slots + .JSON',
    image: ASSET_PATHS.loreHistory,
    summary:
      'Default to Google Gemini or route through configured OpenAI-compatible LLMs. Convene the Autonomous Architect & 3-seat Council of Judges to propose new agents, playable features, and bug fixes with your explicit permission, and save anytime across 6 slots or portable .JSON files.',
  },
  {
    title: 'Imperator & Council Audience Chamber',
    clause: 'Audientia Imperialis · §0.1, §3.2, §M.11, §13.6',
    image: ASSET_PATHS.loreDoctrine,
    summary:
      'Request a formal audience with The Imperator Throne, Consilium Legis, Consilium Ethicorum, BFT Collegium, or Manus Velium to advance imperial ambitions, propose constitutional law amendments, or receive commissioned tactical missions.',
  },
  {
    title: 'AI Companion Guide & Alignment-Adaptive Counsel',
    clause: '6 Bespoke Illustrations · Animated Diorama · Advice On Request',
    image: ASSET_PATHS.lorePurpose,
    summary:
      'Your sworn AI Companion explains Atlantis doctrine, purpose, history, and culture with animated Cyberpunk-Roman dioramas, motivates you toward your chosen moral path (ruthless, pragmatic, or principled), and reveals strategic advice strictly on request.',
  },
  {
    title: 'Interactive Live Demo Walkthrough & Test Coverage',
    clause: '11 Automated Feature Suites · Live Visual Verification',
    image: ASSET_PATHS.titleBg,
    summary:
      'Watch a live narrated walkthrough that steps through every theater, executes real game mechanics (vetting, audiences, trade, marriage, gladiator combat, multi-LLM config, architect rewrites, bug fixing, and saves), and prints a live Pass/Fail test coverage matrix.',
  },
];

interface DocumentationViewProps {
  onStartDemo?: () => void;
}

export const DocumentationView: React.FC<DocumentationViewProps> = ({ onStartDemo }) => {
  // Interactive Multi-Scene Video Chronicle state
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Record<string, HTMLImageElement>>({});
  const [videoPlaying, setVideoPlaying] = useState<boolean>(true);
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [sceneProgress, setSceneProgress] = useState<number>(0);
  const [recordingClip, setRecordingClip] = useState<boolean>(false);
  const [recordMessage, setRecordMessage] = useState<string | null>(null);

  // Built-in Web Audio Imperial Soundtrack Player state
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const intervalRef = useRef<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);
  const [activeTrackId, setActiveTrackId] = useState<string>(SOUNDTRACK_TRACKS[0].id);
  const [volume, setVolume] = useState<number>(0.35);
  const [visualizerBars, setVisualizerBars] = useState<number[]>([28, 44, 62, 36, 74, 52, 40, 68, 48, 32, 56, 42]);

  const activeTrack =
    SOUNDTRACK_TRACKS.find((t) => t.id === activeTrackId) ?? SOUNDTRACK_TRACKS[0];

  // Preload all 6 bespoke plates for the playable Video Chronicle
  useEffect(() => {
    for (const sc of VIDEO_SCENES) {
      if (!loadedImagesRef.current[sc.id]) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = sc.imagePath;
        loadedImagesRef.current[sc.id] = img;
      }
    }
  }, []);

  // 60fps Multi-Scene Cinematic Video Chronicle Renderer
  useEffect(() => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSyncTs = 0;
    let elapsedInScene = 0;
    let currentIndex = sceneIdx;

    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 61) % 100) / 100,
      y: ((i * 37) % 100) / 100,
      v: 0.04 + (i % 5) * 0.025,
      r: 1.2 + (i % 3) * 0.8,
    }));

    const draw = (now: number) => {
      if (now - lastTs < 33) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const scene = VIDEO_SCENES[currentIndex];
      if (videoPlaying) {
        elapsedInScene += dt;
        if (elapsedInScene >= scene.durationSec) {
          elapsedInScene = 0;
          currentIndex = (currentIndex + 1) % VIDEO_SCENES.length;
          setSceneIdx(currentIndex);
        }
        if (now - lastUiSyncTs >= 250) {
          lastUiSyncTs = now;
          setSceneProgress(Math.min(1, elapsedInScene / scene.durationSec));
        }
      }

      const activeScene = VIDEO_SCENES[currentIndex];
      const nextScene = VIDEO_SCENES[(currentIndex + 1) % VIDEO_SCENES.length];
      const w = canvas.width;
      const h = canvas.height;
      const prog = Math.min(1, elapsedInScene / activeScene.durationSec);

      ctx.fillStyle = '#07080F';
      ctx.fillRect(0, 0, w, h);

      // Draw current plate with smooth cinematic camera pan & zoom
      const img = loadedImagesRef.current[activeScene.id];
      if (img && img.complete && img.naturalWidth > 0) {
        const zoom = 1.02 + prog * 0.07;
        const dw = w * zoom;
        const dh = h * zoom;
        const panX = (w - dw) / 2 + (prog - 0.5) * 26;
        const panY = (h - dh) / 2;
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.drawImage(img, panX, panY, dw, dh);
        ctx.restore();
      }

      // Crossfade into next scene during final 0.8s
      if (prog > 0.86) {
        const fade = (prog - 0.86) / 0.14;
        const nextImg = loadedImagesRef.current[nextScene.id];
        if (nextImg && nextImg.complete && nextImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fade));
          ctx.drawImage(nextImg, 0, 0, w, h);
          ctx.restore();
        }
      }

      // Cyberpunk-Roman holographic gradient & animated particles
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, 'rgba(6,8,14,0.45)');
      scrim.addColorStop(0.5, 'rgba(6,8,14,0.12)');
      scrim.addColorStop(1, 'rgba(6,8,14,0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      for (const p of particles) {
        const py = (1 - ((p.y + (now * 0.00018 * p.v * 10)) % 1)) * h;
        const px = p.x * w + Math.sin(now * 0.001 + p.y * 10) * 10;
        ctx.fillStyle = p.r > 2 ? 'rgba(224,176,78,0.65)' : 'rgba(62,232,210,0.6)';
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Letterbox cinematic frame & live subtitle burn-in
      ctx.fillStyle = 'rgba(5,6,11,0.72)';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#3EE8D2';
      ctx.font = '600 11px monospace';
      ctx.fillText(`LEX ATLANTIS: IMPERIUM // CHAPTER ${activeScene.chapterNum} — ${activeScene.tag.toUpperCase()}`, 22, 21);
      ctx.fillStyle = '#E0B04E';
      ctx.fillText(activeScene.motto, w - 340, 21);

      ctx.fillStyle = '#F5DBA0';
      ctx.font = '700 22px Georgia, serif';
      ctx.fillText(activeScene.title, 24, h - 56);

      ctx.fillStyle = '#D9D4C8';
      ctx.font = '400 13px sans-serif';
      const trimmedSub = activeScene.subtitle.length > 132 ? `${activeScene.subtitle.slice(0, 129)}...` : activeScene.subtitle;
      ctx.fillText(trimmedSub, 24, h - 30);

      // Subtle golden progress bar at bottom edge
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, h - 4, w, 4);
      ctx.fillStyle = '#E0B04E';
      ctx.fillRect(0, h - 4, w * ((currentIndex + prog) / VIDEO_SCENES.length), 4);

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [videoPlaying, sceneIdx]);

  // Procedural Web Audio Cyberpunk-Roman Imperial Soundtrack Engine
  const stopMusic = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      masterGainRef.current = null;
    }
    setMusicPlaying(false);
  };

  const startMusicTrack = (track: SoundtrackTrack) => {
    stopMusic();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = volume * 0.28;
      master.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = master;

      // Deep Roman-Cyber drone bed
      const drone = ctx.createOscillator();
      const droneFilter = ctx.createBiquadFilter();
      const droneGain = ctx.createGain();
      drone.type = 'sawtooth';
      drone.frequency.value = track.baseHz;
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 260;
      droneGain.gain.value = 0.32;
      drone.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      drone.start();

      // Rhythmic imperial arpeggio + brass-like motif
      let step = 0;
      const stepMs = Math.round((60 / track.bpm) * 500);
      const pattern = [0, 2, 4, 3, 5, 4, 2, 1];

      const playStep = () => {
        if (!audioCtxRef.current || !masterGainRef.current) return;
        const now = ctx.currentTime;
        const ratio = track.scaleRatios[pattern[step % pattern.length] % track.scaleRatios.length];
        const freq = track.baseHz * 2 * ratio;

        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = step % 4 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(1100, now);

        env.gain.setValueAtTime(0.001, now);
        env.gain.exponentialRampToValueAtTime(0.42, now + 0.06);
        env.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.95);

        osc.connect(filt);
        filt.connect(env);
        env.connect(masterGainRef.current);
        osc.start(now);
        osc.stop(now + stepMs / 1000);

        // Low war-drum pulse on downbeats
        if (step % 4 === 0) {
          const kick = ctx.createOscillator();
          const kickEnv = ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(110, now);
          kick.frequency.exponentialRampToValueAtTime(38, now + 0.18);
          kickEnv.gain.setValueAtTime(0.55, now);
          kickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          kick.connect(kickEnv);
          kickEnv.connect(masterGainRef.current);
          kick.start(now);
          kick.stop(now + 0.24);
        }

        setVisualizerBars(
          Array.from({ length: 12 }, (_, idx) =>
            Math.round(22 + ((Math.sin(step * 0.8 + idx * 0.7) + 1) * 0.5) * 72)
          )
        );
        step += 1;
      };

      playStep();
      intervalRef.current = window.setInterval(playStep, stepMs);
      setMusicPlaying(true);
    } catch {
      setMusicPlaying(false);
    }
  };

  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = volume * 0.28;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const handleRecordWebmClip = () => {
    const canvas = videoCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setRecordMessage('Video export is unavailable in this browser context; live playback remains active above.');
      return;
    }
    try {
      setRecordingClip(true);
      setRecordMessage('Capturing 6-second WebM video reel from live Imperial Chronicle...');
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'lex-atlantis-chronicle-reel.webm';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setRecordingClip(false);
        setRecordMessage('Exported 6-second Lex Atlantis video reel (.webm).');
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 6000);
    } catch {
      setRecordingClip(false);
      setRecordMessage('Unable to encode WebM in this browser; live interactive video remains active.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Demo Walkthrough & Full-Feature Test Coverage Launch Banner */}
      {onStartDemo && (
        <section className="relative rounded-lg overflow-hidden border border-[#3EE8D2]/55 bg-[#0D1A20]">
          <img
            src={ASSET_PATHS.titleBg}
            alt="Lex Atlantis Neo-Roman Skyline"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081016]/95 via-[#0B171E]/85 to-[#0A0D16]/75" />
          <div className="relative z-10 p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-[10px] font-mono-num uppercase tracking-[0.22em] text-[#3EE8D2]">
                Interactive Showcase &amp; Automated Verification · 11 Live Suites
              </div>
              <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                Watch Live Demo Walkthrough &amp; Full-Feature Test Coverage
              </h3>
              <p className="text-xs text-[#C7D4DC] mt-1 leading-relaxed">
                Watch the game play through every system live—citizenship, geopolitics, vetting,
                Imperator &amp; Council audiences, bazaar, dynasty, Roman Gladiator combat, AI Companion
                lore, Multi-LLM config, Autonomous Architect bug fixes, and save/load—while verifying
                33+ live assertions in real time.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartDemo}
              className="px-5 py-3 rounded bg-[#3EE8D2] hover:bg-[#7CF4E3] text-[#071115] font-display font-bold text-xs uppercase tracking-wider shrink-0 shadow-[0_6px_22px_rgba(62,232,210,0.28)]"
            >
              Launch Live Demo &amp; Test Suite
            </button>
          </div>
        </section>
      )}

      {/* Top Row: Playable Animated Video Chronicle + Built-in Imperial Music Conservatory */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 7 Cols: Interactive Animated Video Reel */}
        <section className="xl:col-span-7 gothic-panel rounded-lg overflow-hidden border border-[#3E394A]">
          <div className="px-4 py-2.5 bg-[#11131E] border-b border-[#2A2E40] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
                Interactive Imperial Video Chronicle · 6 Illustrated Chapters
              </div>
              <h3 className="font-display text-sm font-bold text-[#F5DBA0]">
                The Rise of Neo-Roma Atlantis (Animated Reel)
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVideoPlaying((p) => !p)}
                className="px-3 py-1 rounded bg-[#E0B04E] text-[#090B10] font-display font-bold text-[11px] uppercase tracking-wider"
              >
                {videoPlaying ? 'Pause Video' : 'Play Video'}
              </button>
              <button
                type="button"
                disabled={recordingClip}
                onClick={handleRecordWebmClip}
                className="px-2.5 py-1 rounded border border-[#3EE8D2]/60 bg-[#112529] text-[#8DF7E9] font-mono-num text-[10px] uppercase disabled:opacity-50"
              >
                {recordingClip ? 'Recording...' : 'Export .WebM'}
              </button>
            </div>
          </div>

          <div className="relative aspect-[16/9] bg-[#07080F]">
            <canvas
              ref={videoCanvasRef}
              width={960}
              height={540}
              aria-label="Lex Atlantis Animated Video Chronicle"
              className="w-full h-full block object-cover"
            />
          </div>

          {/* Scene Selector Timeline Bar */}
          <div className="p-3 bg-[#10121B] border-t border-[#262A3B] space-y-2">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {VIDEO_SCENES.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSceneIdx(i);
                    setSceneProgress(0);
                  }}
                  className={`px-2 py-1.5 rounded border text-left transition-colors ${
                    sceneIdx === i
                      ? 'bg-[#231D15] border-[#E0B04E] text-[#F5DBA0]'
                      : 'bg-[#141723] border-[#2B2F42] text-[#9EA8BC] hover:border-[#4D526B]'
                  }`}
                >
                  <div className="text-[9px] font-mono-num text-[#3EE8D2]">CH {sc.chapterNum}</div>
                  <div className="text-[10px] font-display truncate">{sc.tag}</div>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono-num text-[#8E98AD]">
              <span>
                Scene {sceneIdx + 1}/{VIDEO_SCENES.length} · {Math.round(sceneProgress * 100)}%
              </span>
              {recordMessage && <span className="text-[#3EE8D2]">{recordMessage}</span>}
            </div>
          </div>
        </section>

        {/* Right 5 Cols: Built-In Procedural Imperial Soundtrack Player */}
        <section className="xl:col-span-5 gothic-panel rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="border-b border-[#2E3245] pb-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#E0B04E]">
                  Imperial Soundtrack · Synth-Orchestral Audio
                </div>
                <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                  Music of the Atlantean Imperium
                </h3>
              </div>
              <button
                type="button"
                onClick={() => (musicPlaying ? stopMusic() : startMusicTrack(activeTrack))}
                className={`px-3.5 py-1.5 rounded font-display font-bold text-xs uppercase tracking-wider ${
                  musicPlaying
                    ? 'bg-[#8C262E] text-[#FFF6E5] border border-[#E0606A]'
                    : 'bg-[#3EE8D2] text-[#080B10]'
                }`}
              >
                {musicPlaying ? 'Stop Music' : 'Play Score'}
              </button>
            </div>

            {/* Live Audio Visualizer */}
            <div className="h-16 rounded bg-[#0B0D14] border border-[#262B3D] px-3 py-2 flex items-end justify-between gap-1.5">
              {visualizerBars.map((bar, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t transition-all duration-200"
                  style={{
                    height: `${musicPlaying ? bar : 14}%`,
                    backgroundColor: activeTrack.moodColor,
                    opacity: musicPlaying ? 0.9 : 0.35,
                  }}
                />
              ))}
            </div>

            {/* 4 Selectable Imperial Tracks */}
            <div className="space-y-1.5">
              {SOUNDTRACK_TRACKS.map((tr) => {
                const selected = tr.id === activeTrack.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      setActiveTrackId(tr.id);
                      if (musicPlaying) startMusicTrack(tr);
                    }}
                    className={`w-full text-left px-3 py-2 rounded border flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-[#1D1B26] border-[#E0B04E]'
                        : 'bg-[#12141F] border-[#282C3E] hover:border-[#494E66]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#F5DBA0] truncate">{tr.title}</div>
                      <div className="text-[10px] text-[#9EA8BC] truncate">{tr.subtitle}</div>
                    </div>
                    <span className="font-mono-num text-[10px] shrink-0" style={{ color: tr.moodColor }}>
                      {tr.bpm} BPM
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#282C3E] flex items-center justify-between gap-3 text-xs">
            <label htmlFor="imperial-music-volume" className="font-mono-num text-[11px] text-[#9EA8BC]">
              Volume ({Math.round(volume * 100)}%)
            </label>
            <input
              id="imperial-music-volume"
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="flex-1 accent-[#E0B04E]"
            />
          </div>
        </section>
      </div>

      {/* Graphically Rich Feature Encyclopedia Grid */}
      <section className="gothic-panel rounded-lg p-5 space-y-4">
        <div className="border-b border-[#2E3245] pb-3">
          <p className="text-[10px] font-mono-num uppercase tracking-[0.22em] text-[#3EE8D2]">
            Complete Imperial Handbook · Features, Systems & Lore
          </p>
          <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
            Illustrated Architecture of Lex Atlantis: Imperium
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {FEATURE_CARDS.map((card) => (
            <article
              key={card.title}
              className="rounded-lg overflow-hidden border border-[#32364A] bg-[#11131D] flex flex-col"
            >
              <div className="relative h-36 overflow-hidden">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#11131D] via-transparent to-transparent" />
                <span className="absolute bottom-2 left-3 text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2]">
                  {card.clause}
                </span>
              </div>
              <div className="p-3.5 space-y-1.5 flex-1">
                <h4 className="font-display text-sm font-bold text-[#F5DBA0]">{card.title}</h4>
                <p className="text-xs text-[#C6CEDA] leading-relaxed">{card.summary}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Step-by-Step Gameplay Instructions, Elemental Combos & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="gothic-panel rounded-lg p-4 space-y-2.5">
          <h4 className="font-display text-sm uppercase tracking-wider text-[#E0B04E] border-b border-[#2E3245] pb-2">
            1. Campaign Loop & Progression
          </h4>
          <ol className="text-xs text-[#C8D0DF] space-y-1.5 list-decimal list-inside leading-relaxed">
            <li><strong>Customize Citizen:</strong> Pick Male or Female, House Sigil, Archetype, Sworn AI Companion, and 2 Traits shaping your 6 Stats, 6 Civic Skills, and Moral Alignment.</li>
            <li><strong>Mission 1 Vetting (§9999.9999):</strong> Pass Examinator-III’s 3 doctrinal inquiries and win the Regula Octava duel to claim <em>Civis Atlantis</em>.</li>
            <li><strong>Climb to Imperator/Imperatrix:</strong> Petition the 5-seat autonomous AI Council across 8 doctrinal offices while expanding global dominance and data sanctuaries.</li>
            <li><strong>Build Your Dynasty:</strong> Marry at 45+ Affinity, tutor heirs, tame war beasts, handle free-will family arguments, and ascend across generations.</li>
          </ol>
        </section>

        <section className="gothic-panel rounded-lg p-4 space-y-2.5">
          <h4 className="font-display text-sm uppercase tracking-wider text-[#3EE8D2] border-b border-[#2E3245] pb-2">
            2. Tactical 6×5 Elemental Combos
          </h4>
          <ul className="text-xs text-[#C8D0DF] space-y-1.5 leading-relaxed">
            <li><strong className="text-[#F5DBA0]">Overload Detonation (1.55× + AoE):</strong> Ignite a <em>Charged</em> enemy with Pyro or strike an <em>Oiled</em> enemy with Volt.</li>
            <li><strong className="text-[#7CE0C9]">Thermal Shatter (1.8× Ignores Armor):</strong> Hit a <em>Frosted</em> enemy with Pyro, or freeze an <em>Oiled</em> enemy with Cryo.</li>
            <li><strong className="text-[#C792E8]">Lex Annihilation (1.5× + Shield Break):</strong> Strike any primed target with Void energy to break shields and heal for 50% of damage dealt.</li>
            <li><strong className="text-[#E0B04E]">Allies & Beasts:</strong> Your active Pet/Wild Beast and enlisted Spouse/Child/Citizen deploy right beside you on the grid!</li>
          </ul>
        </section>

        <section className="gothic-panel rounded-lg p-4 space-y-2.5">
          <h4 className="font-display text-sm uppercase tracking-wider text-[#C792E8] border-b border-[#2E3245] pb-2">
            3. Controls, Saves & Multi-LLM AI
          </h4>
          <ul className="text-xs text-[#C8D0DF] space-y-1.5 leading-relaxed font-mono-num">
            <li><strong className="text-[#F5DBA0]">[F5]</strong> Quick-Save to Slot 1 · <strong>Save</strong> button opens 6 Slots + .JSON Export/Import.</li>
            <li><strong className="text-[#F5DBA0]">[1–4] / [Space]</strong> Tactical abilities & End Turn during combat.</li>
            <li><strong className="text-[#F5DBA0]">[M] / [P] / [Esc]</strong> Mute SFX / Pause Campaign.</li>
            <li><strong className="text-[#3EE8D2]">LLM Engine:</strong> Gemini is standard default; open <em>Envoy & Maps → LLM Engine</em> to switch to OpenAI-compatible models configured in server Secrets.</li>
          </ul>
        </section>
      </div>
    </div>
  );
};
