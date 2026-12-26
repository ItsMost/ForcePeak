import { supabase } from '../supabaseClient';
import { workoutSaver } from './workoutSaver.js';
import { oneRowPerDate } from './deployPlan.js';

/** An error whose message is meant for the coach. Nothing was written when it is thrown. */
export class DeployError extends Error {}

export const deployErrorText = (err) =>
  (err instanceof DeployError ? err.message : 'البرنامج متطبقش بسبب مشكلة في الاتصال. جرّب تاني.');

/** Edits still waiting on this device must reach the database first, or they would later overwrite the new program. */
export async function settlePendingEdits(athleteId) {
  await workoutSaver.sync();
  if (Object.keys(workoutSaver.unsavedFor(athleteId)).length) {
    throw new DeployError('فيه تعديلات للاعب ده لسه متحفظتش. اتأكد من النت وجرّب تاني.');
  }
}

/** Loads every program first, so a missing one stops the deploy before anything is written. */
export async function loadPrograms(wanted) {
  const ids = [...new Set(wanted.map((w) => w.id))];
  if (!ids.length) return new Map();
  const { data, error } = await supabase.from('agilitylap_programs').select('*').in('id', ids);
  if (error) throw error;
  const byId = new Map((data || []).map((p) => [String(p.id), p]));
  const lost = wanted.find((w) => !byId.get(String(w.id))?.weeks);
  if (lost) throw new DeployError(`البرنامج "${lost.name || lost.id}" مش موجود، فمفيش حاجة اتطبقت.`);
  return byId;
}

/** One request for all days: either every day is written or none. Resolves to false if only the calendar mark failed. */
export async function writeDeployment(rows, records) {
  const { error } = await supabase.from('agilitylap_workouts').upsert(oneRowPerDate(rows), { onConflict: 'athlete_id,workout_date' });
  if (error) throw error;
  const { error: recordError } = await supabase.from('periodization_deployments').insert(records);
  if (recordError) console.error('Program saved, calendar mark failed:', recordError);
  return !recordError;
}
