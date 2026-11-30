import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, X } from 'lucide-react';
import { classifyDay, ZONE_UI } from './loadModel';

const MAX_SET_BUTTONS = 12;
const restSeconds = (rest) => {
  const t = String(rest || '').toLowerCase();
  const clock = t.match(/(\d+)\s*:\s*(\d{1,2})/); // "1:30" = 90 s
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const n = parseFloat(t.replace(/^[^\d.]+/, ''));
  if (!n) return 0;
  return /min|m\b|'/.test(t) && !/sec|s\b/.test(t) ? Math.round(n * 60) : Math.round(n);
};

/**
 * Preview of the athlete's phone screen for today's session.
 * Coach-side preview only: ticks and the timer live in this component and are never saved.
 */
export default function AthleteScreenPreview({ open, onClose, athlete, days, schedule, dayTitles, weekDatesFull }) {
  const todayStr = new Date().toDateString();
  const todayIdx = Math.max(0, weekDatesFull?.findIndex((d) => d && d.toDateString() === todayStr) ?? -1);
  const [dayIdx, setDayIdx] = useState(todayIdx);
  // Open on today's tab each time the preview is opened (the component stays mounted while closed).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDayIdx(todayIdx);
  }
  const [done, setDone] = useState({});
  const [timer, setTimer] = useState({ left: 0, on: false });

  useEffect(() => {
    if (!timer.on || timer.left <= 0) return undefined;
    const t = setTimeout(() => setTimer((x) => ({ left: x.left - 1, on: x.left > 1 })), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  if (!open) return null;
  const dayKey = days[dayIdx];
  const drills = schedule[dayKey] || [];
  const { zone } = classifyDay(drills);
  const z = ZONE_UI[zone];
  const setCount = (d) => Math.min(Math.max(parseInt(d.sets, 10) || 1, 1), MAX_SET_BUTTONS);
  const drillKey = (d, i) => d.id ?? `${dayKey}-${i}`;
  const totalSets = drills.reduce((s, d) => s + setCount(d), 0);
  const doneSets = drills.reduce((s, d, i) => s + Math.min(done[drillKey(d, i)] || 0, setCount(d)), 0);
  const date = weekDatesFull?.[dayIdx];

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/50 p-4 print:hidden" onClick={onClose} dir="ltr">
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute -right-3 -top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white text-neutral-900 shadow-lg"><X className="h-4 w-4" /></button>
        <div className="w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-[40px] border-[10px] border-neutral-900 bg-[#F5F5F5] text-neutral-900 shadow-2xl">
          <div className="max-h-[80vh] overflow-y-auto px-5 pb-6 pt-5">
            <p className="text-center text-[10px] font-bold uppercase tracking-wider text-neutral-400">Preview · nothing here is saved</p>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-neutral-500">Hi {(athlete?.name || 'Athlete').split(' ')[0]}</p>
                <p className="text-xl font-extrabold">{date ? date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) : dayKey}</p>
              </div>
            </div>
            <div className="mt-4 flex gap-1">
              {days.map((d, i) => {
                const zz = classifyDay(schedule[d] || []).zone;
                return (
                  <button key={d} type="button" onClick={() => setDayIdx(i)} className={`flex flex-1 flex-col items-center rounded-2xl py-2 ${i === dayIdx ? 'bg-neutral-900 text-white' : 'bg-white'}`}>
                    <span className="text-[10px] font-bold opacity-70">{d.slice(0, 2)}</span>
                    <span className="num text-sm font-semibold">{weekDatesFull?.[i]?.getDate() ?? i + 1}</span>
                    <span className={`mt-1 h-1.5 w-1.5 rounded-full ${ZONE_UI[zz].dot}`} />
                  </button>
                );
              })}
            </div>
            <div className="mt-4 rounded-3xl bg-neutral-900 p-5 text-white">
              <div className="flex items-center justify-between">
                <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold ${z.bg}`} style={{ color: z.bar }}><span className={`h-2 w-2 rounded-full ${z.dot}`} />{z.label} day</span>
                <span className="num text-xs opacity-70">{doneSets}/{totalSets} sets</span>
              </div>
              <p className="mt-3 text-2xl font-extrabold leading-tight" dir="auto">{dayTitles[dayKey] || 'Today’s session'}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }} /></div>
            </div>
            {timer.left > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-3xl bg-white p-4">
                <span className="text-sm font-bold">Rest</span>
                <span className="num text-3xl font-semibold">{Math.floor(timer.left / 60)}:{String(timer.left % 60).padStart(2, '0')}</span>
                <button type="button" onClick={() => setTimer((t) => ({ ...t, on: !t.on }))} aria-label="Pause or resume" className="grid h-10 w-10 place-items-center rounded-full bg-neutral-100">{timer.on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
              </div>
            )}
            {drills.length === 0 && <p className="mt-6 text-center text-sm text-neutral-500">Rest day. Nothing planned.</p>}
            <ol className="mt-3 space-y-2.5">
              {drills.map((d, i) => {
                const sets = setCount(d);
                const key = drillKey(d, i);
                const n = done[key] || 0;
                const finished = n >= sets;
                const amount = d.unit === 'meters' ? `${d.distance || d.reps || ''} m` : `${d.reps || ''} ${d.unit && d.unit !== 'reps' ? d.unit : ''}`;
                return (
                  <li key={key} className={`rounded-3xl p-4 ${finished ? 'bg-white/60' : 'bg-white'}`}>
                    <div className="flex items-start gap-3">
                      <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neutral-100 text-xs font-bold">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className={`font-bold ${finished ? 'text-neutral-400 line-through' : ''}`} dir="auto">{d.title || 'Exercise'}</p>
                        <p className="num text-sm text-neutral-500">{sets} × {amount}{d.rest ? ` · rest ${d.rest}` : ''}</p>
                        {d.details && <p className="mt-1 text-xs text-neutral-600" dir="auto">{d.details}</p>}
                      </div>
                    </div>
                    <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(sets, 6)}, minmax(0, 1fr))` }}>
                      {Array.from({ length: sets }, (_, k) => (
                        <button key={k} type="button" aria-label={`Set ${k + 1}`}
                          onClick={() => { setDone((s) => ({ ...s, [key]: k < n ? k : k + 1 })); const sec = restSeconds(d.rest); if (k >= n && sec) setTimer({ left: sec, on: true }); }}
                          className={`num h-10 rounded-2xl text-sm font-bold ${k < n ? 'bg-neutral-900 text-white' : 'bg-neutral-100'}`}>
                          {k < n ? <Check className="mx-auto h-4 w-4" /> : k + 1}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
            <button type="button" className="mt-4 h-12 w-full rounded-full bg-neutral-900 text-sm font-bold text-white" onClick={onClose}>Finish and rate session</button>
          </div>
        </div>
      </div>
    </div>
  );
}
