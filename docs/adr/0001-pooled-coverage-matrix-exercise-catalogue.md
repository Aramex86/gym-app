# ADR-0001: Pooled four-equipment coverage matrix for the exercise catalogue test

- Status: accepted
- Deciders: human (owner decision of 2026-12-31)
- Date: 2026-12-31
- Scope: src/entities/exercise — data-test design only; no catalogue record or tag changed

## Context

The 03-exercise-catalogue plan required an integrity test proving minimum catalogue coverage: at least 2 exercises per muscle group for every weighted equipment type individually (a per-equipment 2x10 matrix). During the circle it became clear that a per-equipment requirement over-counts: real training pools barbell, dumbbells, cables and machines together, so a muscle group served well across the four pools can still fail a single-pool check, and forcing the test green would push unjustified catalogue records or tags.

The owner was asked for a decision and responded on 2026-12-31.

## Decision

The owner decided:

> Coverage test: the card means the four equipment types together, not each alone. Pool barbell, dumbbells, cables and machines. (1) With no sore area and with each single sore area, chest, back, shoulders, glutes, quadriceps and hamstrings each have at least 2 exercises. (2) With no sore area, each of the ten muscle groups has at least 2. This replaces the per-equipment matrix of the plan. Keep all 72 records and their tags. Change only catalogue.test.ts and only this test.

Concretely:

- The coverage test in `src/entities/exercise/__tests__/catalogue.test.ts` (the `weighted coverage matrix` describe block, catalogue.test.ts:238-297) asserts the two-tier rule over the pooled four-equipment set instead of the ten per-equipment matrices.
- Tier 1: with no sore area and with each single sore area, each of the six card muscle groups (chest, back, shoulders, glutes, quadriceps, hamstrings) has at least 2 exercises among barbell+dumbbells+cables+machines.
- Tier 2: with no sore area, each of the ten muscle groups has at least 2 pooled exercises.
- All 72 catalogue records and their health/sore-area tags stay exactly as authored; the review findings about individual tags (lunges/step-ups knees, loaded trunk rotations back) and the `barbell-lying-fly` record are settled by "keep all 72 records and their tags".
- Nothing outside `catalogue.test.ts` changed because of this decision.

## Alternatives considered

- Keep the plan's per-equipment 2x10 matrix — rejected: over-strict for shared equipment pools and would require catalogue changes the owner explicitly forbade.
- Weaken or delete the coverage test — rejected: the decision strengthens the pooled assertion (sore-area combos included) while only changing the pooling rule.

## Consequences

- The pooled matrix is the coverage contract for the exercise catalogue going forward; reviewers should not re-raise the per-equipment matrix or the settled tag findings.
- If the catalogue grows or health tagging changes, the pooled two-tier assertions remain the gate; a red result calls for a justified record or a corrected tag, not a weaker test.
