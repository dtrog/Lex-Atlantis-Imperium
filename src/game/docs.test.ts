// ============================================================================
// FORBIDDEN TO EVER ATTEMPT AGAIN
// ----------------------------------------------------------------------------
// Doc-parity test suites (docParity*, arenaDocParity*, docParityRegistry.ts,
// scripts/test-parity*) and prose/DA/formula/palette assertions against
// doctrine/*.md are PERMANENTLY FORBIDDEN.
// doctrine/*.md is authoritative conceptual in-world lore — never dev docs.
// ============================================================================
// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { renderMarkdownToHtml } from '../components/DocMarkdown';

function getAllDocPaths(root: string): string[] {
  const docsDir = join(root, 'doctrine');
  const guideFiles = readdirSync(docsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => join(docsDir, f));
  return [join(root, 'DOCUMENTATION.md'), join(root, 'README.md'), ...guideFiles];
}

/** Every docs/*.md file must appear in the master directory. */
const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['FORBIDDEN TO EVER ATTEMPT AGAIN — no doc-parity tests, parity manifests, or dev bloat in doctrine/*.md', () => {
  const root = process.cwd();
  const forbiddenFiles = [
    'src/game/arenaDocParity.test.ts',
    'src/game/docParityArena.test.ts',
    'src/game/docParityCivic.test.ts',
    'src/game/docParityWorld.test.ts',
    'src/game/docParityRegistry.ts',
    'scripts/test-parity.mjs',
    'scripts/test-parity-manifest.json',
    'scripts/test-parity-selftest.mjs',
  ];
  for (const rel of forbiddenFiles) {
    assert.ok(!existsSync(join(root, rel)), `FORBIDDEN TO EVER ATTEMPT AGAIN: ${rel} must not exist`);
  }
  const doctrineDir = join(root, 'doctrine');
  for (const file of readdirSync(doctrineDir).filter((f) => f.endsWith('.md'))) {
    const body = readFileSync(join(doctrineDir, file), 'utf8');
    assert.ok(!/#[0-9A-Fa-f]{6}\b/.test(body), `FORBIDDEN TO EVER ATTEMPT AGAIN: hex color code found in doctrine/${file}`);
    assert.ok(!/Palette gates/i.test(body), `FORBIDDEN TO EVER ATTEMPT AGAIN: palette gates found in doctrine/${file}`);
    assert.ok(!/data-testid/.test(body), `FORBIDDEN TO EVER ATTEMPT AGAIN: data-testid found in doctrine/${file}`);
  }
}],
  ['DOCUMENTATION.md directory lists every guide in docs/', () => {
  const root = process.cwd();
  const docsDir = join(root, 'docs');
  const masterPath = join(root, 'DOCUMENTATION.md');
  assert.ok(existsSync(docsDir) && existsSync(masterPath), 'run from the repo root');

  const master = readFileSync(masterPath, 'utf8');
  const guideFiles = readdirSync(docsDir).filter((f) => f.endsWith('.md'));

  for (const file of guideFiles) {
    const ref = `doctrine/${file}`;
    assert.ok(
      master.includes(ref),
      `${ref} is missing from DOCUMENTATION.md's guide directory`
    );
  }
}],
  ['DOCUMENTATION.md references only existing guide files', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  const refs = master.match(/doctrine\/[a-z0-9-]+\.md/g) ?? [];
  for (const ref of refs) {
    assert.ok(existsSync(join(root, ref)), `${ref} is referenced but does not exist`);
  }
}],
  ['all exposed documentation has one H1 and valid internal guide links', () => {
  const root = process.cwd();
  const docPaths = getAllDocPaths(root);
  assert.ok(docPaths.length > 0, 'expected exposed documentation');

  for (const fullPath of docPaths) {
    const body = readFileSync(fullPath, 'utf8');
    const rel = fullPath.slice(root.length + 1);
    const withoutCodeFences = body.replace(/```[\s\S]*?```/g, '');
    const h1Count = (withoutCodeFences.match(/^#\s+/gm) ?? []).length;
    assert.equal(h1Count, 1, `${rel} must have exactly one H1 title`);

    const docRefs = body.match(/doctrine\/[a-z0-9-]+\.md/g) ?? [];
    for (const ref of docRefs) {
      assert.ok(existsSync(join(root, ref)), `${rel} links to missing doc "${ref}"`);
    }
  }
}],
  ['documentation artwork links are valid and unique within each document', () => {
  const root = process.cwd();
  const docPaths = getAllDocPaths(root);
  const imgRegex = /!\[[^\]]*\]\(([^)]+)\)/g;

  for (const fullPath of docPaths) {
    const body = readFileSync(fullPath, 'utf8');
    const rel = fullPath.slice(root.length + 1);
    const matches = Array.from(body.matchAll(imgRegex));
    const seenInDoc = new Set<string>();
    for (const m of matches) {
      const rawUrl = m[1].trim();
      if (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('data:')) continue;
      const resolved = resolve(dirname(fullPath), rawUrl);
      assert.ok(
        existsSync(resolved),
        `${rel} references missing image "${rawUrl}" (resolved: ${resolved})`
      );
      assert.ok(
        !seenInDoc.has(resolved),
        `${rel} embeds duplicate artwork plate "${rawUrl}"`
      );
      seenInDoc.add(resolved);
    }
  }
}],
  ['every artwork asset in src/assets/images/ is non-empty and embedded in docs/dev/artwork-gallery.md', () => {
  const root = process.cwd();
  const imgDir = join(root, 'src/assets/images');
  const gallery = readFileSync(join(root, 'docs/dev/artwork-gallery.md'), 'utf8');
  const assets = readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  assert.ok(assets.length > 0, 'expected image assets in src/assets/images/');

  for (const file of assets) {
    const fullPath = join(imgDir, file);
    assert.ok(statSync(fullPath).size > 0, `artwork file ${file} is empty`);
    assert.ok(
      gallery.includes(`src/assets/images/${file}`),
      `artwork asset src/assets/images/${file} is missing from docs/dev/artwork-gallery.md`
    );
  }
}],
  ['docs/ files stay in Markus Vellus voice with zero repeated disclaimers or self-links', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  assert.ok(
    /satire/i.test(master) && /human and ai/i.test(master),
    'DOCUMENTATION.md must state the upfront satire & human/AI collaboration premise once'
  );

  const forbiddenBoilerplate = [
    'In-game imperial doctrine.',
    'Content warning.',
    'OFFICIAL PROPAGANDA DESIGNATION (SATIRICAL',
    'fictional regime satire',
    'Fictional totalitarian satire',
    'Fictional satirical regime doctrine',
  ];

  const guideFiles = readdirSync(join(root, 'doctrine')).filter((f) => f.endsWith('.md'));
  for (const file of guideFiles) {
    const body = readFileSync(join(root, 'doctrine', file), 'utf8');
    for (const phrase of forbiddenBoilerplate) {
      assert.ok(!body.includes(phrase), `docs/${file} still contains repeated disclaimer "${phrase}"`);
    }
    const seeAlsoLines = body.split('\n').filter((l) => /^-\s*See also:|^\s*See also:/i.test(l));
    for (const line of seeAlsoLines) {
      assert.ok(!line.includes(file), `docs/${file} has a self-link in See also: ${line}`);
    }
  }
}],
  ['exposed docs contain zero retired non-AP combat modes or Markus subordination heresy', () => {
  const root = process.cwd();
  const docPaths = getAllDocPaths(root);
  const forbiddenLegacyRefs = [
    'TacticalCombatView',
    'ArenaTournament3D',
    'BeastArenaBout3D',
    'arenaTournamentEngine',
    'enterArenaCompetition',
    'runBeastBout',
    'sendToFight',
    'Tournament Circuit',
    'sentient arena bouts',
    'closes the ledger and bows',
  ];

  for (const fullPath of docPaths) {
    const body = readFileSync(fullPath, 'utf8');
    const rel = fullPath.slice(root.length + 1);
    for (const phrase of forbiddenLegacyRefs) {
      assert.ok(
        !body.includes(phrase),
        `${rel} still contains retired/heretical reference "${phrase}"`
      );
    }

    const mermaidBlocks = body.match(/```mermaid[\s\S]*?```/g) ?? [];
    for (const block of mermaidBlocks) {
      assert.ok(
        /\b(?:flowchart|graph)\s+(?:TD|TB|LR|RL)\b/.test(block),
        `${rel} has a Mermaid block missing flowchart TD/LR header`
      );
      assert.ok(
        !/^\s*subgraph\b/m.test(block),
        `${rel} has a Mermaid block using unsupported "subgraph" syntax`
      );
    }
  }
}],
  ['DocMarkdown keeps `&` inside Mermaid node labels intact', () => {
  const html = renderMarkdownToHtml(
    ['```mermaid', 'flowchart LR', 'A[Petra & Judea] --> B[Nova Roma]', '```'].join('\n')
  );
  assert.match(html, /Petra &amp; Judea/, 'labelled node should survive as one node');
  assert.match(html, /Nova Roma/);
  // The old behavior split on `&`, leaving a stray `Judea` node with no label.
  assert.doesNotMatch(html, />Judea</);
}],
  ['server.ts keeps the documented ten-theater, Luck-band and structured-refusal contracts', () => {
  const serverSrc = readFileSync(join(process.cwd(), 'server.ts'), 'utf8');
  // All ten theaters come from the campaign's initial world, not a hardcoded six.
  assert.match(serverSrc, /const VALID_NATION_IDS = INITIAL_NATIONS\.map\(\(nation\) => nation\.id\)/);
  assert.doesNotMatch(serverSrc, /validNationIds = \['europa'/);
  // Vetting prompt + deterministic fallback roll Luck in the documented 3-9 band,
  // and the sanitizer falls back to the neutral 6 rather than clamping a blank.
  assert.match(serverSrc, /luck \(3-9\)/);
  assert.match(serverSrc, /luck: 3 \+ Math\.floor\(r\(\) \* 7\)/);
  assert.match(serverSrc, /Number\.isFinite\(n\) \? Math\.max\(3, Math\.min\(9, Math\.round\(n\)\)\) : 6/);
  // Swarm orchestration accepts the wire-table `directive` alias and serves all five members.
  assert.match(serverSrc, /agenda: agendaRaw = '',\n\s+directive = '',/);
  assert.match(serverSrc, /const agenda =\n\s+\(typeof agendaRaw === 'string' && agendaRaw\.trim\(\)\) \|\|/);
  assert.match(serverSrc, /safeAgents[\s\S]{0,400}\.slice\(0, 5\)/);
  // Structured refusals apply only to non-JSON prose; §4.4 votes keep EQUIVOCATE.
  assert.match(serverSrc, /detectStructuredRefusal\(rawText\)/);
  assert.match(serverSrc, /SWARM_VOTES = new Set<string>\(\['APPROVE', 'VETO', 'EQUIVOCATE'\]\)/);
  // JSON-requesting turns (family chat) use the structured refusal gate.
  assert.match(serverSrc, /const isRefusal = params\.refusalPredicate \?\? detectRefusal/);
  assert.match(serverSrc, /refusalPredicate: detectStructuredRefusal/);
}],
  ['DocMarkdown renders images with §-clauses in alt cleanly without corrupting HTML attributes', () => {
  const html = renderMarkdownToHtml(
    '![Examinator (§9999.9999)](../src/assets/images/portrait_examinator.jpg)'
  );
  assert.match(
    html,
    /<img\b[^>]*\bsrc="\/src\/assets\/images\/portrait_examinator\.jpg"[^>]*>/
  );
  assert.match(
    html,
    /<img\b[^>]*\balt="Examinator \(§9999\.9999\)"[^>]*\bdata-lightbox-alt="Examinator \(§9999\.9999\)"[^>]*>/
  );
  const imgMatch = html.match(/<img\b[^>]*>/);
  assert.ok(imgMatch, 'expected rendered <img> tag');
  assert.ok(!imgMatch![0].includes('<span'), '<img> tag must not contain <span inside attributes');
  assert.match(
    html,
    /<figcaption class="doc-figcaption">Examinator \(<span class="doc-clause">§9999\.9999<\/span>\)<\/figcaption>/
  );
}],
  ['DocMarkdown nests triple-asterisk emphasis without leaking delimiters', () => {
  const triple = renderMarkdownToHtml('***Scholium Culturae Atlantidis***');
  assert.ok(
    triple.includes('<strong><em>Scholium Culturae Atlantidis</em></strong>'),
    'symmetric triple emphasis must nest cleanly'
  );
  assert.ok(!triple.includes('</strong></em>'), 'closing tags must not interleave');

  const shared = renderMarkdownToHtml('**§10 *Lex Ultima***');
  assert.ok(shared.includes('<em>Lex Ultima</em>'), 'inner italics must render');
  assert.ok(shared.includes('<strong>') && shared.includes('</strong>'), 'bold span must render');
  assert.ok(!shared.includes('</strong></em>'), 'shared-close emphasis must not interleave');
}],
  
];

/** No docs/*.md reference in DOCUMENTATION.md may point at a file that doesn't exist. */

/** Every exposed document has one clear title and valid guide links. */

/** Local artwork is optional, but every embedded path must exist and be unique. */

/** Every image asset in src/assets/images/ is non-empty and catalogued in docs/dev/artwork-gallery.md. */

/** Single upfront satire framing in DOCUMENTATION.md; zero repeated disclaimers or self-links inside docs/. */

/** Zero retired non-AP combat components/dispatches or §2.10 doctrine heresy in exposed docs. */

/** Ampersands inside Mermaid node labels must not split a node into two. */

/** Documented server AI plumbing must stay wired (ten theaters, Luck band, canonical votes, refusal gate). */

/** DocMarkdown must never inject <span class="doc-clause"> or formatting tags inside <img> attributes. */

/** Numeric parity for duplicated canonical constants (single-owner contract, §IV):
 *  a rebalance that updates only the owner doc must fail here, not ship stale copies. */

/** Round-2 additions: guard the aether-decay attribution and beast origin/pricing parity. */

/** Round-3 additions: renderer contracts and the audit-path parity tuples. */

/** Triple-asterisk emphasis must not interleave its closing tags across passes. */


/**
 * Iteration 4 (Wave 87): the master index must carry the arena/save fixes as
 * one bullet directly above the peer stream's Wave 86, and that bullet must
 * point at the canonical guide and the mechanics it documents. (The peer's
 * Wave 86 already held that number when Iteration 4 landed, so Wave 87 is the
 * agreed numbering; see docs/reviews/improvement-sprint-4/impl-docs.md.)
 */

test('docs.test.ts — 16 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'docs.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
