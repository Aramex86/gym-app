---
title: "ExerciseProgress"
component: "ExerciseProgress"
status: ["New","Reuse from 01"]
screens: ["01-active-set","02-rest","03-exercise-done"]
layer: "features/workout (ui/)"
tokens: ["var(--holo) (done segment)","var(--sky) (current fill)","var(--mark-off) (empty)","var(--radius-bar)","var(--space-2)","var(--holo)","var(--sky)","var(--mark-off)"]
updated: "2026-12-31"
---

# ExerciseProgress

Responsibility: row of N equal segments: done, current (partly filled), todo.

## States
- idle
- done | current | todo. Here segment 1 is full (aqua to mint gradient on the picture
- read as the holo done segment) and segment 2 is full sky (current exercise
- all sets finished). Segments 3-6 are todo.

## Data
- total exercises (6), index of current exercise, share of the current exercise's sets done (from the session)
- total (6), current index (2), share of current exercise done (about half — MOCK)
- total 6, current index 2, share done of current = 1

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
Props: `segments: readonly { state: 'done' | 'current' | 'todo'; share: number }[]` (share 0..1, used by `current`), `label: string` (e.g. "Упражнение 2 из 6").
Renders `div role="img" aria-label={label}`; 4 px segments, gap `--space-2`; done = `--holo`, current = `--sky` fill of `share * 100%`, todo empty. No events, no slots.
Code: `src/features/workout/ui/ExerciseProgress.tsx`.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
