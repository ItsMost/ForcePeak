# Peak Force redesign: apply "Trial 4" to the real app

You are working in the Peak Force repo (React 19 + Vite + Tailwind 3 + Supabase, see README.md).
The coach approved a redesign called **Trial 4**. A working, clickable reference is in this folder:

- `design/trial-4/preview.html`: open it in a browser. This is the target look and behaviour.
- `design/trial-4/App.reference.tsx`: the reference UI (one file, sample data, no Supabase).
- `design/trial-4/data.reference.ts`: categories, intensity tiers and the new load model.
- `design/trial-4/styles.reference.css`: base styles (fonts, soft shadow, scroll helpers).

The reference is a mock. **Do not copy it in wholesale and do not replace the app's data layer.** Restyle the
existing components and add the new logic to the existing code paths, so every current feature, saved program,
athlete and Supabase table keeps working.

## Ground rules

1. **Same system, new look.** Keep every existing feature, flow and data field: Dashboard, Weekly Planner,
   athlete dropdown, meso/macro blocks, Periodization Planner, PDF/print, welcome packs, WhatsApp send, copy/paste
   week, undo/redo, preview mode, offline sync, coach tools (Today panel, readiness, tests, progression).
2. **No breaking data changes.** Saved drills in Supabase must load unchanged. Any new field (for example `tier`)
   is optional and gets a default worked out from the drill's existing `category`/`subcategory`/`type`.
   No destructive migrations. If a migration is truly needed, add it plus a rollback file, like the ones in
   `supabase/migrations/`.
3. **Work on a branch** (`redesign/trial-4`), small commits per step, open a PR at the end. Do not push to `main`.
4. After each step run `npm run build` and `npm run lint`, and click through the app with `npm run dev`.
   Check light and dark mode, desktop (1440 px and 1280 px) and phone (390 px).
5. Do not touch the print/PDF output styles (`@media print`, `htmlPrinter.js`, `welcomePackPrinter.js`,
   `pdfGenerator.ts`) except where a class you rename is used there.

## Step 1: Visual system (black and white, soft rounded)

- Colours: pure black/white/greys only. The **only** colours allowed are the load zones (step 4) and red for
  destructive actions. Remove the orange brand accent everywhere (`orange-*` classes, `#f97316`, gradients,
  `pf-accent`). The primary button is solid black in light mode and solid white in dark mode.
- Update the tokens in `src/index.css` (`--pf-c-*`) and `tailwind.config.js` rather than hard-coding colours.
  Light: page `#F5F5F5`, cards `#FFFFFF`, text `#0A0A0A`, muted text `#737373`, borders `rgba(0,0,0,0.05)`.
  Dark: page `#0A0A0A`, cards `#141414`, muted `#262626`, text `#FAFAFA`.
- Clean up `src/App.css`: most of its `.dark … !important` overrides exist to patch old colours. Replace them with
  tokens and remove what is no longer needed.
- Shape: cards `rounded-3xl` (24 px), inner tiles `rounded-2xl`, every button and chip `rounded-full`.
  Soft shadow for cards: `0 1px 2px rgba(0,0,0,.04), 0 12px 32px -16px rgba(0,0,0,.14)`. No shadow in dark mode,
  use a 1 px `white/10` border instead.
- Fonts: Manrope for text and Space Grotesk for numbers (class `.num`, tabular figures). Load them in `index.html`
  instead of Outfit.
- Exercise categories are no longer colour-coded. Use a small outlined circle with a monochrome lucide icon,
  plus the category and sub-category in small grey caps (see `FamIcon` in the reference).
  `src/data/categoryColors.js` becomes icon + label only. Superset groups A–D stay distinguishable with a
  letter badge and a grey left line instead of colours.

## Step 2: Layout (match the reference)

- **Header** (`Header.jsx`): one floating rounded bar. Logo; segmented control Dashboard / Weekly planner /
  Athlete screen; week navigation (prev, Today, date range, next, calendar button, 4-week overview button);
  sync status dot; **athlete dropdown with a search box**, grouped by group, with "Add athlete" at the bottom;
  dark-mode toggle.
- **Left icon rail** (`Sidebar.jsx`): copy week, paste week, undo, redo | workload analytics, monthly calendar,
  PDF report, athlete screen, welcome pack | clear week at the bottom. Tooltips on hover.
- **Summary bar** above the board: day-type counts (High / Medium / Low / Rest), planned sets, weekly load with
  its zone and ratio, an info button that explains the load maths, a warnings chip, then Athlete tools, WhatsApp,
  Copy to next week (primary), Library toggle.
- **Week board**: 7 day columns.
  - On screens 1280 px and wider, **all 7 days must fit side by side even when the library is open** (CSS grid
    `grid-cols-7` with `minmax(0,1fr)`). When the library is open, use the compact card variant: no category
    icon, shorter labels, icon-only Log button. Below 1280 px the board scrolls sideways.
  - Day header: day name + date, editable focus title, the **automatic** day-type badge (step 4) with a tooltip
    explaining why, a Log button, and a thin load bar in the zone colour.
  - Day footer: Load (in zone colour), Drills, Foot contacts, sRPE (or sprint metres when there is sprinting).
- **Scrolling (important):** columns must **not** have their own vertical scrollbars. The whole page scrolls with
  the mouse wheel and all days move together. The header, summary bar, left rail and library panel are `sticky`;
  only the library list scrolls inside its own panel. Remove `h-screen`/`overflow-hidden` on the planner wrapper
  and `overflow-y-auto` on the day lists (see the reference: page uses `min-h-screen`, sticky `top-[80px]`).
- **Exercise library** (`ExerciseLibrary.jsx`): a panel on the right, toggled by the Library button (full-screen
  sheet on phones). Tabs Exercises / Days / Weekly / Meso / Macro. Search, a **category select and a
  sub-category select**, results grouped by category with sticky group headers. Each item is draggable and also
  has 7 small day buttons (Sa Su Mo Tu We Th Fr) to add it with one tap. "Add global exercise" stays.

## Step 3: Drag and drop + reorder inside a day

The app already has drag and drop (`TimelineCard.jsx`, handlers in `WeeklyPlanner/index.jsx`). Extend it:

- Drag from the library onto a day: append. Drop **on an exercise**: insert **before** that exercise.
- Drag an exercise to another day: move it. Drag it within the same day: **reorder** (correct the index when
  moving down in the same list).
- Show a 3 px black line above the card that will receive the drop, and a ring around the target day.
- Every exercise card gets **↑ and ↓ buttons** (disabled at the top/bottom) as a keyboard-friendly alternative.
- Day templates (Days tab) can be dragged onto a day to append all their exercises.
- Every change goes through the existing history so Ctrl+Z / Ctrl+Shift+Z undo and redo it, and through the
  existing autosave/offline sync.

## Step 4: New load model (replace the current calculations)

Today there are two inconsistent formulas: `plannedLoad()` in `src/features/coach/load.js` (sets × category
weight, ignores reps) and `calculateDayVolume()` in `WeeklyPlanner/index.jsx` (only counts strength/power, a pogo
hop counts the same as a depth jump). Replace both with **one** module, `src/features/coach/loadModel.js`, ported
from `data.reference.ts`, and use it everywhere (day footer, summary bar, analytics, PDF if it shows load).

- **Intensity tier 1–5** per exercise (new optional field `tier`). Default it from category + sub-category, for
  example: extensive plyos / mobility / core / tempo = 1, accessory strength = 2, intensive plyos / med ball /
  main strength 3×5 = 3, heavy strength, Olympic lifts, loaded jumps, acceleration = 4, shock plyos (depth/drop
  jumps), max-velocity sprints, full approach jumps, supramaximal = 5. Let the coach override it with a small
  1–5 picker on the exercise.
- **Volume** by unit: reps → sets × reps; foot contacts → sets × contacts; sprint metres → sets × m ÷ 5;
  other metres and seconds → sets × value ÷ 10. Reuse the existing `unit`, `sets`, `reps`, `distance` fields.
- **Stress points** = volume × tier weight, with weights `[0.5, 1, 2, 3.5, 5]` for tiers 1–5.
  Put weights and thresholds in one config object so they can be tuned.
- **Automatic day type.** Remove the manual High / Low / Rest buttons. Classify from the day's exercises:
  Rest = no exercises; **High** = stress ≥ 220 **or** ≥ 80 points from tier 4–5 work; **Low** = stress < 100 and
  < 30 points from tier 4–5 work; otherwise **Medium**, shown with an amber badge and the hint "Medium days blur
  recovery: push it to High or strip it to Low". The old title tag (`HIGH:` / `LOW:` in `dayType.js`) is still
  read for old data, but the badge shows the computed type. Keep writing the tag into the title so old views and
  PDFs still show it.
- **Week zone** = this week's planned stress ÷ the average of the **previous 4 weeks** (this week is **not**
  part of the average, which avoids the mathematical coupling in the current `acwr()`).
  < 0.8 = Deload (green), 0.8–1.3 = Normal (amber), > 1.3 = High (red). Fix `acwr()` in `load.js` the same way
  for logged sRPE. Present it as a guide, not as an injury predictor.
- **Zone colours** (the only colours in the app):
  High `#E5484D`, Medium `#F5A524`, Low/Deload `#30A46C`, Rest grey. Use a 12–15 % tint for backgrounds and a
  darker shade for text (see `ZONE_STYLE` in the reference). Apply them to the day badge, day load bar, day
  footer, summary bar Load chip, calendar, 4-week overview and analytics.
- **Actual load** stays session-RPE (RPE × minutes) from the Log, as in `sessionLoad()`. Show it next to the
  planned load.
- **Extra counters per day/week:** foot contacts, sprint metres, heavy reps (tier ≥ 4 strength/power).
- **Warnings** (chip in the summary bar, list in a popover): two High days in a row (keep
  `weekDayTypeWarnings`), weekly foot contacts above 300, athlete marked fatigued/low readiness with more than
  one High day.
- Add an info dialog ("How load is worked out") with the five points from the reference.
- Write unit tests for `loadModel.js` (Vitest is fine to add) covering each unit, the tier defaults, day
  classification edges (99/100, 219/220, neural 79/80) and the week ratio.

## Step 5: More exercise categories

Keep the existing category keys in `src/data/constants.js` (`max_strength_lower`, `rofd_ballistics`, … and the
legacy aliases). Expand `SUBCATEGORIES` so every family has clear sub-groups, matching the reference:

- Strength lower: squat pattern, hinge, single-leg, posterior chain, eccentric & accentuated
- Strength upper: horizontal push, vertical push, horizontal pull, vertical pull
- RFD & power: Olympic lifts, Olympic pulls, loaded jumps, med ball
- Plyometrics: extensive (low), intensive (medium), shock (high), single-leg
- Sprint & speed: acceleration, max velocity, change of direction, approach jumps
- Isometrics: yielding, overcoming, tendon holds
- Trunk & core: anti-extension, anti-rotation, anti-lateral flexion, rotational power, carries
- Prehab & mobility: hamstring, groin, foot & shin, shoulder, mobility
- Conditioning (new family `conditioning`): tempo runs, intervals, aerobic base

Map existing library items to the new sub-groups with the existing auto-detect helper (the one that reads
`drill.category` / title around line 208 of `constants.js`). Never delete or rename stored values.

## Step 6: Workload analytics, calendar, 4-week overview

- Workload analytics opens as a right-side sheet: planned load, ratio vs 4-week average, foot contacts, sprint
  metres; the zone bar (green/amber/red with a marker); weekly planned load for the last 4 weeks + now; load by
  day with zone badges; load by category; logged sRPE so far. Use real data from Supabase/history.
- Monthly calendar: each day tinted by its computed zone; click a day to jump to its week.
- 4-week overview: 4 rows × 7 days of zone pills; current week outlined.

## Step 7: Athlete screen (new)

A phone-first page for the athlete, reachable from the header and from a shareable link (reuse the public
welcome-pack approach: read-only, no coach login; it must only expose that athlete's own day). It shows:

- greeting, today's date, a 7-day strip with a zone dot per day;
- a black hero card: day type badge, focus title, progress bar of completed sets;
- today's exercises in order, each with sets × reps, rest, coach notes, and one big tap button per set;
  tapping a set starts the rest timer (parse "90 s" / "2 min"), with pause/resume;
- "Finish and rate session": RPE 0–10 buttons + minutes, saved as the session log so it feeds sRPE and the coach's
  numbers. Respect the existing Supabase RLS; if a new policy is needed, add a migration with rollback.

## Step 8: Phone layout

Header collapses to logo + date chip + athlete dropdown. Summary bar becomes one horizontal scroller. Board
scrolls sideways with snap, one day per screen width. Library opens full-screen. Bottom nav: Athletes / Planner /
Player. All tap targets at least 44 px, inputs 16 px so iOS does not zoom.

## Done means

- `npm run build` and `npm run lint` pass; load model tests pass.
- Existing programs open unchanged; nothing in Supabase was lost or renamed.
- Light and dark mode both look like the reference; no orange left (search for `orange`, `f97316`).
- The page scrolls as one, all 7 days fit at 1280 px+ with the library open.
- A PR description listing what changed, screenshots (desktop light, desktop dark, phone), and anything you
  could not finish.
