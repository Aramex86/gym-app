---
title: "WorkoutView"
component: "WorkoutView"
status: ["Reuse from 01","Reuse from 01/02"]
screens: ["02-rest","03-exercise-done"]
layer: "features/workout (index.ts exports it); `pages/WorkoutPage.tsx` stays thin"
tokens: ["var(--bg)","var(--text)","var(--text-muted)","var(--space-5)","none of its own"]
updated: "2026-12-31"
---

# WorkoutView

Responsibility: page composition; in this state it swaps the bottom slot from NextExerciseCard to RestTimer and renders the just-finished set as a finished row.

## States
- loading (renders nothing)
- error (alert)
- none (redirect to Today)
- active set
- resting (this screen)
- exercise-done (03)
- pain
- correcting a set
- finish confirm

## Data
- session from the workout entity; rest end time held in view state
- session

## Consumers
- 02-rest — docs/design-decomposition/02-rest.md
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
No props. Data comes from `useWorkoutSession`.
Events lead to `/` (back on the first exercise, no workout) and `/review` (finish).
Bottom slot (pinned): save error, FinishConfirm, finish button, then RestTimer or NextExerciseCard.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
