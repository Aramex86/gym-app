---
title: "RatingBar"
component: "RatingBar"
status: ["Reuse"]
screens: ["01-active-set","02-rest"]
layer: "features/workout (ui/)"
tokens: ["var(--sky) (rating 3 fill and word)","var(--surface-control) (bars 4-5)","var(--on-accent)","var(--text-soft)","var(--sky)","var(--surface-control)"]
updated: "2026-12-31"
---

# RatingBar

Responsibility: "Нагрузка" caption, rating word, five bars of growing height; bars 1..value are filled.

## States
- value 1..5 (here 3
- "Нормально")
- 1..5 (here 3)

## Data
- rating (DEFAULT_RATING = 3)
- rating

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 02-rest — docs/design-decomposition/02-rest.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
