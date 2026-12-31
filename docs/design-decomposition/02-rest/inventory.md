# Component inventory: 02-rest

evidence: image-only (screen.png). No markup exists, so every cut comes from the picture and from the cut already made for `01-active-set`. This screen adds no new component.

## Components
| name | status | reuse | behavior | file (proposed) |
|---|---|---|---|---|
| WorkoutTopBar | reuse | 01, 02, 03 | back event, pain event | features/workout/ui/WorkoutTopBar |
| ExerciseProgress | reuse | 01, 02, 03; 6 segments | none | features/workout/ui/ExerciseProgress |
| SetRow | reuse | 3x on this screen | edit when finished | features/workout/ui/SetRow |
| ActiveSet | reuse | 01, 02 | change values, done | features/workout/ui/ActiveSet |
| NumberField | reuse | 2x in ActiveSet | step up/down | features/workout/ui/NumberField |
| RatingBar | reuse | in ActiveSet | pick rating | features/workout/ui/RatingBar |
| RestTimer | reuse | this screen (exists) | countdown, extend, finish | features/workout/ui/RestTimer |
| WorkoutView | reuse | page composition + session | owns session and rest end time | features/workout/ui/WorkoutView |

Shared atoms reused as they are: IconButton (back), Button (main, "Болит").

## Cards

### RestTimer
- inputs: end time, total seconds, extend step (30 s)
- states: counting | time up
- outputs: extend(seconds); finish (on "Дальше" and once when time is up)
- reuse: this screen only, but it owns a clock, two events and a guard (finish once) -> passes the behavioral test
- behavior: reads the clock from the end time, so a locked phone does not break it; the reduced-motion rule does not stop it (`design-system.md`)
- limits: does not decide what happens after finish (next set vs. next exercise); does not start itself
- source: screen.png y=1520..1656 (2x)

### SetRow (as used here)
- inputs: number, weight, reps, rating?
- states: finished (set 1 rating 2, set 2 rating 3) | coming (set 4)
- outputs: edit event when finished
- reuse: 3 rows -> one SetRow with two states, not 3 components
- behavior: unchanged
- limits: the open set has no row (the ActiveSet card stands in its place)
- source: screen.png rows at y=346..454, 470..578, 1246..1354 (2x)

### WorkoutTopBar, ExerciseProgress, ActiveSet, NumberField, RatingBar, WorkoutView
- unchanged from `01-active-set/inventory.md`; same cards apply.
- ExerciseProgress differs only in input: the current segment is about half filled.

## Shell
- page composition only: padding -> top bar -> progress -> heading -> set list (rows 1, 2, active card, row 4) -> flexible space -> bottom slot
- bottom slot holds RestTimer while resting, NextExerciseCard otherwise; one slot, never both
- shell must not contain pane internals

## Merges and cuts
- 3 SetRow lines -> one SetRow with finished/coming states.
- Light timer card is NOT cut into Ring + Clock + two buttons: ring and clock are single-use with no behaviour of their own, "+30 с" and "Дальше" are two different buttons used once. They stay markup inside RestTimer (a module each would be a shallow pass-through, ADR-0023).
- Rest bottom slot and NextExerciseCard stay two components: different content and events, one slot.
