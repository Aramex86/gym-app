# Screen map: 02-rest — fidelity contract
Source: screen.png (780x1688, 2x; values below are divided by 2 to 1x). Tokens: `src/shared/config/tokens.css`. Existing code: `src/features/workout/ui/RestTimer.module.css` (used as a hint for values, not as source of truth for the picture).

## Fidelity contract
- Everything above the bottom card is the same as `01-active-set-fidelity.md` (top row, heading, rows, active card). This file states only what is different or new: the two finished rows, the progress fill and the rest-timer card.

### 1. Viewport and grid
- target viewport: 390x844; one column; side margin 16 (timer card x=16..374); gap between cards 8 (rows at y=173..227 and 235..289)
- fixed: top row, rows (54), active card, timer card (68, bottom margin 16); fluid: free space between row 4 and timer card
- source: `screen.png` measured

### 2. Typography
| role | family | size | weight | line-height | letter-spacing | case | colour token | where |
|---|---|---|---|---|---|---|---|---|
| countdown "1:15" | Onest (digits look like Onest, not Unbounded) | about 24 (code: 24) | 700 | 1.1 | normal | digits | var(--on-accent) | timer card |
| caption "отдых" | Onest | about 14 | 600 | 1.2 | normal | lower | var(--on-accent) (reads as a dim grey; KNOWLEDGE GAP: token or opacity) | timer card |
| "+30 с" | Onest | about 16 | 700 | KNOWLEDGE GAP | normal | sentence | var(--on-accent) | timer card |
| "Дальше" | Onest | about 16 | 700 | KNOWLEDGE GAP | normal | sentence | var(--text) | timer card |
| rating word in finished row | Onest | `text-label` | 600 | 1.35 | normal | sentence | var(--text-muted) | rows 1, 2 |
- other roles: as in 01. source: `screen.png` measured; sizes marked about were not measured exactly.

### 3. Colour
| token | value source | where used |
|---|---|---|
| var(--action) | `tokens.css` | timer card background (white) |
| var(--on-accent) | `tokens.css` | timer text, ring progress arc, "Дальше" fill |
| var(--text) | `tokens.css` | "Дальше" text |
| KNOWLEDGE GAP: ring track grey | no token | timer ring track; `RestTimer.module.css` uses a local grey, allowed by `design-system.md` line 80 |
| KNOWLEDGE GAP: "+30 с" fill light grey | no token | `+30 с` button; local grey in the module, same exception |
| var(--aqua) | `tokens.css` | circle of set 1 (rating 2) |
| var(--sky) | `tokens.css` | circle of set 2 (rating 3), rating bars 1-3, rating word of the card, progress fill |
| var(--holo) | `tokens.css` | key numbers, done progress segment (2 places, as in 01) |
| var(--surface), var(--surface-active), var(--surface-sunken), var(--surface-control), var(--mark-off), var(--shadow-active) | `tokens.css` | as in 01 |
- timer card is the only light card on the screen; no raw hex in implementation.

### 4. Component geometry
- RestTimer card: height 68 (y=760..828 at 1x), x=16..374, radius `radius-lg`, background var(--action); gap between items about 12; right padding about 10 — source: `screen.png` measured
- Ring: about 44x44 at x=29..72, stroke about 6, round cap; arc is about 5/6 full with the gap at the top-left, starting at the top and going clockwise-remaining — source: `screen.png` measured
- Clock block: left edge x=84, "1:15" above "отдых" — source: `screen.png` measured
- "+30 с" button: 73x48 (x=186..259, y=770..818), radius pill, light grey fill — source: `screen.png` measured
- "Дальше" button: 93x48 (x=271..364), radius pill, fill var(--on-accent) — source: `screen.png` measured
- SetRow finished (x2): height 54, circle 30, radius `radius-md`, background var(--surface); circle colour by rating (aqua for 2, sky for 3) — source: `screen.png` measured
- SetRow coming (set 4): same size, circle grey, text var(--text-faint) — source: `screen.png` measured
- ExerciseProgress: segment 1 full holo; segment 2 about 50% sky (x=77..104 of 77..132); segments 3-6 var(--mark-off) — source: `screen.png` measured
- states: "+30 с" and "Дальше" idle / pressed / focus (3 px var(--focus)); timer counting / time up — source: `design-system.md`, `RestTimer.tsx`

### 5. Content deck
- top row, heading: as in 01 (all MOCK: `Грудь и спина`, `18 минут`, `Жим штанги лёжа`, `В прошлый раз 42,5 кг шли легко, сегодня 45`)
- row 1: `1`, `45 кг × 8`, `Легко` — MOCK numbers
- row 2: `2`, `45 кг × 8`, `Нормально` — MOCK numbers
- active card: `45`, `кг`, `8`, `раз`, `Нагрузка`, `Нормально` (right, sky), bars `1`..`5`, button `Подход готов` — MOCK values
- row 4: `4`, `45 кг × 8` — MOCK
- timer: `1:15` — MOCK (real field: seconds left from the end time), `отдых`, `+30 с`, `Дальше`; aria-label of "+30 с": `Добавить 30 секунд`
- order: top row, progress, title, why line, row 1, row 2, active card, row 4, timer card

### 6. Responsive rules
- 360 px: KNOWLEDGE GAP — the picture shows only 390. Expected from `design-system.md` (≥360): the timer's text block shrinks, the two buttons keep 48 px height and do not wrap.
- source: KNOWLEDGE GAP

### 7. Acceptance checklist
1. Order top to bottom: top row, progress, title, why line, row 1, row 2, active card, row 4, timer card. [source: screen.png]
2. Rows 1 and 2 show rating words `Легко` and `Нормально`; circles are aqua and sky. [source: screen.png]
3. Progress: segment 1 full, segment 2 about half, 3-6 empty. [source: screen.png]
4. Timer card is white, 68 px high, 16 px from the bottom and the sides, radius `radius-lg`. [source: screen.png]
5. Timer card order left to right: ring, `1:15` over `отдых`, `+30 с` (light grey), `Дальше` (dark, light text). [source: screen.png]
6. `NextExerciseCard` is not on screen while the timer shows. [source: screen.png]
7. Only the active card has a shadow. [source: screen.png, design-system.md]
8. `+30 с` and `Дальше` are at least 44 px high (48 measured). [source: screen.png, design-system.md]
9. The countdown is read from the end time, not from a counter. [source: `RestTimer.tsx` — implementation fact, not visible]
10. `1:15` and all fixtures marked MOCK are replaced by real fields. [source: this file §5]
11. No raw colour codes except the two documented greys in the timer module. [source: design-system.md line 80]

## Antipatterns
- 3 set rows -> one SetRow with states, not 3 components.
- Splitting the timer into Ring / Clock / two buttons -> stays one RestTimer.
- Second copy of the active card for the "rest" state -> same ActiveSet, WorkoutView only swaps the bottom slot.

## Knowledge gaps
- KNOWLEDGE GAP: no markup or token file; sizes measured from the picture.
- KNOWLEDGE GAP: disagreement — `copy-texts.md` for 02-rest lists the word `Нормально` once (after row 2) and has no word next to `Нагрузка`; the picture shows it twice (row 2 in grey, and in sky at the right of `Нагрузка` in the card). The picture is followed here; the planner confirms with the owner.
- KNOWLEDGE GAP: the active card on this screen is the next set, but it has no number; which set number it is (3) is inferred from rows 1, 2 and 4.
- KNOWLEDGE GAP: grey of the ring track and of `+30 с`; colour/opacity of `отдых`.
- KNOWLEDGE GAP: font sizes of `отдых`, `+30 с`, `Дальше`.
- KNOWLEDGE GAP: what happens at 0:00 (auto-finish is in `RestTimer.tsx`; the product rule comes from the task card, not from the picture).
- KNOWLEDGE GAP: the 360 px layout.
- Inherited from 01: side margin 16 in the picture vs. `space-5` in `design-system.md`; Button variant of `Болит`; meaning of progress line.
