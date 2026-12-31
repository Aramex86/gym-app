---
title: "Button main \"Подход готов\""
component: "Button main \"Подход готов\""
status: ["Reuse"]
screens: ["01-active-set"]
layer: "shared/ui/atoms"
tokens: ["var(--action)","var(--on-accent)","var(--radius-pill)","var(--button-height)"]
updated: "2026-12-31"
---

# Button main "Подход готов"

Responsibility: the one main button.

## States
- idle
- pressed

## Data
- label

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
