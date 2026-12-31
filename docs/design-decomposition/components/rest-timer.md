---
title: "RestTimer"
component: "RestTimer"
status: ["Reuse"]
screens: ["02-rest"]
layer: "features/workout (ui/) — exists (`RestTimer.tsx`)"
tokens: ["var(--action) (card)","var(--on-accent) (text","ring","\"Дальше\" fill)","var(--text) (text on \"Дальше\")","var(--radius-lg)","var(--radius-pill)","var(--control-height)","var(--space-3). Two local greys in the module (ring track","\"+30 с\" fill) — allowed exception in `design-system.md` line 80; no token exists."]
updated: "2026-12-31"
---

# RestTimer

Responsibility: light card pinned to the bottom: progress ring, countdown "1:15" with caption "отдых", "+30 с" button, "Дальше" button.

## States
- counting
- time up (calls finish once). Only counting is drawn.

## Data
- endsAt, totalSeconds (ring about 5/6 full here — consistent with 75 s of 90 s left; MOCK), extend seconds (30), finish event

## Consumers
- 02-rest — docs/design-decomposition/02-rest.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
