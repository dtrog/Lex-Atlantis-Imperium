import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the Ludus Magni board defaults to a compact next-action view with hidden tournament details', async () => {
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
});

test('the Arena Circuit & Imperator’s Demand is a collapsed details section in Arena', async () => {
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
});
