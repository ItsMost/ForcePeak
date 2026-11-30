import { Dumbbell, HeartPulse, MoveUp, Shield, Target, Wind, Zap, Footprints, Timer } from 'lucide-react';

/* ---------- categories: 9 families, each split into sub-groups ---------- */
export const FAMILIES = {
  lower: { label: 'Strength lower', icon: Dumbbell, subs: ['Squat pattern', 'Hinge', 'Single-leg', 'Posterior chain'] },
  upper: { label: 'Strength upper', icon: Dumbbell, subs: ['Horizontal push', 'Vertical push', 'Horizontal pull', 'Vertical pull'] },
  power: { label: 'RFD & power', icon: Zap, subs: ['Olympic lifts', 'Olympic pulls', 'Loaded jumps', 'Med ball'] },
  plyo: { label: 'Plyometrics', icon: MoveUp, subs: ['Extensive (low)', 'Intensive (medium)', 'Shock (high)', 'Single-leg'] },
  speed: { label: 'Sprint & speed', icon: Wind, subs: ['Acceleration', 'Max velocity', 'Change of direction', 'Approach jumps'] },
  iso: { label: 'Isometrics', icon: Target, subs: ['Yielding', 'Overcoming', 'Tendon holds'] },
  core: { label: 'Trunk & core', icon: Shield, subs: ['Anti-extension', 'Anti-rotation', 'Anti-lateral flexion', 'Rotational power', 'Carries'] },
  prehab: { label: 'Prehab & mobility', icon: HeartPulse, subs: ['Hamstring', 'Groin', 'Foot & shin', 'Shoulder', 'Mobility'] },
  cond: { label: 'Conditioning', icon: Footprints, subs: ['Tempo runs', 'Intervals', 'Aerobic base'] },
} as const;
export type Fam = keyof typeof FAMILIES;
export const TimerIcon = Timer;

/** unit decides how volume is counted: reps, contacts (plyo), m (sprint/run), s (holds) */
export type Unit = 'reps' | 'contacts' | 'm' | 's';
/** tier = how hard on the nervous system / tissues, 1 (very light) to 5 (maximal) */
export type LibItem = { fam: Fam; sub: string; name: string; sets: number; reps: number; unit: Unit; tier: 1 | 2 | 3 | 4 | 5; rest?: string; desc?: string };

export const LIB: LibItem[] = [
  { fam: 'lower', sub: 'Squat pattern', name: 'Back Squat', sets: 4, reps: 5, unit: 'reps', tier: 4, rest: '3 min', desc: '80–85% 1RM, fast up.' },
  { fam: 'lower', sub: 'Squat pattern', name: 'Front Squat', sets: 3, reps: 5, unit: 'reps', tier: 3, rest: '2 min' },
  { fam: 'lower', sub: 'Squat pattern', name: 'Heavy Quarter Pin Squat', sets: 4, reps: 3, unit: 'reps', tier: 5, rest: '3 min', desc: '90%+ of quarter-squat max.' },
  { fam: 'lower', sub: 'Hinge', name: 'Trap Bar Deadlift', sets: 4, reps: 3, unit: 'reps', tier: 4, rest: '3 min' },
  { fam: 'lower', sub: 'Hinge', name: 'Romanian Deadlift', sets: 3, reps: 8, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'lower', sub: 'Single-leg', name: 'Rear-Foot Elevated Split Squat', sets: 3, reps: 6, unit: 'reps', tier: 3, rest: '2 min' },
  { fam: 'lower', sub: 'Single-leg', name: 'Single-Leg RDL', sets: 3, reps: 8, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'lower', sub: 'Posterior chain', name: 'Hip Thrust', sets: 3, reps: 8, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'upper', sub: 'Horizontal push', name: 'Bench Press', sets: 4, reps: 5, unit: 'reps', tier: 3, rest: '2 min' },
  { fam: 'upper', sub: 'Vertical push', name: 'Overhead DB Press', sets: 3, reps: 8, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'upper', sub: 'Horizontal pull', name: 'Chest-Supported Row', sets: 3, reps: 10, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'upper', sub: 'Vertical pull', name: 'Weighted Pull-ups', sets: 4, reps: 5, unit: 'reps', tier: 3, rest: '2 min' },
  { fam: 'power', sub: 'Olympic lifts', name: 'Hang Power Clean', sets: 5, reps: 3, unit: 'reps', tier: 4, rest: '2 min' },
  { fam: 'power', sub: 'Olympic pulls', name: 'Clean Pull from Blocks', sets: 4, reps: 3, unit: 'reps', tier: 3, rest: '2 min' },
  { fam: 'power', sub: 'Loaded jumps', name: 'Trap Bar Jump', sets: 4, reps: 4, unit: 'reps', tier: 4, rest: '2 min', desc: '20–30% of deadlift max.' },
  { fam: 'power', sub: 'Med ball', name: 'Med Ball Scoop Toss', sets: 4, reps: 5, unit: 'reps', tier: 3, rest: '90 s' },
  { fam: 'power', sub: 'Med ball', name: 'Rotational Med Ball Slam', sets: 3, reps: 6, unit: 'reps', tier: 2, rest: '60 s' },
  { fam: 'plyo', sub: 'Extensive (low)', name: 'Pogo Hops', sets: 3, reps: 20, unit: 'contacts', tier: 1, rest: '60 s' },
  { fam: 'plyo', sub: 'Extensive (low)', name: 'A-Skips', sets: 3, reps: 20, unit: 'contacts', tier: 1, rest: '60 s' },
  { fam: 'plyo', sub: 'Intensive (medium)', name: 'Hurdle Hops', sets: 4, reps: 5, unit: 'contacts', tier: 3, rest: '90 s' },
  { fam: 'plyo', sub: 'Intensive (medium)', name: 'Continuous Lateral Bounds', sets: 3, reps: 8, unit: 'contacts', tier: 3, rest: '90 s' },
  { fam: 'plyo', sub: 'Shock (high)', name: 'Depth Jump', sets: 4, reps: 5, unit: 'contacts', tier: 5, rest: '2 min', desc: 'Short ground contact, max height.' },
  { fam: 'plyo', sub: 'Shock (high)', name: 'Drop Jump 45 cm', sets: 3, reps: 5, unit: 'contacts', tier: 5, rest: '2 min' },
  { fam: 'plyo', sub: 'Single-leg', name: 'Single-Leg Hurdle Hop', sets: 3, reps: 4, unit: 'contacts', tier: 4, rest: '2 min' },
  { fam: 'speed', sub: 'Acceleration', name: 'Sled Sprint 20 m', sets: 5, reps: 20, unit: 'm', tier: 4, rest: '2 min' },
  { fam: 'speed', sub: 'Acceleration', name: 'Block Starts 10 m', sets: 6, reps: 10, unit: 'm', tier: 4, rest: '2 min' },
  { fam: 'speed', sub: 'Max velocity', name: 'Flying 20 m', sets: 4, reps: 20, unit: 'm', tier: 5, rest: '4 min' },
  { fam: 'speed', sub: 'Change of direction', name: '5-10-5 Shuttle', sets: 4, reps: 20, unit: 'm', tier: 4, rest: '2 min' },
  { fam: 'speed', sub: 'Approach jumps', name: 'Full Approach Jump', sets: 6, reps: 1, unit: 'contacts', tier: 5, rest: '90 s' },
  { fam: 'iso', sub: 'Yielding', name: 'Spanish Squat Iso', sets: 3, reps: 30, unit: 's', tier: 2, rest: '60 s' },
  { fam: 'iso', sub: 'Overcoming', name: 'Overcoming Isometric Push', sets: 4, reps: 5, unit: 's', tier: 4, rest: '90 s', desc: 'Max effort into fixed pins.' },
  { fam: 'iso', sub: 'Tendon holds', name: 'Single-Leg Calf Iso', sets: 3, reps: 45, unit: 's', tier: 2, rest: '45 s' },
  { fam: 'core', sub: 'Anti-extension', name: 'Dead Bug', sets: 3, reps: 10, unit: 'reps', tier: 1, rest: '45 s' },
  { fam: 'core', sub: 'Anti-rotation', name: 'Pallof Press', sets: 3, reps: 10, unit: 'reps', tier: 1, rest: '45 s' },
  { fam: 'core', sub: 'Anti-lateral flexion', name: 'Side Plank', sets: 3, reps: 30, unit: 's', tier: 1, rest: '30 s' },
  { fam: 'core', sub: 'Rotational power', name: 'Landmine Rotation', sets: 3, reps: 8, unit: 'reps', tier: 2, rest: '60 s' },
  { fam: 'core', sub: 'Carries', name: 'Heavy Farmer’s Carry', sets: 3, reps: 40, unit: 'm', tier: 2, rest: '90 s' },
  { fam: 'prehab', sub: 'Hamstring', name: 'Nordic Curl', sets: 3, reps: 5, unit: 'reps', tier: 2, rest: '90 s' },
  { fam: 'prehab', sub: 'Groin', name: 'Copenhagen Plank', sets: 3, reps: 20, unit: 's', tier: 1 },
  { fam: 'prehab', sub: 'Foot & shin', name: 'Tibialis Raises', sets: 2, reps: 15, unit: 'reps', tier: 1 },
  { fam: 'prehab', sub: 'Shoulder', name: 'Band External Rotation', sets: 2, reps: 15, unit: 'reps', tier: 1 },
  { fam: 'prehab', sub: 'Mobility', name: 'Deep Squat + T-Spine Rotation', sets: 2, reps: 6, unit: 'reps', tier: 1 },
  { fam: 'cond', sub: 'Tempo runs', name: 'Tempo 100 m @ 70%', sets: 10, reps: 100, unit: 'm', tier: 1, rest: '45 s walk' },
  { fam: 'cond', sub: 'Intervals', name: 'Bike Intervals 30/30', sets: 8, reps: 30, unit: 's', tier: 3, rest: '30 s' },
  { fam: 'cond', sub: 'Aerobic base', name: 'Easy Run 1 km', sets: 2, reps: 1000, unit: 'm', tier: 1 },
];

/* ---------- load model ----------
   Planned stress points = volume × tier weight.
   volume: reps → sets×reps; contacts → sets×contacts; sprint metres → m/5; other metres and seconds → /10.
   tier weight rises steeply because high-intensity work costs far more recovery. */
export const TIER_W = [0, 0.5, 1, 2, 3.5, 5];
export type Ex = LibItem & { id: string; note?: string; done?: boolean };
export const volume = (e: { sets: number; reps: number; unit: Unit; fam?: string }) =>
  e.unit === 'm' && e.fam === 'speed' ? (e.sets * e.reps) / 5 : e.unit === 'm' || e.unit === 's' ? (e.sets * e.reps) / 10 : e.sets * e.reps;
export const exStress = (e: Ex | LibItem) => Math.round(volume(e) * TIER_W[e.tier]);

export type Zone = 'High' | 'Medium' | 'Low' | 'Rest';
export const ZONE_STYLE: Record<Zone, { dot: string; soft: string; text: string; label: string }> = {
  High: { dot: 'bg-[#E5484D]', soft: 'bg-[#E5484D]/12', text: 'text-[#C62A2F] dark:text-[#FF8589]', label: 'High' },
  Medium: { dot: 'bg-[#F5A524]', soft: 'bg-[#F5A524]/15', text: 'text-[#A35200] dark:text-[#FFCA72]', label: 'Medium' },
  Low: { dot: 'bg-[#30A46C]', soft: 'bg-[#30A46C]/12', text: 'text-[#18794E] dark:text-[#4CC38A]', label: 'Low' },
  Rest: { dot: 'bg-foreground/25', soft: 'bg-muted', text: 'text-muted-foreground', label: 'Rest' },
};

export function dayStats(items: Ex[]) {
  const stress = items.reduce((s, e) => s + exStress(e), 0);
  const neural = items.filter((e) => e.tier >= 4).reduce((s, e) => s + exStress(e), 0);
  const contacts = items.filter((e) => e.unit === 'contacts').reduce((s, e) => s + e.sets * e.reps, 0);
  const sprint = items.filter((e) => e.fam === 'speed' && e.unit === 'm').reduce((s, e) => s + e.sets * e.reps, 0);
  const run = items.filter((e) => e.fam === 'cond' && e.unit === 'm').reduce((s, e) => s + e.sets * e.reps, 0);
  const heavy = items.filter((e) => (e.fam === 'lower' || e.fam === 'upper' || e.fam === 'power') && e.tier >= 4).reduce((s, e) => s + e.sets * e.reps, 0);
  return { stress, neural, contacts, sprint, run, heavy };
}

/** Auto day type: High if the day carries a real neural dose, Low if it is mostly restorative. */
export const DAY_HIGH = 220, DAY_LOW = 100;
export function classifyDay(items: Ex[]): { zone: Zone; why: string } {
  if (!items.length) return { zone: 'Rest', why: 'No training planned.' };
  const s = dayStats(items);
  if (s.stress >= DAY_HIGH || s.neural >= 80) return { zone: 'High', why: `${s.stress} stress points, ${s.neural} from high-intensity work (tier 4–5).` };
  if (s.stress < DAY_LOW && s.neural < 30) return { zone: 'Low', why: `Only ${s.stress} stress points, mostly low-intensity work.` };
  return { zone: 'Medium', why: `${s.stress} stress points. Medium days blur recovery: push it up to High or strip it to Low.` };
}

/** Week zone vs the previous 4 weeks (uncoupled: this week is not part of the baseline). */
export function weekZone(ratio: number): { zone: Zone; label: string } {
  if (ratio < 0.8) return { zone: 'Low', label: 'Deload' };
  if (ratio <= 1.3) return { zone: 'Medium', label: 'Normal' };
  return { zone: 'High', label: 'High' };
}

export const unitLabel = (u: Unit, n: number) => (u === 'reps' ? `${n}` : u === 'contacts' ? `${n} ct` : u === 'm' ? `${n} m` : `${n} s`);
