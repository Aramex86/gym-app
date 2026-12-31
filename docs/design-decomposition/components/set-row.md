---
title: "SetRow"
component: "SetRow"
status: ["Reuse","Reuse from 01"]
screens: ["01-active-set","02-rest","03-exercise-done"]
layer: "features/workout (ui/)"
tokens: ["var(--surface)","var(--aqua) (rating 2 circle)","var(--surface-control)","var(--text)","var(--text-faint)","var(--text-muted)","var(--radius-md)","var(--aqua) (circle of rating 2)","var(--sky) (circle of rating 3)","var(--aqua)","var(--sky)","var(--violet)","via `--rate` from `rating.module.css`"]
updated: "2026-12-31"
---

# SetRow

Responsibility: set number in a circle, "45 кг × 8", rating word at the right. 3 instances: finished (rating word, coloured circle by rating), coming (muted, grey circle).

## States
- finished (tap = edit)
- coming
- finished (all 4)

## Data
- number, weight, reps, rating?
- number, weight, reps, rating (2, 3, 3, 4 read from the circle colours: aqua, sky, sky, violet; words `Легко`, `Нормально`, `Нормально`, `Тяжело`)

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
`number: number; weight: number | null (null = own body weight); reps: number; rating?: Rating (absent = coming set); onEdit?: () => void (only a finished set is a button)`.

With `weight = null` the load reads `Свой вес × 8`; with a number it reads `45 кг × 8`.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
