import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClusterPrompt, parseClustering, clusterUntilDone, buildMergePrompt, parseMerges } from '../src/cluster.js';

const issues = [
  { id: 1, summary: 'Crash demolishing dock with boats', category: 'crash' },
  { id: 2, summary: 'Crash removing pier', category: 'crash' },
  { id: 3, summary: 'Fish prices too low late game', category: 'balance' },
];

test('prompt carries group ids, titles and issues as strings', () => {
  const p = buildClusterPrompt([{ id: 7, title: 'Save corrupted in winter' }], issues);
  assert.match(p.messages[1].content, /"id":"7"/);
  assert.match(p.messages[1].content, /"id":"3","summary":"Fish prices too low late game"/);
});

test('valid plan: existing group, new group, every issue once', () => {
  const reply = JSON.stringify({
    new_groups: [{ key: 'n1', title: 'Crash demolishing docks', category: 'crash' }],
    assignments: [{ issue: '1', group: 'n1' }, { issue: '2', group: 'n1' }, { issue: '3', group: '7' }, { issue: '1', group: '7' }],
  });
  const plan = parseClustering(reply, [7], issues);
  assert.deepEqual(plan.newGroups, [{ key: 'n1', title: 'Crash demolishing docks', category: 'crash' }]);
  assert.deepEqual(plan.assignments, [{ issue: '1', newKey: 'n1' }, { issue: '2', newKey: 'n1' }, { issue: '3', group: '7' }]);
});

test('unknown groups, unknown issues and missing issues fall back to their own group', () => {
  const reply = JSON.stringify({
    new_groups: [{ key: '7', title: 'clashes with existing id' }, { key: 'n9', title: 'unused' }],
    assignments: [{ issue: '1', group: 'nope' }, { issue: '99', group: '7' }, { issue: '2', group: '7' }],
  });
  const plan = parseClustering(reply, [7], issues);
  assert.deepEqual(plan.assignments.find((a) => a.issue === '2'), { issue: '2', group: '7' });
  assert.deepEqual(plan.newGroups.map((g) => g.title).sort(), ['Crash demolishing dock with boats', 'Fish prices too low late game']);
  assert.equal(plan.assignments.length, 3);
});

test('loop creates groups, assigns everything and respects the cap', async () => {
  const pending = issues.map((i) => ({ ...i }));
  const groups = [];
  const assigned = new Map();
  let tokens = 0;
  const deps = {
    groups: async () => groups,
    nextIssues: async (n) => pending.filter((i) => !assigned.has(String(i.id))).slice(0, n),
    llm: async () => ({ choices: [{ message: { content: '{"new_groups":[],"assignments":[]}' } }], usage: { input_tokens: 1000, output_tokens: 100 } }),
    createGroup: async (g) => { groups.push({ id: groups.length + 1, title: g.title }); return groups.length; },
    assign: async (issue, group) => assigned.set(issue, group),
    tokensUsedToday: async () => tokens,
    recordUsage: async (i, o) => { tokens += i + o; },
    timeLeftMs: () => 300_000,
  };
  assert.deepEqual(await clusterUntilDone(deps, 100_000), { issues: 3, stoppedBy: 'done' });
  assert.equal(assigned.size, 3);
  assert.equal(groups.length, 3);
  assert.equal((await clusterUntilDone({ ...deps, nextIssues: async () => issues }, 5_000)).stoppedBy, 'cap');
});

test('merge prompt lists every group with size and at most 3 examples', () => {
  const p = buildMergePrompt([{ id: 4, title: 'Co-op scaling', category: 'balance', size: '3', examples: ['a', 'b', 'c', 'd'] }]);
  const groups = JSON.parse(p.messages[1].content.replace('Groups:\n', ''));
  assert.deepEqual(groups, [{ id: '4', title: 'Co-op scaling', category: 'balance', size: 3, examples: ['a', 'b', 'c'] }]);
});

test('merges keep only real ids, each used once, and never merge a group into itself', () => {
  const reply = JSON.stringify({ merges: [
    { keep: '1', merge: ['2', '2', '1', '99'], title: ' Co-op scaling too aggressive ' },
    { keep: '2', merge: ['3'] },
    { keep: '3', merge: ['4'], title: '' },
    { keep: '5', merge: [] },
    { keep: '42', merge: ['5'] },
  ] });
  const g = (id) => ({ id, category: 'bug' });
  assert.deepEqual(parseMerges(reply, [g(1), g(2), g(3), g(4), g(5)]), [
    { keep: '1', merge: ['2'], title: 'Co-op scaling too aggressive' },
    { keep: '3', merge: ['4'], title: null },
  ]);
  assert.deepEqual(parseMerges('{"merges":[]}', [g(1)]), []);
  assert.throws(() => parseMerges('no', [g(1)]));
});

test('never merges groups of different categories', () => {
  const reply = JSON.stringify({ merges: [{ keep: '1', merge: ['2', '3'], title: 'Multiplayer connection and performance issues' }] });
  const groups = [{ id: 1, category: 'performance' }, { id: 2, category: 'bug' }, { id: 3, category: 'performance' }];
  assert.deepEqual(parseMerges(reply, groups), [{ keep: '1', merge: ['3'], title: 'Multiplayer connection and performance issues' }]);
  const onlyMismatch = JSON.stringify({ merges: [{ keep: '1', merge: ['2'] }] });
  assert.deepEqual(parseMerges(onlyMismatch, groups), []);
});
