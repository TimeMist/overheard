import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolveDemo } from '../src/demo.js';
import { playerStatus } from '../src/status.js';

const STATUSES = ['fixed', 'in_beta', 'planned', 'known', 'regression?', 'new'];
const dir = new URL('../demo-data/', import.meta.url);

for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  test(`${file}: every expected status comes out of the real status rules`, () => {
    const demo = resolveDemo(JSON.parse(readFileSync(new URL(file, dir))));
    const byKey = Object.fromEntries(demo.tickets.map((t) => [t.key, t]));
    const seen = new Set();
    for (const r of demo.reviews.filter((r) => r.expect)) {
      const ticket = r.expect.ticket && byKey[r.expect.ticket];
      if (r.expect.ticket) assert.ok(ticket, `${r.id} points at missing ticket ${r.expect.ticket}`);
      const match = ticket ? { relation: 'addresses', confidence: 0.9 } : null;
      assert.equal(playerStatus(match, ticket, r.date), r.expect.status, r.id);
      seen.add(r.expect.status);
    }
    assert.deepEqual([...seen].sort(), [...STATUSES].sort());
    assert.equal(new Set(demo.reviews.map((r) => r.id)).size, demo.reviews.length, 'review ids are unique');
  });
}
