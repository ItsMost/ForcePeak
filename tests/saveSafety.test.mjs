import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDaySaver, QUEUE_KEY } from '../src/lib/daySaver.js';
import { saturdayOf, nextSaturdayStr, toDateStr, programRows, phaseNameRows, oneRowPerDate, WEEK_DAYS } from '../src/lib/deployPlan.js';

console.error = () => {};
const memory = (initial) => {
  const m = new Map(initial ? [[QUEUE_KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), queue: () => JSON.parse(m.get(QUEUE_KEY) || '[]') };
};
const day = (title, date = '2026-12-28', athlete = 'a') => ({ athlete_id: athlete, workout_date: date, workout_title: title, drills: [{ id: title }], is_completed: false });
/** A database whose replies are released by hand. */
const slowDb = () => {
  const rows = {}; const calls = [];
  return { rows, calls, upsert: (p) => new Promise((resolve) => calls.push({ p, ok: () => { rows[`${p.athlete_id}|${p.workout_date}`] = p.workout_title; resolve({ error: null }); }, fail: () => resolve({ error: new Error('network') }) })) };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

test('fast edits: the last title wins and only one request runs at a time', async () => {
  const db = slowDb(); const s = createDaySaver({ upsert: db.upsert, storage: memory() });
  const results = ['H', 'HI', 'HIGH'].map((t) => s.save(day(t)));
  assert.equal(db.calls.length, 1);
  db.calls[0].ok(); await tick();
  assert.equal(db.calls.length, 2);
  db.calls[1].ok();
  assert.deepEqual(await Promise.all(results), ['saved', 'superseded', 'saved']);
  assert.equal(db.rows['a|2026-12-28'], 'HIGH');
  assert.equal(s.isBusy(), false);
});

test('a successful save removes the older queued copy of that day only', async () => {
  const st = memory([day('old'), day('other', '2026-12-29')]); const db = slowDb();
  const s = createDaySaver({ upsert: db.upsert, storage: st });
  const p = s.save(day('new')); db.calls[0].ok(); await p;
  assert.deepEqual(st.queue().map((q) => q.workout_title), ['other']);
});

test('a failed save is kept on the device, replacing the older copy', async () => {
  const st = memory([day('old')]); const db = slowDb(); const s = createDaySaver({ upsert: db.upsert, storage: st });
  const p = s.save(day('new')); db.calls[0].fail();
  assert.equal(await p, 'queued');
  assert.deepEqual(st.queue().map((q) => q.workout_title), ['new']);
});

test('sync keeps edits that were queued while it was running', async () => {
  const st = memory([day('one'), day('two', '2026-12-29')]); const db = slowDb(); let offline = false;
  const s = createDaySaver({ upsert: db.upsert, storage: st, isOffline: () => offline });
  const run = s.sync(); await tick();
  offline = true; await s.save(day('three', '2026-12-30')); offline = false;
  db.calls[0].ok(); await tick(); await tick(); db.calls[1].ok();
  assert.deepEqual(await run, { sent: 2, left: 1 });
  assert.deepEqual(st.queue().map((q) => q.workout_title), ['three']);
});

test('a day edited while its old copy is syncing ends with the new edit', async () => {
  const st = memory([day('old')]); const db = slowDb(); const s = createDaySaver({ upsert: db.upsert, storage: st });
  const run = s.sync(); await tick();
  const p = s.save(day('new'));
  db.calls[0].ok(); await tick(); db.calls[1].ok();
  await Promise.all([run, p]);
  assert.equal(db.rows['a|2026-12-28'], 'new');
  assert.deepEqual(st.queue(), []);
});

test('going offline during a request keeps the newer edit, whatever that request answers', async () => {
  for (const answer of ['ok', 'fail']) {
    const st = memory(); const db = slowDb(); let offline = false;
    const s = createDaySaver({ upsert: db.upsert, storage: st, isOffline: () => offline });
    const p = s.save(day('first')); offline = true; await s.save(day('second'));
    db.calls[0][answer](); await p;
    assert.deepEqual(st.queue().map((q) => q.workout_title), ['second']);
  }
});

test('a partly failed sync keeps only what failed', async () => {
  const st = memory([day('one'), day('two', '2026-12-29')]); const db = slowDb(); const s = createDaySaver({ upsert: db.upsert, storage: st });
  const run = s.sync(); await tick();
  db.calls[0].ok(); await tick(); await tick(); db.calls[1].fail();
  assert.deepEqual(await run, { sent: 1, left: 1 });
  assert.deepEqual(st.queue().map((q) => q.workout_title), ['two']);
});

test('unsavedFor returns the newest unsaved version, for that athlete only', async () => {
  const st = memory([day('queued', '2026-12-30'), day('b', '2026-12-28', 'b')]); const db = slowDb();
  const s = createDaySaver({ upsert: db.upsert, storage: st });
  s.save(day('x')); s.save(day('y'));
  const u = s.unsavedFor('a');
  assert.deepEqual(Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v.workout_title])), { '2026-12-30': 'queued', '2026-12-28': 'y' });
});

test('an unreadable queue is kept aside, not thrown away', async () => {
  const st = memory(); st.setItem(QUEUE_KEY, '{broken'); const s = createDaySaver({ upsert: async () => ({ error: null }), storage: st, isOffline: () => true });
  await s.save(day('x'));
  assert.equal(st.getItem(`${QUEUE_KEY}_unreadable`), '{broken');
  assert.equal(st.queue().length, 1);
});

test('start dates snap to the Saturday of that week', () => {
  for (const d of ['2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01']) assert.equal(toDateStr(saturdayOf(d)), '2026-12-26');
  assert.equal(toDateStr(saturdayOf('2027-01-02')), '2027-01-02');
  assert.equal(nextSaturdayStr(new Date(2026, 11, 27)), '2027-01-02');
  assert.equal(nextSaturdayStr(new Date(2026, 11, 26)), '2026-12-26');
});

test('program days land on their own weekday', () => {
  const drills = Object.fromEntries(WEEK_DAYS.map((d) => [d, [{ id: 1, title: d }]]));
  const rows = programRows({ athleteId: 'a', weeks: [{ title: 'W1', drills }, { drills }], start: saturdayOf('2026-12-28'), idPrefix: 't' });
  assert.equal(rows.length, 14);
  rows.forEach((r) => assert.equal(new Date(`${r.workout_date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }), r.drills[0].title));
  assert.equal(new Set(rows.map((r) => r.drills[0].id)).size, 14);
});

test('a name-only phase never touches a written day', () => {
  const start = saturdayOf('2026-12-26');
  const rows = phaseNameRows({ athleteId: 'a', title: 'Competition', start, weeksCount: 1,
    existing: [{ workout_date: '2026-12-26', drills: [{ id: 1 }] }, { workout_date: '2026-12-27', workout_title: 'Rest', drills: [] }, { workout_date: '2026-12-28', workout_title: '', drills: [] }],
    planned: [{ workout_date: '2026-12-29' }] });
  assert.deepEqual(rows.map((r) => r.workout_date), ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01']);
  assert.equal(oneRowPerDate([{ workout_date: 'x', v: 1 }, { workout_date: 'x', v: 2 }])[0].v, 2);
});
