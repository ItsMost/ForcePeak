/**
 * Planned training load (read-only maths, never writes to the database).
 *
 *   stress points = volume × tier weight
 *   volume: reps → sets×reps · jumps (foot contacts) → sets×reps · sprint metres → sets×m÷5
 *           other metres → sets×m÷10 · seconds → sets×s÷10 · minutes → sets×min×6
 *   tier 1–5 = how hard the exercise is on the nervous system / tissues.
 *
 * Day type (High / Medium / Low / Rest) and the week zone are worked out from these numbers.
 * All tunable numbers live in LOAD_CONFIG.
 */
import { getUnifiedCategory } from '../../data/constants.js';

export const LOAD_CONFIG = {
  tierWeight: [0, 0.5, 1, 2, 3.5, 5],
  day: { high: 220, highNeural: 80, low: 100, lowNeural: 30 },
  week: { deload: 0.8, high: 1.3 },
  contactsWarn: 300,
};

/**
 * First number in a free-text field. A range ("8-10", "8–10") counts as its middle.
 * "10/side" → 10, "-" / "" / "max" → fallback.
 */
export const num = (v, fallback = 0) => {
  const s = String(v ?? '');
  const range = s.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (range) return (parseFloat(range[1]) + parseFloat(range[2])) / 2;
  const m = s.match(/\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : fallback;
};

const METRE_UNITS = new Set(['meters', 'meter', 'metres', 'metre', 'm']);
const SEC_UNITS = new Set(['sec', 's', 'secs', 'seconds', 'second']);
const MIN_UNITS = new Set(['min', 'mins', 'minutes', 'minute']);

const SUB_TIER = {
  // power
  olympic_derivatives: 4, loaded_jumps: 4, accelerated_ballistics: 3,
  // plyos
  extensive_pogo: 1, intensive_depth: 5, horizontal_bounds: 4, hurdle_complex: 3,
  // isometrics
  overcoming_iso: 4, yielding_iso: 2, patellar_achilles: 2,
  // speed
  acceleration_mechanics: 4, resisted_sprints: 4, max_velocity_wickets: 5, technical_drills: 1,
  // trunk
  rotational_power: 2, dynamic_rotational: 2,
  // added sub-groups
  single_leg_plyo: 4, change_of_direction: 4, approach_jumps: 5, tempo_conditioning: 1, posterior_chain: 2,
  hamstring_prehab: 2, groin_adductor: 1, foot_shin: 1,
};
const CAT_TIER = {
  max_strength_lower: 3, max_strength_upper: 2, rofd_ballistics: 4, elasticity_plyo: 3,
  isometric_tendon: 2, sprint_speed: 4, trunk_rotation: 1, prehab_mobility: 1,
};
const TITLE_TIER = [
  [/warm[\s-]?up|mobility|activation|stretch|foam|cool[\s-]?down/, 1],
  [/depth jump|drop jump|max velocity|flying|full approach|approach jump/, 5],
  [/pogo|a[\s-]?skip|b[\s-]?skip|tempo/, 1],
];

/** Intensity tier 1–5. An explicit `drill.tier` always wins. */
export function tierFor(drill) {
  if (!drill) return 1;
  const explicit = parseInt(drill.tier, 10);
  if (explicit >= 1 && explicit <= 5) return explicit;

  const title = `${drill.title || drill.name || ''}`.toLowerCase();
  for (const [re, t] of TITLE_TIER) if (re.test(title)) return t;

  const rawType = (drill.type || '').toLowerCase();
  if (['warmup', 'mobility', 'recovery'].includes(rawType)) return 1;
  if (rawType === 'endurance' || rawType === 'physical') return 2;

  const sub = (drill.subcategory || '').toLowerCase();
  if (SUB_TIER[sub]) return SUB_TIER[sub];

  const cat = getUnifiedCategory(drill);
  let tier = CAT_TIER[cat] ?? 2;
  if (cat === 'max_strength_lower' || cat === 'max_strength_upper') {
    const pct = num(drill.percentage);
    if (pct >= 92) tier = 5;
    else if (pct >= 85) tier = 4;
    else if (pct > 0 && pct < 70) tier = Math.max(1, tier - 1);
  }
  return tier;
}

/** Volume in "units" (see header) plus what kind of volume it is. */
export function volumeOf(drill) {
  const unit = String(drill?.unit || 'reps').trim().toLowerCase();
  const isMetres = METRE_UNITS.has(unit);
  let sets = num(drill.sets);
  let reps = num(drill.reps);
  if (sets === 0 && reps === 0 && !(isMetres && num(drill.distance) > 0)) return { volume: 0, kind: 'none', raw: 0 };
  if (sets === 0) sets = 1;
  const cat = getUnifiedCategory(drill);
  const rawType = (drill.type || '').toLowerCase();
  const isSprint = cat === 'sprint_speed' && rawType !== 'endurance';

  if (isMetres) {
    const metres = num(drill.distance) || reps;
    const total = sets * metres;
    return { volume: total / (isSprint ? 5 : 10), kind: isSprint ? 'sprint' : 'run', raw: total };
  }
  if (SEC_UNITS.has(unit)) { const s = reps || 10; return { volume: (sets * s) / 10, kind: 'time', raw: sets * s }; }
  if (MIN_UNITS.has(unit)) { const m = reps || 1; return { volume: sets * m * 6, kind: 'time', raw: sets * m * 60 }; }
  if (unit === 'jumps') return { volume: sets * (reps || 1), kind: 'contacts', raw: sets * (reps || 1) };
  if (reps === 0) reps = 5;
  const isPlyo = cat === 'elasticity_plyo';
  return { volume: sets * reps, kind: isPlyo ? 'contacts' : 'reps', raw: sets * reps };
}

export function drillStress(drill) {
  const { volume } = volumeOf(drill);
  return Math.round(volume * LOAD_CONFIG.tierWeight[tierFor(drill)]);
}

/** Everything the day footer and the summary bar need. */
export function dayLoad(drills = []) {
  const out = { stress: 0, neural: 0, contacts: 0, sprintM: 0, runM: 0, heavyReps: 0, drills: drills.length };
  for (const d of drills) {
    const s = drillStress(d);
    const t = tierFor(d);
    const v = volumeOf(d);
    out.stress += s;
    if (t >= 4) out.neural += s;
    if (v.kind === 'contacts') out.contacts += v.raw;
    if (v.kind === 'sprint') out.sprintM += v.raw;
    if (v.kind === 'run') out.runM += v.raw;
    const cat = getUnifiedCategory(d);
    if (t >= 4 && v.kind === 'reps' && ['max_strength_lower', 'max_strength_upper', 'rofd_ballistics'].includes(cat)) out.heavyReps += v.raw;
  }
  return out;
}

/** High / Medium / Low / Rest from the day's exercises. */
export function classifyDay(drills = []) {
  if (!drills.length) return { zone: 'REST', why: 'No training planned.' };
  const l = dayLoad(drills);
  const c = LOAD_CONFIG.day;
  if (l.stress >= c.high || l.neural >= c.highNeural) return { zone: 'HIGH', why: `${l.stress} load points, ${l.neural} from high-intensity work (tier 4–5).`, load: l };
  if (l.stress < c.low && l.neural < c.lowNeural) return { zone: 'LOW', why: `${l.stress} load points, mostly low-intensity work.`, load: l };
  return { zone: 'MEDIUM', why: `${l.stress} load points. Medium days blur recovery: push it to High or strip it to Low.`, load: l };
}

/** This week ÷ average of the previous weeks (the current week is NOT in the baseline). */
export function weekZone(thisWeek, previousWeeks = []) {
  const prev = previousWeeks.filter((v) => v > 0);
  if (!prev.length) return { zone: null, ratio: null, label: 'No history' };
  const base = prev.reduce((a, b) => a + b, 0) / prev.length;
  const ratio = thisWeek / base;
  const w = LOAD_CONFIG.week;
  if (ratio < w.deload) return { zone: 'LOW', ratio, base, label: 'Deload' };
  if (ratio <= w.high) return { zone: 'MEDIUM', ratio, base, label: 'Normal' };
  return { zone: 'HIGH', ratio, base, label: 'High' };
}

/**
 * Week totals from the planner schedule. Every screen that shows a weekly load number
 * (week bar, header, analytics, 4-week view, print) uses this, so they always agree.
 *   cnsPct    = share of stress from tier 4–5 work
 *   structPct = the rest
 */
export function weekTotals(schedule = {}, days = []) {
  const perDay = days.map((day) => {
    const drills = schedule?.[day] || [];
    const l = dayLoad(drills);
    const sets = drills.reduce((s, d) => s + (parseInt(d?.sets, 10) || 0), 0);
    return { day, ...l, sets, zone: classifyDay(drills).zone };
  });
  const sum = (k) => perDay.reduce((s, d) => s + d[k], 0);
  const stress = sum('stress');
  const neural = sum('neural');
  const cnsPct = stress > 0 ? Math.round((neural / stress) * 100) : 0;
  const counts = { HIGH: 0, MEDIUM: 0, LOW: 0, REST: 0 };
  perDay.forEach((d) => { counts[d.zone]++; });
  // Average %1RM of the exercises that have one (an intensity hint, not part of the load).
  const pcts = days.flatMap((day) => (schedule?.[day] || []).map((d) => parseInt(d?.percentage, 10)).filter((v) => v > 0));
  const avgPct = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
  return {
    perDay, counts, stress, neural,
    contacts: sum('contacts'), sprintM: sum('sprintM'), runM: sum('runM'), heavyReps: sum('heavyReps'), sets: sum('sets'),
    cnsPct, structPct: stress > 0 ? 100 - cnsPct : 0, avgPct,
  };
}

const utcDay = (dateStr) => {
  const [y, m, d] = String(dateStr || '').slice(0, 10).split('-').map(Number);
  return y && m && d ? Date.UTC(y, m - 1, d) / 86400000 : NaN;
};

/**
 * Sum planned stress of saved workout rows into `weeks` buckets of 7 days starting at
 * `startStr` (YYYY-MM-DD). Calendar maths in UTC, so time zones and summer time never move
 * a day into the wrong week. Rows outside the range are ignored.
 */
export function weeklyStressFromRows(rows = [], startStr, weeks = 4) {
  const out = Array(weeks).fill(0);
  const start = utcDay(startStr);
  if (Number.isNaN(start)) return out;
  (rows || []).forEach((r) => {
    const diff = utcDay(r?.workout_date) - start;
    if (Number.isNaN(diff) || diff < 0) return;
    const idx = Math.floor(diff / 7);
    if (idx < weeks) out[idx] += dayLoad(Array.isArray(r.drills) ? r.drills : []).stress;
  });
  return out;
}

/** Load-zone colours: the only colours in the app besides red for delete. */
export const ZONE_UI = {
  HIGH: { label: 'High', dot: 'bg-[#E5484D]', bg: 'bg-[#E5484D]/12', text: 'text-[#C62A2F] dark:text-[#FF8589]', bar: '#E5484D' },
  MEDIUM: { label: 'Medium', dot: 'bg-[#F5A524]', bg: 'bg-[#F5A524]/15', text: 'text-[#A35200] dark:text-[#FFCA72]', bar: '#F5A524' },
  LOW: { label: 'Low', dot: 'bg-[#30A46C]', bg: 'bg-[#30A46C]/12', text: 'text-[#18794E] dark:text-[#4CC38A]', bar: '#30A46C' },
  REST: { label: 'Rest', dot: 'bg-neutral-400', bg: 'bg-neutral-500/10', text: 'text-neutral-500', bar: '#a3a3a3' },
};
