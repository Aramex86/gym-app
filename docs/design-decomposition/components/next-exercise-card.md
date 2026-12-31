---
title: "NextExerciseCard"
component: "NextExerciseCard"
status: ["New","Reuse from 01"]
screens: ["01-active-set","03-exercise-done"]
layer: "features/workout (ui/); the chevron is Icon `forward` from shared/ui/atoms"
tokens: ["var(--surface)","var(--text)","var(--text-muted)","var(--radius-lg)","var(--space-4)","var(--action)","var(--on-accent)"]
updated: "2026-12-31"
---

# NextExerciseCard

Responsibility: "Следующее упражнение" + name + chevron; a tap skips ahead.

## States
- dark (`--surface`): a set is open
- main (`--action`): exercise has no sets left
- hidden: parent decision, no target

## Data
- next exercise name ("Тяга верхнего блока" — MOCK)

## Consumers
- 01-active-set — docs/design-decomposition/01-active-set.md
- 03-exercise-done — docs/design-decomposition/03-exercise-done.md

## Contract
```ts
export interface NextExerciseCardProps {
  name: string;      // next exercise name
  main: boolean;     // true = the one main action (white card, `--action`); false = dark `--surface`
  onOpen: () => void;
}
```
The parent hides the card when there is no target; the component has no hidden state.

## Change law
- Logic-only change: keep this contract; edit the component and its tests.
- Contract change (props / events / slots / data): update this card and every consumer map listed above.
