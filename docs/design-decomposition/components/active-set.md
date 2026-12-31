---
title: "ActiveSet"
component: "ActiveSet"
status: ["Reuse"]
screens: ["01-active-set","02-rest"]
layer: "features/workout (ui/)"
tokens: ["var(--surface-active)","var(--shadow-active)","var(--radius-lg)","var(--space-3)"]
updated: "2026-12-31"
---

# ActiveSet

Responsibility: the open card: weight and reps fields, load rating, main button.

## States
- new set (values filled from plan, button "Подход готов")
- correction (button "Сохранить")
- own weight (`weight: null`, no weight field)

## Data
- weight (nullable), reps, rating, weightStep from the plan/exercise

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md

## Contract
- `value {weight: number|null, reps, rating}` — `weight: null` = own body weight, weight field not rendered
- `weightStep`
- `onChange(value)`
- `onDone()`
- `submitLabel?` — default `Подход готов`; a correction passes `Сохранить`

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
