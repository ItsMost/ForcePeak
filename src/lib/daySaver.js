/**
 * Saves workout days safely.
 *
 *  - One request at a time per athlete + date, newest version last, so a slow older request can
 *    never finish after a newer one.
 *  - A save that fails (or happens offline) waits in localStorage, under the same key as always.
 *  - An entry leaves that queue only when it, or a newer version of the same day, has been saved.
 *    Edits queued while a sync is running are never dropped.
 *
 * upsert(payload) must resolve to { error }.
 */
export const QUEUE_KEY = 'agilitylap_offline_queue';

const keyOf = (p) => `${p.athlete_id}|${p.workout_date}`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createDaySaver({ upsert, storage, isOffline = () => false }) {
  const lanes = new Map(); // key -> { current, next, idle }

  const readQueue = () => {
    const raw = storage.getItem(QUEUE_KEY);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      storage.setItem(`${QUEUE_KEY}_unreadable`, raw); // keep it, never throw work away
      return [];
    }
  };
  const writeQueue = (list) => storage.setItem(QUEUE_KEY, JSON.stringify(list));
  const queued = (key) => readQueue().find((item) => keyOf(item) === key) || null;
  const enqueue = (payload) => writeQueue([...readQueue().filter((item) => keyOf(item) !== keyOf(payload)), payload]);
  const removeIfUnchanged = (entry) => {
    if (entry) writeQueue(readQueue().filter((item) => !same(item, entry)));
  };

  async function send(key, lane, payload) {
    const older = queued(key); // whatever waits now is older than (or equal to) this payload
    lane.current = payload;
    try {
      const { error } = await upsert(payload);
      if (error) throw error;
      removeIfUnchanged(older);
      return 'saved';
    } catch (err) {
      console.error('Saving a workout day failed, kept on this device:', err);
      if (same(queued(key), older)) enqueue(payload); // unless a newer edit was queued meanwhile
      return 'queued';
    } finally {
      lane.current = null;
    }
  }

  async function drain(key, lane) {
    while (lane.next) {
      const job = lane.next;
      lane.next = null;
      job.resolve(await send(key, lane, job.payload));
    }
    lanes.delete(key);
  }

  /** Resolves to 'saved', 'queued' (kept on this device) or 'superseded' (a newer edit took over). */
  function save(payload) {
    const key = keyOf(payload);
    const lane = lanes.get(key);
    if (isOffline()) {
      if (lane?.next) { lane.next.resolve('superseded'); lane.next = null; }
      enqueue(payload);
      return Promise.resolve('queued');
    }
    return new Promise((resolve) => {
      if (lane) {
        lane.next?.resolve('superseded');
        lane.next = { payload, resolve };
        return;
      }
      const fresh = { current: null, next: { payload, resolve }, idle: null };
      lanes.set(key, fresh);
      fresh.idle = drain(key, fresh);
    });
  }

  let syncing = null;
  /** Sends everything in the queue. Resolves to { sent, left }. */
  function sync() {
    syncing ||= (async () => {
      let sent = 0;
      for (const item of readQueue()) {
        const key = keyOf(item);
        while (lanes.has(key)) await lanes.get(key).idle;
        if (!same(queued(key), item)) continue; // a newer edit already replaced it
        const result = await save({
          athlete_id: item.athlete_id,
          workout_date: item.workout_date,
          workout_title: item.workout_title,
          drills: item.drills,
          is_completed: item.is_completed || false,
        });
        if (result !== 'queued') sent += 1;
      }
      return { sent, left: readQueue().length };
    })().finally(() => { syncing = null; });
    return syncing;
  }

  /** Newest unsaved version of each day of one athlete: { [workout_date]: payload }. */
  function unsavedFor(athleteId) {
    const map = {};
    const add = (p) => { if (p && p.athlete_id === athleteId) map[p.workout_date] = p; };
    readQueue().forEach(add);
    lanes.forEach((lane, key) => {
      if (!queued(key)) add(lane.current);
      add(lane.next?.payload);
    });
    return map;
  }

  return { save, sync, unsavedFor, isBusy: () => lanes.size > 0, queueLength: () => readQueue().length };
}
