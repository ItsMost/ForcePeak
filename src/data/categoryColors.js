/**
 * PEAK FORCE — data color coding, defined ONCE.
 *
 * These are the only places where many hues are allowed (exercise categories, superset groups,
 * periodization phases), because the color itself carries meaning. Redesign: categories are monochrome (icon + label); the only colours left are the load zones.
 * Other UI uses the tokens: pf-accent (black), pf-success, pf-warning,
 * pf-danger, pf-info — see tailwind.config.js.
 *
 * Class strings must stay literal (no string building) so Tailwind can find them.
 */

// Exercise categories (timeline cards). `icon` is a name resolved in TimelineCard.
export const CATEGORY_STYLES = {
  max_strength_lower: { label: 'MAX STRENGTH (LOWER)', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'dumbbell' },
  max_strength_upper: { label: 'MAX STRENGTH (UPPER)', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'dumbbell' },
  rofd_ballistics: { label: 'RFD & BALLISTICS', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  elasticity_plyo: { label: 'ELASTIC PLYOS', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  isometric_tendon: { label: 'ISOMETRICS & TENDON', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'target' },
  sprint_speed: { label: 'SPRINT & SPEED', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  trunk_rotation: { label: 'TRUNK & ROTATION', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'shield' },
  prehab_mobility: { label: 'PREHAB & MOBILITY', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'activity' },
  // Legacy aliases (older exercises)
  mobility: { label: 'MOBILITY', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'activity' },
  core: { label: 'CORE', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'shield' },
  isometric: { label: 'ISOMETRIC', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'target' },
  power: { label: 'POWER', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  plyometric: { label: 'PLYOMETRIC', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  strength: { label: 'STRENGTH', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'dumbbell' },
  speed: { label: 'SPEED', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'zap' },
  endurance: { label: 'ENDURANCE', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'activity' },
  physical: { label: 'PHYSICAL', color: 'text-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-600', bg: 'border-neutral-200 bg-neutral-50/60 dark:bg-white/[0.02]', icon: 'dumbbell' },
};

// Small colored dots (weekly stats legend).
export const EXERCISE_TYPE_DOTS = {
  max_strength_lower: { color: 'bg-neutral-500', label: 'Strength Lower' },
  max_strength_upper: { color: 'bg-neutral-500', label: 'Strength Upper' },
  rofd_ballistics: { color: 'bg-neutral-500', label: 'RFD & Power' },
  elasticity_plyo: { color: 'bg-neutral-500', label: 'Elastic Plyo' },
  isometric_tendon: { color: 'bg-neutral-500', label: 'Isometrics' },
  sprint_speed: { color: 'bg-neutral-500', label: 'Sprint & Speed' },
  trunk_rotation: { color: 'bg-neutral-500', label: 'Trunk & Core' },
  prehab_mobility: { color: 'bg-neutral-500', label: 'Prehab & Mobility' },
  // Legacy aliases
  power: { color: 'bg-neutral-500', label: 'Power' },
  plyometric: { color: 'bg-neutral-500', label: 'Plyometric' },
  strength: { color: 'bg-neutral-500', label: 'Strength' },
  core: { color: 'bg-neutral-500', label: 'Core' },
  speed: { color: 'bg-neutral-500', label: 'Speed' },
  mobility: { color: 'bg-neutral-500', label: 'Mobility' },
  isometric: { color: 'bg-neutral-500', label: 'Isometric' },
  endurance: { color: 'bg-neutral-500', label: 'Endurance' },
  physical: { color: 'bg-neutral-500', label: 'Physical' },
};

// Superset groups A–D on the timeline.
export const SUPERSET_STYLES = {
  A: { border: 'border-neutral-300 dark:border-neutral-700', bg: 'bg-neutral-500/[0.03] dark:bg-white/[0.02]', badge: 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900', text: 'text-neutral-700 dark:text-neutral-300', line: 'bg-neutral-400' },
  B: { border: 'border-neutral-300 dark:border-neutral-700', bg: 'bg-neutral-500/[0.03] dark:bg-white/[0.02]', badge: 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900', text: 'text-neutral-700 dark:text-neutral-300', line: 'bg-neutral-400' },
  C: { border: 'border-neutral-300 dark:border-neutral-700', bg: 'bg-neutral-500/[0.03] dark:bg-white/[0.02]', badge: 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900', text: 'text-neutral-700 dark:text-neutral-300', line: 'bg-neutral-400' },
  D: { border: 'border-neutral-300 dark:border-neutral-700', bg: 'bg-neutral-500/[0.03] dark:bg-white/[0.02]', badge: 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900', text: 'text-neutral-700 dark:text-neutral-300', line: 'bg-neutral-400' },
};

// Periodization phases (macro/meso blocks).
export const PHASE_COLORS = [
  { bg: 'bg-blue-500/15', border: 'border-blue-400', text: 'text-blue-600 dark:text-blue-400', hex: '#3b82f6', label: 'blue' },
  { bg: 'bg-violet-500/15', border: 'border-violet-400', text: 'text-violet-600 dark:text-violet-400', hex: '#8b5cf6', label: 'violet' },
  { bg: 'bg-emerald-500/15', border: 'border-emerald-400', text: 'text-emerald-600 dark:text-emerald-400', hex: '#10b981', label: 'emerald' },
  { bg: 'bg-amber-500/15', border: 'border-amber-400', text: 'text-amber-600 dark:text-amber-400', hex: '#f59e0b', label: 'amber' },
  { bg: 'bg-rose-500/15', border: 'border-rose-400', text: 'text-rose-600 dark:text-rose-400', hex: '#f43f5e', label: 'rose' },
  { bg: 'bg-cyan-500/15', border: 'border-cyan-400', text: 'text-cyan-600 dark:text-cyan-400', hex: '#06b6d4', label: 'cyan' },
];
