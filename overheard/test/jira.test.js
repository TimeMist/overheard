import test from 'node:test';
import assert from 'node:assert/strict';
import { bugDescription } from '../src/jira.js';

test('bug description states counts and quotes player text as plain text', () => {
  const doc = bugDescription({ reviews: 3, negative: 2, quotes: ['Stuck on bridges', '*bold* [link](x)', 'c', 'd', 'e', 'f'] }, 'Tidebound Outpost');
  assert.equal(doc.type, 'doc');
  assert.match(doc.content[0].content[0].text, /3 reviews of Tidebound Outpost, 2 of them negative\./);
  const items = doc.content[1].content;
  assert.equal(items.length, 5, 'at most 5 quotes');
  assert.deepEqual(items[1].content[0].content[0], { type: 'text', text: '“*bold* [link](x)”' }, 'no markup is interpreted');
});

test('no quote list when there are no quotes, and singular review wording', () => {
  const doc = bugDescription({ reviews: 1, negative: 0, quotes: [] }, 'X');
  assert.equal(doc.content.length, 1);
  assert.match(doc.content[0].content[0].text, /1 review of X/);
});
