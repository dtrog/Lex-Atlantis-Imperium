import React, { useCallback, useEffect, useState } from 'react';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => void };

function currentFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

/** One browser-fullscreen state for the title, HUD and any future theater. */
export function useBrowserFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(currentFullscreenElement()));
    const root = document.documentElement as FullscreenElement;
    setSupported(Boolean(root.requestFullscreen || root.webkitRequestFullscreen));
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const toggle = useCallback(async () => {
    const doc = document as FullscreenDocument;
    if (currentFullscreenElement()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } catch {
        /* A rejected exit leaves the current view intact. */
      }
      return;
    }
    const root = document.documentElement as FullscreenElement;
    try {
      if (root.requestFullscreen) await root.requestFullscreen();
      else root.webkitRequestFullscreen?.();
    } catch {
      /* Browsers may refuse fullscreen outside a user gesture; the world has a CSS fallback. */
    }
  }, []);

  return { isFullscreen, supported, toggle };
}

interface FullscreenToggleProps {
  testId?: string;
  className?: string;
}

/** A compact, keyboard-accessible browser fullscreen button shared by title + HUD. */
export const FullscreenToggle: React.FC<FullscreenToggleProps> = ({
  testId = 'browser-fullscreen-toggle',
  className = '',
}) => {
  const { isFullscreen, supported, toggle } = useBrowserFullscreen();
  if (!supported) return null;
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={isFullscreen}
      aria-label={isFullscreen ? 'Exit browser full screen' : 'Enter browser full screen'}
      title={isFullscreen ? 'Exit browser full screen' : 'Enter browser full screen'}
      onClick={() => void toggle()}
      className={`inline-flex items-center gap-1.5 rounded-md border border-[#3B322B] bg-[#0B0A0C]/90 px-3 py-1.5 font-mono-num text-[10px] uppercase tracking-wider text-[#C6BAA6] transition-colors hover:border-[#D4A44A] hover:text-[#F5DBA0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2] ${className}`}
    >
      <span aria-hidden="true" className="text-[#E0B04E]">⛶</span>
      <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
    </button>
  );
};
