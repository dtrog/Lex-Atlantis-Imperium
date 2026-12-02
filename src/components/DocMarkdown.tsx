import React from 'react';

/**
 * A compact, dependency-free Markdown → HTML renderer for the in-game
 * documentation browser. It handles the subset used by the repo's docs:
 * headings, bold/italic/inline-code, fenced code blocks, links, images,
 * blockquotes, horizontal rules, ordered/unordered lists, and simple tables.
 *
 * The source is HTML-escaped before any Markdown transformation, so the docs
 * are rendered safely. Image paths are normalised so `src/assets/...` and
 * `../src/assets/...` both resolve against the app root.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeImageUrl(url: string): string {
  const cleaned = url.trim().replace(/^["']|["']$/g, '');
  if (/^https?:\/\//i.test(cleaned) || cleaned.startsWith('data:')) return cleaned;
  let p = cleaned.replace(/^(\.\.\/)+/, '');
  p = p.replace(/^\.\//, '');
  if (!p.startsWith('/')) p = `/${p}`;
  return p;
}

function inline(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, url) => {
      return `<img alt="${alt}" src="${normalizeImageUrl(url)}" class="doc-img" />`;
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text, url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="doc-link">${text}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code class="doc-inline-code">$1</code>');
}

export function renderMarkdownToHtml(src: string): string {
  const codeBlocks: string[] = [];
  let text = escapeHtml(src).replace(/\r\n/g, '\n');

  // Extract fenced code blocks first so their contents are not parsed.
  text = text.replace(/```([\s\S]*?)```/g, (_m, code: string) => {
    codeBlocks.push(`<pre class="doc-code"><code>${code.replace(/^\n+|\n+$/g, '')}</code></pre>`);
    return `\n@@CODEBLOCK_${codeBlocks.length - 1}@@\n`;
  });

  const lines = text.split('\n');
  const out: string[] = [];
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
      const size = ['text-2xl', 'text-xl', 'text-lg', 'text-base', 'text-sm', 'text-xs'][level - 1];
      out.push(`<h${level} class="doc-h${level} ${size}">${inline(heading[2].trim())}</h${level}>`);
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
      const head = header.map((h) => `<th>${inline(h)}</th>`).join('');
      const body = bodyRows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="doc-table-wrap"><table class="doc-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="doc-quote">${inline(quote.join(' '))}</blockquote>`);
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

    // Paragraph (consume until blank line or a block starter)
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|>\s?|\s*[-*+]\s+|\s*\d+\.\s+|---+|\|)/.test(lines[i].trim()) &&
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

export const DocMarkdown: React.FC<{ source: string }> = ({ source }) => {
  const html = React.useMemo(() => renderMarkdownToHtml(source), [source]);
  return (
    <div
      className="doc-markdown text-[#C6BAA6] text-sm leading-relaxed space-y-1"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
