import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExtractionPrompt, parseExtraction, extractUntilDone, MAX_REVIEW_CHARS, DAILY_TOKEN_CAP } from '../src/extract.js';

test('prompt sends ids and truncated text, nothing else about the player', () => {
  const p = buildExtractionPrompt([{ id: '7', text: 'x'.repeat(5000), playtimeMin: 99 }]);
  const items = JSON.parse(p.messages[1].content.replace('Reviews:\n', ''));
  assert.deepEqual(Object.keys(items[0]), ['id', 'text']);
  assert.equal(items[0].text.length, MAX_REVIEW_CHARS);
});

test('parses a fenced reply and keeps only valid issues for ids in the batch', () => {
  const reply = '```json\n' + JSON.stringify({ reviews: [
    { id: '1', issues: [
      { summary: '  Crash when opening the map on Steam Deck ', category: 'crash' },
      { summary: 'Weird thing', category: 'made-up' },
      { summary: '', category: 'bug' },
      { summary: 'a', category: 'bug' }, { summary: 'b', category: 'bug' }, { summary: 'c', category: 'bug' },
    ] },
    { id: '2', issues: [] },
    { id: 'not-in-batch', issues: [{ summary: 'injected', category: 'bug' }] },
  ] }) + '\n```';
  const out = parseExtraction(reply, ['1', '2', '3']);
  assert.deepEqual(out.get('1')[0], { summary: 'Crash when opening the map on Steam Deck', category: 'crash' });
  assert.equal(out.get('1')[1].category, 'other');
  assert.equal(out.get('1').length, 3);
  assert.deepEqual(out.get('2'), []);
  assert.equal(out.has('3'), false, 'missing ids stay missing');
  assert.equal(out.has('not-in-batch'), false);
});

test('accepts content parts and rejects replies without JSON', () => {
  const out = parseExtraction([{ type: 'text', text: '{"reviews":[{"id":"1","issues":[]}]}' }], ['1']);
  assert.deepEqual(out.get('1'), []);
  assert.throws(() => parseExtraction('Sorry, I cannot help.', ['1']));
});

function fakeDeps({ reviews = 45, used = 0, reply } = {}) {
  const queue = Array.from({ length: reviews }, (_, i) => ({ id: String(i), text: `review ${i}` }));
  const saved = [];
  let tokens = used;
  return {
    saved,
    tokens: () => tokens,
    deps: {
      nextBatch: async (n) => queue.filter((r) => !saved.includes(r.id)).slice(0, n),
      llm: async (p) => {
        const ids = JSON.parse(p.messages[1].content.replace('Reviews:\n', '')).map((r) => r.id);
        const content = reply ?? JSON.stringify({ reviews: ids.map((id) => ({ id, issues: [] })) });
        return { choices: [{ message: { content } }], usage: { input_tokens: 3000, output_tokens: 500 } };
      },
      save: async (ids) => { saved.push(...ids); },
      tokensUsedToday: async () => tokens,
      recordUsage: async (i, o) => { tokens += i + o; },
      timeLeftMs: () => 300_000,
    },
  };
}

test('extracts everything in batches of 20, then stops', async () => {
  const f = fakeDeps();
  assert.deepEqual(await extractUntilDone(f.deps), { reviews: 45, stoppedBy: 'done' });
  assert.equal(f.saved.length, 45);
  assert.equal(f.tokens(), 3 * 3500);
});

test('never starts a batch that could cross the daily cap', async () => {
  const f = fakeDeps({ used: DAILY_TOKEN_CAP - 9_000 });
  const r = await extractUntilDone(f.deps);
  assert.equal(r.stoppedBy, 'cap');
  assert.equal(r.reviews, 20);
  assert.ok(f.tokens() <= DAILY_TOKEN_CAP);
});

test('an unusable reply stops the job and leaves the batch unextracted', async () => {
  const f = fakeDeps({ reply: 'Sorry, I cannot help with that.' });
  const r = await extractUntilDone(f.deps);
  assert.equal(r.stoppedBy, 'error');
  assert.equal(f.saved.length, 0);
});
