import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import aetherEclipseHero from '../../docs/art/blender/atlantis-aether-eclipse.png';
import {
  AETHER_OVERTURE_BEATS,
  AETHER_OVERTURE_PLATE_URLS,
  clampAetherBeat,
  type AetherOvertureBeat,
} from '../game/aetherOverture';
import { useBrowserFullscreen } from './FullscreenToggle';

interface AetherEclipseOvertureProps {
  onClose: () => void;
  onEnterImperium?: () => void;
}

type OvertureStyle = React.CSSProperties & {
  '--aether-beat-ms'?: string;
};

const LIVE_REGION_ID = 'aether-overture-live';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function useOvertureReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

function padChapter(value: number): string {
  return value.toString().padStart(2, '0');
}

function plateUrl(beat: AetherOvertureBeat): string {
  return beat.image === 'hero' ? aetherEclipseHero : AETHER_OVERTURE_PLATE_URLS[beat.image];
}

/**
 * An explicitly opened, full-viewport title cold open.
 *
 * It lives in a portal above TitleScreen. Every key is captured here before
 * App's title-screen Enter/Space handler can start a new campaign, and focus
 * returns to the button that opened it when the overture closes.
 */
export const AetherEclipseOverture: React.FC<AetherEclipseOvertureProps> = ({
  onClose,
  onEnterImperium,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useOvertureReducedMotion();
  const [index, setIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [finished, setFinished] = useState(false);
  const fullscreen = useBrowserFullscreen();

  const totalBeats = AETHER_OVERTURE_BEATS.length;
  const beat = AETHER_OVERTURE_BEATS[index];
  const progress = beat.durationMs > 0 ? Math.min(1, elapsedMs / beat.durationMs) : 0;
  const chapterNumber = index + 1;

  // If the OS preference changes while the overture is open, stop the clock.
  // The visitor can still press Play, arrows or Next to advance deliberately.
  useEffect(() => {
    if (reducedMotion) setPaused(true);
  }, [reducedMotion]);

  // One live auto-advance timer for the active beat. Pausing, scrubbing or
  // unmounting clears it; after the fifth beat the finale waits for a click.
  useEffect(() => {
    if (paused || finished) return;
    const current = AETHER_OVERTURE_BEATS[index];
    const startedAt = performance.now() - elapsedMs;
    const tick = () => {
      const nextElapsed = performance.now() - startedAt;
      if (nextElapsed >= current.durationMs) {
        if (index >= AETHER_OVERTURE_BEATS.length - 1) {
          setElapsedMs(current.durationMs);
          setFinished(true);
          setPaused(true);
        } else {
          setIndex(index + 1);
          setElapsedMs(0);
        }
      } else {
        setElapsedMs(nextElapsed);
      }
    };
    const timer = window.setInterval(tick, 80);
    tick();
    return () => window.clearInterval(timer);
    // elapsedMs is intentionally read when a timer starts or restarts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, finished]);

  const selectBeat = useCallback((target: number) => {
    setIndex(clampAetherBeat(target));
    setElapsedMs(0);
    setFinished(false);
  }, []);

  const goNext = useCallback(() => {
    if (finished) return;
    if (index >= AETHER_OVERTURE_BEATS.length - 1) {
      setElapsedMs(AETHER_OVERTURE_BEATS[index].durationMs);
      setFinished(true);
      setPaused(true);
    } else {
      setIndex(index + 1);
      setElapsedMs(0);
    }
  }, [finished, index]);

  const goPrevious = useCallback(() => {
    if (index <= 0) return;
    setIndex(index - 1);
    setElapsedMs(0);
    setFinished(false);
  }, [index]);

  const replay = useCallback(() => {
    selectBeat(0);
    setPaused(reducedMotion);
  }, [reducedMotion, selectBeat]);

  // Late-bound callbacks keep the modal listener stable for the life of the
  // portal, while always reading the current beat / fullscreen state.
  const latestRef = useRef({ onClose, goNext, goPrevious, fullscreen });
  latestRef.current = { onClose, goNext, goPrevious, fullscreen };

  // On mount only: hidden scroll, focus the dialog heading, trap Tab, and restore
  // the invoking title control when the portal unmounts.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    headingRef.current?.focus({ preventScroll: true });

    const focusable = (): HTMLElement[] =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        latestRef.current.onClose();
        return;
      }

      if (event.key === 'Tab') {
        const controls = focusable();
        event.stopImmediatePropagation();
        if (controls.length === 0) {
          event.preventDefault();
          return;
        }
        const first = controls[0];
        const last = controls[controls.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
        return;
      }

      if (event.repeat) {
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopImmediatePropagation();
        latestRef.current.goNext();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopImmediatePropagation();
        latestRef.current.goPrevious();
        return;
      }

      if (event.key === ' ' || event.key === 'Enter') {
        const target = event.target instanceof Element ? event.target : null;
        const interactive = target?.closest(
          'button, a[href], input, select, textarea, [role="button"]',
        );
        // A focused control keeps its native activation; only App's title
        // shortcut (Enter/Space starts a campaign) is isolated.
        event.stopImmediatePropagation();
        if (interactive) return;
        event.preventDefault();
        if (event.key === ' ') {
          setPaused((currentlyPaused) => !currentlyPaused);
        } else {
          latestRef.current.goNext();
        }
        return;
      }

      if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (latestRef.current.fullscreen.supported) void latestRef.current.fullscreen.toggle();
        return;
      }

      // Modal keyboard surface: do not let the game's global M/P/et al.
      // shortcuts fire behind the overture.
      event.stopImmediatePropagation();
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
    // Mount/unmount only: changing beat state must never restore or steal focus.
  }, []);

  const fullscreenLabel = fullscreen.isFullscreen
    ? 'Exit browser full screen'
    : 'Enter browser full screen';

  const liveText = finished
    ? 'Overture complete. Choose Enter Imperium, Replay overture, or Return to title.'
    : 'Beat ' + chapterNumber + ' of ' + totalBeats + ': ' + beat.eyebrow + '. ' + beat.headline + ' ' + beat.body;

  const frame = (
    <div
      ref={dialogRef}
      className="aether-overture"
      data-testid="aether-overture"
      data-beat={index}
      data-beat-id={beat.id}
      data-paused={paused ? 'true' : 'false'}
      data-finished={finished ? 'true' : 'false'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="aether-overture-title"
      aria-describedby="aether-overture-description"
      style={{ '--aether-beat-ms': beat.durationMs + 'ms' } as OvertureStyle}
    >
      <div className="aether-overture-media">
        {beat.image === 'aquila' ? (
          <>
            <img
              key={'watcher-backdrop-' + index}
              src={aetherEclipseHero}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="aether-overture-art aether-overture-art--watcher-bg"
            />
            <div className="aether-overture-aquila-wrap" aria-hidden="false">
              <img
                key={'watcher-aquila-' + index}
                src={AETHER_OVERTURE_PLATE_URLS.aquila}
                alt={beat.imageAlt}
                draggable={false}
                className="aether-overture-aquila"
              />
            </div>
          </>
        ) : (
          <img
            key={beat.id + '-' + index}
            src={plateUrl(beat)}
            alt={beat.imageAlt}
            draggable={false}
            className="aether-overture-art"
          />
        )}
        <span className="aether-overture-scanlines" aria-hidden="true" />
        <span className="aether-overture-scrim" aria-hidden="true" />
        <span className="aether-overture-vignette" aria-hidden="true" />
      </div>

      <span className="aether-overture-motes" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
      </span>

      <header className="aether-overture-top">
        <span className="aether-overture-brand">
          <span className="aether-overture-brand-diamond" aria-hidden="true">◆</span>
          LEX ATLANTIS · IMPERIUM
        </span>
        <span className="aether-overture-edition">
          AETHER ECLIPSE <span aria-hidden="true">/</span> OVERTURE
        </span>
      </header>

      <p id="aether-overture-description" className="sr-only">
        A five-beat overture in full viewport. Arrow left and right change chapters. Space pauses
        or resumes. F toggles browser full screen. Escape closes the overture and returns to the
        title screen without starting a campaign.
      </p>
      <p id={LIVE_REGION_ID} className="sr-only" aria-live="polite" aria-atomic="true">
        {liveText}
      </p>

      <div key={beat.id + '-copy-' + index} className="aether-overture-copy">
        <p className="aether-overture-eyebrow">{beat.eyebrow}</p>
        <h2
          ref={headingRef}
          id="aether-overture-title"
          tabIndex={-1}
          className="aether-overture-headline focus:outline-none"
        >
          {beat.headline}
        </h2>
        <p className="aether-overture-body">{beat.body}</p>

        {finished && (
          <div className="aether-overture-finale" data-testid="overture-finale">
            <button
              type="button"
              data-testid="overture-enter-imperium"
              className="aether-overture-button aether-overture-button--primary"
              onClick={() => {
                if (onEnterImperium) onEnterImperium();
                else onClose();
              }}
            >
              Enter Imperium <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              data-testid="overture-replay"
              className="aether-overture-button"
              onClick={replay}
            >
              Replay overture
            </button>
            <button
              type="button"
              data-testid="overture-return"
              className="aether-overture-button aether-overture-button--quiet"
              onClick={onClose}
            >
              Return to title
            </button>
          </div>
        )}
      </div>

      <footer className="aether-overture-dock">
        <div className="aether-overture-dock-row">
          <div
            className="aether-overture-count"
            role="progressbar"
            aria-label="Overture chapter progress"
            aria-valuemin={1}
            aria-valuemax={totalBeats}
            aria-valuenow={chapterNumber}
            aria-valuetext={`${chapterNumber} of ${totalBeats} chapters`}
          >
            <span className="aether-overture-count-current">{padChapter(chapterNumber)}</span>
            <span>/ {padChapter(totalBeats)}</span>
          </div>

          <div className="aether-overture-chapters" role="group" aria-label="Overture chapters">
            {AETHER_OVERTURE_BEATS.map((chapter, chapterIndex) => {
              const fill = chapterIndex < index ? 100 : chapterIndex === index ? progress * 100 : 0;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  data-testid={'overture-step-' + chapterIndex}
                  className="aether-overture-chapter"
                  aria-label={'Chapter ' + (chapterIndex + 1) + ' of ' + totalBeats + ': ' + chapter.headline}
                  aria-current={chapterIndex === index ? 'step' : undefined}
                  onClick={() => selectBeat(chapterIndex)}
                >
                  <span className="aether-overture-chapter-track" aria-hidden="true">
                    <span
                      className="aether-overture-chapter-fill"
                      style={{ width: fill + '%' }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="aether-overture-transport" role="group" aria-label="Overture transport">
            <button
              type="button"
              data-testid="overture-prev"
              className="aether-overture-control"
              aria-label="Previous chapter"
              onClick={goPrevious}
              disabled={index === 0}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              data-testid="overture-pause-toggle"
              className="aether-overture-control aether-overture-control--play"
              aria-label={paused ? 'Resume auto-advance' : 'Pause auto-advance'}
              aria-pressed={paused}
              onClick={() => setPaused((value) => !value)}
              disabled={finished}
            >
              <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
              <span>{paused ? 'Play' : 'Pause'}</span>
            </button>
            <button
              type="button"
              data-testid="overture-next"
              className="aether-overture-control"
              aria-label="Next chapter"
              onClick={goNext}
              disabled={finished}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="aether-overture-utility">
            {fullscreen.supported && (
              <button
                type="button"
                data-testid="overture-fullscreen"
                className="aether-overture-control aether-overture-control--utility"
                aria-label={fullscreenLabel}
                aria-pressed={fullscreen.isFullscreen}
                onClick={() => void fullscreen.toggle()}
              >
                <span aria-hidden="true">⛶</span>
                <span>{fullscreen.isFullscreen ? 'Exit full screen' : 'Full screen'}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="overture-close"
              className="aether-overture-control aether-overture-control--utility"
              aria-label="Close overture and return to the title screen"
              onClick={onClose}
            >
              <span>Close</span>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>
        <p className="aether-overture-hint">
          ← → chapters <span aria-hidden="true">·</span> Space pause <span aria-hidden="true">·</span>{' '}
          F full screen <span aria-hidden="true">·</span> Esc close
        </p>
      </footer>
    </div>
  );

  return createPortal(frame, document.body);
};
