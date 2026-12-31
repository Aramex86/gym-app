# Screen map: 03-exercise-done — fidelity contract
Source: screen.png (780x1688, 2x; values below are divided by 2 to 1x). Tokens: `src/shared/config/tokens.css`, `src/shared/config/typography.css`.

## Fidelity contract
- Top row, progress, heading and the row look are as in `01-active-set-fidelity.md`. This file states what differs: four finished rows, the progress fill, the finish button and the white next card.

### 1. Viewport and grid
- target viewport: 390x844; one column; side margin 16 (rows x=16..374); gap between rows 8 (y=173..227 and 235..289)
- fixed: top row 44, rows 54, finish button about 58, next card 68 (bottom margin 16); fluid: space between row 4 and the finish button
- source: `screen.png` measured

### 2. Typography
| role | family | size | weight | line-height | letter-spacing | case | colour token | where |
|---|---|---|---|---|---|---|---|---|
| group title, elapsed time, exercise title, why line | Onest | as in 01 | as in 01 | as in 01 | as in 01 | sentence | as in 01 | top row, heading |
| row load "45 кг × 8" | Onest | `text-heading` | 700 | 1.3 | normal | sentence | var(--text) | rows |
| rating word | Onest | `text-label` | 600 | 1.35 | normal | sentence | var(--text-muted) | rows |
| finish button | Onest | `text-button` (18; KNOWLEDGE GAP: measured about 18) | 700 | 1.2 | normal | sentence | var(--text) | bottom slot |
| next card caption | Onest | `text-small` or larger (KNOWLEDGE GAP: looks about 15) | 500-600 | KNOWLEDGE GAP | normal | sentence | var(--on-accent) | next card |
| next card name | Onest | `text-heading` | 700 | 1.3 | normal | sentence | var(--on-accent) | next card |
- source: `screen.png` measured, matched to `typography.css` names

### 3. Colour
| token | value source | where used |
|---|---|---|
| var(--bg) | `tokens.css` | screen background |
| var(--surface) | `tokens.css` | top buttons, rows |
| var(--aqua) | `tokens.css` | circle of row 1 (rating 2) |
| var(--sky) | `tokens.css` | circles of rows 2 and 3 (rating 3), progress segment 2 |
| var(--violet) | `tokens.css` | circle of row 4 (rating 4) |
| var(--holo) | `tokens.css` | progress segment 1 (done) |
| var(--mark-off) | `tokens.css` | progress segments 3-6 |
| var(--action) | `tokens.css` | next card background (white) |
| var(--on-accent) | `tokens.css` | text on the next card |
| KNOWLEDGE GAP: finish button outline | no token found | a grey-blue 2 px outline; `design-system.md` decides whether a border token exists |
- no raw hex in the implementation

### 4. Component geometry
- WorkoutTopBar: as in 01 (44 high, back 44x44, pill at right)
- ExerciseProgress: y=72, height 4, 6 segments, gap 5-6; segments 1 and 2 full, 3-6 empty — source: `screen.png` measured
- SetRow finished (x4): height 54, circle 30, radius `radius-md`, background var(--surface), padding-left 12, word right-aligned with right padding about 16 — source: `screen.png` measured
- Finish button: x=16..374, y=692..749 (about 57 high), radius pill, transparent fill, outline about 2 px — source: `screen.png` measured
- NextExerciseCard: x=16..374, y=760..828 (68 high), radius `radius-lg`, background var(--action), chevron 24 box at right, gap to finish button about 11 — source: `screen.png` measured
- states: buttons idle / pressed / focus (3 px var(--focus)); source `design-system.md`

### 5. Content deck
- top row: `Грудь и спина`, `18 минут` — MOCK (real field: elapsed session time); `Болит`
- heading: `Жим штанги лёжа` — MOCK (real field: exercise name); why line `В прошлый раз 42,5 кг шли легко, сегодня 45` — MOCK (real engine text; honest empty state: no line)
- rows: `1` `45 кг × 8` `Легко`; `2` `45 кг × 8` `Нормально`; `3` `45 кг × 8` `Нормально`; `4` `45 кг × 8` `Тяжело` — MOCK numbers
- finish button: `Закончить тренировку`
- next card: `Следующее упражнение`, `Тяга верхнего блока` — MOCK (real field: next exercise name)
- order: top row, progress, title, why line, rows 1-4, finish button, next card

### 6. Responsive rules
- 360 px: KNOWLEDGE GAP — the picture shows only 390. Expected from `design-system.md` (≥360): rows and buttons keep their height, the next card name wraps or truncates.
- source: KNOWLEDGE GAP

### 7. Acceptance checklist
1. Order top to bottom: top row, progress, title, why line, four rows, finish button, next card. [source: screen.png]
2. Rows show `Легко`, `Нормально`, `Нормально`, `Тяжело`; circles are aqua, sky, sky, violet. [source: screen.png]
3. Progress: segments 1 and 2 full, 3-6 empty. [source: screen.png]
4. No active card, no number tiles, no rest timer. [source: screen.png]
5. Finish button is outlined, full width, text `Закончить тренировку`. [source: screen.png]
6. Next card is white, 68 high, 16 from the bottom and sides, text dark. [source: screen.png]
7. No shadow on any element. [source: screen.png, design-system.md]
8. Every touch target is at least 44 px. [source: design-system.md]
9. Fixtures marked MOCK are replaced by real fields or an honest empty state. [source: this file §5]
10. No raw colour codes in the implementation. [source: design-system.md]

## Antipatterns
- 4 set rows -> one SetRow with a rating colour, not 4 components.
- A separate "done" screen component -> WorkoutView with a state.

## Knowledge gaps
- KNOWLEDGE GAP: no markup or token file; sizes measured from the picture.
- KNOWLEDGE GAP: disagreement — the next card is dark `--surface` in `01-active-set-fidelity.md` and white here. The picture is followed; the planner confirms with the owner.
- KNOWLEDGE GAP: progress segment 1 looks mint-to-sky on the picture, as a gradient. It is read as `--holo`.
- KNOWLEDGE GAP: ratings are read from the circle colours; the picture shows no number.
- KNOWLEDGE GAP: border token and width of the outlined finish button; whether `Button` has an outline variant.
- KNOWLEDGE GAP: whether the finish button shows only when the exercise is done (product rule from the task card).
- KNOWLEDGE GAP: font sizes of the next card caption and the finish button; the 360 px layout.
- Inherited from 01: side margin 16 in the picture vs. `space-5` in `design-system.md`; meaning of the progress line.
