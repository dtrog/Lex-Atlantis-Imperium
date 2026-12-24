// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { renderMarkdownToHtml } from '../components/DocMarkdown';

function getAllDocPaths(root: string): string[] {
  const docsDir = join(root, 'docs');
  const guideFiles = readdirSync(docsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => join(docsDir, f));
  return [join(root, 'DOCUMENTATION.md'), join(root, 'README.md'), ...guideFiles];
}

/** Every docs/*.md file must appear in the master directory. */
const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['DOCUMENTATION.md directory lists every guide in docs/', () => {
  const root = process.cwd();
  const docsDir = join(root, 'docs');
  const masterPath = join(root, 'DOCUMENTATION.md');
  assert.ok(existsSync(docsDir) && existsSync(masterPath), 'run from the repo root');

  const master = readFileSync(masterPath, 'utf8');
  const guideFiles = readdirSync(docsDir).filter((f) => f.endsWith('.md'));

  for (const file of guideFiles) {
    const ref = `docs/${file}`;
    assert.ok(
      master.includes(ref),
      `${ref} is missing from DOCUMENTATION.md's guide directory`
    );
  }
}],
  ['DOCUMENTATION.md references only existing guide files', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  const refs = master.match(/docs\/[a-z0-9-]+\.md/g) ?? [];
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

    const docRefs = body.match(/docs\/[a-z0-9-]+\.md/g) ?? [];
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
  ['every artwork asset in src/assets/images/ is non-empty and embedded in docs/artwork-gallery.md', () => {
  const root = process.cwd();
  const imgDir = join(root, 'src/assets/images');
  const gallery = readFileSync(join(root, 'docs/artwork-gallery.md'), 'utf8');
  const assets = readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  assert.ok(assets.length > 0, 'expected image assets in src/assets/images/');

  for (const file of assets) {
    const fullPath = join(imgDir, file);
    assert.ok(statSync(fullPath).size > 0, `artwork file ${file} is empty`);
    assert.ok(
      gallery.includes(`src/assets/images/${file}`),
      `artwork asset src/assets/images/${file} is missing from docs/artwork-gallery.md`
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

  const guideFiles = readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.md'));
  for (const file of guideFiles) {
    const body = readFileSync(join(root, 'docs', file), 'utf8');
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
  ['canonical mechanic tuples stay numerically identical across their documented copies', () => {
  const root = process.cwd();
  const read = (p: string) => readFileSync(join(root, p), 'utf8');
  const norm = (s: string) => s.replace(/−/g, '-').replace(/,/g, '').replace(/`/g, '');

  // Lethal-spectacle tuple — owner docs/arena-breeding-gambling.md; copies in four docs.
  const spectacleDocs = [
    'DOCUMENTATION.md',
    'docs/feature-overview-good-and-evil.md',
    'docs/artwork-gallery.md',
    'docs/gameplay-complete-guide.md',
  ];
  for (const doc of spectacleDocs) {
    const line = norm(read(doc))
      .split('\n')
      .find((l) => l.includes('-2') && l.includes('Dominance') && l.includes('Tyranny'));
    assert.ok(line, `${doc} must state the lethal-spectacle Dominance/Tyranny tuple`);
    assert.ok(
      line.includes('-8') && line.includes('Ethical') && line.includes('+4'),
      `${doc} spectacle tuple drifted from the arena owner doc: ${line.trim()}`
    );
  }

  // Divus rite ladder — owner docs/eugenics-doctrine.md; copies keep all four costs.
  const divusDocs = [
    'docs/eugenics-doctrine.md',
    'docs/feature-overview-good-and-evil.md',
    'docs/gameplay-complete-guide.md',
    'docs/lore-doctrine-and-culture.md',
  ];
  for (const doc of divusDocs) {
    const text = norm(read(doc));
    for (const token of ['500 DA', '1000 DA', '3000 DA', '120 Aether', '200 Aether']) {
      assert.ok(text.includes(token), `${doc} lost the Divus ladder token ${token}`);
    }
  }

  // Pragmatic Tithe rate — owner feature-overview; copies keep 0.4 per DA.
  for (const doc of ['docs/gameplay-complete-guide.md', 'docs/lore-doctrine-and-culture.md']) {
    assert.ok(norm(read(doc)).includes('0.4'), `${doc} lost the 0.4/DA tithe rate`);
  }
}],
  ['aether decay attribution and beast origin pricing stay single-sourced', () => {
  const root = process.cwd();
  const read = (p: string) => readFileSync(join(root, p), 'utf8');

  // The decay lives on energyStockpile; aetherCores never decay (financeEngine owner).
  const finance = read('docs/finance-engine.md');
  assert.match(finance, /energyStockpile`? above \*\*`500`\*\* bleeds/i, 'finance owner keeps the energyStockpile decay');
  const eugenics = read('docs/eugenics-doctrine.md');
  assert.match(eugenics, /never decay/i, 'eugenics must state aetherCores never decay');
  assert.ok(!/aetherCores[^.]*do\b[^.]*decay/i.test(eugenics), 'eugenics must not claim aetherCores decay');

  // Beast classics: pets are the Hound and Falcon; wild classics are Panther and Dire Wolf.
  const pets = read('docs/pets-and-beasts.md');
  const pricing = pets.split('\n').find((l) => l.includes('Pricing & Taming')) ?? '';
  assert.match(pricing, /Molossian Hound/i);
  assert.match(pricing, /Hunting Falcon/i);
  assert.match(pricing, /Caspian Panther/i);
  const petGroup = pricing.slice(pricing.indexOf('house pets'), pricing.indexOf('wild classics'));
  assert.ok(!/Caspian Panther/i.test(petGroup), 'the Panther must not be classified as a house pet');
}],
  ['DocMarkdown renders nested emphasis and rejects display-math source in exposed docs', () => {
  const html = renderMarkdownToHtml('**§1.8 (*Disciplina*)**');
  assert.ok(html.includes('<strong>'), 'bold span must render');
  assert.ok(!html.includes('**'), 'literal ** must not leak from nested emphasis');
  assert.ok(html.includes('<em>'), 'inner italics must render');

  const root = process.cwd();
  const docsDir = join(root, 'docs');
  const files = [join(root, 'DOCUMENTATION.md'), ...readdirSync(docsDir).filter((f) => f.endsWith('.md')).map((f) => join(docsDir, f))];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!text.includes('$$'), `${file} contains display-math source the in-game renderer cannot display`);
    assert.ok(!/\\text\{/.test(text), `${file} contains LaTeX the in-game renderer cannot display`);
  }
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
  ['audit-path payouts and raid accruals stay in parity with the engine', () => {
  const root = process.cwd();
  const engine = readFileSync(join(root, 'src/game/strategyEngine.ts'), 'utf8');
  const zersetzung = readFileSync(join(root, 'docs/zersetzung-and-propaganda.md'), 'utf8');
  const servitude = readFileSync(join(root, 'docs/servitude-and-the-slaver.md'), 'utf8');

  // Scandal-leverage blackmail pays 180; the doc must state it on the audit path.
  assert.match(engine, /dinariiGain = 180/, 'engine audit blackmail pays 180');
  assert.match(zersetzung, /Extort \*\*`\+180 DA`\*\*/, 'zersetzung must state the +180 audit payout');

  // Raid accrual table must carry both paths' values.
  assert.match(servitude, /Order the Raid.*`\+5`.*`\+4`.*`\+2`/, 'delegated raid accrual row');
  assert.match(servitude, /Join the Raid.*`\+8`.*`\+6`.*`\+3`/, 'joined raid accrual row');

  // Office dossier matrix must exist and match an engine constant.
  const gameplay = readFileSync(join(root, 'docs/gameplay-complete-guide.md'), 'utf8');
  assert.match(gameplay, /The 22-Office Dossier Matrix/, 'office matrix section present');
  assert.match(gameplay, /`imperator`\) \| 7 \| custos_umbrae \| 72 \| 4 \| 4 \| 260 \| 14/, 'imperator dossier parity');
}],
  ['Wave 87 records the Iteration 4 arena/save fixes above Wave 86', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  const start = master.indexOf('- **Wave 87 — Iteration 4:');
  const wave86 = master.indexOf('- **Wave 86 — Wave 39:');
  assert.ok(start >= 0, 'DOCUMENTATION.md carries the Wave 87 bullet');
  assert.ok(wave86 >= 0, 'the peer Wave 86 bullet is still present');
  assert.ok(start < wave86, 'Wave 87 sits above Wave 86');
  const bullet = master.slice(start + 2, wave86);
  assert.ok(!bullet.includes('\n- **Wave '), 'Wave 87 is a single bullet directly above Wave 86');
  for (const token of [
    'docs/arena-breeding-gambling.md',
    'removeFallenHouseFighter',
    'killed by a hazard at the Ludi Cursus',
    'normalizeArenaTraining(value, campaign)',
    'ARENA_TRAINING_LIMIT',
    'http-admission-limits',
  ]) {
    assert.ok(bullet.includes(token), `the Wave 87 bullet names ${JSON.stringify(token)}`);
  }
  const guide = readFileSync(join(root, 'docs/arena-breeding-gambling.md'), 'utf8');
  for (const token of [
    '**Fallen means off the roster (Iteration 4).**',
    '**Hazard deaths leave the roster (Iteration 4).**',
    '**No one is evicted for room (Iteration 4).**',
  ]) {
    assert.ok(guide.includes(token), `the arena guide carries ${JSON.stringify(token)}`);
  }
  assert.ok(!master.includes('trainArenaFighter` oldest-cycle eviction at the cap'), 'the master no longer repeats the superseded eviction rule');
  assert.ok(!guide.includes('evicts the entry with the oldest cycle'), 'the guide no longer states the superseded eviction rule');
  assert.ok(!guide.includes('hazard maulings and overdose collapses remove a racer from that race only'), 'the guide no longer says hazard deaths stay off the roster');
}],
];

/** No docs/*.md reference in DOCUMENTATION.md may point at a file that doesn't exist. */

/** Every exposed document has one clear title and valid guide links. */

/** Local artwork is optional, but every embedded path must exist and be unique. */

/** Every image asset in src/assets/images/ is non-empty and catalogued in docs/artwork-gallery.md. */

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
