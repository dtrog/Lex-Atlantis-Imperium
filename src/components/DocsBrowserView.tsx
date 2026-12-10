import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DocMarkdown, extractDocHeadings } from './DocMarkdown';
import { ASSET_PATHS } from '../game/data';

/**
 * Tabularium Imperii — In-game Documentation Browser.
 * Reads every Markdown codex from the repo (DOCUMENTATION.md, README.md,
 * and docs/*.md) via `/api/docs`, groups them by Imperial Volume, provides
 * full-text search, an in-document outline, internal cross-doc navigation,
 * visual Mermaid schematics, and a native <dialog> artwork plate lightbox.
 */

interface DocFile {
  id: string;
  title: string;
  body: string;
}

interface VolumeGroup {
  id: string;
  roman: string;
  label: string;
  subtitle: string;
  docIds: string[];
}

const VOLUME_GROUPS: VolumeGroup[] = [
  {
    id: 'constitutio',
    roman: 'Vol. 0',
    label: 'Prolegomena & Constitutio',
    subtitle: 'Master Codex, Shadow Rule (§2.10), Doctrine & Moral Axis',
    docIds: [
      'DOCUMENTATION',
      'README',
      'lore-doctrine-and-culture',
      'feature-overview-good-and-evil',
    ],
  },
  {
    id: 'civitas',
    roman: 'Vol. I–IV',
    label: 'Civitas, Domus & Guided Ascent',
    subtitle: '5-Stage Guided Loop, 2D+3D Spouse & Heirs, Skill Tree, Tavern & Asylum',
    docIds: [
      'gameplay-complete-guide',
      'family-relationships',
    ],
  },
  {
    id: 'amphitheatrum',
    roman: 'Vol. V–VII',
    label: 'Amphitheatrum, Beasts & Servitude',
    subtitle: 'AP-Only 3D Combat, Professions of Blood, Ludi Cursus, Beasts & Slaver',
    docIds: [
      'arena-breeding-gambling',
      'pets-and-beasts',
      'servitude-and-the-slaver',
    ],
  },
  {
    id: 'imperium',
    roman: 'Vol. VIII–X',
    label: 'Fiscus, Statecraft & Shadow Ops',
    subtitle: 'Treasury (§A.5/§A.10), Energy, Missions, Tech, Zersetzung & Torture',
    docIds: [
      'finance-engine',
      'zersetzung-and-propaganda',
    ],
  },
  {
    id: 'apotheosis',
    roman: 'Vol. XI–XV',
    label: 'Eugenics & the Faith of Divus Atlantis',
    subtitle: 'Bloodlines, Gene-Vats & Divus Apotheosis Under Markus Vellus',
    docIds: ['eugenics-doctrine'],
  },
  {
    id: 'archivum',
    roman: 'Vol. XVI–XIX',
    label: 'Swarms, AI Engine & 91 Plates',
    subtitle: 'Multi-LLM, BFT Swarms, Language Forge, Music & 91-Plate Character/Diagram Canon',
    docIds: [
      'ai-architecture-multi-llm-and-testing',
      'artwork-gallery',
    ],
  },
];

const DOC_STYLE = `
.doc-markdown h1,.doc-markdown h2,.doc-markdown h3,.doc-markdown h4{font-family:inherit;color:#F5DBA0;font-weight:700;margin:1.35rem 0 .5rem;line-height:1.25;scroll-margin-top:1rem}
.doc-markdown h1{font-size:1.55rem;border-bottom:1px solid #4A3C2C;padding-bottom:.45rem;letter-spacing:.02em}
.doc-markdown h2{font-size:1.18rem;color:#E0B04E;border-bottom:1px solid #2A231E;padding-bottom:.25rem}
.doc-markdown h3{font-size:1.0rem;color:#D4A44A}
.doc-markdown h4{font-size:.92rem;color:#A39887;text-transform:uppercase;letter-spacing:.06em}
.doc-markdown p{margin:.55rem 0;line-height:1.68}
.doc-markdown strong{color:#F5DBA0}
.doc-markdown em{color:#D5C9B6}
.doc-markdown ul,.doc-markdown ol{margin:.5rem 0 .6rem 1.3rem;padding-left:.45rem}
.doc-markdown li{margin:.26rem 0;line-height:1.58}
.doc-markdown .doc-ul{list-style:disc}
.doc-markdown .doc-ol{list-style:decimal}
.doc-markdown a{color:#7CE0C9;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.doc-markdown a:hover{color:#F5DBA0}
.doc-markdown hr{border:0;border-top:1px solid #342C26;margin:1.2rem 0}
.doc-markdown blockquote{border-left:3px solid #E0B04E;margin:.85rem 0;padding:.65rem .95rem;background:linear-gradient(90deg,#1B1612 0%,#131017 100%);border-radius:0 .35rem .35rem 0;color:#DFD4C2;font-style:italic;line-height:1.6}
.doc-markdown .doc-clause{display:inline-block;padding:0 .32rem;border-radius:.22rem;background:#221B13;border:1px solid #5B472D;color:#F5DBA0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.82em;font-style:normal;white-space:nowrap}
.doc-markdown .doc-table-wrap{overflow:auto;max-block-size:min(460px,68vh);margin:.85rem 0;border:1px solid #342C26;border-radius:.4rem}
.doc-markdown .doc-table-wrap:focus-visible{outline:2px solid #E0B04E;outline-offset:2px}
.doc-markdown table{border-collapse:separate;border-spacing:0;width:100%;font-size:.79rem}
.doc-markdown thead{position:sticky;inset-block-start:0;z-index:1}
.doc-markdown th,.doc-markdown td{border-bottom:1px solid #2C2520;border-right:1px solid #2C2520;padding:.45rem .6rem;text-align:left;vertical-align:top}
.doc-markdown th:last-child,.doc-markdown td:last-child{border-right:0}
.doc-markdown th{background:#231C14;color:#F5DBA0;font-weight:700;letter-spacing:.03em}
.doc-markdown tr:nth-child(even) td{background:#141118}
.doc-markdown tr:nth-child(odd) td{background:#100D14}
.doc-markdown .doc-code{background:#0B090E;border:1px solid #2F2823;border-radius:.4rem;padding:.75rem .85rem;overflow-x:auto;font-size:.74rem;color:#8AC4B8;margin:.75rem 0;white-space:pre;line-height:1.5}
.doc-markdown .doc-inline-code{background:#0C0A0E;border:1px solid #2F2823;border-radius:.25rem;padding:.05rem .3rem;font-size:.8em;color:#7CE0C9}
.doc-markdown .doc-figure{margin:1rem 0;border:1px solid #4A3C2C;border-radius:.5rem;overflow:hidden;background:#0A080C;box-shadow:0 8px 24px rgba(0,0,0,.45)}
.doc-markdown .doc-img{width:100%;max-height:460px;object-fit:cover;display:block;cursor:zoom-in;transition:transform .35s ease}
.doc-markdown .doc-img:hover{transform:scale(1.012)}
.doc-markdown .doc-figcaption{padding:.45rem .75rem;font-size:.74rem;color:#B8AC99;font-style:italic;border-top:1px solid #2D2620;background:#131017;display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.doc-markdown .doc-figcaption::after{content:"Click plate to inspect";font-style:normal;font-family:ui-monospace,monospace;font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:#7CE0C9;opacity:.85;flex-shrink:0}
.doc-markdown .doc-diagram{margin:1rem 0;border:1px solid #3B322B;border-radius:.5rem;background:#0C0A10;overflow:hidden}
.doc-markdown .doc-diagram-header{padding:.35rem .75rem;background:#18131D;border-bottom:1px solid #2D2620;font-family:ui-monospace,monospace;font-size:.66rem;letter-spacing:.14em;color:#E0B04E;text-transform:uppercase}
.doc-markdown .doc-diagram-scroll{padding:.75rem;overflow-x:auto}
dialog.doc-lightbox{padding:0;border:1px solid #6B573C;border-radius:.6rem;background:#0B090E;color:#F5DBA0;max-width:min(92vw,1120px);width:100%;margin:auto;overflow:hidden}
dialog.doc-lightbox::backdrop{background:rgba(4,3,7,.88);backdrop-filter:blur(4px)}
`;

function countPlates(body: string): number {
  return (body.match(/!\[[^\]]*\]\([^)]+\)/g) ?? []).length;
}

function estimateReadMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

function extractPrincipium(body: string): string | null {
  const m = body.match(/Principium:\*\*?\s*\*?"?([^"\n*]+)"?\*?/i);
  return m ? m[1].trim() : null;
}

interface DocsBrowserViewProps {
  onStartDemo?: () => void;
}

export const DocsBrowserView: React.FC<DocsBrowserViewProps> = ({ onStartDemo }) => {
  const [files, setFiles] = useState<DocFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [selectedVolume, setSelectedVolume] = useState<string>('all');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/docs')
      .then((r) => r.json())
      .then((data: { files?: DocFile[]; error?: string }) => {
        if (cancelled) return;
        const list = Array.isArray(data.files) ? data.files : [];
        setFiles(list);
        setActiveId(list[0]?.id ?? null);
        setStatus(list.length > 0 ? 'ready' : 'error');
        if (list.length === 0) setError('No documentation files were returned by the server.');
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setError(String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Native <dialog closedby="any"> lightbox lifecycle + Safari backdrop fallback
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lightbox) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [lightbox]);

  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dlg = dialogRef.current;
    if (!dlg || e.target !== dlg) return;
    const rect = dlg.getBoundingClientRect();
    const inside =
      rect.top <= e.clientY &&
      e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX &&
      e.clientX <= rect.left + rect.width;
    if (!inside) {
      dlg.close();
    }
  };

  const fileMap = useMemo(() => {
    const map = new Map<string, DocFile>();
    for (const f of files) map.set(f.id, f);
    return map;
  }, [files]);

  // Build ordered grouped sections (including any ungrouped files safely)
  const groupedSections = useMemo(() => {
    const claimed = new Set<string>();
    const sections = VOLUME_GROUPS.map((g) => {
      const items = g.docIds
        .map((id) => fileMap.get(id))
        .filter((f): f is DocFile => Boolean(f));
      items.forEach((f) => claimed.add(f.id));
      return { ...g, items };
    });

    const ungrouped = files.filter((f) => !claimed.has(f.id));
    if (ungrouped.length > 0) {
      sections.push({
        id: 'miscellanea',
        roman: 'App.',
        label: 'Miscellanea Imperialis',
        subtitle: 'Additional Archival Records',
        docIds: ungrouped.map((f) => f.id),
        items: ungrouped,
      });
    }
    return sections;
  }, [files, fileMap]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    return groupedSections
      .filter((sec) => selectedVolume === 'all' || sec.id === selectedVolume)
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((f) => {
          if (!normalizedQuery) return true;
          return (
            f.title.toLowerCase().includes(normalizedQuery) ||
            f.id.toLowerCase().includes(normalizedQuery) ||
            sec.label.toLowerCase().includes(normalizedQuery) ||
            f.body.toLowerCase().includes(normalizedQuery)
          );
        }),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [groupedSections, selectedVolume, normalizedQuery]);

  const orderedVisibleDocs = useMemo(
    () => filteredSections.flatMap((s) => s.items),
    [filteredSections]
  );

  const active = useMemo(
    () => files.find((f) => f.id === activeId) ?? orderedVisibleDocs[0] ?? files[0] ?? null,
    [files, activeId, orderedVisibleDocs]
  );

  const activeVolume = useMemo(
    () => groupedSections.find((s) => s.items.some((f) => f.id === active?.id)) ?? null,
    [groupedSections, active]
  );

  const activeHeadings = useMemo(
    () => (active ? extractDocHeadings(active.body).filter((h) => h.level === 2) : []),
    [active]
  );

  const totalPlates = useMemo(
    () => files.reduce((sum, f) => sum + countPlates(f.body), 0),
    [files]
  );

  const activeIdx = active ? orderedVisibleDocs.findIndex((f) => f.id === active.id) : -1;
  const prevDoc = activeIdx > 0 ? orderedVisibleDocs[activeIdx - 1] : null;
  const nextDoc =
    activeIdx >= 0 && activeIdx < orderedVisibleDocs.length - 1
      ? orderedVisibleDocs[activeIdx + 1]
      : null;

  const selectDoc = (docId: string) => {
    if (!fileMap.has(docId)) return;
    setActiveId(docId);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToHeading = (headingId: string) => {
    const container = mainScrollRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-4">
      <style>{DOC_STYLE}</style>

      {onStartDemo && (
        <section className="rounded-lg border border-[#3EE8D2]/45 bg-[#0D1A20] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5DBA0]">Learn by playing</h3>
            <p className="text-xs text-[#B8C8D0] mt-0.5">
              Run the guided campaign to see the same mechanics described in these guides.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartDemo}
            className="px-4 py-2 rounded bg-[#3EE8D2] hover:bg-[#7CF4E3] text-[#071115] font-display font-bold text-xs uppercase tracking-wider"
          >
            Launch Guided Demo
          </button>
        </section>
      )}

      {/* Imperial Archival Banner — Chancery of Markus Vellus */}
      <header className="rounded-lg border border-[#4A3C2C] bg-gradient-to-r from-[#171210] via-[#131017] to-[#11151B] p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={ASSET_PATHS.markusPortrait}
            alt="Markus Vellus, Shadow Chancellor"
            className="w-14 h-14 rounded-md object-cover border border-[#E0B04E]/70 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#3EE8D2]">
                Tabularium Imperii · §0.0 Lex Propagationis
              </span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#241C14] border border-[#5B472D] text-[#F5DBA0]">
                {files.length} Codices · {totalPlates} Plates
              </span>
            </div>
            <h3 className="font-display text-base md:text-lg font-bold text-[#F5DBA0] tracking-wide mt-0.5">
              Canonical Archives of Lex Atlantis — Annotated by Markus Vellus
            </h3>
            <p className="text-[11px] text-[#B8AC99] italic mt-0.5">
              “Accepta una, accepta omnia. Read the statutes before you presume to move the board.”
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="w-full md:w-72 shrink-0">
          <label htmlFor="codex-doc-search" className="sr-only">
            Search Imperial Documentation
          </label>
          <div className="relative">
            <input
              id="codex-doc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search codices, §-clauses, mechanics…"
              className="w-full rounded border border-[#4A3C2C] bg-[#0B090E] px-3 py-1.5 text-xs text-[#F5DBA0] placeholder:text-[#7E7466] focus:border-[#E0B04E] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 font-mono-num text-[10px] text-[#A39887] hover:text-[#F5DBA0]"
                aria-label="Clear search"
              >
                CLEAR
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Volume Filter Pills */}
      {status === 'ready' && (
        <nav aria-label="Filter codices by Imperial Volume" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedVolume('all')}
            className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase tracking-wider border transition-colors ${
              selectedVolume === 'all'
                ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0]'
                : 'bg-[#121017] border-[#2E2A33] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
            }`}
          >
            All Volumes ({files.length})
          </button>
          {groupedSections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedVolume(sec.id)}
              className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase tracking-wider border transition-colors ${
                selectedVolume === sec.id
                  ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0]'
                  : 'bg-[#121017] border-[#2E2A33] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
              }`}
            >
              {sec.roman} · {sec.label.split('&')[0].trim()} ({sec.items.length})
            </button>
          ))}
        </nav>
      )}

      {status === 'loading' && (
        <p className="text-xs text-[#A39887] font-mono-num">Unsealing the Tabularium Imperii…</p>
      )}
      {status === 'error' && (
        <div className="rounded border border-[#8C3B3B] bg-[#1F1215] p-3 text-xs text-[#F08E8E]">
          Could not load documentation{error ? `: ${error}` : ''}. Start the game with `npm run dev` so the
          `/api/docs` endpoint is available.
        </div>
      )}

      {status === 'ready' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Grouped Volume Sidebar */}
          <aside
            aria-label="Imperial Codex Index"
            className="lg:col-span-4 xl:col-span-3 rounded-lg border border-[#342C26] bg-[#131017] p-2.5 max-h-[74vh] overflow-y-auto space-y-3"
          >
            {filteredSections.length === 0 ? (
              <div className="p-3 text-center text-xs text-[#A39887]">
                No codices match <strong className="text-[#F5DBA0]">“{query}”</strong>.
              </div>
            ) : (
              filteredSections.map((sec) => (
                <div key={sec.id} className="space-y-1">
                  <div className="px-1.5 pt-1 pb-0.5 border-b border-[#29221D] flex items-baseline justify-between gap-2">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E0B04E]">
                      {sec.roman} · {sec.label}
                    </span>
                    <span className="font-mono-num text-[9px] text-[#7E7466]">{sec.items.length}</span>
                  </div>
                  <ul className="space-y-1">
                    {sec.items.map((f) => {
                      const isActive = active?.id === f.id;
                      const plates = countPlates(f.body);
                      return (
                        <li key={f.id}>
                          <button
                            type="button"
                            onClick={() => selectDoc(f.id)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`w-full text-left px-2.5 py-1.5 rounded text-[11px] border transition-colors flex items-center justify-between gap-2 ${
                              isActive
                                ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0] font-semibold'
                                : 'bg-[#141118] border-[#26232D] text-[#B8C0D0] hover:border-[#6B573C] hover:text-[#F5DBA0]'
                            }`}
                          >
                            <span className="truncate font-display tracking-wide">{f.title}</span>
                            {plates > 0 && (
                              <span
                                className={`font-mono-num text-[9px] shrink-0 px-1 rounded ${
                                  isActive
                                    ? 'bg-[#3A2D1E] text-[#3EE8D2]'
                                    : 'bg-[#1B1822] text-[#7CE0C9]/80'
                                }`}
                                title={`${plates} illustrated plate${plates === 1 ? '' : 's'}`}
                              >
                                {plates}P
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </aside>

          {/* Main Reading Pane */}
          <main
            ref={mainScrollRef}
            className="lg:col-span-8 xl:col-span-9 rounded-lg border border-[#342C26] bg-[#0F0D12] max-h-[74vh] overflow-y-auto flex flex-col"
          >
            {active ? (
              <>
                {/* Sticky Document Metadata & Section Jump Bar */}
                <div className="sticky top-0 z-10 bg-[#131017]/95 backdrop-blur border-b border-[#342C26] px-5 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeVolume && (
                        <span className="font-mono-num text-[10px] uppercase tracking-widest px-2 py-0.5 rounded bg-[#241C14] border border-[#5B472D] text-[#E0B04E]">
                          {activeVolume.roman} · {activeVolume.label}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-[#7CE0C9]">
                        {countPlates(active.body)} plates · ~{estimateReadMinutes(active.body)} min read
                      </span>
                    </div>
                    {extractPrincipium(active.body) && (
                      <span className="text-[11px] italic text-[#C6BAA6] truncate max-w-md">
                        “{extractPrincipium(active.body)}”
                      </span>
                    )}
                  </div>

                  {activeHeadings.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#7E7466] shrink-0">
                        Sections:
                      </span>
                      {activeHeadings.slice(0, 10).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => jumpToHeading(h.id)}
                          className="shrink-0 px-2 py-0.5 rounded bg-[#1A1620] border border-[#2F2A35] text-[10px] text-[#C6BAA6] hover:border-[#E0B04E] hover:text-[#F5DBA0] transition-colors"
                        >
                          {h.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Rendered Codex Body */}
                <article className="px-5 md:px-7 py-5 flex-1">
                  <DocMarkdown
                    source={active.body}
                    onNavigateDoc={selectDoc}
                    onInspectPlate={(src, alt) => setLightbox({ src, alt })}
                  />
                </article>

                {/* Previous / Next Codex Footer */}
                <footer className="border-t border-[#2E2722] bg-[#131017] px-5 py-3 flex items-center justify-between gap-3">
                  {prevDoc ? (
                    <button
                      type="button"
                      onClick={() => selectDoc(prevDoc.id)}
                      className="text-left px-3 py-1.5 rounded border border-[#342C26] bg-[#18141D] hover:border-[#E0B04E] transition-colors max-w-[46%]"
                    >
                      <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#7E7466]">
                        ← Previous Codex
                      </div>
                      <div className="font-display text-xs text-[#F5DBA0] truncate">{prevDoc.title}</div>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextDoc ? (
                    <button
                      type="button"
                      onClick={() => selectDoc(nextDoc.id)}
                      className="text-right px-3 py-1.5 rounded border border-[#342C26] bg-[#18141D] hover:border-[#E0B04E] transition-colors max-w-[46%]"
                    >
                      <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#7E7466]">
                        Next Codex →
                      </div>
                      <div className="font-display text-xs text-[#F5DBA0] truncate">{nextDoc.title}</div>
                    </button>
                  ) : (
                    <div />
                  )}
                </footer>
              </>
            ) : (
              <p className="p-5 text-xs text-[#A39887]">Select a codex from the Tabularium.</p>
            )}
          </main>
        </div>
      )}

      {/* Accessible Native <dialog closedby="any"> Artwork Plate Lightbox */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby="codex-lightbox-title"
        onClose={() => setLightbox(null)}
        onClick={handleDialogClick}
        className="doc-lightbox"
      >
        {lightbox && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#15111A] border-b border-[#3B322B]">
              <h4 id="codex-lightbox-title" className="font-display text-sm text-[#F5DBA0] truncate">
                {lightbox.alt}
              </h4>
              <form method="dialog">
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded border border-[#5B472D] bg-[#241C14] font-mono-num text-[10px] uppercase tracking-wider text-[#F5DBA0] hover:border-[#E0B04E]"
                >
                  Close [Esc]
                </button>
              </form>
            </div>
            <div className="bg-black flex items-center justify-center p-2">
              <img
                src={lightbox.src}
                alt={lightbox.alt}
                className="max-h-[78vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
};
