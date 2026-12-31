source: 2e3a94d0
# Screen map: 03-exercise-done
Source: screen.png (780x1688, 2x). Tokens: `src/shared/config/tokens.css`, `src/shared/config/typography.css`. Evidence: image-only (no markup). Same screen shell as `01-active-set` and `02-rest`.

## Zones
- Top row: back button, group title with elapsed time, "Болит" pill.
- Progress: 6 segments; segments 1 and 2 are filled, 3-6 are empty.
- Heading: exercise title and the why line.
- Set list: four finished rows, every one with a rating word. There is no active card and no coming row.
- Free space: fluid, between the list and the bottom slot.
- Bottom slot: an outlined "Закончить тренировку" button, then the white "Следующее упражнение" card.

## Components
- WorkoutTopBar — [Reuse from 01] — back and pain events.
  - states: idle
  - data: group title, elapsed minutes text
  - layer: features/workout
  - tokens: var(--surface), var(--text), var(--text-muted)
- ExerciseProgress — [Reuse from 01] — 6 segments with one state each.
  - states: done | current | todo. Here segment 1 is full (aqua to mint gradient on the picture, read as the holo done segment) and segment 2 is full sky (current exercise, all sets finished). Segments 3-6 are todo.
  - data: total 6, current index 2, share done of current = 1
  - layer: features/workout
  - tokens: var(--holo), var(--sky), var(--mark-off)
- SetRow — [Reuse from 01] — a finished set line. 4 rows here, one component with a rating-colour variant.
  - states: finished (all 4)
  - data: number, weight (null = own body weight), reps, rating (2, 3, 3, 4 read from the circle colours: aqua, sky, sky, violet; words `Легко`, `Нормально`, `Нормально`, `Тяжело`)
  - layer: features/workout
  - tokens: var(--surface), var(--text), var(--text-muted), var(--aqua), var(--sky), var(--violet), via `--rate` from `rating.module.css`
- FinishWorkoutButton — [Variant] — a full-width outlined button, "Закончить тренировку". Use the shared `Button` with an outline variant. It is not a new component.
  - states: idle | pressed | focus
  - data: none; it emits a finish-workout event
  - layer: shared/ui (existing `Button`; an outline variant is needed if none exists, a finding to check at planning)
  - tokens: var(--text), var(--border) (KNOWLEDGE GAP: border token name), var(--focus)
- NextExerciseCard — [Reuse from 01] — "Следующее упражнение" and the name of the next exercise, a chevron at the right.
  - states: idle
  - data: next exercise name
  - layer: features/workout
  - tokens: var(--action), var(--on-accent), var(--text) (KNOWLEDGE GAP: the card is white on this screen; in 01 it is a `--surface` card; see Knowledge gaps)
- WorkoutView — [Reuse from 01/02] — composition and session state. In this state it shows the finished list and the finish button above the next card, and no ActiveSet or RestTimer.
  - states: exercise done
  - data: session
  - layer: features/workout
  - tokens: none of its own

## Not on this screen
- ActiveSet, NumberField, RatingBar, RestTimer: not shown. The bottom slot holds the finish button and NextExerciseCard.

## Antipatterns
- 4 finished rows -> one SetRow, not 4 components.
- A "done exercise" copy of the screen -> same WorkoutView with a different state.

## Knowledge gaps
- KNOWLEDGE GAP: no markup or token file; every value is read from the picture.
- ANSWERED (plan 09): the next card has two looks. White (`main`) when the exercise has no sets left, as here; dark `--surface` while sets remain, as in 01. `NextExerciseCard` takes a `main` prop.
- ANSWERED (plan 09): "Закончить тренировку" shows only when the exercise is closed, and not during rest or the finish confirmation. With sets left, the user ends the workout through `FinishConfirm`.
- ANSWERED (plan 09): `Button` has an `outline` variant, and the finish button uses it.
