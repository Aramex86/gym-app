---
title: "NumberField"
component: "NumberField"
status: ["Reuse"]
screens: ["01-active-set","02-rest"]
layer: "features/workout (ui/)"
tokens: ["var(--surface-sunken)","var(--surface-control)","var(--holo)","var(--font-number)","var(--radius-md)","var(--tap-min)"]
updated: "2026-12-31"
---

# NumberField

Responsibility: two instances (кг, раз): key number, −, unit, +.

## States
- idle
- min-disabled
- max-disabled
- min
- max

## Data
- value, unit, step, min, max

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md

## Contract
Props: `label, unit, value, step, min, max, onChange, lessLabel?, moreLabel?`.
- `lessLabel` / `moreLabel` (optional): aria-label of − / +. When absent: `${label}: меньше` / `${label}: больше`.
- Used by: `src/features/workout/ui/ActiveSet.tsx` only.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
