import { supabase } from '../supabaseClient';
import { createDaySaver } from './daySaver.js';

/** The one saver used by the whole app, so every write to a day goes through the same line. */
export const workoutSaver = createDaySaver({
  upsert: (payload) => supabase.from('agilitylap_workouts').upsert(payload, { onConflict: 'athlete_id,workout_date' }),
  storage: window.localStorage,
  isOffline: () => navigator.onLine === false,
});
