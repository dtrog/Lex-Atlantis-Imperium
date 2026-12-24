// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Ludus Magni board defaults to a compact next-action view with hidden tournament details', async () => {
  const board = await read('src/components/ArenaSeasonBoard.tsx');
  assert.ok(board.includes("import React, { useState } from 'react';"));
  assert.ok(board.includes('const [detailsOpen, setDetailsOpen] = useState(false);'), 'details start collapsed');
  assert.ok(board.includes('data-testid="arena-season-next-action"'));
  assert.ok(board.includes('data-testid="arena-season-details-toggle"'));
  assert.ok(board.includes('aria-expanded={detailsOpen}'));
  assert.ok(board.includes('aria-controls="arena-season-details"'));
  assert.ok(board.includes('onClick={() => setDetailsOpen((open) => !open)}'));
  assert.ok(board.includes('Show tournament details'));
  assert.ok(board.includes('Hide tournament details'));
  assert.ok(board.includes('id="arena-season-details"'));
  assert.ok(board.includes('data-testid="arena-season-details"'));
  assert.ok(board.includes('hidden={!detailsOpen}'), 'the full bracket is hidden until expanded');
  assert.ok(board.includes('data-testid="arena-quick-stage"'));
  assert.ok(board.includes('onClick={() => onStagePatron(quickRequest.id)}'));
  assert.ok(board.includes('Stage {quickRequest.patronName}\'s card'));
  assert.ok(board.includes('data-testid="arena-quick-finale"'));
  assert.ok(board.includes('onClick={onEnterFinale}'));
  assert.ok(board.includes('Enter the Grand Munus'));
  assert.ok(board.includes('const quickRequest = state.patronRequests.find('));
  assert.ok(board.includes("request.status === 'open' &&"));
  assert.ok(board.includes("state.phase === 'programme' &&"));
  assert.ok(board.includes('campaign.cycle <= request.expiresCycle'));
  assert.ok(board.includes('No patron card can be staged this round.'));
  // Details wrapper must sit after the quick strip, and all existing detailed
  // sections must still exist for the expanded view and existing tests.
  assert.ok(board.indexOf('data-testid="arena-season-next-action"') < board.indexOf('data-testid="arena-season-details"'));
  for (const token of [
    'data-testid={`arena-rival-row-${rival.id}`}',
    'data-testid="arena-patron-card"',
    'data-testid="arena-patron-stage"',
    'data-testid="arena-finale-btn"',
    'data-testid="arena-season-recap"',
    'data-testid="arena-season-honours"',
    'data-testid="arena-finale-reason"',
    'data-testid="arena-season-header"',
  ]) {
    assert.ok(board.includes(token), `${token} preserved inside details`);
  }
}],
  ['the Arena has a four-entry quick nav that scrolls to its sections (Wave 19)', async () => {
  const polity = await read('src/components/PolityView.tsx');
  assert.ok(polity.includes('data-testid="arena-quick-nav"'), 'the quick nav bar exists');

  const navStart = polity.indexOf('data-testid="arena-quick-nav"');
  const navEnd = polity.indexOf('</div>', navStart);
  assert.ok(navStart > 0 && navEnd > navStart, 'the quick nav block is closed');
  const nav = polity.slice(navStart, navEnd);

  for (const entry of [
    "['tournament', 'Tournament', 'arena-season-board']",
    "['callings', 'Callings', 'arena-callings']",
    "['offices', 'Office Practica', 'office-practices']",
    "['menagerie', 'Menagerie', 'arena-menagerie']",
  ]) {
    assert.ok(nav.includes(entry), `quick nav entry ${entry} is present`);
  }
  assert.ok(nav.includes('data-testid={`arena-quick-nav-${key}`}'), 'each quick nav entry is a test-id button');
  assert.match(
    nav,
    /document\s*\.querySelector\(`\[data-testid="\$\{target\}"\]`\)\s*\?\.scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\);/,
    'a quick nav click smooth-scrolls the matching section into view'
  );

  // The menagerie target is a real section anchor, and the other targets are mounted by the Arena.
  assert.match(polity, /<section[^>]*data-testid="arena-menagerie"/);
  assert.ok(polity.includes('<ArenaSeasonBoard'), 'the season board (tournament target) is mounted');
  assert.ok(polity.includes('<ArenaCallingsPanel'), 'the callings panel (callings target) is mounted');
  assert.ok(polity.includes('<OfficePracticesPanel'), 'the office practica panel (offices target) is mounted');
  const seasonBoard = await read('src/components/ArenaSeasonBoard.tsx');
  assert.ok(seasonBoard.includes('data-testid="arena-season-board"'), 'the tournament target exists in the board');
  const callings = await read('src/components/ArenaCallingsPanel.tsx');
  assert.ok(callings.includes('data-testid="arena-callings"'), 'the callings target exists in the panel');
  const practices = await read('src/components/OfficePracticesPanel.tsx');
  assert.ok(practices.includes('data-testid="office-practices"'), 'the offices target exists in the panel');
}],
  ['the Arena Circuit & Imperator’s Demand is a collapsed details section in Arena', async () => {
  const polity = await read('src/components/PolityView.tsx');
  assert.ok(polity.includes('data-testid="arena-circuit-details"'));
  const start = polity.indexOf('<details data-testid="arena-circuit-details"');
  const end = polity.indexOf('</details>', start);
  assert.ok(start > 0 && end > start);
  const block = polity.slice(start, end + '</details>'.length);
  assert.ok(block.startsWith('<details data-testid="arena-circuit-details"'), 'the circuit block is a closed details element');
  assert.ok(block.includes('<summary className="cursor-pointer font-display text-[#F5DBA0]">'));
  assert.ok(block.includes('Arena Circuit &amp; Imperator&rsquo;s Demand'));
  assert.ok(block.includes('const demand = campaign.imperatorArenaDemand;'));
  assert.ok(block.includes('Arena Opponents &amp; Rewards') === false, 'opponents/rewards stays outside the circuit details');
  assert.equal(block.includes(' open='), false, 'the circuit details starts collapsed');
  assert.ok(polity.includes('data-testid="arena-season-board"') || polity.includes('<ArenaSeasonBoard'));
}],
  ['the Arena season board mounts full-width above the games and the gallery is a closed details section', async () => {
  const polity = await read('src/components/PolityView.tsx');

  // The season board lives in its own full-width cell, mounted exactly once.
  assert.ok(polity.includes('data-testid="arena-season-mount"'));
  assert.equal(polity.split('<ArenaSeasonBoard').length - 1, 1, 'ArenaSeasonBoard is mounted once');
  const mountStart = polity.indexOf('data-testid="arena-season-mount"');
  assert.ok(mountStart > 0);
  const mountCellStart = polity.lastIndexOf('<div', mountStart);
  const mountCell = polity.slice(mountCellStart, polity.indexOf('</div>', mountStart) + 6);
  assert.ok(mountCell.includes('lg:col-span-12'), 'season mount takes the full width');
  assert.ok(mountCell.includes('<ArenaSeasonBoard'), 'ArenaSeasonBoard lives inside the mount');
  assert.ok(
    mountCell.includes('campaign={campaign}') &&
      mountCell.includes('onOpenArenaSeason={onOpenArenaSeason}') &&
      mountCell.includes('onStagePatron={onStageArenaPatron}') &&
      mountCell.includes('onEnterFinale={onEnterArenaFinale}'),
    'season board props are preserved'
  );
  assert.ok(
    polity.indexOf('data-testid="arena-season-mount"') <
      polity.indexOf('Left 5 Cols: Real-Time Gladiator Games'),
    'season mount appears before the left games section'
  );

  // The arena art is now folded into a default-closed Gallery of the sands details.
  assert.ok(polity.includes('data-testid="arena-gallery-details"'));
  const galleryMarker = polity.indexOf('data-testid="arena-gallery-details"');
  assert.ok(galleryMarker > 0);
  const galleryStart = polity.lastIndexOf('<details', galleryMarker);
  assert.ok(polity.slice(galleryStart, galleryMarker).includes('<details'), 'gallery is a details element');
  const galleryEnd = polity.indexOf('</details>', galleryStart);
  const gallery = polity.slice(galleryStart, galleryEnd + '</details>'.length);
  assert.ok(gallery.includes('Gallery of the sands'), 'gallery summary is present');
  assert.equal(gallery.includes(' open='), false, 'gallery starts collapsed');
  assert.ok(gallery.includes('src={ASSET_PATHS.gladiatorDuel}'), 'gallery hero image is preserved');
  assert.ok(gallery.includes('<ArtPlateStrip'), 'gallery plate strip is preserved');
  assert.ok(gallery.includes('columns={3}'), 'gallery plate strip keeps its three columns');
  assert.ok(
    polity.indexOf('data-testid="arena-gallery-details"') >
      polity.indexOf('Left 5 Cols: Real-Time Gladiator Games'),
    'gallery lives inside the games section'
  );
}],
];




test('simpleTournamentUi.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'simpleTournamentUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
