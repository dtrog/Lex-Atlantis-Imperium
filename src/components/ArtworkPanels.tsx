import React from 'react';
import {
  ARTWORK_BY_KEY,
  ARTWORK_CATEGORIES,
  type ArtworkPlate,
} from '../game/artworkCatalog';

export type ArtworkRef = ArtworkPlate | string;

function resolvePlate(plate: ArtworkRef): ArtworkPlate {
  if (typeof plate !== 'string') return plate;
  const found = ARTWORK_BY_KEY[plate];
  if (!found) throw new Error(`Unknown artwork plate: ${plate}`);
  return found;
}

function categoryLabel(plate: ArtworkPlate): string {
  return ARTWORK_CATEGORIES.find((category) => category.id === plate.category)?.label ?? 'Imperial Plate';
}

export interface ArtworkBannerProps {
  /** Catalog plate key (e.g. `loreSkillTreeSchola`) or a resolved plate. */
  plate: ArtworkRef;
  /** Small uppercase line above the title; defaults to the archival plate stamp. */
  eyebrow?: string;
  /** Headline; defaults to the plate title. */
  title?: string;
  /** Supporting line; defaults to the plate caption. */
  subtitle?: string;
  heightClass?: string;
  className?: string;
}

/**
 * Full-width illustrative banner for a screen or panel header. Keeps every
 * theater visually anchored in the same Imperial Plate Archive the Codex cites.
 */
export const ArtworkBanner: React.FC<ArtworkBannerProps> = ({
  plate,
  eyebrow,
  title,
  subtitle,
  heightClass = 'h-40 md:h-48',
  className = '',
}) => {
  const art = resolvePlate(plate);
  return (
    <section
      data-testid={`artwork-banner-${art.id}`}
      className={`relative rounded-lg overflow-hidden border border-[#3B322B] bg-[#0B0A0E] ${className}`}
    >
      <img
        src={art.image}
        alt={title ?? art.title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`w-full ${heightClass} object-cover object-center opacity-90`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#08070B]/96 via-[#0B0A0E]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#E0B04E]/70 via-[#3EE8D2]/50 to-transparent"
      />
      <div className="absolute bottom-0 inset-x-0 p-4 md:p-5">
        <p className="text-[10px] font-mono-num uppercase tracking-[0.18em] text-[#3EE8D2]">
          {eyebrow ?? `Plate ${art.plate} · ${categoryLabel(art)}`}
        </p>
        <h2 className="font-display text-lg md:text-xl font-bold text-[#F5DBA0] mt-0.5">
          {title ?? art.title}
        </h2>
        <p className="text-xs text-[#C6BAA6] mt-1 max-w-2xl leading-relaxed">
          {subtitle ?? art.caption}
        </p>
      </div>
    </section>
  );
};

export interface ArtPlateStripProps {
  /** Catalog plate keys to display. */
  plates: ArtworkRef[];
  /** Optional heading shown above the strip. */
  label?: string;
  columns?: 2 | 3 | 4;
  className?: string;
}

/**
 * Compact strip of archival plates for tab content (menagerie, eugenics lab,
 * courtship, culture halls...). Images are lazy so long screens stay light.
 */
export const ArtPlateStrip: React.FC<ArtPlateStripProps> = ({
  plates,
  label,
  columns = 3,
  className = '',
}) => {
  if (plates.length === 0) return null;
  const cols = columns === 2 ? 'sm:grid-cols-2' : columns === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3';
  return (
    <div data-testid="art-plate-strip" className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="text-[10px] font-mono-num uppercase tracking-[0.16em] text-[#C89B54]">
          {label}
        </div>
      )}
      <div className={`grid grid-cols-1 ${cols} gap-2`}>
        {plates.map((ref) => {
          const art = resolvePlate(ref);
          return (
            <figure
              key={art.id}
              className="rounded overflow-hidden border border-[#3B322B] bg-[#0F0D11]"
            >
              <div className="relative h-20 overflow-hidden">
                <img
                  src={art.thumb}
                  alt={art.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-[#0D0B10]/85 border border-[#6B573C]/70 text-[8px] font-mono-num text-[#C6BAA6]">
                  Plate {art.plate}
                </span>
              </div>
              <figcaption className="px-2 py-1.5">
                <div className="text-[10px] font-display font-bold text-[#F5DBA0] truncate">
                  {art.title}
                </div>
                <div className="text-[9px] text-[#A39887] truncate">{art.caption}</div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
};
