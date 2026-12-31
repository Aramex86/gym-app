---
title: "WorkoutTopBar"
component: "WorkoutTopBar"
status: ["New","Reuse from 01"]
screens: ["01-active-set","02-rest","03-exercise-done"]
layer: "features/workout (ui/)"
tokens: ["var(--text)","var(--text-muted)","var(--tap-min)","var(--space-2)","var(--space-4)"]
updated: "2026-12-31"
---

# WorkoutTopBar

Responsibility: back, group title + elapsed time, "Болит" button; reports back and pain events only.

## States
- idle
- pain marked (aria-pressed)
- minutes hidden

## Data
- group title ("Грудь и спина"), elapsed minutes ("18 минут" or null) — text from the workout session

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
Props: `title: string`, `minutes: string | null` (null hides the line), `pain: boolean`, `onBack()`, `onPain()`.
Pain button: `quiet` when off, `outline` + check icon when on; always `aria-pressed`.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
