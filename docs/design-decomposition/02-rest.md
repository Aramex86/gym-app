source: 13f8f30c
# Screen map: 02-rest
Source: screen.png (780x1688 = 2x of 390x844) + `tasks/09-workout-screen/design/kit/copy-texts.md`. evidence: image-only for layout (no markup, no screen-local token file). Project tokens read from `src/shared/config/tokens.css`. Sibling screen: `01-active-set.md` — same screen, same components, different state.

## Zones
- Top row: back button, centred group title + elapsed time, "Болит" pill. Identical to 01.
- Exercise progress: 6 segments; segment 1 full (holo), segment 2 about half filled (sky), segments 3-6 empty.
- Heading: exercise name and the "why" line. Identical to 01.
- Set list: set 1 finished ("Легко"), set 2 finished ("Нормально"), then the open active-set card (the next set, number not shown), then one coming row (4).
- Bottom: the rest-timer card (light card) in the place of the "next exercise" card of 01.

## What changed against 01-active-set
- Set 2 is now a finished SetRow (rating word, sky circle) — it was the open card in 01.
- The ActiveSet card now sits where set 3 would be; no row 3 is drawn (the open set has no row), row 4 stays as a coming row.
- The bottom card is RestTimer instead of NextExerciseCard. The two never show together.
- Progress segment 2 is fuller than in 01 (about 50% vs about 25%) — one more set done.

## Components
- WorkoutTopBar — [Reuse from 01] — back, title + elapsed time, "Болит".
  - states: idle
  - data: group title, elapsed text — MOCK ("Грудь и спина", "18 минут")
  - layer: features/workout (ui/)
  - tokens: var(--text), var(--text-muted), var(--surface), var(--radius-pill), var(--tap-min)
- ExerciseProgress — [Reuse from 01] — 6 segments, per-segment state done / current / todo.
  - states: idle
  - data: total (6), current index (2), share of current exercise done (about half — MOCK)
  - layer: features/workout (ui/)
  - tokens: var(--holo), var(--sky), var(--mark-off), var(--radius-bar), var(--space-2)
- SetRow — [Reuse] — 3 instances here: finished (set 1, rating 2), finished (set 2, rating 3), coming (set 4).
  - states: finished (tap = edit) / coming
  - data: number, weight (null = own body weight), reps, rating?
  - layer: features/workout (ui/) — exists
  - tokens: var(--surface), var(--aqua) (circle of rating 2), var(--sky) (circle of rating 3), var(--surface-control), var(--text), var(--text-faint), var(--text-muted), var(--radius-md)
- ActiveSet — [Reuse] — open card with two NumberFields, RatingBar, main button "Подход готов".
  - states: idle (values filled from plan; here 45 кг / 8 раз / rating 3)
  - data: weight (null = own body weight), reps, rating, weightStep
  - layer: features/workout (ui/) — exists
  - tokens: var(--surface-active), var(--shadow-active), var(--radius-lg), var(--space-3)
- NumberField — [Reuse] — 2 instances (кг, раз).
  - states: idle / min / max
  - data: value, unit, step, min, max
  - layer: features/workout (ui/) — exists
  - tokens: var(--surface-sunken), var(--surface-control), var(--holo), var(--font-number), var(--radius-md), var(--tap-min)
- RatingBar — [Reuse] — caption "Нагрузка", rating word at right, 5 bars 1..3 filled.
  - states: 1..5 (here 3)
  - data: rating
  - layer: features/workout (ui/) — exists
  - tokens: var(--sky), var(--surface-control), var(--on-accent), var(--text-soft)
- RestTimer — [Reuse] — light card pinned to the bottom: progress ring, countdown "1:15" with caption "отдых", "+30 с" button, "Дальше" button.
  - states: counting / time up (calls finish once). Only counting is drawn.
  - data: endsAt, totalSeconds (ring about 5/6 full here — consistent with 75 s of 90 s left; MOCK), extend seconds (30), finish event
  - layer: features/workout (ui/) — exists (`RestTimer.tsx`)
  - tokens: var(--action) (card), var(--on-accent) (text, ring, "Дальше" fill), var(--text) (text on "Дальше"), var(--radius-lg), var(--radius-pill), var(--control-height), var(--space-3). Two local greys in the module (ring track, "+30 с" fill) — allowed exception in `design-system.md` line 80; no token exists.
- WorkoutView — [Reuse from 01] — page composition; in this state it swaps the bottom slot from NextExerciseCard to RestTimer and renders the just-finished set as a finished row.
  - states: idle / resting (this screen) / exercise-done (03)
  - data: session from the workout entity; rest end time held in view state
  - layer: features/workout (index.ts exports it); `pages/WorkoutPage.tsx` stays thin
  - tokens: var(--bg), var(--text), var(--text-muted), var(--space-5)

## Findings
- No new component is needed. The screen is a state of WorkoutView: the bottom slot is RestTimer, the set list has one more finished row.
- RestTimer is already in `features/workout/ui`; no feature logic sits in `shared/ui`.
- The exercise heading stays inline in WorkoutView (single-use, no behaviour), as decided for 01.
