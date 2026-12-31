---
title: "IconButton (back)"
component: "IconButton (back)"
status: ["Reuse"]
screens: ["01-active-set"]
layer: "shared/ui/atoms"
tokens: ["var(--surface)","var(--text)","var(--tap-min)","var(--focus)"]
updated: "2026-12-31"
---

# IconButton (back)

Responsibility: round back button in the top row.

## States
- idle
- focus

## Data
- icon `back`, label "Назад"

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
