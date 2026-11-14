import test from 'node:test';
import assert from 'node:assert/strict';
import { findIssues, ticketImpact } from '../src/agent.js';

const groups = [
  { title: 'Save file corrupted during winter', category: 'bug', reviews: 3, negative: 2, status: 'fixed',
    ticket: { key: 'TIDE-1', summary: 'Save file corrupted after winter drift event' }, quotes: ['my save is gone', 'b', 'c'], reply: 'We fixed this in update 1.2.' },
  { title: 'Workers stuck on bridges', category: 'bug', reviews: 3, negative: 2, status: 'new', ticket: null, quotes: ['stuck'], reply: null },
  { title: 'Fish prices collapse late game', category: 'balance', reviews: 2, negative: 1, status: 'possible',
    ticket: { key: 'TIDE-3', summary: 'Rebalance late-game fish market prices' }, quotes: [], reply: null },
];

test('finds groups by words in the title, ticket or quotes, and maps status to plain words', () => {
  const r = findIssues(groups, 'Is the save corruption bug known?');
  assert.equal(r.matchedQuery, true);
  assert.deepEqual(r.issues.map((i) => i.issue), ['Save file corrupted during winter']);
  assert.equal(r.issues[0].status, 'Fixed');
  assert.equal(r.issues[0].jiraTicket, 'TIDE-1: Save file corrupted after winter drift event');
  assert.equal(r.issues[0].whatPlayersSay.length, 2);
  assert.equal(r.issues[0].suggestedReply, 'We fixed this in update 1.2.');
});

test('no query or no hits returns everything and says so', () => {
  assert.equal(findIssues(groups).issues.length, 3);
  const r = findIssues(groups, 'multiplayer lag');
  assert.equal(r.matchedQuery, false);
  assert.equal(r.issues.length, 3);
});

test('uncertain matches never come back as a confident status', () => {
  const fish = findIssues(groups, 'fish').issues[0];
  assert.match(fish.status, /check before replying/);
  assert.equal(fish.suggestedReply, null);
});

test('ticket impact sums reviews for groups linked to that ticket', () => {
  assert.deepEqual(ticketImpact(groups, ' tide-1 ').playerReviews, 3);
  assert.equal(ticketImpact(groups, 'TIDE-99').groups.length, 0);
});

test('filler words in a question do not match every group', () => {
  const chatty = groups.map((g) => ({ ...g, quotes: [...g.quotes, 'the game is fun but there is a bug'] }));
  assert.deepEqual(findIssues(chatty, 'What are players saying about the save bug?').issues.map((i) => i.issue), ['Save file corrupted during winter']);
});
