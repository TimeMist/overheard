import test from 'node:test';
import assert from 'node:assert/strict';
import { candidatesFor, buildMatchPrompt, parseMatches, matchUntilDone } from '../src/match.js';

const tickets = [
  { key: 'T-1', summary: 'Crash when demolishing a dock with boats moored' },
  { key: 'T-2', summary: 'Rebalance late-game fish market prices' },
  { key: 'T-3', summary: 'Tooltip text overflows in German' },
];

test('small backlogs are sent whole; big ones are cut to word-overlap candidates', () => {
  const group = { title: 'Fish prices collapse late game', examples: ['Fish sell for nothing'] };
  assert.equal(candidatesFor(group, tickets).length, 3);
  const keys = candidatesFor(group, tickets, 2).map((t) => t.key);
  assert.deepEqual(keys, ['T-2']);
});

test('prompt carries each group with only its own candidates', () => {
  const p = buildMatchPrompt([{ group: { id: 5, title: 'Dock crash', examples: ['a'] }, candidates: [tickets[0]] }]);
  const groups = JSON.parse(p.messages[1].content.replace('Groups:\n', ''));
  assert.deepEqual(groups, [{ id: '5', title: 'Dock crash', examples: ['a'], candidates: [{ key: 'T-1', summary: tickets[0].summary }] }]);
});

test('keeps valid matches only; anything else is no match', () => {
  const items = [
    { group: { id: 1 }, candidates: [tickets[0]] },
    { group: { id: 2 }, candidates: [tickets[1]] },
    { group: { id: 3 }, candidates: [tickets[1]] },
    { group: { id: 4 }, candidates: [tickets[2]] },
  ];
  const reply = JSON.stringify({ matches: [
    { group: '1', ticket: 'T-1', relation: 'addresses', confidence: 1.7 },
    { group: '2', ticket: 'T-1', relation: 'addresses', confidence: 0.9 },
    { group: '3', ticket: 'T-2', relation: 'fixes', confidence: 0.9 },
    { group: '1', ticket: null, relation: 'addresses', confidence: 0 },
    { group: '99', ticket: 'T-2', relation: 'addresses', confidence: 1 },
  ] });
  const out = parseMatches(reply, items);
  assert.deepEqual(out.get('1'), { ticketKey: 'T-1', relation: 'addresses', confidence: 1 });
  assert.equal(out.get('2'), null, 'ticket from another group');
  assert.equal(out.get('3'), null, 'unknown relation');
  assert.equal(out.get('4'), null, 'missing from reply');
  assert.equal(out.has('99'), false);
});

test('loop saves every group, skips the LLM when nothing could match, and respects the cap', async () => {
  const pending = [{ id: 1, title: 'Dock crash' }, { id: 2, title: 'Fish prices' }];
  const saved = new Map();
  let calls = 0;
  let tokens = 0;
  const deps = {
    tickets: async () => tickets,
    groups: async (n) => pending.filter((g) => !saved.has(g.id)).slice(0, n),
    llm: async () => { calls += 1; return { choices: [{ message: { content: '{"matches":[{"group":"1","ticket":"T-1","relation":"addresses","confidence":0.9}]}' } }], usage: { input_tokens: 2000, output_tokens: 100 } }; },
    save: async (id, m) => saved.set(id, m),
    tokensUsedToday: async () => tokens,
    recordUsage: async (i, o) => { tokens += i + o; },
    timeLeftMs: () => 300_000,
  };
  assert.deepEqual(await matchUntilDone(deps, 100_000), { groups: 2, stoppedBy: 'done' });
  assert.equal(saved.get(1).ticketKey, 'T-1');
  assert.equal(saved.get(2), null);
  assert.equal(calls, 1);

  saved.clear();
  calls = 0;
  assert.deepEqual(await matchUntilDone({ ...deps, tickets: async () => [] }, 100_000), { groups: 2, stoppedBy: 'done' });
  assert.equal(calls, 0, 'empty backlog never calls the LLM');
  assert.equal((await matchUntilDone(deps, 5_000)).stoppedBy, 'cap');
});
