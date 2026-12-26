import React, { useState } from 'react';
import { AlertTriangle, CalendarClock, ClipboardCheck, Loader2, X } from 'lucide-react';
import { sessionLoad } from './load';
import { classifyDay, dayLoad, ZONE_UI } from './loadModel';
const addDays = (s, n) => { const d = new Date(`${s}T00:00:00`); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/**
 * Small row under each day title:
 *  - automatic High / Medium / Low / Rest badge worked out from the day's exercises (read-only:
 *    it never rewrites the title or anything else in the database)
 *  - match badge + warning if a High day is 1–2 days before a match
 *  - log button: RPE, minutes, today's CMJ
 */
export default function DayCoachTools({ coach, dateStr, drills = [], compact }) {
  const [open, setOpen] = useState(false);
  const { zone, why } = classifyDay(drills);
  const type = zone;
  const z = ZONE_UI[zone];
  // Bar fills at 350 points; the label shows the exact same number as the day footer.
  const stress = dayLoad(drills).stress;
  const pct = Math.min(stress / 350, 1) * 100;
  const events = coach.eventsByDate?.[dateStr] || [];
  const soonMatch = type === 'HIGH' && [1, 2].some(n => (coach.eventsByDate?.[addDays(dateStr, n)] || []).length);
  const log = coach.logsByDate?.[dateStr];
  const load = sessionLoad(log);

  return (
    <div className={`${compact ? 'mt-1.5' : 'mt-2'} print:hidden`} dir="ltr">
    <div className="flex flex-wrap items-center gap-1">
      <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold ${z.bg} ${z.text}`} title={`Auto: ${why}`}>
        <span className={`h-2 w-2 rounded-full ${z.dot}`} />{z.label}{drills.length > 0 && <span className="num opacity-80">{stress}</span>}
      </span>

      {events.map(e => (
        <span key={e.id} className="inline-flex h-6 items-center gap-1 rounded-full bg-neutral-900 px-2.5 text-[11px] font-bold text-white dark:bg-white dark:text-neutral-900" title={e.notes || ''}>
          <CalendarClock className="w-3 h-3" /> {e.title}
        </span>
      ))}
      {soonMatch && (
        <span className="inline-flex h-6 items-center gap-1 rounded-full bg-red-100 dark:bg-red-500/15 px-2.5 text-[11px] font-bold text-red-700 dark:text-red-300" title="يوم High قبل ماتش بيوم أو يومين">
          <AlertTriangle className="w-3 h-3" /> قبل ماتش
        </span>
      )}

      {coach.enabled && !coach.missing && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={!coach.canLog}
          className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors ${log ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-white dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white ring-1 ring-black/5 dark:ring-white/10'}`}
          title="سجّل RPE ومدة السيشن والـ CMJ"
        >
          <ClipboardCheck className="w-3 h-3" />
          {log ? `RPE ${log.rpe ?? '–'} · ${log.duration_min ?? '–'}′${load != null ? ` · ${Math.round(load)}` : ''}` : 'سجّل'}
        </button>
      )}

      {open && <LogDialog coach={coach} dateStr={dateStr} log={log} onClose={() => setOpen(false)} />}
    </div>
    {drills.length > 0 && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200/70 dark:bg-neutral-800"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: z.bar }} /></div>}
    </div>
  );
}

function LogDialog({ coach, dateStr, log, onClose }) {
  const [rpe, setRpe] = useState(log?.rpe ?? '');
  const [minutes, setMinutes] = useState(log?.duration_min ?? '');
  const [cmj, setCmj] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setBusy(true); setError('');
    const r = rpe === '' ? null : Number(rpe);
    const m = minutes === '' ? null : Number(minutes);
    if (r != null && (r < 0 || r > 10)) { setError('الـ RPE من 0 لـ 10'); setBusy(false); return; }
    if (r != null || m != null) {
      const res = await coach.saveLog(dateStr, { rpe: r, duration_min: m });
      if (res.error) { setError(res.error.message); setBusy(false); return; }
    }
    if (cmj !== '') {
      const res = await coach.addReadinessCmj(dateStr, Number(cmj));
      if (res.error) { setError(res.error.message); setBusy(false); return; }
    }
    setBusy(false);
    onClose();
  };

  const field = 'w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-neutral-900/30 dark:focus:ring-white/30';
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-800 p-5 shadow-2xl" onClick={e => e.stopPropagation()} dir="rtl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-black">تسجيل سيشن {new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</h3>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700" aria-label="إغلاق"><X className="w-4 h-4" /></button>
        </div>
        <label className="mb-1 block text-xs font-bold text-slate-500">RPE (0–10)</label>
        <input className={field} type="number" inputMode="decimal" min="0" max="10" step="0.5" value={rpe} onChange={e => setRpe(e.target.value)} />
        <label className="mb-1 mt-3 block text-xs font-bold text-slate-500">مدة السيشن (دقيقة)</label>
        <input className={field} type="number" inputMode="numeric" min="0" value={minutes} onChange={e => setMinutes(e.target.value)} />
        <label className="mb-1 mt-3 block text-xs font-bold text-slate-500">CMJ النهارده (cm) — اختياري</label>
        <input className={field} type="number" inputMode="decimal" min="0" step="0.1" value={cmj} onChange={e => setCmj(e.target.value)} placeholder="مثلاً 48.5" />
        {rpe !== '' && minutes !== '' && <p className="mt-2 text-xs text-slate-500">الحِمل: {Math.round(Number(rpe) * Number(minutes))} (RPE × دقائق)</p>}
        {error && <p className="mt-2 text-xs font-bold text-red-600">{error}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-full bg-neutral-100 dark:bg-neutral-700 py-2 text-xs font-bold">إلغاء</button>
          <button type="button" onClick={save} disabled={busy} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 py-2 text-xs font-bold text-white disabled:opacity-50">
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} حفظ
          </button>
        </div>
      </div>
    </div>
  );
}
