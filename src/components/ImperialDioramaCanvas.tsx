import React, { useEffect, useRef, useState } from 'react';
import { COMPANION_LORE_CHAPTERS, LorePillarId } from '../game/companionLore';

export type DioramaTheme = 'imperial_gold' | 'cyber_cyan' | 'crimson_siege' | 'obsidian_eclipse';
export type DioramaAnimMode = 'astrolabe' | 'aether_rain' | 'arena_embers' | 'holo_scan';

interface ImperialDioramaCanvasProps {
  imagePath: string;
  title: string;
  caption: string;
  initialTheme?: DioramaTheme;
  allowStudioControls?: boolean;
  onSelectPlate?: (pillarId: LorePillarId) => void;
}

const THEME_PALETTE: Record<DioramaTheme, { primary: string; secondary: string; glow: string; label: string }> = {
  imperial_gold: { primary: '#E0B04E', secondary: '#3EE8D2', glow: 'rgba(224,176,78,0.28)', label: 'Imperial Gold' },
  cyber_cyan: { primary: '#3EE8D2', secondary: '#8FA7FF', glow: 'rgba(62,232,210,0.30)', label: 'Cyber Cyan' },
  crimson_siege: { primary: '#E04B56', secondary: '#E0B04E', glow: 'rgba(224,75,86,0.28)', label: 'Crimson Siege' },
  obsidian_eclipse: { primary: '#C792E8', secondary: '#3EE8D2', glow: 'rgba(199,146,232,0.28)', label: 'Obsidian Eclipse' },
};

export const ImperialDioramaCanvas: React.FC<ImperialDioramaCanvasProps> = ({
  imagePath,
  title,
  caption,
  initialTheme = 'imperial_gold',
  allowStudioControls = true,
  onSelectPlate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [theme, setTheme] = useState<DioramaTheme>(initialTheme);
  const [animMode, setAnimMode] = useState<DioramaAnimMode>('astrolabe');
  const [paused, setPaused] = useState<boolean>(false);

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imagePath;
    img.onload = () => {
      imgRef.current = img;
    };
  }, [imagePath]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = THEME_PALETTE[theme];
    const particles = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      speed: 0.0005 + (i % 7) * 0.00025,
      size: 1.2 + (i % 4) * 0.85,
      phase: i * 0.7,
    }));

    let rafId = 0;
    let t = 0;
    let lastDraw = 0;

    const render = (now: number) => {
      if (now - lastDraw < 33 && lastDraw !== 0) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastDraw = now;
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#090B12';
      ctx.fillRect(0, 0, w, h);

      // Draw illustrated plate with subtle cinematic Ken Burns drift
      const img = imgRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        const zoom = 1.03 + Math.sin(t * 0.006) * 0.015;
        const dw = w * zoom;
        const dh = h * zoom;
        const dx = (w - dw) / 2 + Math.cos(t * 0.005) * 6;
        const dy = (h - dh) / 2 + Math.sin(t * 0.004) * 4;
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      // Vignette & cyberpunk-roman gradient scrim
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(8, 10, 18, 0.25)');
      grad.addColorStop(0.55, 'rgba(8, 10, 18, 0.08)');
      grad.addColorStop(1, 'rgba(7, 9, 15, 0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Procedural animation overlays
      if (animMode === 'astrolabe') {
        const cx = w * 0.82;
        const cy = h * 0.28;
        const r = Math.min(w, h) * 0.19;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = palette.primary;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(t * 0.01);
        ctx.strokeStyle = palette.secondary;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.25, r * 0.45, Math.PI / 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-t * 0.022);
        ctx.setLineDash([]);
        ctx.strokeStyle = palette.primary;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.9, r * 0.34, -Math.PI / 4, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting telemetry pips
        const px = Math.cos(t * 0.03) * r;
        const py = Math.sin(t * 0.03) * r;
        ctx.fillStyle = palette.secondary;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (animMode === 'aether_rain') {
        ctx.save();
        ctx.strokeStyle = palette.secondary;
        ctx.lineWidth = 1.2;
        for (const p of particles) {
          const py = ((p.y + t * p.speed * 2.2) % 1) * h;
          const px = p.x * w;
          ctx.globalAlpha = 0.35 + Math.sin(t * 0.05 + p.phase) * 0.2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + 16 + p.size * 5);
          ctx.stroke();
        }
        ctx.restore();
      } else if (animMode === 'arena_embers') {
        ctx.save();
        for (const p of particles) {
          const py = (1 - ((p.y + t * p.speed * 1.4) % 1)) * h;
          const px = (p.x * w) + Math.sin(t * 0.03 + p.phase) * 14;
          ctx.globalAlpha = 0.45 + Math.sin(t * 0.06 + p.phase) * 0.35;
          ctx.fillStyle = p.phase % 2 > 1 ? palette.primary : palette.secondary;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (animMode === 'holo_scan') {
        ctx.save();
        const scanY = ((t * 1.8) % (h + 60)) - 30;
        const scanGrad = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 26);
        scanGrad.addColorStop(0, 'transparent');
        scanGrad.addColorStop(0.5, palette.glow);
        scanGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 26, w, 52);

        ctx.strokeStyle = palette.secondary;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(w, scanY);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle Roman-Cyber frame corners
      ctx.save();
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.5;
      const c = 18;
      // Top-left & bottom-right brackets
      ctx.beginPath();
      ctx.moveTo(10, 10 + c);
      ctx.lineTo(10, 10);
      ctx.lineTo(10 + c, 10);
      ctx.moveTo(w - 10 - c, h - 10);
      ctx.lineTo(w - 10, h - 10);
      ctx.lineTo(w - 10, h - 10 - c);
      ctx.stroke();
      ctx.restore();

      if (!paused) {
        t += 1;
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [theme, animMode, paused]);

  const handleExportFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `lex-atlantis-plate-${theme}-${animMode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      // Ignore canvas security issues if any
    }
  };

  return (
    <div className="rounded-lg border border-[#3B384A] bg-[#0B0D14] overflow-hidden">
      <div className="relative aspect-[16/9] w-full bg-[#090B12]">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          aria-label={`Animated Cyberpunk-Roman illustration: ${title}`}
          className="w-full h-full object-cover block"
        />
        <div className="absolute inset-x-0 bottom-0 px-4 py-3 bg-gradient-to-t from-[#070910]/95 via-[#070910]/65 to-transparent pointer-events-none">
          <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
            Live Holographic Codex Plate · {THEME_PALETTE[theme].label}
          </div>
          <div className="font-display text-sm md:text-base font-bold text-[#F5DBA0]">{title}</div>
          <p className="text-[11px] text-[#C8C3B8] line-clamp-2 mt-0.5">{caption}</p>
        </div>
      </div>

      {allowStudioControls && (
        <div className="px-3.5 py-2.5 border-t border-[#26293A] bg-[#10131D] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#8E98AD] font-mono-num uppercase text-[10px]">FX:</span>
            {(
              [
                ['astrolabe', 'Astrolabe'],
                ['aether_rain', 'Aether Rain'],
                ['arena_embers', 'Embers'],
                ['holo_scan', 'Holo-Scan'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setAnimMode(m)}
                className={`px-2 py-0.5 rounded border font-mono-num text-[10px] transition-colors ${
                  animMode === m
                    ? 'bg-[#172D30] border-[#3EE8D2] text-[#8DF7E9]'
                    : 'bg-[#151824] border-[#2E3245] text-[#9EA8BC] hover:text-[#EAE1D0]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(THEME_PALETTE) as DioramaTheme[]).map((k) => (
              <button
                key={k}
                type="button"
                title={THEME_PALETTE[k].label}
                onClick={() => setTheme(k)}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  theme === k ? 'scale-125 border-white' : 'border-[#3A3E52] opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: THEME_PALETTE[k].primary }}
              />
            ))}
            {onSelectPlate && (
              <select
                aria-label="Select illustrated plate"
                onChange={(e) => onSelectPlate(e.target.value as LorePillarId)}
                className="ml-1 px-2 py-0.5 rounded bg-[#141724] border border-[#32374D] text-[10px] text-[#DCE2F0]"
                defaultValue=""
              >
                <option value="" disabled>
                  Switch Plate...
                </option>
                {COMPANION_LORE_CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.categoryLabel}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="px-2 py-0.5 rounded border border-[#34394E] bg-[#151824] text-[#C6CEDA] hover:border-[#E0B04E] font-mono-num text-[10px]"
            >
              {paused ? 'Play' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={handleExportFrame}
              className="px-2 py-0.5 rounded border border-[#5B492A] bg-[#221B12] text-[#F5DBA0] hover:border-[#E0B04E] font-mono-num text-[10px]"
            >
              Export PNG
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
