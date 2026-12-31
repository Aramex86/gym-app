# Component inventory: 03-exercise-done

evidence: image-only (screen.png). The cut is inherited from `01-active-set` and `02-rest`. This screen adds no new component.

## Components
| name | status | reuse | behavior | file (proposed) |
|---|---|---|---|---|
| WorkoutTopBar | reuse | 01, 02, 03 | back event, pain event | features/workout/ui/WorkoutTopBar |
| ExerciseProgress | reuse | 01, 02, 03; 6 segments | none | features/workout/ui/ExerciseProgress |
| SetRow | reuse | 4x on this screen | edit when finished | features/workout/ui/SetRow |
| NextExerciseCard | reuse | 01, 03 | open-next event | features/workout/ui/NextExerciseCard |
| WorkoutView | reuse | page composition + session | owns the session | features/workout/ui/WorkoutView |

Shared atoms reused: IconButton (back), Button (outline variant for "Закончить тренировку", pill for "Болит"), Icon (`forward`).

## Cards

### SetRow (as used here)
- inputs: number, weight, reps, rating
- states: finished (all 4)
- outputs: edit event
- reuse: 4 rows -> one SetRow; the circle colour comes from the rating, not from a per-row component
- behavior: unchanged
- limits: no coming row and no active card on this screen
- source: screen.png rows y=346..454, 470..578, 594..702, 718..826 (2x)

### NextExerciseCard
- inputs: next exercise name
- states: idle (hidden when there is none; rule from the task card)
- outputs: open-next event
- reuse: 01 and 03
- behavior: unchanged
- limits: does not navigate by itself
- source: screen.png y=1520..1656 (2x)

### ExerciseProgress
- unchanged from 01. Input differs: current segment share = full.
- source: screen.png y=144..152 (2x)

### WorkoutTopBar, WorkoutView
- unchanged from 01/02. WorkoutView swaps the bottom slot to finish button + NextExerciseCard.

## Shell
- page composition only: padding -> top bar -> progress -> heading -> set list (4 rows) -> flexible space -> bottom slot
- bottom slot: finish button above NextExerciseCard, gap 8 at 1x; pinned to the bottom
- shell must not contain pane internals

## Merges and cuts
- 4 SetRow lines -> one SetRow.
- "Закончить тренировку" is a labelled Button with one event and no state of its own. It is not wrapped in a module (a shallow pass-through, ADR-0023). It stays markup in WorkoutView.
- Exercise heading stays inline in WorkoutView (as in 01).
