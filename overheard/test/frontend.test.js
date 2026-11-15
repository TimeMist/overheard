import test from 'node:test';
import assert from 'node:assert/strict';
import { errorText } from '../src/frontend/status-lozenges.js';

test('errorText drops Forge\'s prefix and keeps our message', () => {
  assert.equal(errorText(new Error('There was an error invoking the function - Pick a Jira space first')), 'Pick a Jira space first');
  assert.equal(errorText(new Error('Network down')), 'Network down');
});
