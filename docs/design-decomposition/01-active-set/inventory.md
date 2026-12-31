# Component inventory: 01-active-set

evidence: image-only (screen.png). No markup exists, so every cut below comes from the picture.

## Components
| name | status | reuse | behavior | file (proposed) |
|---|---|---|---|---|
| WorkoutTopBar | new | this screen only | back event, pain event | features/workout/ui/WorkoutTopBar |
| ExerciseProgress | new | 6 segments repeated | none | features/workout/ui/ExerciseProgress |
| ActiveSet | reuse | existing | change values, done | features/workout/ui/ActiveSet |
| NumberField | reuse | 2x in ActiveSet | step up/down | features/workout/ui/NumberField |
| RatingBar | reuse | in ActiveSet | pick rating | features/workout/ui/RatingBar |
| SetRow | reuse | 3x on screen | edit when finished | features/workout/ui/SetRow |
| NextExerciseCard | new | this screen only | skip-ahead event | features/workout/ui/NextExerciseCard |
| WorkoutView | new | page composition + session state | owns the session | features/workout/ui/WorkoutView |

Shared atoms reused as they are: IconButton (back), Button (main, and the "Болит" pill), Icon (`forward`).

## Cards

### WorkoutTopBar
- inputs: group title, elapsed minutes text
- states: idle
- outputs: back event; pain event
- reuse: none
- behavior: forwards two events. The pain event is a guard-relevant event: pain always wins over the model.
- limits: does not own the timer or the session; does not decide what pain does
- source: screen.png y=0..120

### ExerciseProgress
- inputs: total, current index, share done of the current one
- states: done | current | todo (per segment)
- outputs: markup only
- reuse: 6 segments repeated
- behavior: none (pure presentation)
- limits: 6 near-identical segments -> one component with a per-segment state, not 6
- source: screen.png y=72..76 (at 1x)

### ActiveSet
- inputs: weight, reps, rating, weight step
- states: idle
- outputs: change(value), done
- reuse: existing in `features/workout`
- behavior: unchanged
- limits: does not save; the parent saves in done
- source: screen.png y=235..553 (1x)

### NumberField
- inputs: label, unit, value, step, min, max
- states: idle | minimum | maximum
- outputs: change(value)
- reuse: 2 on this screen
- behavior: unchanged
- limits: weight and reps are one component with different inputs, not two
- source: screen.png y=251..365 (1x)

### RatingBar
- inputs: rating 1..5
- states: 1..5
- outputs: change(rating)
- reuse: existing
- behavior: unchanged
- limits: none
- source: screen.png y=385..465 (1x)

### SetRow
- inputs: number, weight, reps, rating?
- states: finished | coming
- outputs: edit event when finished
- reuse: 3 rows here (1 finished, 2 coming) -> one component with two states, not three
- behavior: unchanged
- limits: the row of the open set is not drawn; the ActiveSet card takes its place
- source: screen.png rows at y=173..227, 561..615, 623..677 (1x)

### NextExerciseCard
- inputs: next exercise name
- states: idle (hidden when there is none; rule from the task card)
- outputs: open-next event
- reuse: none
- behavior: one tap event; kept as a component because it owns the event and the hidden state
- limits: does not navigate by itself
- source: screen.png y=760..828 (1x)

### WorkoutView
- inputs: workout session
- states: idle | loading | empty | error | done
- outputs: saved set; pain; next exercise
- reuse: none
- behavior: owns the current set and the order of sets
- limits: no markup of the panes' insides; exercise heading (title + why line) stays inline here
- source: whole screen

## Shell
- page composition only: padding -> top bar -> progress -> heading -> set list -> flexible space -> next exercise card
- the next exercise card is pinned to the bottom; the set list scrolls when it is long
- shell must not contain pane internals

## Merges and cuts
- 3 SetRow lines -> one SetRow with finished/coming states, not 3 components.
- 2 NumberField tiles -> one NumberField, not WeightField + RepsField.
- 6 progress segments -> one ExerciseProgress, not 6 components.
- Exercise heading (title + why line): single-use, no behaviour -> inline in WorkoutView (a module would be a shallow pass-through).
