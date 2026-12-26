/**
 * Works out the days that a program writes, before anything is written.
 * A program week always runs Saturday to Friday.
 */
export const WEEK_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const toDateStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDate = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

/** Saturday of the week that holds this 'YYYY-MM-DD' date. */
export const saturdayOf = (dateStr) => { const d = parseDate(dateStr); return addDays(d, -((d.getDay() + 1) % 7)); };

/** Today if it is a Saturday, otherwise the next one: a new program never starts on days already gone. */
export const nextSaturdayStr = (from = new Date()) => toDateStr(addDays(from, (6 - from.getDay() + 7) % 7));

export const saturdayLabel = (dateStr) => (dateStr
  ? saturdayOf(dateStr).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  : '');

let counter = 0;
const newId = (prefix) => `${prefix}-${Date.now()}-${(counter += 1)}-${Math.random().toString(36).slice(2, 8)}`;

/** Rows for every day of the given program weeks. */
export function programRows({ athleteId, weeks, start, idPrefix }) {
  const rows = [];
  (weeks || []).forEach((week, w) => {
    const template = week?.drills || {};
    WEEK_DAYS.forEach((day, d) => {
      const drills = Array.isArray(template) ? template : template[day] || [];
      rows.push({
        athlete_id: athleteId,
        workout_date: toDateStr(addDays(start, w * 7 + d)),
        workout_title: week?.title || 'Block Workout',
        drills: drills.map((drill) => ({ ...drill, id: newId(idPrefix) })),
      });
    });
  });
  return rows;
}

/** One row per date (the later program wins), because one upsert may not hold the same day twice. */
export const oneRowPerDate = (rows) => [...new Map(rows.map((r) => [r.workout_date, r])).values()];

const isWritten = (r) => (r?.drills || []).length > 0 || !!(r?.workout_title || '').trim();

/**
 * A phase that is only a name fills EMPTY days: a day that already has exercises or a title,
 * or that a program in the same plan writes, is left alone.
 */
export function phaseNameRows({ athleteId, title, start, weeksCount, existing, planned }) {
  const taken = new Set([...existing.filter(isWritten), ...planned].map((r) => r.workout_date));
  const rows = [];
  for (let i = 0; i < weeksCount * 7; i += 1) {
    const date = toDateStr(addDays(start, i));
    if (!taken.has(date)) rows.push({ athlete_id: athleteId, workout_date: date, workout_title: title, drills: [] });
  }
  return rows;
}
