// mock/lib/db.mjs: the stored data and what is computed from it (current campaign, its setup, the slots).
// Run: node --test "mock/tests/**/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, slotsOf, toHHmm, toMinutes } from '../../lib/db.mjs';

test('toMinutes and toHHmm are inverse', () => {
  assert.equal(toMinutes('09:20'), 560);
  assert.equal(toHHmm(560), '09:20');
});

test('slotsOf cuts the window into whole slots; a part that does not fit is left out', () => {
  const slots = slotsOf({ interviewDate: '2026-12-16', windowStart: '09:00', windowEnd: '10:10', slotDuration: 30 });
  assert.deepEqual(slots.map((s) => s.id), ['s-0900', 's-0930']);
  assert.equal(slots[1].start, '2026-12-16T09:30:00+07:00');
  assert.equal(slots[1].end, '2026-12-16T10:00:00+07:00');
  assert.deepEqual(slotsOf(null), []);
});

test('each freshDb is its own copy: a change in one does not reach the next', () => {
  const a = freshDb();
  a.applications.length = 0;
  assert.ok(freshDb().applications.length > 0);
});

test('the current campaign is the open one, never a draft', () => {
  const db = freshDb();
  db.campaigns.unshift({ id: 'c-old', name: 'Old', status: 'draft', opensAt: '2020-01-01T00:00:00+07:00', departments: [] });
  assert.equal(db.campaign.id, 'c-2026');
});

test('with none open, the current campaign is the closed one that opened last', () => {
  const db = freshDb();
  db.campaigns[0].status = 'closed';
  db.campaigns.push({ id: 'c-2025', name: 'Old', status: 'closed', opensAt: '2025-11-16T00:00:00+07:00', departments: [] });
  assert.equal(db.campaign.id, 'c-2026');
});

test('with no campaign published there is an empty stand-in, with no positions and no slots', () => {
  const db = freshDb();
  db.campaigns = [];
  assert.equal(db.campaign.id, null);
  assert.deepEqual(db.positions, []);
  assert.deepEqual(db.slots, []);
});

test('activeSetup is the setup only when it belongs to the current campaign', () => {
  const db = freshDb();
  assert.equal(db.activeSetup, db.setup);
  db.setup = { ...db.setup, campaignId: 'c-other' };
  assert.equal(db.activeSetup, null);
  assert.deepEqual(db.slots, []);
});
