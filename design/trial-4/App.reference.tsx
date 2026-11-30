import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDown, ArrowUp, BarChart3, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardPaste,
  Copy, Eye, FileText, GripVertical, Info, Layers, LayoutDashboard, Library as LibIcon, MessageCircle, Moon, NotebookPen, Plus,
  Redo2, Search, Smartphone, Sparkles, Sun, Trash2, Undo2, Wrench, X, AlertTriangle, Pause, Play,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  FAMILIES, LIB, type Ex, type Fam, type LibItem, type Zone, ZONE_STYLE, classifyDay, dayStats, exStress, weekZone, unitLabel, DAY_HIGH, DAY_LOW,
} from './data';

/* ================= sample data ================= */
type Day = { key: string; name: string; date: number; mon: string; focus: string; items: Ex[]; rpe?: number; mins?: number };
const DAY_TEMPLATES = [
  { name: 'Jump day (High)', items: ['Full Approach Jump', 'Depth Jump', 'Trap Bar Jump', 'Back Squat', 'Pallof Press'] },
  { name: 'Speed day (High)', items: ['Block Starts 10 m', 'Flying 20 m', 'Hang Power Clean', 'Nordic Curl'] },
  { name: 'Tempo + core (Low)', items: ['Tempo 100 m @ 70%', 'Dead Bug', 'Side Plank', 'Copenhagen Plank'] },
  { name: 'Prehab & mobility (Low)', items: ['Deep Squat + T-Spine Rotation', 'Tibialis Raises', 'Band External Rotation', 'Single-Leg Calf Iso'] },
];
const BLOCKS = [
  { name: 'Vertical Force', tag: 'Jump', weeks: 8 }, { name: 'Base Strength (Tier 1)', tag: 'Strength', weeks: 4 },
  { name: 'Elastic Deficit (3 day)', tag: 'Plyo', weeks: 4 }, { name: 'Reactive & Stiffness', tag: 'Plyo', weeks: 6 }, { name: 'Off-season gym', tag: 'General', weeks: 1 },
];
const ATHLETES = [
  { id: 'a1', name: 'Omar Sayed', group: 'Volleyball A', born: 2006, kg: 82, block: 'Vertical Force', pos: 'Week 3 of 8', status: 'Ready' },
  { id: 'a2', name: 'Farida Hatem', group: 'Volleyball A', born: 2011, kg: 57, block: 'Base Strength (Tier 1)', pos: 'Week 2 of 4', status: 'Ready' },
  { id: 'a3', name: 'Yasmin Saleh', group: 'Volleyball B', born: 2009, kg: 58, block: 'Elastic Deficit (3 day)', pos: 'Week 1 of 4', status: 'Fatigued' },
  { id: 'a4', name: 'Ziad Fathy', group: 'Sprinters', born: 2009, kg: 73, block: 'Reactive & Stiffness', pos: 'Week 4 of 6', status: 'Ready' },
  { id: 'a5', name: 'Hania Hany', group: 'Volleyball B', born: 2008, kg: 61, block: 'Off-season', pos: 'No active block', status: 'Ready' },
  { id: 'a6', name: 'Lara Naseh', group: 'Rehab', born: 2010, kg: 55, block: 'Off-season', pos: 'No active block', status: 'Rehab' },
];
const GROUPS = ['Volleyball A', 'Volleyball B', 'Sprinters', 'Rehab'];
let uid = 1;
const mk = (name: string): Ex => ({ ...LIB.find((x) => x.name === name)!, id: `x${uid++}` });
const WEEK: Day[] = [
  { key: 'sat', name: 'Saturday', date: 28, mon: 'Nov', focus: 'Strength + clean', rpe: 8, mins: 80, items: ['Deep Squat + T-Spine Rotation', 'Spanish Squat Iso', 'Hang Power Clean', 'Back Squat', 'Single-Leg RDL', 'Dead Bug'].map(mk) },
  { key: 'sun', name: 'Sunday', date: 29, mon: 'Nov', focus: 'Tempo + core', items: ['Tempo 100 m @ 70%', 'Side Plank', 'Copenhagen Plank'].map(mk) },
  { key: 'mon', name: 'Monday', date: 30, mon: 'Nov', focus: 'Jumps & reactivity', items: ['Full Approach Jump', 'Depth Jump', 'Trap Bar Jump', 'Med Ball Scoop Toss', 'Pallof Press'].map(mk) },
  { key: 'tue', name: 'Tuesday', date: 1, mon: 'Dec', focus: '', items: [] },
  { key: 'wed', name: 'Wednesday', date: 2, mon: 'Dec', focus: 'Lower strength', items: ['Single-Leg Calf Iso', 'Trap Bar Deadlift', 'Rear-Foot Elevated Split Squat', 'Hurdle Hops', 'Heavy Farmer’s Carry'].map(mk) },
  { key: 'thu', name: 'Thursday', date: 3, mon: 'Dec', focus: 'Match prep', items: ['Pogo Hops', 'A-Skips', 'Band External Rotation'].map(mk) },
  { key: 'fri', name: 'Friday', date: 4, mon: 'Dec', focus: 'Match day', items: [] },
];
const TODAY = 'mon';
const PAST = [720, 860, 910, 780]; // previous 4 weeks of planned stress

/* ================= ui bits ================= */
const card = 'rounded-3xl bg-card soft border border-black/[0.05] dark:border-white/10';
const chip = 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors';
function Tip({ label, children, side = 'right' }: { label: string; children: React.ReactNode; side?: 'right' | 'top' | 'bottom' }) {
  return <Tooltip><TooltipTrigger asChild>{children}</TooltipTrigger><TooltipContent side={side} className="max-w-xs rounded-2xl">{label}</TooltipContent></Tooltip>;
}
function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold">{name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>;
}
function ZoneBadge({ zone, label, small }: { zone: Zone; label?: string; small?: boolean }) {
  const z = ZONE_STYLE[zone];
  return <span className={`inline-flex items-center gap-1.5 rounded-full font-bold ${z.soft} ${z.text} ${small ? 'h-6 px-2 text-[11px]' : 'h-8 px-3 text-xs'}`}><span className={`h-2 w-2 rounded-full ${z.dot}`} />{label ?? z.label}</span>;
}
function FamIcon({ fam, size = 30 }: { fam: Fam; size?: number }) {
  const I = FAMILIES[fam].icon;
  return <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full border border-foreground/15 bg-card"><I className="h-3.5 w-3.5" /></span>;
}
const TierDots = ({ t }: { t: number }) => <span className="inline-flex gap-[2px]" aria-label={`Intensity tier ${t} of 5`}>{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= t ? 'bg-foreground' : 'bg-foreground/15'}`} />)}</span>;

const ExCardWrap = ({ children }: { children: React.ReactNode }) => <>{children}</>;

/* ================= app ================= */
export default function App() {
  const [view, setView] = useState<'planner' | 'dashboard' | 'athlete'>('planner');
  const [aid, setAid] = useState('a1');
  const [weeks, setWeeks] = useState<Record<string, Day[]>>(() => ({ a1: WEEK }));
  const [past, setPast] = useState<Day[][]>([]);
  const [future, setFuture] = useState<Day[][]>([]);
  const [libOpen, setLibOpen] = useState(() => window.innerWidth >= 1024);
  const [libTab, setLibTab] = useState('Exercises');
  const [libQ, setLibQ] = useState('');
  const [libFam, setLibFam] = useState<'all' | Fam>('all');
  const [libSub, setLibSub] = useState('all');
  const [dragDay, setDragDay] = useState<string | null>(null);
  const [dragAt, setDragAt] = useState<string | null>(null);
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [logDay, setLogDay] = useState<string | null>(null);
  const [rpe, setRpe] = useState(7);
  const [mins, setMins] = useState('75');
  const [dialog, setDialog] = useState<null | 'analytics' | 'calendar' | 'overview' | 'clear' | 'tools' | 'howload'>(null);
  const [athOpen, setAthOpen] = useState(false);
  const [athQ, setAthQ] = useState('');
  const [dashQ, setDashQ] = useState('');
  const [dashG, setDashG] = useState('All');
  const [groups, setGroups] = useState<Record<string, string>>(() => Object.fromEntries(ATHLETES.map((a) => [a.id, a.group])));
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState('');
  const [clip, setClip] = useState<Day[] | null>(null);
  const [setsDone, setSetsDone] = useState<Record<string, number>>({});
  const [timer, setTimer] = useState<{ left: number; on: boolean }>({ left: 0, on: false });

  const athlete = ATHLETES.find((a) => a.id === aid)!;
  const days = weeks[aid] ?? WEEK.map((d) => ({ ...d, items: [], focus: '', rpe: undefined, mins: undefined }));
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { if (!timer.on || timer.left <= 0) return; const t = setTimeout(() => setTimer((x) => ({ left: x.left - 1, on: x.left > 1 })), 1000); return () => clearTimeout(t); }, [timer]);

  const commit = (next: Day[], msg?: string) => { setPast((p) => [...p.slice(-30), days]); setFuture([]); setWeeks((w) => ({ ...w, [aid]: next })); if (msg) setToast(msg); };
  const undo = () => { if (!past.length) return; setFuture((f) => [days, ...f]); setWeeks((w) => ({ ...w, [aid]: past[past.length - 1] })); setPast((p) => p.slice(0, -1)); setToast('Undone'); };
  const redo = () => { if (!future.length) return; setPast((p) => [...p, days]); setWeeks((w) => ({ ...w, [aid]: future[0] })); setFuture((f) => f.slice(1)); setToast('Redone'); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  const upd = (key: string, fn: (d: Day) => Day, msg?: string) => commit(days.map((d) => (d.key === key ? fn(d) : d)), msg);
  const addTo = (key: string, l: LibItem, at?: number) => upd(key, (d) => { const items = [...d.items]; items.splice(at ?? items.length, 0, { ...l, id: `x${uid++}` }); return { ...d, items }; }, `${l.name} → ${days.find((d) => d.key === key)?.name}`);
  const move = (key: string, idx: number, dir: -1 | 1) => upd(key, (d) => { const items = [...d.items]; const j = idx + dir; if (j < 0 || j >= items.length) return d; [items[idx], items[j]] = [items[j], items[idx]]; return { ...d, items }; });
  const onDrop = (key: string, e: React.DragEvent, at?: number) => {
    e.preventDefault(); e.stopPropagation(); setDragDay(null); setDragAt(null);
    const raw = e.dataTransfer.getData('text/plain'); if (!raw) return;
    const p = JSON.parse(raw);
    if (p.t === 'lib') return addTo(key, LIB.find((l) => l.name === p.name)!, at);
    if (p.t === 'tpl') { const t = DAY_TEMPLATES.find((x) => x.name === p.name)!; return upd(key, (d) => ({ ...d, focus: d.focus || t.name.replace(/ \(.*\)/, ''), items: [...d.items, ...t.items.map(mk)] }), `“${t.name}” added`); }
    if (p.t === 'ex') {
      const ex = days.find((d) => d.key === p.from)!.items.find((i) => i.id === p.id)!;
      const without = days.map((d) => (d.key === p.from ? { ...d, items: d.items.filter((i) => i.id !== p.id) } : d));
      commit(without.map((d) => { if (d.key !== key) return d; const items = [...d.items]; let pos = at ?? items.length; if (p.from === key && at != null && p.idx < at) pos -= 1; items.splice(pos, 0, ex); return { ...d, items }; }), p.from === key ? undefined : `Moved ${ex.name}`);
    }
  };

  /* ---- load numbers ---- */
  const dayInfo = useMemo(() => Object.fromEntries(days.map((d) => [d.key, { ...dayStats(d.items), ...classifyDay(d.items) }])), [days]);
  const week = useMemo(() => {
    const stress = days.reduce((s, d) => s + dayInfo[d.key].stress, 0);
    const base = PAST.reduce((a, b) => a + b, 0) / PAST.length;
    const ratio = base ? stress / base : 0;
    const counts = { High: 0, Medium: 0, Low: 0, Rest: 0 } as Record<Zone, number>;
    days.forEach((d) => counts[dayInfo[d.key].zone]++);
    const warn: string[] = [];
    days.forEach((d, i) => { if (i && dayInfo[d.key].zone === 'High' && dayInfo[days[i - 1].key].zone === 'High') warn.push(`${days[i - 1].name.slice(0, 3)} and ${d.name.slice(0, 3)} are both High. Put a Low day between them.`); });
    const contacts = days.reduce((s, d) => s + dayInfo[d.key].contacts, 0);
    if (contacts > 300) warn.push(`${contacts} foot contacts this week is a lot. Many coaches keep it near 100–150 per leg.`);
    if (athlete.status === 'Fatigued' && counts.High > 1) warn.push(`${athlete.name} is marked Fatigued but has ${counts.High} High days.`);
    const srpe = days.reduce((s, d) => s + (d.rpe && d.mins ? d.rpe * d.mins : 0), 0);
    return { stress, base, ratio, ...weekZone(ratio), counts, warn, contacts, sprint: days.reduce((s, d) => s + dayInfo[d.key].sprint, 0), sets: days.flatMap((d) => d.items).reduce((s, e) => s + e.sets, 0), srpe };
  }, [days, dayInfo, athlete]);

  const libList = LIB.filter((l) => (libFam === 'all' || l.fam === libFam) && (libSub === 'all' || l.sub === libSub) && (l.name + l.sub).toLowerCase().includes(libQ.toLowerCase()));
  const athList = ATHLETES.filter((a) => a.name.toLowerCase().includes(athQ.toLowerCase()));
  const dashList = ATHLETES.filter((a) => (dashG === 'All' || groups[a.id] === dashG) && a.name.toLowerCase().includes(dashQ.toLowerCase()));
  const compact = libOpen;

  const RAIL = [
    { icon: Copy, label: 'Copy week', run: () => { setClip(days); setToast('Week copied'); } },
    { icon: ClipboardPaste, label: 'Paste week', run: () => (clip ? commit(clip.map((d) => ({ ...d, items: d.items.map((i) => ({ ...i, id: `x${uid++}` })) })), 'Week pasted') : setToast('Copy a week first')) },
    { icon: Undo2, label: 'Undo (Ctrl+Z)', run: undo, off: !past.length },
    { icon: Redo2, label: 'Redo (Ctrl+Shift+Z)', run: redo, off: !future.length },
    null,
    { icon: BarChart3, label: 'Workload analytics', run: () => setDialog('analytics') },
    { icon: CalendarDays, label: 'Monthly calendar', run: () => setDialog('calendar') },
    { icon: FileText, label: 'Official report (PDF)', run: () => setToast('PDF report generated') },
    { icon: Smartphone, label: 'Athlete screen', run: () => setView('athlete') },
    { icon: Sparkles, label: 'Welcome pack', run: () => setToast('Welcome pack ready to share') },
    null,
    { icon: Trash2, label: 'Clear week', run: () => setDialog('clear') },
  ];

  /* ---------- exercise card ---------- */
  const ExCard = ({ e, d, i }: { e: Ex; d: Day; i: number }) => (
    <li draggable onDragStart={(ev) => { ev.dataTransfer.setData('text/plain', JSON.stringify({ t: 'ex', id: e.id, from: d.key, idx: i })); ev.dataTransfer.effectAllowed = 'move'; }}
      onDragOver={(ev) => { ev.preventDefault(); ev.stopPropagation(); setDragDay(d.key); setDragAt(e.id); }}
      onDrop={(ev) => onDrop(d.key, ev, i)}
      className={`group relative cursor-grab rounded-2xl bg-muted/60 transition-colors hover:bg-muted ${compact ? 'p-2.5' : 'p-3'} ${dragAt === e.id ? 'shadow-[0_-3px_0_0_hsl(var(--foreground))]' : ''}`}>
      <div className="flex gap-2.5">
        {!compact && <FamIcon fam={e.fam} />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground"><span className="truncate">{compact ? e.sub : `${FAMILIES[e.fam].label} · ${e.sub}`}</span></p>
          <p className={`font-bold leading-snug ${compact ? 'text-[13px]' : 'text-sm'}`}>{e.name}</p>
          <div className="num mt-1.5 flex flex-wrap items-center gap-1 text-[11px]">
            <span className="rounded-full bg-card px-2 py-0.5 font-semibold">{e.sets} × {unitLabel(e.unit, e.reps)}</span>
            {!compact && e.rest && <span className="rounded-full bg-card px-2 py-0.5 text-muted-foreground">{e.rest}</span>}
            <Tip label={`Intensity tier ${e.tier}/5 · ${exStress(e)} stress points`} side="top"><span className="rounded-full bg-card px-2 py-1"><TierDots t={e.tier} /></span></Tip>
            <button onClick={() => setOpenNote(openNote === e.id ? null : e.id)} className={`rounded-full px-2 py-0.5 ${e.note ? 'bg-foreground text-background' : 'bg-card text-muted-foreground'}`}>Notes</button>
          </div>
          {openNote === e.id && <textarea autoFocus defaultValue={e.note} onBlur={(ev) => upd(d.key, (x) => ({ ...x, items: x.items.map((k) => (k.id === e.id ? { ...k, note: ev.target.value } : k)) }))} placeholder="Cue, load or tempo" rows={2} className="mt-2 w-full resize-none rounded-xl bg-card px-3 py-2 text-base outline-none focus:ring-2 focus:ring-foreground sm:text-sm" />}
        </div>
        <div className="flex shrink-0 flex-col items-center gap-0.5">
          {!compact && <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" aria-hidden />}
          <button onClick={() => move(d.key, i, -1)} disabled={i === 0} aria-label={`Move ${e.name} up`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-card disabled:opacity-25"><ArrowUp className="h-3.5 w-3.5" /></button>
          <button onClick={() => move(d.key, i, 1)} disabled={i === d.items.length - 1} aria-label={`Move ${e.name} down`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-card disabled:opacity-25"><ArrowDown className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <button onClick={() => upd(d.key, (x) => ({ ...x, items: x.items.filter((k) => k.id !== e.id) }), `Removed ${e.name} · Ctrl+Z to undo`)} aria-label={`Remove ${e.name}`} className="absolute -end-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-foreground text-background opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"><X className="h-3 w-3" /></button>
    </li>
  );

  /* ---------- athlete (player) screen ---------- */
  const today = days.find((d) => d.key === TODAY)!;
  const AthleteScreen = () => {
    const total = today.items.reduce((s, e) => s + e.sets, 0);
    const doneSets = today.items.reduce((s, e) => s + Math.min(setsDone[e.id] ?? 0, e.sets), 0);
    const tInfo = dayInfo[TODAY];
    return (
      <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-[40px] border-[10px] border-foreground bg-background shadow-2xl">
        <div className="max-h-[78vh] overflow-y-auto px-5 pb-8 pt-6">
          <div className="flex items-center justify-between"><div><p className="text-xs font-semibold text-muted-foreground">Hi {athlete.name.split(' ')[0]}</p><p className="text-xl font-extrabold">Monday, Nov 30</p></div><Avatar name={athlete.name} size={40} /></div>
          <div className="mt-4 flex gap-1.5">{days.map((d) => { const z = dayInfo[d.key].zone; return <div key={d.key} className={`flex flex-1 flex-col items-center rounded-2xl py-2 ${d.key === TODAY ? 'bg-foreground text-background' : 'bg-muted'}`}><span className="text-[10px] font-bold opacity-70">{d.name.slice(0, 2)}</span><span className="num text-sm font-semibold">{d.date}</span><span className={`mt-1 h-1.5 w-1.5 rounded-full ${ZONE_STYLE[z].dot}`} /></div>; })}</div>
          <div className="mt-4 rounded-3xl bg-foreground p-5 text-background">
            <div className="flex items-center justify-between"><ZoneBadge zone={tInfo.zone} label={`${tInfo.zone} day`} small /><span className="num text-xs opacity-70">{doneSets}/{total} sets</span></div>
            <p className="mt-3 text-2xl font-extrabold leading-tight">{today.focus || 'Today’s session'}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-background/20"><div className="h-full rounded-full bg-background transition-all" style={{ width: `${total ? (doneSets / total) * 100 : 0}%` }} /></div>
          </div>
          {timer.left > 0 && (
            <div className="mt-3 flex items-center justify-between rounded-3xl bg-muted p-4"><span className="text-sm font-bold">Rest</span><span className="num text-3xl font-semibold">{Math.floor(timer.left / 60)}:{String(timer.left % 60).padStart(2, '0')}</span><button onClick={() => setTimer((t) => ({ ...t, on: !t.on }))} aria-label="Pause or resume" className="grid h-10 w-10 place-items-center rounded-full bg-card">{timer.on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button></div>
          )}
          <ol className="mt-3 space-y-2.5">
            {today.items.map((e, i) => {
              const n = setsDone[e.id] ?? 0; const done = n >= e.sets;
              return (
                <li key={e.id} className={`rounded-3xl border p-4 ${done ? 'border-transparent bg-muted/60' : 'border-foreground/10 bg-card'}`}>
                  <div className="flex items-start gap-3"><span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{i + 1}</span><div className="min-w-0 flex-1"><p className={`font-bold ${done ? 'text-muted-foreground line-through' : ''}`}>{e.name}</p><p className="num text-sm text-muted-foreground">{e.sets} × {unitLabel(e.unit, e.reps)}{e.rest ? ` · rest ${e.rest}` : ''}</p>{e.note && <p className="mt-1 text-xs">{e.note}</p>}</div></div>
                  <div className="mt-3 flex gap-1.5">{Array.from({ length: e.sets }, (_, k) => <button key={k} onClick={() => { setSetsDone((s) => ({ ...s, [e.id]: k < n ? k : k + 1 })); if (k >= n && e.rest) { const sec = /min/.test(e.rest) ? parseInt(e.rest) * 60 : parseInt(e.rest) || 60; setTimer({ left: sec, on: true }); } }} aria-label={`Set ${k + 1}`} className={`num h-10 flex-1 rounded-2xl text-sm font-bold transition-colors ${k < n ? 'bg-foreground text-background' : 'bg-muted'}`}>{k < n ? <Check className="mx-auto h-4 w-4" /> : k + 1}</button>)}</div>
                </li>
              );
            })}
          </ol>
          <button onClick={() => { setLogDay(TODAY); setRpe(7); }} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-bold text-background"><NotebookPen className="h-4 w-4" />Finish and rate session</button>
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {/* ============ header ============ */}
        <header className="sticky top-0 z-30 bg-background/85 px-3 pb-1 pt-3 backdrop-blur lg:px-4">
          <div className={`${card} flex h-16 items-center gap-2 rounded-full px-2.5 sm:gap-3`}>
            <div className="flex items-center gap-2.5 ps-1">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-foreground text-background"><Activity className="h-[18px] w-[18px]" /></span>
              <span className="hidden leading-none sm:block"><span className="num block text-[15px] font-bold">PEAK FORCE</span><span className="text-[10px] font-semibold text-muted-foreground">Performance lab</span></span>
            </div>
            <div className="hidden rounded-full bg-muted p-1 md:flex">
              {([['dashboard', 'Dashboard', LayoutDashboard], ['planner', 'Weekly planner', CalendarDays], ['athlete', 'Athlete screen', Smartphone]] as const).map(([k, l, I]) => (
                <button key={k} onClick={() => setView(k)} className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-all ${view === k ? 'soft bg-card' : 'text-muted-foreground hover:text-foreground'}`}><I className="h-4 w-4" /><span className="hidden xl:inline">{l}</span></button>
              ))}
            </div>
            <div className="mx-auto hidden items-center gap-1 rounded-full bg-muted p-1 lg:flex">
              <button aria-label="Previous week" className="grid h-8 w-8 place-items-center rounded-full hover:bg-card"><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => setToast('Jumped to this week')} className="h-8 rounded-full px-3 text-xs font-bold text-muted-foreground hover:bg-card hover:text-foreground">Today</button>
              <span className="num px-2 text-sm font-semibold">Nov 28 – Dec 4, 2026</span>
              <button aria-label="Next week" className="grid h-8 w-8 place-items-center rounded-full hover:bg-card"><ChevronRight className="h-4 w-4" /></button>
              <button onClick={() => setDialog('calendar')} aria-label="Calendar" className="grid h-8 w-8 place-items-center rounded-full hover:bg-card"><CalendarDays className="h-4 w-4" /></button>
              <button onClick={() => setDialog('overview')} aria-label="4-week overview" className="grid h-8 w-8 place-items-center rounded-full hover:bg-card"><Layers className="h-4 w-4" /></button>
            </div>
            <button onClick={() => setDialog('calendar')} className="num ms-auto h-10 rounded-full bg-muted px-3 text-xs font-bold lg:hidden">Nov 28 – Dec 4</button>
            <div className="flex items-center gap-1 lg:ms-0">
              <span className="hidden items-center gap-1.5 px-2 text-xs font-semibold text-muted-foreground xl:flex"><span className="h-2 w-2 rounded-full bg-[#30A46C]" />Synced</span>
              <Popover open={athOpen} onOpenChange={setAthOpen}>
                <PopoverTrigger asChild>
                  <button className="flex h-11 items-center gap-2 rounded-full bg-muted ps-1.5 pe-3 text-sm font-semibold hover:bg-muted/70"><Avatar name={athlete.name} size={32} /><span className="hidden max-w-[120px] truncate sm:inline">{athlete.name}</span><ChevronDown className="h-4 w-4 text-muted-foreground" /></button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 rounded-3xl p-2">
                  <div className="relative"><Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input autoFocus value={athQ} onChange={(e) => setAthQ(e.target.value)} placeholder="Search athletes" className="h-11 w-full rounded-full bg-muted ps-10 pe-4 text-base outline-none focus:ring-2 focus:ring-foreground sm:text-sm" /></div>
                  <div className="mt-2 max-h-80 overflow-y-auto">
                    {GROUPS.map((g) => { const list = athList.filter((a) => groups[a.id] === g); if (!list.length) return null; return (
                      <div key={g} className="py-1"><p className="px-3 py-1 text-[11px] font-bold text-muted-foreground">{g}</p>
                        {list.map((a) => <button key={a.id} onClick={() => { setAid(a.id); setAthOpen(false); setAthQ(''); if (view === 'dashboard') setView('planner'); }} className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left hover:bg-muted ${a.id === aid ? 'bg-muted' : ''}`}><Avatar name={a.name} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.name}</span><span className="block truncate text-xs text-muted-foreground">{a.block}{a.status !== 'Ready' && ` · ${a.status}`}</span></span>{a.id === aid && <Check className="h-4 w-4" />}</button>)}
                      </div>); })}
                    {athList.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">No athlete called “{athQ}”.</p>}
                  </div>
                  <button onClick={() => { setAthOpen(false); setToast('New athlete form'); }} className="mt-1 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-foreground text-sm font-bold text-background"><Plus className="h-4 w-4" />Add athlete</button>
                </PopoverContent>
              </Popover>
              <button onClick={() => setDark((v) => !v)} aria-label="Toggle dark mode" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted">{dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
            </div>
          </div>
        </header>

        {view === 'athlete' && (
          <main className="flex-1 px-3 pb-24 pt-5">
            <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
              <div className="order-2 lg:order-1">
                <h1 className="text-[clamp(26px,3vw,36px)] font-extrabold leading-tight tracking-tight">What {athlete.name.split(' ')[0]} sees</h1>
                <p className="mt-2 max-w-md text-muted-foreground">A phone screen just for the athlete: today’s session only, tap each set as it’s done, rest timer starts by itself, then they rate the session. Their RPE and minutes feed your load numbers.</p>
                <ul className="mt-5 space-y-2 text-sm">{['One link per athlete, no login', 'Big tap targets for the gym floor', 'Coach notes show under each exercise', 'Finish → RPE + minutes → session load'].map((t) => <li key={t} className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-muted"><Check className="h-3.5 w-3.5" /></span>{t}</li>)}</ul>
                <button onClick={() => setView('planner')} className="mt-6 h-11 rounded-full bg-muted px-5 text-sm font-bold">Back to planner</button>
              </div>
              <div className="order-1 lg:order-2">{AthleteScreen()}</div>
            </div>
          </main>
        )}

        {view === 'dashboard' && (
          <main className="flex-1 px-3 pb-24 pt-4 lg:px-4">
            <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
              <aside className={`${card} h-fit p-5`}>
                <h2 className="text-lg font-extrabold">Meso blocks & templates</h2>
                <p className="text-sm text-muted-foreground">Saved programs you can deploy.</p>
                <div className="mt-4 grid gap-2"><button className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-foreground text-sm font-bold text-background"><Plus className="h-4 w-4" />Create meso block</button><button className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-muted text-sm font-bold"><CalendarDays className="h-4 w-4" />Annual season planner</button></div>
                <p className="mt-5 text-xs font-bold text-muted-foreground">Saved programs · {BLOCKS.length}</p>
                <div className="mt-2 space-y-2">{BLOCKS.map((b) => <div key={b.name} className="flex items-center gap-3 rounded-2xl bg-muted p-3"><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{b.name}</span><span className="text-xs text-muted-foreground">{b.tag} · {b.weeks} wk</span></span><button onClick={() => setToast(`Pick athletes to deploy “${b.name}”`)} className="h-8 rounded-full bg-card px-3 text-xs font-bold soft">Deploy</button></div>)}</div>
              </aside>
              <section>
                <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-muted-foreground">Welcome back, Captain</p><h1 className="text-[clamp(26px,3vw,36px)] font-extrabold tracking-tight">Your athletes</h1></div><button className="flex h-11 items-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-bold text-background"><Plus className="h-4 w-4" />Add new athlete</button></div>
                <div className="mt-4 grid grid-cols-3 gap-3">{[['Total athletes', ATHLETES.length], ['Active groups', GROUPS.length], ['Meso blocks', BLOCKS.length]].map(([k, v]) => <div key={k} className={`${card} p-5`}><p className="text-xs font-bold text-muted-foreground">{k}</p><p className="num mt-1 text-[32px] font-semibold leading-none">{v}</p></div>)}</div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={dashQ} onChange={(e) => setDashQ(e.target.value)} placeholder="Search athletes" className={`${card} h-11 w-full rounded-full ps-11 pe-4 text-base outline-none focus:ring-2 focus:ring-foreground sm:text-sm`} /></div>
                  {['All', ...GROUPS].map((g) => <button key={g} onClick={() => setDashG(g)} className={`${chip} ${dashG === g ? 'bg-foreground text-background' : 'soft bg-card text-muted-foreground'}`}>{g}</button>)}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {dashList.map((a) => (
                    <div key={a.id} className={`${card} p-5`}>
                      <div className="flex items-center gap-3"><Avatar name={a.name} size={44} /><div className="min-w-0 flex-1"><p className="truncate font-bold">{a.name}</p><p className="text-xs text-muted-foreground">Born {a.born} · {a.kg} kg</p></div>{a.status !== 'Ready' && <ZoneBadge zone={a.status === 'Fatigued' ? 'High' : 'Medium'} label={a.status} small />}</div>
                      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-2xl bg-muted p-3"><dt className="text-muted-foreground">Active block</dt><dd className="mt-0.5 truncate font-bold">{a.block}</dd></div><div className="rounded-2xl bg-muted p-3"><dt className="text-muted-foreground">Timeline</dt><dd className="mt-0.5 truncate font-bold">{a.pos}</dd></div></dl>
                      <div className="mt-3 flex gap-2"><select value={groups[a.id]} onChange={(e) => setGroups((g) => ({ ...g, [a.id]: e.target.value }))} aria-label="Group" className="h-10 min-w-0 flex-1 rounded-full bg-muted px-3 text-sm font-semibold outline-none">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select><button onClick={() => { setAid(a.id); setView('planner'); }} className="h-10 rounded-full bg-foreground px-4 text-sm font-bold text-background">Open plan</button></div>
                    </div>
                  ))}
                  {dashList.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">No athletes match. Try another group or name.</p>}
                </div>
              </section>
            </div>
          </main>
        )}

        {view === 'planner' && (
          <div className="flex flex-1 items-start gap-3 px-3 pb-24 pt-2 md:pb-6 lg:px-4">
            <aside className={`${card} sticky top-[80px] hidden h-[calc(100vh-100px)] w-14 shrink-0 flex-col items-center gap-1 py-3 lg:flex`}>
              {RAIL.map((r, i) => (r === null ? <span key={i} className="my-1.5 h-px w-6 bg-border" /> : (
                <Tip key={r.label} label={r.label}><button onClick={r.run} aria-label={r.label} disabled={r.off} className={`grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-muted disabled:opacity-30 ${r.label === 'Clear week' ? 'mt-auto' : ''}`}><r.icon className="h-[18px] w-[18px]" /></button></Tip>
              )))}
            </aside>

            <main className="flex min-w-0 flex-1 flex-col gap-3">
              {/* summary bar */}
              <section className={`${card} snap-x-strip sticky top-[80px] z-20 shadow-[0_-10px_0_0_hsl(var(--background))] flex items-center gap-2 overflow-x-auto p-2.5 xl:flex-wrap xl:overflow-visible`}>
                <div className="flex shrink-0 items-center gap-1.5 xl:flex-wrap">
                  {(['High', 'Medium', 'Low', 'Rest'] as Zone[]).map((z) => <span key={z} className={`${chip} h-8 ${ZONE_STYLE[z].soft} ${ZONE_STYLE[z].text}`}><span className={`h-2 w-2 rounded-full ${ZONE_STYLE[z].dot}`} />{z} <span className="num">{week.counts[z]}</span></span>)}
                  <span className={`${chip} h-8 bg-muted`}>Planned <span className="num">{week.sets}</span> sets</span>
                  <button onClick={() => setDialog('analytics')} className={`${chip} h-8 ${ZONE_STYLE[week.zone].soft} ${ZONE_STYLE[week.zone].text}`}><span className={`h-2 w-2 rounded-full ${ZONE_STYLE[week.zone].dot}`} />Load <span className="num">{week.stress.toLocaleString()}</span><span className="opacity-80">· {week.label} ({week.ratio.toFixed(2)})</span></button>
                  <button onClick={() => setDialog('howload')} aria-label="How load is calculated" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted"><Info className="h-4 w-4" /></button>
                  {week.warn.length > 0 && (
                    <Popover><PopoverTrigger asChild><button className={`${chip} h-8 bg-[#E5484D]/12 text-[#C62A2F] dark:text-[#FF8589]`}><AlertTriangle className="h-4 w-4" />{week.warn.length} warning{week.warn.length > 1 ? 's' : ''}</button></PopoverTrigger>
                      <PopoverContent className="w-80 rounded-3xl p-4"><ul className="space-y-2 text-sm">{week.warn.map((w) => <li key={w} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />{w}</li>)}</ul></PopoverContent></Popover>
                  )}
                </div>
                <div className="ms-auto flex shrink-0 items-center gap-1.5 xl:flex-wrap">
                  <div className="flex gap-1 lg:hidden">{RAIL.filter(Boolean).slice(0, 8).map((r) => r && <button key={r.label} onClick={r.run} aria-label={r.label} className="grid h-9 w-9 place-items-center rounded-full bg-muted"><r.icon className="h-4 w-4" /></button>)}</div>
                  <button onClick={() => setDialog('tools')} className={`${chip} bg-muted`}><Wrench className="h-4 w-4" />Athlete tools</button>
                  <button onClick={() => setToast(`Week sent to ${athlete.name} on WhatsApp`)} className={`${chip} bg-muted`}><MessageCircle className="h-4 w-4" />WhatsApp</button>
                  <button onClick={() => setToast('Copied to next week (Dec 5 – 11)')} className={`${chip} bg-foreground text-background`}><Copy className="h-4 w-4" />Copy to next week</button>
                  <button onClick={() => setLibOpen((v) => !v)} className={`${chip} ${libOpen ? 'bg-foreground text-background' : 'bg-muted'}`}><LibIcon className="h-4 w-4" />Library</button>
                </div>
              </section>

              {/* board: all 7 days always fit on wide screens */}
              <div className="snap-x-strip flex items-stretch gap-2.5 overflow-x-auto pb-1 xl:grid xl:grid-cols-7 xl:overflow-x-visible">
                {days.map((d) => {
                  const info = dayInfo[d.key]; const z = ZONE_STYLE[info.zone]; const isToday = d.key === TODAY;
                  return (
                    <section key={d.key} id={`day-${d.key}`} onDragOver={(e) => { e.preventDefault(); setDragDay(d.key); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { setDragDay(null); setDragAt(null); } }} onDrop={(e) => onDrop(d.key, e)}
                      className={`${card} flex w-[260px] min-w-0 shrink-0 flex-col overflow-hidden xl:w-auto ${dragDay === d.key ? 'ring-2 ring-foreground' : ''} ${isToday ? 'ring-2 ring-foreground/70' : ''}`}>
                      <header className="m-1.5 rounded-[20px] bg-muted/60 p-3">
                        <div className="flex items-center gap-1.5 whitespace-nowrap"><span className="text-xs font-bold">{compact ? d.name.slice(0, 3) : d.name}</span><span className="text-xs text-muted-foreground">{d.date} {d.mon}</span>{isToday && <span className="ms-auto rounded-full bg-foreground px-2 py-0.5 text-[10px] font-bold text-background">Today</span>}</div>
                        <input value={d.focus} onChange={(e) => setWeeks((w) => ({ ...w, [aid]: days.map((x) => (x.key === d.key ? { ...x, focus: e.target.value } : x)) }))} placeholder="Add focus" className="mt-1.5 w-full bg-transparent text-sm font-bold outline-none placeholder:text-muted-foreground" />
                        <div className="mt-2 flex items-center justify-between gap-1.5">
                          <Tip label={`Auto: ${info.why}`} side="bottom"><span><ZoneBadge zone={info.zone} small /></span></Tip>
                          <button onClick={() => { setLogDay(d.key); setRpe(d.rpe ?? 7); setMins(String(d.mins ?? 75)); }} aria-label={`Log ${d.name}`} className="inline-flex h-6 items-center gap-1 rounded-full bg-card px-2 text-[11px] font-bold"><NotebookPen className="h-3 w-3" />{!compact && 'Log'}</button>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-card"><div className={`h-full rounded-full ${z.dot}`} style={{ width: `${Math.min(info.stress / 350, 1) * 100}%` }} /></div>
                      </header>
                      <div className="flex-1 px-1.5">
                        {d.items.length === 0 ? (
                          <div className={`grid h-32 place-items-center rounded-2xl border-[1.5px] border-dashed text-center text-xs text-muted-foreground ${dragDay === d.key ? 'border-foreground' : 'border-foreground/10'}`}><span className="flex flex-col items-center gap-1"><GripVertical className="h-4 w-4" />Drop here</span></div>
                        ) : <ol className="space-y-1.5 pt-1.5">{d.items.map((e, i) => <ExCardWrap key={e.id}>{ExCard({ e, d, i })}</ExCardWrap>)}</ol>}
                        <button onClick={() => setLibOpen(true)} className="my-1.5 flex h-9 w-full items-center justify-center gap-1 rounded-2xl text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"><Plus className="h-3.5 w-3.5" />Add</button>
                      </div>
                      <footer className={`m-1.5 grid grid-cols-2 gap-y-1 rounded-2xl py-2 text-center ${z.soft}`}>
                        {[['Load', info.stress], ['Drills', d.items.length], ['Contacts', info.contacts], [info.sprint ? 'Sprint' : 'sRPE', info.sprint ? `${info.sprint}m` : d.rpe && d.mins ? d.rpe * d.mins : '—']].map(([k, v]) => <div key={k}><p className="text-[10px] font-bold text-muted-foreground">{k}</p><p className={`num text-sm font-semibold ${k === 'Load' ? z.text : ''}`}>{v}</p></div>)}
                      </footer>
                    </section>
                  );
                })}
              </div>
            </main>

            {/* library */}
            {libOpen && (
              <aside className={`${card} fixed inset-x-3 bottom-3 top-24 z-40 flex flex-col overflow-hidden lg:sticky lg:inset-auto lg:top-[80px] lg:z-auto lg:h-[calc(100vh-100px)] lg:w-[320px] lg:shrink-0`}>
                <div className="p-4 pb-2">
                  <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-base font-extrabold"><BookOpen className="h-4 w-4" />Exercise library</h2><button onClick={() => setLibOpen(false)} aria-label="Close library" className="grid h-9 w-9 place-items-center rounded-full bg-muted"><X className="h-4 w-4" /></button></div>
                  <div className="snap-x-strip mt-3 flex gap-1 overflow-x-auto rounded-full bg-muted p-1">{['Exercises', 'Days', 'Weekly', 'Meso', 'Macro'].map((t) => <button key={t} onClick={() => setLibTab(t)} className={`h-8 flex-1 shrink-0 rounded-full px-3 text-xs font-bold ${libTab === t ? 'soft bg-card' : 'text-muted-foreground'}`}>{t}</button>)}</div>
                  {libTab === 'Exercises' && (
                    <>
                      <div className="relative mt-3"><Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={libQ} onChange={(e) => setLibQ(e.target.value)} placeholder={`Search ${LIB.length} exercises`} className="h-11 w-full rounded-full bg-muted ps-10 pe-4 text-base outline-none focus:ring-2 focus:ring-foreground sm:text-sm" /></div>
                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        <select value={libFam} onChange={(e) => { setLibFam(e.target.value as 'all' | Fam); setLibSub('all'); }} aria-label="Category" className="h-10 rounded-full bg-muted px-3 text-xs font-bold outline-none"><option value="all">All categories</option>{Object.entries(FAMILIES).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select>
                        <select value={libSub} onChange={(e) => setLibSub(e.target.value)} disabled={libFam === 'all'} aria-label="Sub-category" className="h-10 rounded-full bg-muted px-3 text-xs font-bold outline-none disabled:opacity-50"><option value="all">All types</option>{libFam !== 'all' && FAMILIES[libFam].subs.map((s) => <option key={s}>{s}</option>)}</select>
                      </div>
                    </>
                  )}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                  {libTab === 'Exercises' && (
                    <>
                      <p className="px-1 pb-2 text-xs text-muted-foreground">Drag onto a day (drop on an exercise to put it before it), or tap a day.</p>
                      {(libFam === 'all' ? (Object.keys(FAMILIES) as Fam[]) : [libFam]).map((f) => {
                        const list = libList.filter((l) => l.fam === f); if (!list.length) return null;
                        return (
                          <div key={f} className="mb-3">
                            <p className="sticky top-0 z-10 flex items-center gap-2 bg-card py-1.5 text-xs font-extrabold"><FamIcon fam={f} size={22} />{FAMILIES[f].label}<span className="font-semibold text-muted-foreground">{list.length}</span></p>
                            <div className="space-y-1.5">{list.map((l) => (
                              <div key={l.name} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({ t: 'lib', name: l.name }))} className="cursor-grab rounded-2xl border border-foreground/[0.07] bg-card p-3 hover:border-foreground/25 active:cursor-grabbing">
                                <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{l.sub}</p><p className="text-sm font-bold">{l.name}</p><p className="num mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">{l.sets} × {unitLabel(l.unit, l.reps)}<TierDots t={l.tier} /></p>{l.desc && <p className="mt-0.5 text-xs text-muted-foreground">{l.desc}</p>}</div><GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" /></div>
                                <div className="mt-2 flex gap-1">{days.map((d) => <button key={d.key} onClick={() => addTo(d.key, l)} aria-label={`Add to ${d.name}`} className="h-7 flex-1 rounded-full bg-muted text-[11px] font-bold hover:bg-foreground hover:text-background">{d.name.slice(0, 2)}</button>)}</div>
                              </div>
                            ))}</div>
                          </div>
                        );
                      })}
                      {libList.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nothing matches “{libQ}”.</p>}
                      <button className="mt-1 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-muted text-sm font-bold"><Plus className="h-4 w-4" />Add global exercise</button>
                    </>
                  )}
                  {libTab === 'Days' && <div className="space-y-2"><p className="px-1 pb-1 text-xs text-muted-foreground">Drag a whole day onto any day.</p>{DAY_TEMPLATES.map((t) => <div key={t.name} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({ t: 'tpl', name: t.name }))} className="cursor-grab rounded-2xl bg-muted p-3.5"><div className="flex items-center justify-between"><p className="text-sm font-bold">{t.name}</p><GripVertical className="h-4 w-4 text-muted-foreground" /></div><p className="mt-1 text-xs text-muted-foreground">{t.items.join(' · ')}</p></div>)}</div>}
                  {['Weekly', 'Meso', 'Macro'].includes(libTab) && <div className="space-y-2">{BLOCKS.map((b) => <div key={b.name} className="flex items-center gap-3 rounded-2xl bg-muted p-3.5"><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{b.name}</span><span className="text-xs text-muted-foreground">{libTab} · {b.weeks} wk</span></span><button onClick={() => setToast(`${b.name} applied to ${athlete.name}`)} className="soft h-8 rounded-full bg-card px-3 text-xs font-bold">Apply</button></div>)}</div>}
                </div>
              </aside>
            )}
          </div>
        )}

        <nav className="fixed inset-x-3 bottom-3 z-30 md:hidden">
          <div className={`${card} grid grid-cols-3 gap-1 rounded-full p-1.5`}>{([['dashboard', 'Athletes', LayoutDashboard], ['planner', 'Planner', CalendarDays], ['athlete', 'Player', Eye]] as const).map(([k, l, I]) => <button key={k} onClick={() => setView(k)} className={`flex h-12 items-center justify-center gap-1.5 rounded-full text-sm font-bold ${view === k ? 'bg-foreground text-background' : 'text-muted-foreground'}`}><I className="h-4 w-4" />{l}</button>)}</div>
        </nav>
        {toast && <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6"><div className="rise flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-bold text-background shadow-lg"><Check className="h-4 w-4" />{toast}</div></div>}

        {/* log */}
        <Dialog open={!!logDay} onOpenChange={(o) => !o && setLogDay(null)}>
          <DialogContent className="max-w-md rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-extrabold">Log · {days.find((d) => d.key === logDay)?.name}</DialogTitle></DialogHeader>
            <p className="text-sm font-semibold">Session RPE <span className="font-normal text-muted-foreground">· “How hard was the whole session?”</span></p>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">{Array.from({ length: 11 }, (_, i) => <button key={i} onClick={() => setRpe(i)} className={`num h-11 rounded-xl text-sm font-semibold ${rpe === i ? 'bg-foreground text-background' : 'bg-muted'}`}>{i}</button>)}</div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">Duration<span className="relative mt-1.5 block"><input value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="num h-11 w-full rounded-2xl bg-muted px-4 pe-12 text-base outline-none focus:ring-2 focus:ring-foreground" /><span className="absolute end-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">min</span></span></label>
              <label className="text-sm font-semibold">CMJ<span className="relative mt-1.5 block"><input inputMode="decimal" placeholder="67.5" className="num h-11 w-full rounded-2xl bg-muted px-4 pe-12 text-base outline-none focus:ring-2 focus:ring-foreground" /><span className="absolute end-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">cm</span></span></label>
            </div>
            <div className="rounded-2xl bg-muted p-3 text-sm">Session load = RPE × minutes = <span className="num font-bold">{rpe * (parseInt(mins) || 0)}</span> AU</div>
            <button onClick={() => { if (logDay) upd(logDay, (d) => ({ ...d, rpe, mins: parseInt(mins) || 0 }), 'Session logged'); setLogDay(null); }} className="h-12 rounded-full bg-foreground text-sm font-bold text-background">Save log</button>
          </DialogContent>
        </Dialog>

        {/* how load works */}
        <Dialog open={dialog === 'howload'} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-extrabold">How load is worked out</DialogTitle></DialogHeader>
            <ol className="space-y-3 text-sm">
              <li><b>1 · Planned load (before training).</b> Each exercise = volume × intensity tier. Volume is reps, foot contacts, sprint metres ÷ 5, other metres or seconds ÷ 10. Tier 1–5 weights are 0.5 · 1 · 2 · 3.5 · 5, so one depth jump costs ten times a pogo hop.</li>
              <li><b>2 · Day type is automatic.</b> High = {DAY_HIGH}+ points, or 80+ points from tier 4–5 work (sprints, shock plyos, heavy or Olympic lifts), even if the day is short. Low = under {DAY_LOW} and little tier 4–5. In between = Medium, flagged because it blurs recovery.</li>
              <li><b>3 · Week colour.</b> This week ÷ average of the previous 4 weeks (this week is not in the average). Under 0.8 green Deload, 0.8–1.3 amber Normal, over 1.3 red High.</li>
              <li><b>4 · Actual load (after training).</b> Session RPE × minutes from the athlete’s log. Use it to check the plan matched reality.</li>
              <li><b>5 · Extra counters.</b> Foot contacts, sprint metres and heavy reps per day, because one number hides which tissue is taking the hit.</li>
            </ol>
            <div className="grid grid-cols-4 gap-1.5 text-center text-xs">{(['High', 'Medium', 'Low', 'Rest'] as Zone[]).map((z) => <ZoneBadge key={z} zone={z} />)}</div>
          </DialogContent>
        </Dialog>

        {/* analytics */}
        <Sheet open={dialog === 'analytics'} onOpenChange={(o) => !o && setDialog(null)}>
          <SheetContent className="w-full overflow-y-auto rounded-l-3xl sm:max-w-lg">
            <SheetHeader><SheetTitle className="text-xl font-extrabold">Workload analytics</SheetTitle><p className="text-sm text-muted-foreground">{athlete.name} · this week vs the previous 4</p></SheetHeader>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[['Planned', week.stress.toLocaleString()], ['vs 4-wk avg', week.ratio.toFixed(2)], ['Contacts', week.contacts], ['Sprint', `${week.sprint} m`]].map(([k, v]) => <div key={k} className="rounded-2xl bg-muted p-3.5"><p className="text-[11px] font-bold text-muted-foreground">{k}</p><p className="num mt-1 text-xl font-semibold">{v}</p></div>)}
            </div>
            <div className={`mt-3 rounded-2xl p-4 ${ZONE_STYLE[week.zone].soft}`}>
              <p className={`text-sm font-extrabold ${ZONE_STYLE[week.zone].text}`}>{week.label} week</p>
              <div className="relative mt-3 flex h-2.5 overflow-hidden rounded-full"><span className="w-[40%] bg-[#30A46C]" /><span className="w-[25%] bg-[#F5A524]" /><span className="flex-1 bg-[#E5484D]" /></div>
              <div className="relative h-0"><span className="absolute -top-4 h-5 w-1.5 rounded-full bg-foreground ring-2 ring-card" style={{ left: `${Math.min(week.ratio / 2, 1) * 100}%` }} /></div>
              <div className="num mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>0</span><span>0.8</span><span>1.3</span><span>2.0</span></div>
            </div>
            <h3 className="mt-6 text-sm font-bold">Weekly planned load</h3>
            <div className="mt-3 flex h-40 items-end gap-2">{[...PAST, week.stress].map((v, i, a) => { const zz = i === a.length - 1 ? week.zone : 'Rest'; return <div key={i} className="flex flex-1 flex-col items-center gap-1.5"><span className="num text-[10px] text-muted-foreground">{v}</span><span className={`w-full rounded-xl ${i === a.length - 1 ? ZONE_STYLE[zz].dot : 'bg-foreground/20'}`} style={{ height: `${(v / Math.max(...a)) * 110}px` }} /><span className="text-[10px] text-muted-foreground">{i === a.length - 1 ? 'Now' : `W-${a.length - 1 - i}`}</span></div>; })}</div>
            <h3 className="mt-6 text-sm font-bold">Load by day</h3>
            <div className="mt-2 space-y-2">{days.map((d) => { const inf = dayInfo[d.key]; return <div key={d.key} className="flex items-center gap-3 text-xs"><span className="w-9 font-semibold">{d.name.slice(0, 3)}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><span className={`block h-full rounded-full ${ZONE_STYLE[inf.zone].dot}`} style={{ width: `${Math.min(inf.stress / 350, 1) * 100}%` }} /></span><span className="num w-10 text-right">{inf.stress}</span><span className="w-16"><ZoneBadge zone={inf.zone} small /></span></div>; })}</div>
            <h3 className="mt-6 text-sm font-bold">Load by category</h3>
            <div className="mt-2 space-y-2">{(Object.keys(FAMILIES) as Fam[]).map((f) => { const s = days.flatMap((d) => d.items).filter((e) => e.fam === f).reduce((a, e) => a + exStress(e), 0); return s ? <div key={f} className="flex items-center gap-3 text-xs"><span className="w-28 truncate font-semibold">{FAMILIES[f].label}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground/60" style={{ width: `${(s / week.stress) * 100}%` }} /></span><span className="num w-10 text-right">{s}</span></div> : null; })}</div>
            {week.srpe > 0 && <p className="mt-6 rounded-2xl bg-muted p-3 text-xs">Logged so far: <b className="num">{week.srpe}</b> AU session-RPE load.</p>}
          </SheetContent>
        </Sheet>

        {/* calendar */}
        <Dialog open={dialog === 'calendar'} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-w-lg rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-extrabold">November 2026</DialogTitle></DialogHeader>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <span key={d} className="pb-1 text-[11px] font-bold text-muted-foreground">{d}</span>)}
              {Array.from({ length: 35 }, (_, i) => { const date = i < 30 ? i + 1 : i - 29; const inWeek = i >= 27 && i <= 33; const zz: Zone = inWeek ? dayInfo[days[i - 27].key].zone : (['High', 'Low', 'High', 'Rest', 'Medium', 'Low', 'Rest'] as Zone[])[i % 7];
                return <button key={i} onClick={() => { setDialog(null); setToast(`Jumped to week of ${i >= 30 ? 'Dec' : 'Nov'} ${date}`); }} className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-sm ${inWeek ? 'ring-2 ring-foreground' : ''} ${ZONE_STYLE[zz].soft} ${i >= 30 ? 'opacity-60' : ''}`}><span className="num font-semibold">{date}</span><span className={`mt-1 h-1.5 w-1.5 rounded-full ${ZONE_STYLE[zz].dot}`} /></button>; })}
            </div>
            <div className="flex flex-wrap gap-1.5">{(['High', 'Medium', 'Low', 'Rest'] as Zone[]).map((z) => <ZoneBadge key={z} zone={z} small />)}</div>
          </DialogContent>
        </Dialog>

        {/* overview */}
        <Dialog open={dialog === 'overview'} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-w-xl rounded-3xl">
            <DialogHeader><DialogTitle className="text-xl font-extrabold">4-week overview</DialogTitle></DialogHeader>
            <div className="space-y-2">{['Nov 14', 'Nov 21', 'Nov 28', 'Dec 5'].map((w, wi) => <div key={w} className={`flex items-center gap-1.5 rounded-2xl p-2 ${wi === 2 ? 'ring-2 ring-foreground' : 'bg-muted'}`}><span className="w-14 shrink-0 ps-1 text-xs font-bold">{w}</span>{days.map((d, i) => { const zz: Zone = wi === 2 ? dayInfo[d.key].zone : (['High', 'Low', 'High', 'Rest', 'Medium', 'Low', 'Rest'] as Zone[])[(i + wi) % 7]; return <span key={i} className={`grid h-9 flex-1 place-items-center rounded-xl text-[10px] font-bold ${ZONE_STYLE[zz].soft} ${ZONE_STYLE[zz].text}`}>{zz}</span>; })}</div>)}</div>
          </DialogContent>
        </Dialog>

        {/* tools */}
        <Dialog open={dialog === 'tools'} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-w-sm rounded-3xl"><DialogHeader><DialogTitle className="text-xl font-extrabold">Athlete tools</DialogTitle></DialogHeader>
            {['Edit athlete numbers', 'Progression (auto-increase load)', 'Testing battery', 'Readiness check-in'].map((l) => <button key={l} onClick={() => { setDialog(null); setToast(`${l} opened`); }} className="flex h-12 items-center rounded-2xl bg-muted px-4 text-sm font-semibold hover:bg-muted/60">{l}</button>)}
          </DialogContent>
        </Dialog>

        {/* clear */}
        <Dialog open={dialog === 'clear'} onOpenChange={(o) => !o && setDialog(null)}>
          <DialogContent className="max-w-sm rounded-3xl"><DialogHeader><DialogTitle className="text-xl font-extrabold">Clear this week?</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">All exercises for {athlete.name} (Nov 28 – Dec 4) will be removed. You can undo right after.</p>
            <div className="grid grid-cols-2 gap-2"><button onClick={() => setDialog(null)} className="h-11 rounded-full bg-muted text-sm font-bold">Cancel</button><button onClick={() => { commit(days.map((d) => ({ ...d, items: [], focus: '', rpe: undefined, mins: undefined })), 'Week cleared · Ctrl+Z to undo'); setDialog(null); }} className="h-11 rounded-full bg-foreground text-sm font-bold text-background">Clear week</button></div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
