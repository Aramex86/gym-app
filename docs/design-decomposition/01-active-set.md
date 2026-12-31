source: bf42790f
# Screen map: 01-active-set
Source: screen.png (780x1688 = 2x of 390x844). evidence: image-only (no markup, no screen-local token file). Project tokens read from `src/shared/config/tokens.css`, rules from `docs/design-system.md`.

## Zones
- Top row: back button, centred exercise-group title with a second line (elapsed time), "Болит" pill at the right.
- Exercise progress: one line of 6 segments; the first is full (holo), the second is part-filled (sky), the other four are empty.
- Heading: exercise name and one line saying why today's weight is what it is.
- Set list: one finished row (set 1, with rating word), then the open active-set card, then two coming rows (3, 4).
- Bottom: "next exercise" card, pinned under the content, with a chevron.

## Components
- WorkoutTopBar — [New] — back, group title + elapsed time, "Болит" button; reports back and pain events only.
  - states: idle
  - data: group title ("Грудь и спина"), elapsed minutes ("18 минут") — MOCK text, from the workout session
  - layer: features/workout (ui/)
  - tokens: var(--text), var(--text-muted), var(--surface), var(--radius-pill), var(--tap-min), var(--space-4), var(--space-5)
- IconButton (back) — [Reuse] — round back button in the top row.
  - states: idle / focus
  - data: icon `back`, label "Назад"
  - layer: shared/ui/atoms
  - tokens: var(--surface), var(--text), var(--tap-min), var(--focus)
- Button "Болит" — [Reuse] — pill button; `variant="quiet"` or `outline` closest, pick at the plan gate (KNOWLEDGE GAP, fill is `--surface`, no border).
  - states: idle / focus
  - data: label "Болит"
  - layer: shared/ui/atoms
  - tokens: var(--surface), var(--text), var(--radius-pill), var(--tap-min)
- ExerciseProgress — [New] — row of N equal segments: done, current (partly filled), todo.
  - states: idle
  - data: total exercises (6), index of current exercise, share of the current exercise's sets done (from the session)
  - layer: features/workout (ui/)
  - tokens: var(--holo) (done segment), var(--sky) (current fill), var(--mark-off) (empty), var(--radius-bar), var(--space-2)
- ActiveSet — [Reuse] — the open card: weight and reps fields, load rating, main button.
  - states: idle (values filled from plan)
  - data: weight (null = own body weight), reps, rating, weightStep from the plan/exercise
  - layer: features/workout (ui/)
  - tokens: var(--surface-active), var(--shadow-active), var(--radius-lg), var(--space-3)
- NumberField — [Reuse] — two instances (кг, раз): key number, −, unit, +.
  - states: idle / min-disabled / max-disabled
  - data: value, unit, step, min, max
  - layer: features/workout (ui/)
  - tokens: var(--surface-sunken), var(--surface-control), var(--holo), var(--font-number), var(--radius-md), var(--tap-min)
- RatingBar — [Reuse] — "Нагрузка" caption, rating word, five bars of growing height; bars 1..value are filled.
  - states: value 1..5 (here 3, "Нормально")
  - data: rating (DEFAULT_RATING = 3)
  - layer: features/workout (ui/)
  - tokens: var(--sky) (rating 3 fill and word), var(--surface-control) (bars 4-5), var(--on-accent), var(--text-soft)
- Button main "Подход готов" — [Reuse] — the one main button.
  - states: idle / pressed
  - data: label
  - layer: shared/ui/atoms
  - tokens: var(--action), var(--on-accent), var(--radius-pill), var(--button-height)
- SetRow — [Reuse] — set number in a circle, "45 кг × 8", rating word at the right. 3 instances: finished (rating word, coloured circle by rating), coming (muted, grey circle).
  - states: finished (tap = edit) / coming
  - data: number, weight (null = own body weight), reps, rating?
  - layer: features/workout (ui/)
  - tokens: var(--surface), var(--aqua) (rating 2 circle), var(--surface-control), var(--text), var(--text-faint), var(--text-muted), var(--radius-md)
- NextExerciseCard — [New] — "Следующее упражнение" + name + chevron; a tap skips ahead.
  - states: idle / hidden on the last exercise (rule from task card, not from picture)
  - data: next exercise name ("Тяга верхнего блока" — MOCK)
  - layer: features/workout (ui/); the chevron is Icon `forward` from shared/ui/atoms
  - tokens: var(--surface), var(--text), var(--text-muted), var(--radius-lg), var(--space-4)
- WorkoutView (page content) — [New] — composes the above, owns the exercise heading (title + why line) inline, owns session state.
  - states: idle / loading / empty / error / done (screen-level; only idle is drawn)
  - data: session from workout entity
  - layer: features/workout (index.ts exports it); `pages/WorkoutPage.tsx` stays thin
  - tokens: var(--bg), var(--text), var(--text-muted), var(--space-5), var(--space-6)

## Findings
- Nothing in shared/ui is feature-specific here; all new pieces stay in `features/workout`.
- The exercise heading (title + why line) is single-use, no behaviour → inline in WorkoutView, not a component.
