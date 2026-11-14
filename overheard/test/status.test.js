import test from 'node:test';
import assert from 'node:assert/strict';
import { playerStatus } from '../src/status.js';

const v = (name, released, releaseDate = null) => ({ name, released, releaseDate });
const m = (relation, confidence = 0.9) => ({ relation, confidence });

test('no match or low confidence', () => {
  assert.equal(playerStatus(null, null, '2026-06-01'), 'new');
  assert.equal(playerStatus(m('addresses', 0.4), { done: true, fixVersions: [] }, '2026-06-01'), 'possible');
});

test('caused wins over status', () => {
  assert.equal(playerStatus(m('caused'), { done: true, fixVersions: [v('0.107.1', true, '2026-06-19')] }, '2026-06-21'), 'caused');
});

test('fixed after the review vs fix already shipped (regression?)', () => {
  const t = { done: true, fixVersions: [v('0.107.1', true, '2026-06-19')] };
  assert.equal(playerStatus(m('addresses'), t, '2026-06-01'), 'fixed');
  assert.equal(playerStatus(m('addresses'), t, '2026-07-01'), 'regression?');
  assert.equal(playerStatus(m('same_topic'), t, '2026-07-01'), 'possible');
});

test('beta only, planned, known', () => {
  assert.equal(playerStatus(m('addresses'), { done: true, fixVersions: [v('0.108.0 beta', true, '2026-07-03')] }, '2026-07-05'), 'in_beta');
  assert.equal(playerStatus(m('addresses'), { done: false, fixVersions: [v('0.112', false)] }, '2026-07-05'), 'planned');
  assert.equal(playerStatus(m('addresses'), { done: false, fixVersions: [] }, '2026-07-05'), 'known');
});

test('a same-topic ticket is only ever a possible match, even when it shipped', () => {
  assert.equal(playerStatus(m('same_topic'), { done: true, fixVersions: [v('1.2', true, '2026-05-01')] }, '2026-06-01'), 'possible');
});
