// Run with: npm test   (uses Node's built-in test runner, no extra packages)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tierFor, volumeOf, drillStress, dayLoad, classifyDay, weekZone, weekTotals, weeklyStressFromRows, num, LOAD_CONFIG } from '../src/features/coach/loadModel.js';

test('explicit tier wins', () => {
  assert.equal(tierFor({ title: 'Back Squat', type: 'max_strength_lower', tier: 5 }), 5);
});

test('tier defaults from title, sub-category and %1RM', () => {
  assert.equal(tierFor({ title: 'Depth Jump', type: 'elasticity_plyo' }), 5);
  assert.equal(tierFor({ title: 'Pogo hops', type: 'elasticity_plyo' }), 1);
  assert.equal(tierFor({ title: 'Warm-up: mobility', type: 'mobility' }), 1);
  assert.equal(tierFor({ title: 'X', type: 'elasticity_plyo', subcategory: 'hurdle_complex' }), 3);
  assert.equal(tierFor({ title: 'Back Squat', type: 'max_strength_lower', percentage: '88' }), 4);
  assert.equal(tierFor({ title: 'Back Squat', type: 'max_strength_lower', percentage: '95' }), 5);
  assert.equal(tierFor({ title: 'Back Squat', type: 'max_strength_lower' }), 3);
  assert.equal(tierFor({ title: 'Row intervals', type: 'endurance' }), 2);
});

test('volume per unit', () => {
  assert.deepEqual(volumeOf({ sets: '4', reps: '5', unit: 'reps', type: 'max_strength_lower' }).volume, 20);
  assert.equal(volumeOf({ sets: '3', reps: '20', unit: 'jumps', type: 'elasticity_plyo' }).kind, 'contacts');
  assert.equal(volumeOf({ sets: '4', distance: '20', unit: 'meters', type: 'sprint_speed' }).volume, 16);
  assert.equal(volumeOf({ sets: '2', distance: '1000', unit: 'meters', type: 'endurance' }).volume, 200);
  assert.equal(volumeOf({ sets: '3', reps: '30', unit: 'sec', type: 'isometric_tendon' }).volume, 9);
  assert.equal(volumeOf({ sets: '1', reps: '10', unit: 'min', type: 'mobility' }).volume, 60);
  assert.equal(volumeOf({ sets: '', reps: '', unit: 'reps' }).volume, 0);
  assert.equal(volumeOf({ sets: '3', reps: '10/side', unit: 'reps' }).volume, 30);
});

test('stress = volume × tier weight', () => {
  assert.equal(drillStress({ title: 'Back Squat', type: 'max_strength_lower', sets: 4, reps: 5, percentage: 85 }), Math.round(20 * LOAD_CONFIG.tierWeight[4]));
});

const plain = (stress, tier) => ({ title: 'Generic', type: 'max_strength_lower', sets: 1, reps: stress / LOAD_CONFIG.tierWeight[tier], tier, unit: 'reps' });

test('day classification edges', () => {
  assert.equal(classifyDay([]).zone, 'REST');
  assert.equal(classifyDay([plain(99, 3)]).zone, 'LOW');
  assert.equal(classifyDay([plain(100, 3)]).zone, 'MEDIUM');
  assert.equal(classifyDay([plain(218, 3)]).zone, 'MEDIUM');
  assert.equal(classifyDay([plain(220, 3)]).zone, 'HIGH');
  assert.equal(classifyDay([plain(70, 4)]).zone, 'MEDIUM'); // 70 neural, under 80
  assert.equal(classifyDay([plain(80, 5)]).zone, 'HIGH');   // 80 neural
});

test('day totals count contacts and sprint metres', () => {
  const l = dayLoad([
    { title: 'Pogo', type: 'elasticity_plyo', sets: 3, reps: 20, unit: 'jumps' },
    { title: 'Flying 20', type: 'sprint_speed', sets: 4, distance: 20, unit: 'meters' },
  ]);
  assert.equal(l.contacts, 60);
  assert.equal(l.sprintM, 80);
});

test('week zone is uncoupled from the current week', () => {
  assert.equal(weekZone(500, []).zone, null);
  assert.equal(weekZone(700, [1000, 1000, 1000, 1000]).label, 'Deload');
  assert.equal(weekZone(1000, [1000, 1000, 1000, 1000]).label, 'Normal');
  assert.equal(weekZone(1400, [1000, 1000, 1000, 1000]).label, 'High');
});

test('free-text numbers: ranges, per-side, dashes, empty', () => {
  assert.equal(num('8-10'), 9);
  assert.equal(num('8–10'), 9);
  assert.equal(num('10/side'), 10);
  assert.equal(num('-'), 0);
  assert.equal(num(''), 0);
  assert.equal(num(undefined), 0);
  assert.equal(num('max'), 0);
  assert.equal(num('2.5'), 2.5);
});

test('unit edge cases', () => {
  // range reps
  assert.equal(volumeOf({ sets: '3', reps: '8-10', unit: 'reps' }).volume, 27);
  // reps "-" on a strength drill falls back to 5 reps
  assert.equal(volumeOf({ sets: '3', reps: '-', unit: 'reps' }).volume, 15);
  // metres: distance wins over reps, unit aliases and upper case work
  assert.equal(volumeOf({ sets: '3', reps: '5', distance: '30', unit: 'M', type: 'sprint_speed' }).raw, 90);
  assert.equal(volumeOf({ sets: '', distance: '400', unit: 'meters', type: 'endurance' }).raw, 400);
  assert.equal(volumeOf({ sets: '', reps: '', distance: '', unit: 'meters' }).volume, 0);
  // seconds and minutes: raw matches the volume that was counted
  assert.deepEqual(volumeOf({ sets: '2', reps: '', unit: 'SEC', type: 'isometric_tendon' }), { volume: 2, kind: 'time', raw: 20 });
  assert.equal(volumeOf({ sets: '1', reps: '20', unit: 'mins' }).raw, 1200);
  // jumps count as foot contacts
  assert.deepEqual(volumeOf({ sets: '4', reps: '10', unit: 'jumps', type: 'elasticity_plyo' }), { volume: 40, kind: 'contacts', raw: 40 });
  assert.equal(dayLoad([{ title: 'x', sets: '-', reps: '-', unit: 'jumps' }]).stress, 0);
});

const DAYS = ['Sat', 'Sun', 'Mon'];
const sched = {
  Sat: [{ title: 'Back Squat', type: 'max_strength_lower', sets: 4, reps: 5, percentage: 88 }],
  Sun: [{ title: 'Pogo', type: 'elasticity_plyo', sets: 3, reps: 20, unit: 'jumps' }],
};

test('weekTotals = sum of the day footers', () => {
  const w = weekTotals(sched, DAYS);
  const sumDays = DAYS.reduce((s, d) => s + dayLoad(sched[d] || []).stress, 0);
  assert.equal(w.stress, sumDays);
  assert.equal(w.perDay.length, 3);
  assert.equal(w.perDay[2].zone, 'REST');
  assert.equal(w.counts.REST, 1);
  assert.equal(w.contacts, 60);
  assert.equal(w.sets, 7);
  assert.equal(w.cnsPct + w.structPct, 100);
  assert.equal(w.cnsPct, Math.round((dayLoad(sched.Sat).stress / sumDays) * 100));
  const empty = weekTotals({}, DAYS);
  assert.equal(empty.stress, 0);
  assert.equal(empty.cnsPct, 0);
  assert.equal(empty.structPct, 0);
});

test('weeklyStressFromRows puts each date in the right week (time-zone / DST safe)', () => {
  const day = [{ title: 'Back Squat', type: 'max_strength_lower', sets: 1, reps: 10, tier: 2 }]; // 10 pts
  const rows = [
    { workout_date: '2026-03-21', drills: day }, // first day → week 0
    { workout_date: '2026-03-27', drills: day }, // last day of week 0
    { workout_date: '2026-03-28', drills: day }, // week 1 (crosses the March summer-time change)
    { workout_date: '2026-04-17', drills: day }, // last day of week 3
    { workout_date: '2026-04-18', drills: day }, // outside
    { workout_date: '2026-03-20', drills: day }, // before
    { workout_date: '2026-03-30T00:00:00+02:00', drills: null },
    { workout_date: null, drills: day },
  ];
  assert.deepEqual(weeklyStressFromRows(rows, '2026-03-21', 4), [20, 10, 0, 10]);
  assert.deepEqual(weeklyStressFromRows(rows, 'bad', 4), [0, 0, 0, 0]);
});
