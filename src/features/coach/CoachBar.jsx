import React, { useMemo } from 'react';
import { AlertTriangle, Activity, CalendarClock, CopyPlus, Gauge, MessageCircle, Smartphone, Stethoscope, Sun, Wrench } from 'lucide-react';
import { weekDayTypeWarnings } from './dayType';
import { acwrZone } from './load';
import { classifyDay, dayLoad, weekZone, ZONE_UI, LOAD_CONFIG } from './loadModel';

const chip = 'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold whitespace-nowrap';
const tone = {
  neutral: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
  ok: 'bg-[#30A46C]/12 text-[#18794E] dark:text-[#4CC38A]',
  warn: 'bg-[#F5A524]/15 text-[#A35200] dark:text-[#FFCA72]',
  danger: 'bg-[#E5484D]/12 text-[#C62A2F] dark:text-[#FF8589]',
};
const zoneChip = (zone) => `${chip} ${ZONE_UI[zone].bg} ${ZONE_UI[zone].text}`;
const btn = 'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold transition-colors whitespace-nowrap';

const fmtDate = (s) => new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * Week summary above the planner: High/Low/Rest rhythm, readiness, load/ACWR, injuries,
 * matches, plus the entry points to the coach tools.
 */
export default function CoachBar({ coach, days, schedule, prevWeekLoads = [], onOpenTools, onOpenProgression, onOpenToday, onWhatsApp, onShowLoadInfo, onOpenAthleteScreen }) {
  // Day types are worked out from the exercises (see loadModel.js); nothing is written back.
  const types = useMemo(() => Object.fromEntries(days.map(d => [d, classifyDay(schedule[d] || []).zone])), [days, schedule]);
  const counts = useMemo(() => {
    const c = { HIGH: 0, MEDIUM: 0, LOW: 0, REST: 0 };
    days.forEach(d => { c[types[d]]++; });
    return c;
  }, [days, types]);
  const totals = useMemo(() => days.reduce((a, d) => { const l = dayLoad(schedule[d] || []); return { stress: a.stress + l.stress, contacts: a.contacts + l.contacts, sets: a.sets + (schedule[d] || []).reduce((s, x) => s + (parseInt(x.sets, 10) || 0), 0) }; }, { stress: 0, contacts: 0, sets: 0 }), [days, schedule]);
  const week = weekZone(totals.stress, prevWeekLoads);
  const r = coach.readiness;
  const warnings = useMemo(() => {
    const w = weekDayTypeWarnings(days, types);
    if (totals.contacts > LOAD_CONFIG.contactsWarn) w.push(`${totals.contacts} foot contacts الأسبوع ده: كتير. الشائع حوالي 100–150 لكل رجل.`);
    if (r?.level === 'red' && counts.HIGH > 1) w.push(`اللاعب الـ CMJ بتاعه نازل وعنده ${counts.HIGH} أيام High.`);
    return w;
  }, [days, types, totals.contacts, r?.level, counts.HIGH]);

  if (!coach.enabled) return null;

  const zone = acwrZone(coach.load?.ratio);
  const weekEvents = (coach.myEvents || []).filter(e => e.event_date >= coach.weekStart && e.event_date <= coach.weekEnd);

  return (
    <section className="pf-card mx-2 md:mx-4 mt-3 mb-1 rounded-3xl px-3 py-2.5 print:hidden" dir="ltr">
      {coach.missing && (
        <p className="mb-2 text-[12px] font-bold text-amber-700 dark:text-amber-300" dir="rtl">
          أدوات الكابتن (الاختبارات، الـ RPE، الماتشات، الإصابات) هتشتغل بعد تطبيق ملف الجداول الجديد.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {/* Rhythm */}
        {['HIGH', 'MEDIUM', 'LOW', 'REST'].map(k => (
          <span key={k} className={zoneChip(k)} title="بيتحسب أوتوماتيك من تمارين اليوم">
            <span className={`h-2 w-2 rounded-full ${ZONE_UI[k].dot}`} />{ZONE_UI[k].label} <span className="num">{counts[k]}</span>
          </span>
        ))}
        <span className={`${chip} ${tone.neutral}`}>Planned <span className="num">{totals.sets}</span> sets</span>

        {/* Readiness */}
        {r?.level && (
          <span className={`${chip} ${r.level === 'red' ? tone.danger : r.level === 'yellow' ? tone.warn : tone.ok}`}
                title={`آخر CMJ ${r.latest?.value} cm مقابل متوسط ${r.baseline?.toFixed(1)} cm`}>
            <Activity className="w-3.5 h-3.5" /> CMJ {Number(r.latest?.value)} cm ({r.changePct > 0 ? '+' : ''}{r.changePct?.toFixed(1)}%)
          </span>
        )}

        {/* Load */}
        <button type="button" onClick={onShowLoadInfo} className={week.zone ? zoneChip(week.zone) : `${chip} ${tone.neutral}`}
              title="الحِمل المخطط = الحجم × درجة الشدة. اللون = الأسبوع ده ÷ متوسط الـ 4 أسابيع اللي قبله">
          <Gauge className="w-3.5 h-3.5" /> Load <span className="num">{totals.stress}</span>
          <span className="opacity-80">· {week.label}{week.ratio != null ? ` (${week.ratio.toFixed(2)})` : ''}</span>
        </button>
        {coach.weekActual > 0 && (
          <span className={`${chip} ${tone.neutral}`} title="sRPE = RPE × دقائق، مجموع الأسبوع">sRPE {Math.round(coach.weekActual)}</span>
        )}
        {zone && (
          <span className={`${chip} ${zone === 'danger' ? tone.danger : zone === 'warning' ? tone.warn : zone === 'low' ? tone.ok : tone.ok}`}
                title="ACWR: حِمل آخر 7 أيام ÷ متوسط آخر 4 أسابيع. 0.8–1.3 آمن، فوق 1.5 خطر">
            ACWR {coach.load.ratio.toFixed(2)}
          </span>
        )}

        {/* Matches this week */}
        {weekEvents.map(e => (
          <span key={e.id} className={`${chip} ${tone.warn}`} title={e.notes || ''}>
            <CalendarClock className="w-3.5 h-3.5" /> {e.title} · {fmtDate(e.event_date)}
          </span>
        ))}

        <span className="flex-1" />

        <button type="button" onClick={onOpenToday} className={`${btn} bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-200 dark:hover:bg-neutral-700`}>
          <Sun className="w-3.5 h-3.5" /> النهارده
        </button>
        <button type="button" onClick={onOpenAthleteScreen} className={`${btn} bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-200 dark:hover:bg-neutral-700`}>
          <Smartphone className="w-3.5 h-3.5" /> شاشة اللاعب
        </button>
        <button type="button" onClick={onOpenTools} className={`${btn} bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-200 dark:hover:bg-neutral-700`}>
          <Wrench className="w-3.5 h-3.5" /> أدوات اللاعب
        </button>
        <button type="button" onClick={onWhatsApp} className={`${btn} bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-200 dark:hover:bg-neutral-700`}>
          <MessageCircle className="w-3.5 h-3.5" /> واتساب
        </button>
        <button type="button" onClick={onOpenProgression} className={`${btn} bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200`}>
          <CopyPlus className="w-3.5 h-3.5" /> انسخ للأسبوع الجاي
        </button>
      </div>

      {(warnings.length > 0 || coach.activeNotes.length > 0 || r?.level === 'red') && (
        <div className="mt-2 flex flex-col gap-1" dir="rtl">
          {r?.level === 'red' && (
            <p className="flex items-center gap-1.5 text-[12px] font-bold text-red-600 dark:text-red-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> الـ CMJ نازل {Math.abs(r.changePct).toFixed(1)}% عن المتوسط: فكّر تخلي اليوم Low.
            </p>
          )}
          {warnings.map(w => (
            <p key={w} className="flex items-center gap-1.5 text-[12px] font-bold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {w}
            </p>
          ))}
          {coach.activeNotes.map(n => (
            <p key={n.id} className="flex items-center gap-1.5 text-[12px] font-bold text-red-600 dark:text-red-400">
              <Stethoscope className="w-3.5 h-3.5 shrink-0" /> {n.note}
              {n.restricted_keywords?.length > 0 && <span className="font-normal text-red-500/80">· ممنوع: {n.restricted_keywords.join('، ')}</span>}
              {n.end_date && <span className="font-normal text-red-500/80">· لحد {fmtDate(n.end_date)}</span>}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
