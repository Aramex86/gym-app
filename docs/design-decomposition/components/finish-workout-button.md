---
title: "FinishWorkoutButton"
component: "FinishWorkoutButton"
status: ["Variant"]
screens: ["03-exercise-done"]
layer: "shared/ui (existing `Button`; an outline variant is needed if none exists, a finding to check at planning)"
tokens: ["var(--text)","var(--border) (KNOWLEDGE GAP: border token name)","var(--focus)"]
updated: "2026-12-31"
---

# FinishWorkoutButton

Responsibility: a full-width outlined button, "Закончить тренировку". Use the shared `Button` with an outline variant. It is not a new component.

## States
- idle | pressed | focus

## Data
- none; it emits a finish-workout event

## Consumers
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
