import React, { useEffect, useMemo, useState } from 'react';
import { DocMarkdown } from './DocMarkdown';

/**
 * In-game Documentation Browser — reads every Markdown document from the repo
 * (DOCUMENTATION.md, README.md, and all docs/*.md) through the server endpoint
 * `/api/docs` and renders it readably inside the game.
 */

interface DocFile {
  id: string;
  title: string;
  body: string;
}

const DOC_STYLE = `
.doc-markdown h1,.doc-markdown h2,.doc-markdown h3,.doc-markdown h4{font-family:inherit;color:#F5DBA0;font-weight:700;margin:1rem 0 .4rem;line-height:1.25}
.doc-markdown h1{font-size:1.5rem;border-bottom:1px solid #3B322B;padding-bottom:.3rem}
.doc-markdown h2{font-size:1.2rem;color:#E0B04E}
.doc-markdown h3{font-size:1.02rem;color:#C89B54}
.doc-markdown h4{font-size:.95rem;color:#A39887}
.doc-markdown p{margin:.45rem 0}
.doc-markdown strong{color:#F5DBA0}
.doc-markdown em{color:#C6BAA6}
.doc-markdown ul,.doc-markdown ol{margin:.4rem 0 .4rem 1.25rem;padding-left:.4rem}
.doc-markdown li{margin:.18rem 0}
.doc-markdown .doc-ul{list-style:disc}
.doc-markdown .doc-ol{list-style:decimal}
.doc-markdown a{color:#7CE0C9;text-decoration:underline}
.doc-markdown hr{border:0;border-top:1px solid #3B322B;margin:.9rem 0}
.doc-markdown blockquote{border-left:3px solid #6B573C;margin:.6rem 0;padding:.3rem .8rem;background:#151219;color:#CFC4B2;font-style:italic}
.doc-markdown .doc-table-wrap{overflow-x:auto;margin:.7rem 0}
.doc-markdown table{border-collapse:collapse;width:100%;font-size:.78rem}
.doc-markdown th,.doc-markdown td{border:1px solid #3B322B;padding:.35rem .5rem;text-align:left;vertical-align:top}
.doc-markdown th{background:#241E16;color:#F5DBA0;font-weight:700}
.doc-markdown tr:nth-child(even) td{background:#141118}
.doc-markdown .doc-code{background:#0C0A0E;border:1px solid #2F2823;border-radius:.35rem;padding:.6rem .7rem;overflow-x:auto;font-size:.72rem;color:#8AC4B8;margin:.6rem 0;white-space:pre}
.doc-markdown .doc-inline-code{background:#0C0A0E;border:1px solid #2F2823;border-radius:.25rem;padding:0 .28rem;font-size:.78em;color:#7CE0C9}
.doc-markdown .doc-img{max-width:100%;border-radius:.4rem;border:1px solid #3B322B;margin:.5rem 0;display:block}
`;

export const DocsBrowserView: React.FC = () => {
  const [files, setFiles] = useState<DocFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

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

  const active = useMemo(() => files.find((f) => f.id === activeId) ?? files[0] ?? null, [files, activeId]);

  return (
    <div className="space-y-3">
      <style>{DOC_STYLE}</style>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
          Master Documentation ({files.length} document{files.length === 1 ? '' : 's'})
        </h3>
        <span className="font-mono-num text-[10px] text-[#A39887]">
          Every guide, in-game. Rendered from DOCUMENTATION.md, README.md and docs/*.md.
        </span>
      </div>

      {status === 'loading' && <p className="text-xs text-[#A39887]">Loading documentation…</p>}
      {status === 'error' && (
        <div className="rounded border border-[#8C3B3B] bg-[#1F1215] p-3 text-xs text-[#F08E8E]">
          Could not load documentation{error ? `: ${error}` : ''}. Start the game with `npm run dev` so the
          `/api/docs` endpoint is available.
        </div>
      )}

      {status === 'ready' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <aside className="lg:col-span-4 xl:col-span-3 rounded border border-[#342C26] bg-[#131017] p-2 max-h-[70vh] overflow-y-auto">
            <ul className="space-y-1">
              {files.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(f.id)}
                    className={`w-full text-left px-2 py-1.5 rounded text-[11px] font-display uppercase tracking-wide border transition-colors ${
                      active?.id === f.id
                        ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0]'
                        : 'bg-[#141118] border-[#303447] text-[#A2ACC0] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                    }`}
                  >
                    {f.title}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <main className="lg:col-span-8 xl:col-span-9 rounded border border-[#342C26] bg-[#0F0D12] p-4 max-h-[70vh] overflow-y-auto">
            {active ? <DocMarkdown source={active.body} /> : <p className="text-xs text-[#A39887]">Select a document.</p>}
          </main>
        </div>
      )}
    </div>
  );
};
