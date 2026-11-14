import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewsUrl, parseReview, fetchReviewsSince } from '../src/steam.js';

const raw = (id, updated) => ({ recommendationid: id, review: `r${id}`, voted_up: false, timestamp_created: updated - 10, timestamp_updated: updated, author: { steamid: 'x', playtime_at_review: 60 } });
const page = (reviews, cursor) => ({ ok: true, status: 200, json: async () => ({ response: { reviews, cursor } }) });

test('url carries appid and cursor in input_json', () => {
  const q = JSON.parse(decodeURIComponent(reviewsUrl(2868840, 'abc').split('input_json=')[1]));
  assert.equal(q.appid, 2868840);
  assert.equal(q.cursor, 'abc');
  assert.equal(q.filter, 2);
});

test('parse drops the author steam id', () => {
  const r = parseReview(raw('1', 100), 7);
  assert.equal(r.updatedAt, 100);
  assert.ok(!JSON.stringify(r).includes('steamid'));
});

test('pagination stops at reviews already seen', async () => {
  const pages = [page([raw('3', 300), raw('2', 200)], 'c1'), page([raw('1', 100)], 'c2')];
  let calls = 0;
  const got = await fetchReviewsSince(async () => pages[calls++], 7, 150);
  assert.deepEqual(got.map((r) => r.id), ['3', '2']);
  assert.equal(calls, 2);
});

test('rate limit keeps partial results; other errors throw', async () => {
  const got = await fetchReviewsSince(async () => ({ ok: false, status: 429 }), 7, 0);
  assert.deepEqual(got, []);
  await assert.rejects(fetchReviewsSince(async () => ({ ok: false, status: 500 }), 7, 0));
});
