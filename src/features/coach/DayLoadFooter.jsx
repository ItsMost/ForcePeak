import React from 'react';
import { classifyDay, dayLoad, ZONE_UI } from './loadModel';

/** Load summary under a day: tinted with the day's zone colour. Display only. */
export default function DayLoadFooter({ drills = [], log = null, large = false }) {
  if (!drills.length) return null;
  const { zone } = classifyDay(drills);
  const z = ZONE_UI[zone];
  const l = dayLoad(drills);
  const srpe = log && log.rpe != null && log.duration_min != null ? Math.round(Number(log.rpe) * Number(log.duration_min)) : null;
  const cells = [
    ['Load', l.stress, true],
    ['Drills', l.drills],
    ['Contacts', l.contacts],
    l.sprintM ? ['Sprint', `${l.sprintM}m`] : l.runM ? ['Run', `${l.runM}m`] : ['sRPE', srpe ?? '—'],
  ];
  return (
    <div className={`daily-summary mt-3 grid grid-cols-4 gap-1 rounded-2xl ${z.bg} ${large ? 'p-3' : 'px-1 py-2'} text-center print:hidden`} dir="ltr">
      {cells.map(([k, v, main]) => (
        <div key={k} className="min-w-0">
          <p className="truncate text-[9px] font-bold uppercase tracking-wide text-neutral-500">{k}</p>
          <p className={`num truncate font-semibold ${large ? 'text-base' : 'text-[13px]'} ${main ? z.text : 'text-neutral-900 dark:text-neutral-100'}`}>{v}</p>
        </div>
      ))}
    </div>
  );
}
