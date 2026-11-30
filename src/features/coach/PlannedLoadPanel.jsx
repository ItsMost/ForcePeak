import React from 'react';
import { classifyDay, dayLoad, weekZone, ZONE_UI, LOAD_CONFIG } from './loadModel';

/** Workload analytics block driven by the new planned-load model. Display only. */
export default function PlannedLoadPanel({ days, schedule, prevWeekLoads = [] }) {
  const perDay = days.map((d) => ({ day: d, ...dayLoad(schedule[d] || []), zone: classifyDay(schedule[d] || []).zone }));
  const total = perDay.reduce((s, d) => s + d.stress, 0);
  const contacts = perDay.reduce((s, d) => s + d.contacts, 0);
  const sprint = perDay.reduce((s, d) => s + d.sprintM, 0);
  const heavy = perDay.reduce((s, d) => s + d.heavyReps, 0);
  const week = weekZone(total, prevWeekLoads);
  const wz = week.zone ? ZONE_UI[week.zone] : ZONE_UI.REST;
  const bars = [...prevWeekLoads, total];
  const maxBar = Math.max(...bars, 1);
  const maxDay = Math.max(...perDay.map((d) => d.stress), 1);
  const pos = week.ratio != null ? Math.min(week.ratio / 2, 1) * 100 : null;

  return (
    <div className="space-y-5" dir="ltr">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[['Planned load', total], ['vs 4-wk avg', week.ratio != null ? week.ratio.toFixed(2) : '—'], ['Foot contacts', contacts], ['Sprint', `${sprint} m`]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-neutral-100 p-3.5 dark:bg-neutral-900">
            <p className="text-[11px] font-bold text-neutral-500">{k}</p>
            <p className="num mt-1 text-xl font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <div className={`rounded-2xl p-4 ${wz.bg}`}>
        <p className={`text-sm font-extrabold ${wz.text}`}>{week.zone ? `${week.label} week` : 'Not enough history yet for a week colour'}</p>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
          <span className="bg-[#30A46C]" style={{ width: `${(LOAD_CONFIG.week.deload / 2) * 100}%` }} />
          <span className="bg-[#F5A524]" style={{ width: `${((LOAD_CONFIG.week.high - LOAD_CONFIG.week.deload) / 2) * 100}%` }} />
          <span className="flex-1 bg-[#E5484D]" />
        </div>
        {pos != null && <div className="relative h-0"><span className="absolute -top-4 h-5 w-1.5 rounded-full bg-neutral-900 ring-2 ring-white dark:bg-white dark:ring-neutral-900" style={{ left: `calc(${pos}% - 3px)` }} /></div>}
        <div className="num mt-1.5 flex justify-between text-[11px] text-neutral-500"><span>0</span><span>{LOAD_CONFIG.week.deload}</span><span>{LOAD_CONFIG.week.high}</span><span>2.0</span></div>
        <p className="mt-2 text-xs text-neutral-500">This week ÷ average of the previous 4 weeks. Heavy reps this week: <span className="num font-bold">{heavy}</span>.</p>
      </div>

      {prevWeekLoads.length > 0 && (
        <div>
          <h4 className="text-xs font-black uppercase tracking-wider text-neutral-400">Planned load by week</h4>
          <div className="mt-3 flex h-36 items-end gap-2">
            {bars.map((v, i) => {
              const now = i === bars.length - 1;
              return (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="num text-[10px] text-neutral-500">{v}</span>
                  <span className="w-full rounded-xl" style={{ height: `${(v / maxBar) * 100}px`, minHeight: v ? 4 : 0, background: now ? wz.bar : 'rgb(163 163 163 / 0.45)' }} />
                  <span className="text-[10px] text-neutral-500">{now ? 'Now' : `W-${bars.length - 1 - i}`}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h4 className="text-xs font-black uppercase tracking-wider text-neutral-400">Load by day</h4>
        <div className="mt-3 space-y-2">
          {perDay.map((d) => (
            <div key={d.day} className="flex items-center gap-3 text-xs">
              <span className="w-10 font-bold uppercase">{d.day.slice(0, 3)}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900"><span className="block h-full rounded-full" style={{ width: `${(d.stress / maxDay) * 100}%`, background: ZONE_UI[d.zone].bar }} /></span>
              <span className="num w-10 text-right">{d.stress}</span>
              <span className={`inline-flex h-6 w-[76px] items-center justify-center gap-1 rounded-full text-[11px] font-bold ${ZONE_UI[d.zone].bg} ${ZONE_UI[d.zone].text}`}><span className={`h-1.5 w-1.5 rounded-full ${ZONE_UI[d.zone].dot}`} />{ZONE_UI[d.zone].label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
