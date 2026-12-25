import React from 'react';

/**
 * Dependency-free Markdown -> HTML renderer for the in-game Tabularium Imperii
 * documentation browser. Handles headings (with anchor IDs), bold/italic/inline-code,
 * §-clause highlights, fenced code blocks, visual Mermaid flowchart SVGs,
 * internal cross-doc links, framed artwork figures with lightbox hooks,
 * blockquotes, horizontal rules, ordered/unordered lists, and accessible tables.
 *
 * The source is HTML-escaped before any Markdown transformation so docs render safely.
 */

export interface DocHeading {
  level: number;
  text: string;
  id: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

function normalizeImageUrl(url: string): string {
  const cleaned = url.trim().replace(/^["']|["']$/g, '');
  if (/^https?:\/\//i.test(cleaned) || cleaned.startsWith('data:')) return cleaned;
  let p = cleaned.replace(/^(\.\.\/)+/, '');
  p = p.replace(/^\.\//, '');
  if (!p.startsWith('/')) p = `/${p}`;
  return p;
}

/** Resolve relative Markdown doc links (e.g. `doctrine/finance-engine.md`, `DOCUMENTATION.md`) to a doc ID. */
function resolveInternalDocId(url: string): string | null {
  const cleaned = url.trim().split('#')[0];
  if (!cleaned || /^https?:\/\//i.test(cleaned) || cleaned.startsWith('mailto:')) return null;
  if (!cleaned.toLowerCase().endsWith('.md')) return null;
  const base = cleaned.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  if (base === 'DOCUMENTATION.md') return 'DOCUMENTATION';
  if (base === 'README.md') return 'README';
  const match = base.match(/^(?:docs\/|doctrine\/)?([a-z0-9-]+)\.md$/i);
  return match ? match[1] : null;
}

/** Extract H2/H3 headings from raw Markdown for the in-doc Table of Contents. */
export function extractDocHeadings(src: string): DocHeading[] {
  const headings: DocHeading[] = [];
  const seen = new Map<string, number>();
  let inFence = false;
  for (const rawLine of src.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{2,3})\s+(.*)$/);
    if (!m) continue;
    const level = m[1].length;
    const cleanText = m[2]
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .trim();
    const baseId = slugify(cleanText);
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    headings.push({ level, text: cleanText, id });
  }
  return headings;
}

/**
 * Split a Mermaid node list on `&` only at bracket depth zero, so labels such
 * as `A[Petra & Judea]` are not torn apart into separate nodes.
 */
function splitMermaidNodeList(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of text) {
    if (ch === '[' || ch === '{' || ch === '(') depth += 1;
    else if (ch === ']' || ch === '}' || ch === ')') depth = Math.max(0, depth - 1);
    if (ch === '&' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map((s) => s.trim()).filter(Boolean);
}

/**
 * Lightweight Cyber-Roman SVG renderer for Mermaid flowchart/graph blocks
 * (supporting `flowchart TD/LR`, `graph TD/LR`, `[Label]`, `{Decision}`,
 * `(Round)`, `A --> B`, `A -->|Edge| B`, and `A & B --> C`).
 */
function renderMermaidSvg(escapedCode: string): string | null {
  // Unescape minimal entities we need to parse syntax, then re-escape text into SVG.
  const raw = escapedCode
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();

  const lines = raw.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('%%'));
  if (lines.length < 2) return null;
  const dirMatch = lines[0].match(/^(?:flowchart|graph)\s+(TD|TB|LR|RL)\b/i);
  if (!dirMatch) return null;
  const horizontal = dirMatch[1].toUpperCase() === 'LR' || dirMatch[1].toUpperCase() === 'RL';

  interface MNode {
    id: string;
    label: string;
    shape: 'rect' | 'diamond' | 'round';
  }
  interface MEdge {
    from: string;
    to: string;
    label?: string;
    style: 'solid' | 'dashed' | 'thick';
  }

  const nodes = new Map<string, MNode>();
  const edges: MEdge[] = [];

  const registerNode = (token: string): string => {
    const t = token.trim();
    const mDiamond = t.match(/^([A-Za-z0-9_]+)\s*\{([\s\S]+)\}$/);
    if (mDiamond) {
      const id = mDiamond[1];
      nodes.set(id, { id, label: mDiamond[2].replace(/\\n|<br\s*\/?>/gi, '\n').trim(), shape: 'diamond' });
      return id;
    }
    const mRect = t.match(/^([A-Za-z0-9_]+)\s*\[([\s\S]+)\]$/);
    if (mRect) {
      const id = mRect[1];
      nodes.set(id, { id, label: mRect[2].replace(/\\n|<br\s*\/?>/gi, '\n').trim(), shape: 'rect' });
      return id;
    }
    const mRound = t.match(/^([A-Za-z0-9_]+)\s*\(([\s\S]+)\)$/);
    if (mRound) {
      const id = mRound[1];
      nodes.set(id, { id, label: mRound[2].replace(/\\n|<br\s*\/?>/gi, '\n').trim(), shape: 'round' });
      return id;
    }
    const id = t.replace(/[^A-Za-z0-9_]/g, '') || 'N';
    if (!nodes.has(id)) nodes.set(id, { id, label: id, shape: 'rect' });
    return id;
  };

  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^(subgraph|end|classDef|class|style|linkStyle)\b/i.test(line)) continue;
    // Match `LHS -->|optLabel| RHS`, `LHS -.->|optLabel| RHS`, or `LHS ==>|optLabel| RHS`
    const arrow = line.match(/^(.+?)\s*(-->|-\.->|==>)\s*(?:\|([^|]+)\|)?\s*(.+)$/);
    if (!arrow) continue;
    const lhsParts = splitMermaidNodeList(arrow[1]);
    const arrowToken = arrow[2];
    const edgeStyle: 'solid' | 'dashed' | 'thick' =
      arrowToken === '-.->' ? 'dashed' : arrowToken === '==>' ? 'thick' : 'solid';
    const edgeLabel = arrow[3]?.trim();
    const rhsParts = splitMermaidNodeList(arrow[4]);
    const fromIds = lhsParts.map(registerNode);
    const toIds = rhsParts.map(registerNode);
    for (const f of fromIds) {
      for (const t of toIds) {
        edges.push({ from: f, to: t, label: edgeLabel, style: edgeStyle });
      }
    }
  }

  if (nodes.size === 0 || edges.length === 0) return null;

  // Assign topological layers via BFS from roots
  const inDegree = new Map<string, number>();
  const outAdj = new Map<string, string[]>();
  for (const id of nodes.keys()) {
    inDegree.set(id, 0);
    outAdj.set(id, []);
  }
  for (const e of edges) {
    outAdj.get(e.from)?.push(e.to);
    inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);
  }

  const layer = new Map<string, number>();
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) {
      layer.set(id, 0);
      queue.push(id);
    }
  }
  if (queue.length === 0) {
    const first = nodes.keys().next().value as string;
    layer.set(first, 0);
    queue.push(first);
  }

  let guard = 0;
  while (queue.length > 0 && guard < 200) {
    guard += 1;
    const cur = queue.shift()!;
    const curL = layer.get(cur) ?? 0;
    for (const nxt of outAdj.get(cur) ?? []) {
      const prev = layer.get(nxt);
      if (prev === undefined || (prev < curL + 1 && curL + 1 <= nodes.size)) {
        layer.set(nxt, curL + 1);
        queue.push(nxt);
      }
    }
  }
  for (const id of nodes.keys()) {
    if (!layer.has(id)) layer.set(id, 0);
  }

  const byLayer = new Map<number, MNode[]>();
  for (const node of nodes.values()) {
    const l = layer.get(node.id) ?? 0;
    const arr = byLayer.get(l) ?? [];
    arr.push(node);
    byLayer.set(l, arr);
  }

  const maxLayer = Math.max(...byLayer.keys());
  const maxBreadth = Math.max(...Array.from(byLayer.values()).map((a) => a.length));

  const nodeW = horizontal ? 185 : 210;
  const nodeH = 62;
  const gapX = horizontal ? 78 : 34;
  const gapY = horizontal ? 30 : 54;
  const pad = 28;

  const svgW = horizontal
    ? pad * 2 + (maxLayer + 1) * nodeW + maxLayer * gapX
    : Math.max(540, pad * 2 + maxBreadth * nodeW + Math.max(0, maxBreadth - 1) * gapX);
  const svgH = horizontal
    ? Math.max(240, pad * 2 + maxBreadth * nodeH + Math.max(0, maxBreadth - 1) * gapY)
    : pad * 2 + (maxLayer + 1) * nodeH + maxLayer * gapY;

  const pos = new Map<string, { x: number; y: number }>();
  for (let l = 0; l <= maxLayer; l += 1) {
    const row = byLayer.get(l) ?? [];
    if (horizontal) {
      const colH = row.length * nodeH + Math.max(0, row.length - 1) * gapY;
      const startY = (svgH - colH) / 2;
      const x = pad + l * (nodeW + gapX);
      row.forEach((n, idx) => {
        pos.set(n.id, { x, y: startY + idx * (nodeH + gapY) });
      });
    } else {
      const rowW = row.length * nodeW + Math.max(0, row.length - 1) * gapX;
      const startX = (svgW - rowW) / 2;
      const y = pad + l * (nodeH + gapY);
      row.forEach((n, idx) => {
        pos.set(n.id, { x: startX + idx * (nodeW + gapX), y });
      });
    }
  }

  const edgeSvg = edges
    .map((e) => {
      const a = pos.get(e.from);
      const b = pos.get(e.to);
      if (!a || !b) return '';
      const x1 = horizontal ? a.x + nodeW : a.x + nodeW / 2;
      const y1 = horizontal ? a.y + nodeH / 2 : a.y + nodeH;
      const x2 = horizontal ? b.x : b.x + nodeW / 2;
      const y2 = horizontal ? b.y + nodeH / 2 : b.y;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const d = horizontal
        ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
        : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      const labelEl = e.label
        ? `<rect x="${mx - Math.min(72, e.label.length * 3.6 + 10)}" y="${my - 10}" width="${Math.min(144, e.label.length * 7.2 + 20)}" height="18" rx="4" fill="#131017" stroke="#6B573C" stroke-width="1"/><text x="${mx}" y="${my + 3}" text-anchor="middle" fill="#F5DBA0" font-size="9.5" font-family="ui-monospace, monospace">${escapeHtml(e.label.slice(0, 26))}</text>`
        : '';
      const strokeColor = e.style === 'dashed' ? '#E0B04E' : '#3EE8D2';
      const dashAttr = e.style === 'dashed' ? ' stroke-dasharray="5 4"' : '';
      const strokeWidth = e.style === 'thick' ? '2.4' : '1.6';
      return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-opacity="${e.style === 'dashed' ? '0.82' : '0.72'}" stroke-width="${strokeWidth}"${dashAttr} marker-end="url(#atl-arrow)"/>${labelEl}`;
    })
    .join('');

  const nodeSvg = Array.from(nodes.values())
    .map((n) => {
      const p = pos.get(n.id);
      if (!p) return '';
      const rawLines = n.label.split('\n').flatMap((seg) => {
        if (seg.length <= 28) return [seg];
        const words = seg.split(/\s+/);
        const wrapped: string[] = [];
        let cur = '';
        for (const w of words) {
          if ((cur + ' ' + w).trim().length > 27 && cur) {
            wrapped.push(cur);
            cur = w;
          } else {
            cur = (cur + ' ' + w).trim();
          }
        }
        if (cur) wrapped.push(cur);
        return wrapped;
      }).slice(0, 3);

      const cx = p.x + nodeW / 2;
      const cy = p.y + nodeH / 2;
      const stroke = n.shape === 'diamond' ? '#E0B04E' : '#6B573C';
      const fill = n.shape === 'diamond' ? '#231A12' : '#16131C';
      const shapeEl =
        n.shape === 'diamond'
          ? `<polygon points="${cx},${p.y - 4} ${p.x + nodeW + 4},${cy} ${cx},${p.y + nodeH + 4} ${p.x - 4},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`
          : `<rect x="${p.x}" y="${p.y}" width="${nodeW}" height="${nodeH}" rx="${n.shape === 'round' ? 16 : 6}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;

      const startY = cy - ((rawLines.length - 1) * 13) / 2 + 4;
      const textEl = rawLines
        .map(
          (ln, idx) =>
            `<text x="${cx}" y="${startY + idx * 13}" text-anchor="middle" fill="${idx === 0 ? '#F5DBA0' : '#C6BAA6'}" font-size="${idx === 0 ? 11 : 9.5}" font-weight="${idx === 0 ? 700 : 400}" font-family="ui-sans-serif, system-ui, sans-serif">${escapeHtml(ln)}</text>`
        )
        .join('');

      return `<g>${shapeEl}${textEl}</g>`;
    })
    .join('');

  return `<figure class="doc-diagram" role="img" aria-label="Imperial Architectural Schematic">
    <div class="doc-diagram-header">IMP · ARCHITECTURAL SCHEMATIC</div>
    <div class="doc-diagram-scroll">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" style="max-width:${svgW}px;height:auto;display:block;margin:0 auto;">
        <defs>
          <marker id="atl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#3EE8D2" />
          </marker>
        </defs>
        ${edgeSvg}
        ${nodeSvg}
      </svg>
    </div>
  </figure>`;
}

function inline(s: string): string {
  const tokens: string[] = [];
  const hold = (html: string): string => {
    tokens.push(html);
    return `@@DOC_TAG_${tokens.length - 1}@@`;
  };

  // 1. Replace images first and hold <img ... /> so alt/src/data-lightbox-* attributes are never mutated.
  let out = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, url: string) => {
    const src = normalizeImageUrl(url);
    const imgTag = hold(
      `<img alt="${alt}" src="${src}" loading="lazy" class="doc-img" data-lightbox-src="${src}" data-lightbox-alt="${alt}" />`
    );
    return `${hold('<figure class="doc-figure">')}${imgTag}${
      alt ? `${hold('<figcaption class="doc-figcaption">')}${alt}${hold('</figcaption>')}` : ''
    }${hold('</figure>')}`;
  });

  // 2. Replace links and hold <a> / </a> tags so href/data-doc-link attributes are never mutated.
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text: string, url: string) => {
    const docId = resolveInternalDocId(url);
    const openTag = docId
      ? `<a href="#doc:${docId}" data-doc-link="${docId}" class="doc-link doc-internal-link">`
      : `<a href="${url}" target="_blank" rel="noopener noreferrer" class="doc-link">`;
    return `${hold(openTag)}${text}${hold('</a>')}`;
  });

  // 3. Protect inline code spans before bold/italic/§-clause transforms.
  out = out.replace(/`([^`]+)`/g, (_m, code: string) =>
    hold(`<code class="doc-inline-code">${code}</code>`)
  );

  // 4. Apply bold, italic, and §-clause badge formatting only to unprotected text segments.
  //    Bold may contain single-asterisk italics (e.g. "**§1.8 (*Disciplina*)**"),
  //    so the bold span allows inner single stars that are not part of "**".
  //    Triple-asterisk forms are resolved first: a shared closing run otherwise
  //    leaves a stray delimiter that the italic pass matches across emitted tags.
  out = out
    .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*]+)\*([^*]+)\*\*\*/g, '<strong>$1<em>$2</em></strong>')
    .replace(/\*\*((?:[^*]|\*(?!\*))+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(
      /(§§?(?:[0-9]+(?:\.[0-9]+)*|[AMU]\.[0-9]+)(?:\s*[–-]\s*§?[0-9A-Z.]+)?)/g,
      '<span class="doc-clause">$1</span>'
    );

  return out.replace(/@@DOC_TAG_(\d+)@@/g, (_m, idx) => tokens[Number(idx)] ?? '');
}

export function renderMarkdownToHtml(src: string): string {
  const codeBlocks: string[] = [];
  let text = escapeHtml(src).replace(/\r\n/g, '\n');

  // Extract fenced code blocks first so their contents are not parsed.
  text = text.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_m, lang: string, code: string) => {
    const trimmed = code.replace(/^\n+|\n+$/g, '');
    if (lang.toLowerCase() === 'mermaid') {
      const diagram = renderMermaidSvg(trimmed);
      if (diagram) {
        codeBlocks.push(diagram);
        return `\n@@CODEBLOCK_${codeBlocks.length - 1}@@\n`;
      }
    }
    codeBlocks.push(`<pre class="doc-code"><code>${trimmed}</code></pre>`);
    return `\n@@CODEBLOCK_${codeBlocks.length - 1}@@\n`;
  });

  const lines = text.split('\n');
  const out: string[] = [];
  const seenHeadingIds = new Map<string, number>();
  let i = 0;

  const tableSep = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trimEnd();

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const cb = line.trim().match(/^@@CODEBLOCK_(\d+)@@$/);
    if (cb) {
      out.push(codeBlocks[Number(cb[1])] ?? '');
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
      out.push('<hr class="doc-hr" />');
      i += 1;
      continue;
    }

    // Heading
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const headingRaw = heading[2].trim();
      const plain = headingRaw
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      const baseId = slugify(plain);
      const count = seenHeadingIds.get(baseId) ?? 0;
      seenHeadingIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      const size = ['text-2xl', 'text-xl', 'text-lg', 'text-base', 'text-sm', 'text-xs'][level - 1];
      out.push(`<h${level} id="${id}" class="doc-h${level} ${size}">${inline(headingRaw)}</h${level}>`);
      i += 1;
      continue;
    }

    // Table
    if (line.trim().startsWith('|') && i + 1 < lines.length && tableSep.test(lines[i + 1])) {
      const parseRow = (r: string) =>
        r.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
      const header = parseRow(line);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      const head = header.map((h) => `<th scope="col">${inline(h)}</th>`).join('');
      const body = bodyRows
        .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
        .join('');
      out.push(
        `<div class="doc-table-wrap" tabindex="0" role="region" aria-label="Codex Reference Table"><table class="doc-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
      );
      continue;
    }

    // Blockquote (preserve line breaks inside multi-line epigraphs / registry boxes)
    if (/^\s*&gt;\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*&gt;\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*&gt;\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="doc-quote">${quote.map((q) => inline(q)).join('<br />')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul class="doc-ul">${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol class="doc-ol">${items.join('')}</ol>`);
      continue;
    }

    // Standalone image line (avoid wrapping <figure> inside <p>)
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(line.trim())) {
      out.push(inline(line.trim()));
      i += 1;
      continue;
    }

    // Paragraph (consume until blank line or a block starter)
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|&gt;\s?|\s*[-*+]\s+|\s*\d+\.\s+|---+|\||!\[[^\]]*\]\([^)]+\)$)/.test(lines[i].trim()) &&
      !/^@@CODEBLOCK_\d+@@$/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    if (para.length) out.push(`<p class="doc-p">${inline(para.join(' '))}</p>`);
    else i += 1;
  }

  return out.join('\n');
}

export interface DocMarkdownProps {
  source: string;
  onNavigateDoc?: (docId: string) => void;
  onInspectPlate?: (src: string, alt: string) => void;
}

export const DocMarkdown: React.FC<DocMarkdownProps> = ({ source, onNavigateDoc, onInspectPlate }) => {
  const html = React.useMemo(() => renderMarkdownToHtml(source), [source]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const img = target.closest<HTMLImageElement>('img[data-lightbox-src]');
    if (img && onInspectPlate) {
      const src = img.getAttribute('data-lightbox-src') ?? img.src;
      const alt = img.getAttribute('data-lightbox-alt') ?? img.alt ?? 'Imperial Plate';
      onInspectPlate(src, alt);
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[data-doc-link]');
    if (link && onNavigateDoc) {
      e.preventDefault();
      const docId = link.getAttribute('data-doc-link');
      if (docId) onNavigateDoc(docId);
    }
  };

  return (
    <div
      onClick={handleClick}
      className="doc-markdown text-[#C6BAA6] text-sm leading-relaxed space-y-1"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
