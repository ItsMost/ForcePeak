import React from 'react';
import { X } from 'lucide-react';
import { LOAD_CONFIG, ZONE_UI } from './loadModel';

/** Explains how the planned load, day type and week colour are worked out. */
export default function LoadInfoDialog({ open, onClose }) {
  if (!open) return null;
  const d = LOAD_CONFIG.day; const w = LOAD_CONFIG.week;
  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/40 p-4 print:hidden" onClick={onClose}>
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-neutral-900" onClick={(e) => e.stopPropagation()} dir="ltr">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold">How load is worked out</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-neutral-100 dark:bg-neutral-800"><X className="h-4 w-4" /></button>
        </div>
        <ol className="mt-4 space-y-3 text-sm leading-relaxed">
          <li><b>1 · Planned load.</b> Each exercise = volume × intensity tier. Volume is reps, foot contacts, sprint metres ÷ 5, other metres or seconds ÷ 10, minutes × 6. Tier 1–5 weights are {LOAD_CONFIG.tierWeight.slice(1).join(' · ')}, so one depth jump costs ten times a pogo hop.</li>
          <li><b>2 · Day type is automatic.</b> High = {d.high}+ points, or {d.highNeural}+ points from tier 4–5 work (sprints, shock plyos, heavy or Olympic lifts). Low = under {d.low} points and under {d.lowNeural} from tier 4–5. Anything in between is Medium, flagged because it blurs recovery.</li>
          <li><b>3 · Week colour.</b> This week ÷ the average of the previous 4 weeks (this week is not part of that average). Under {w.deload} = Deload, {w.deload}–{w.high} = Normal, over {w.high} = High.</li>
          <li><b>4 · Actual load.</b> Session RPE × minutes from the Log, to check the plan against what really happened.</li>
          <li><b>5 · Extra counters.</b> Foot contacts, sprint metres and heavy reps, because one number hides which tissue takes the hit.</li>
        </ol>
        <p className="mt-4 text-xs text-neutral-500">These numbers are a planning guide, not an injury predictor. Tune the tiers and thresholds in <code>loadModel.js</code> to your athletes.</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['HIGH', 'MEDIUM', 'LOW', 'REST'].map((k) => <span key={k} className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${ZONE_UI[k].bg} ${ZONE_UI[k].text}`}><span className={`h-2 w-2 rounded-full ${ZONE_UI[k].dot}`} />{ZONE_UI[k].label}</span>)}
        </div>
      </div>
    </div>
  );
}
