---
title: "Button \"Болит\""
component: "Button \"Болит\""
status: ["Reuse"]
screens: ["01-active-set"]
layer: "shared/ui/atoms"
tokens: ["var(--surface)","var(--text)","var(--radius-pill)","var(--tap-min)"]
updated: "2026-12-31"
---

# Button "Болит"

Responsibility: pill button; `variant="quiet"` or `outline` closest, pick at the plan gate (KNOWLEDGE GAP, fill is `--surface`, no border).

## States
- idle
- focus

## Data
- label "Болит"

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
