# Screen map: 01-active-set — fidelity contract
Source: screen.png (780x1688, 2x; values below are divided by 2 to 1x). Tokens: `src/shared/config/tokens.css`, `src/shared/config/typography.css`.

## Fidelity contract
- Two developers must get the same order, the same sizes (±2 px) and the same token for every colour. Sizes are measured from the picture; the design rules in `docs/design-system.md` win when a number cannot be measured.

### 1. Viewport and grid
- target viewport: 390x844; one column; side margin 16 px measured; gap between cards 8 px measured (rows at y=173..227 and 235..553 → 8)
- fixed: top row (44 px), main button (60 px), next card (68 px); fluid: set list, free space above next card
- source: `screen.png` measured

### 2. Typography
| role | family | size | weight | line-height | letter-spacing | case | colour token | where |
|---|---|---|---|---|---|---|---|---|
| group title | Onest | `text-label` (16, KNOWLEDGE GAP: looks 16-17) | 600-700 | 1.35 | normal | sentence | var(--text) | top row |
| elapsed time | Onest | `text-small` | 400 | 1.35 | normal | sentence | var(--text-muted) | top row |
| exercise title | Onest | `text-title` (32) | 700 | 1.1 | -0.03em | sentence | var(--text) | heading |
| why line | Onest | `text-body` | 400 | 1.35 | normal | sentence | var(--text-muted) | heading |
| set row load | Onest | `text-heading` | 700 | 1.3 | normal | sentence | var(--text) (finished), var(--text-faint) (coming) | set rows |
| key numbers 45 / 8 | Unbounded | `text-number-lg` (40) | per class | 1.25 | per class | digits | var(--holo) via `text-holo` | active card |
| rating caption "Нагрузка" | Onest | `text-label` | 600 | 1.35 | normal | sentence | var(--text-soft) | active card |
| rating word | Onest | `text-label` | 700 | 1.35 | normal | sentence | var(--sky) | active card |
| main button | Onest | `text-button` (18) | 700 | 1.2 | normal | sentence | var(--on-accent) | active card |
| next card caption | Onest | `text-small` | 400 | 1.35 | normal | sentence | var(--text-muted) | bottom |
| next card name | Onest | `text-heading` | 700 | 1.3 | normal | sentence | var(--text) | bottom |
- source: `screen.png` measured, matched to `typography.css` class names; sizes marked KNOWLEDGE GAP could not be measured reliably

### 3. Colour
| token | value source | where used |
|---|---|---|
| var(--bg) | `tokens.css` | screen background |
| var(--surface) | `tokens.css` | top buttons, set rows, next card |
| var(--surface-active) | `tokens.css` | active card (KNOWLEDGE GAP: could be `--surface-active` or `--surface`; card is lighter than rows) |
| var(--surface-sunken) | `tokens.css` | the two number tiles |
| var(--surface-control) | `tokens.css` | −/+ buttons, unselected rating bars 4-5 |
| var(--mark-off) | `tokens.css` | empty progress segments, coming set circles (KNOWLEDGE GAP: or `--surface-control`) |
| var(--holo) | `tokens.css` | key numbers (one place: both tiles), done progress segment (second place) |
| var(--sky) | `tokens.css` | current progress fill, rating bars 1-3, rating word |
| var(--aqua) | `tokens.css` | circle of set 1 (rating 2) |
| var(--action) / var(--on-accent) | `tokens.css` | main button / its text |
| var(--shadow-active) | `tokens.css` | active card |
- holo is used in 2 places (key numbers, done segment) — at the limit of the design rule.

### 4. Component geometry
- WorkoutTopBar: height 44; back button 44x44 circle; "Болит" pill 79x44 at right edge; title block centred — source: `screen.png` measured
- ExerciseProgress: y=72, height 4, 6 segments, gap 6-8; segment 1 full holo, segment 2 about 25% sky on empty — source: `screen.png` measured
- SetRow: height 54; padding-left 12; circle 30; radius `radius-md`; background var(--surface) — source: `screen.png` measured
- ActiveSet: height 159; radius `radius-lg`; padding 16; shadow var(--shadow-active) — source: `screen.png` measured
- NumberField: tile 158x114, radius `radius-md`, background var(--surface-sunken); step buttons 48x44, radius `radius-sm`, background var(--surface-control); gap between tiles 10 — source: `screen.png` measured
- RatingBar: bars 60 wide, heights 34, 37, 40, 46, 52, 58 — `screen.png` shows 34→58; code gives 28 + 6n (34, 40, 46, 52, 58), so heights follow `RatingBar.tsx` — selected = 1..3 fill var(--sky), text on it var(--on-accent)
- Main button: height 58 measured (60 by `--button-height`), full width, radius pill, background var(--action)
- NextExerciseCard: height 68, radius `radius-lg`, bottom margin 16, chevron 24 box at right — source: `screen.png` measured; Icon `forward`
- states: buttons idle / pressed (shrinks) / focus (3 px `--focus`) / disabled (step at min or max) — source: `design-system.md`

### 5. Content deck
- top row: title `Грудь и спина` MOCK; second line `18 минут` MOCK (real field: elapsed session time); button `Болит`; back label `Назад`
- heading: `Жим штанги лёжа` MOCK (real field: exercise name); why line `В прошлый раз 42,5 кг шли легко, сегодня 45` MOCK (real engine text: from the weight decision; honest empty state: no line when there is no history)
- set 1: `1`, `45 кг × 8`, `Легко` — MOCK numbers
- active card: `45`, `кг`, `8`, `раз`, `Нагрузка`, `Нормально`, bars `1`..`5`, button `Подход готов`
- coming rows: `3` / `45 кг × 8`, `4` / `45 кг × 8` — MOCK
- bottom: `Следующее упражнение`, `Тяга верхнего блока` MOCK
- order: top row, progress, title, why line, set list, next card

### 6. Responsive rules
- 360 px: design system says it must work; the picture shows only 390 px — KNOWLEDGE GAP for details; the expected rule is that the tiles and bars shrink, text does not wrap in the top row
- source: `docs/design-system.md` (≥360 px), `screen.png` shows 390 only

### 7. Acceptance checklist
1. Order top to bottom is: top row, progress, title, why line, set 1, active card, sets 3-4, next card. [source: screen.png]
2. Only the active card has a shadow; rows and next card are flat. [source: screen.png, design-system.md]
3. Key numbers use `holo`; no other text uses it. [source: screen.png]
4. Rating bars 1-3 are `sky`, 4-5 grey; the word is "Нормально". [source: screen.png]
5. Main button is white, full width of the card, 60 px high, text "Подход готов". [source: screen.png, tokens.css]
6. Every touch target is at least 44 px (back, −/+, rating bars, next card). [source: design-system.md]
7. No raw colour codes in the implementation. [source: design-system.md]
8. Fixtures marked MOCK are replaced by real fields or an honest empty state. [source: this file §5]
9. Next card sits at the bottom with 16 px margin; the set list scrolls above it. [source: screen.png]

## Antipatterns
- 3 set rows -> one SetRow with states, not 3 components.
- 2 number tiles -> one NumberField.
- 6 segments -> one ExerciseProgress.

## Knowledge gaps
- KNOWLEDGE GAP: no markup or token file was given; every size is measured from the picture.
- KNOWLEDGE GAP: side margin in the picture is 16 px, `design-system.md` says `space-5` (20 px). Disagreement recorded, no choice made; the planner decides.
- KNOWLEDGE GAP: set 2 (the open set) shows no number; the active card has no set label. Whether to show one is a product rule for the task card.
- KNOWLEDGE GAP: the meaning of the progress line (exercises vs. sets) is read from the picture as exercises (6 segments, one per exercise); not confirmed.
- KNOWLEDGE GAP: Button variant of "Болит" (quiet or outline) and fill token of the coming-row circles.
- KNOWLEDGE GAP: the top-row title font weight and size.
- KNOWLEDGE GAP: the 360 px layout.
