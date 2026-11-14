import test from 'node:test';
import assert from 'node:assert/strict';
import { draftReply } from '../src/reply.js';

const ticket = { fixVersions: [
  { name: '1.1', released: true, releaseDate: '2026-10-01' },
  { name: '1.3-beta', released: true, releaseDate: null },
  { name: '1.3', released: false, releaseDate: null },
] };

test('replies state only the version and date the ticket has', () => {
  assert.match(draftReply('fixed', ticket), /fixed this in update 1\.1, released on October 1, 2026\./);
  assert.match(draftReply('in_beta', ticket), /beta branch in 1\.3-beta, and it will come/, 'no date when Jira has none');
  assert.match(draftReply('planned', ticket), /planned for update 1\.3\./);
  assert.match(draftReply('regression?', ticket), /fixed this in 1\.1, so it shouldn't be happening again/);
  assert.doesNotMatch(draftReply('known', ticket), /\d/, 'known makes no version or date promise');
  assert.match(draftReply('new', null), /hadn't seen this one yet/);
});

test('no draft when the facts are missing or a person must check the match', () => {
  for (const status of ['possible', 'caused', 'checking', 'no project']) assert.equal(draftReply(status, ticket), null, status);
  assert.equal(draftReply('fixed', { fixVersions: [] }), null, 'never claims a fix without a released version');
  assert.equal(draftReply('planned', { fixVersions: [] }), null);
});
