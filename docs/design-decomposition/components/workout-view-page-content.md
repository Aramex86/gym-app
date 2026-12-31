---
title: "WorkoutView (page content)"
component: "WorkoutView (page content)"
status: ["New"]
screens: ["01-active-set"]
layer: "features/workout (index.ts exports it); `pages/WorkoutPage.tsx` stays thin"
tokens: ["var(--bg)","var(--text)","var(--text-muted)","var(--space-5)","var(--space-6)"]
updated: "2026-12-31"
---

# WorkoutView (page content)

Responsibility: composes the above, owns the exercise heading (title + why line) inline, owns session state.

## States
- idle
- loading
- empty
- error
- done (screen-level; only idle is drawn)

## Data
- session from workout entity

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md

## Contract
Props, events and slots: not specified in the map — fill on first contract change.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
