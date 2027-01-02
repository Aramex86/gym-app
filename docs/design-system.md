# Design system

Rules for building screens of the gym app: a personal training log used on an Android phone, between sets, often with one hand.

## Principles

- **One thing in focus.** A screen has one main button and one key number. In a workout only the current set is open.
- **One tap is enough.** Fields come filled in from the plan. The user corrects, he does not type.
- **The user decides.** A suggestion of the model never changes the plan by itself.
- **Colour has a job.** It shows a rating, a growth, a choice or a warning. Everything else is black, grey and white.

## Voice

- The interface is in Russian, informal "ты", short sentences, plain words.
- Buttons are verbs: "Начать тренировку", "Подход готов", "Отправить на разбор". One action keeps one word on every screen.
- Say why: "В прошлый раз 42,5 кг шли легко, сегодня 45".
- Errors say what happened and what to do: "Нет сети. Отчёт сохранён, отправишь позже".
- No praise for its own sake, no exclamation marks, no emoji, no capital letters for whole words.
- Numbers: decimal comma (42,5), a space before the unit (45 кг), × for sets (4 × 8), an arrow only for a change (40 → 42,5 кг).

## Colour

- Dark theme only. `bg` behind everything, cards on `surface`. Cards are flat; only the active set has `shadow-active`.
- Copy: `text` for headings and values, `text-soft` for longer copy, `text-muted` for second lines, `text-faint` for placeholders and menu items that are off.
- `action` (white) fills the one main button and the selected segment. Text on it is `on-accent`.
- `sky` is the main accent. `mint` means growth or "works". `warn` means a health limit, forbidden food or deleting, always with words.
- Ratings 1 to 5 are `mint`, `aqua`, `sky`, `violet`, `pink`. Hard is not bad, so a hard set is never red or orange.
- The `holo` gradient has three stops in a fixed order. Use it in at most two places per screen: the selected goal or days, the key number, or something that goes to the model or comes from it. Equal cells side by side, such as days or weight and reps, count as one place. Never on body copy.
- `glow` stands at the top of a screen, once.
- Text on `mint`, `aqua`, `sky`, `violet`, `pink`, `warn`, `pain` and `holo` is always `on-accent`, never white.

## Type

- Text styles are global classes with the prefix `text-`: `text-title`, `text-heading`, `text-small` and so on. The names below are without the prefix.
- Onest for all text, Unbounded for key numbers only. Never set a sentence in Unbounded.
- Both have Cyrillic. They are installed as `@fontsource-variable` packages, so they are stored with the app and work offline.
- One `title` or `title-lg` per screen. Nothing smaller than `micro` (13 px), and `micro` only in the menu and on chart axes.
- Use tabular figures wherever a number changes in place.

## Layout

- Drawn for 390 px, must work from 360 px. Screen padding: `space-4` at the top, `space-5` at the sides.
- Order: top row, title, content, main button, menu. The main button and the menu are at the bottom, under the thumb. On long content the button stays pinned and the content scrolls.
- `space-2` between cards, `space-3` between a heading and its control, `space-6` between groups.
- Every touch target is at least `tap-min` (44 px). Buttons used between sets are 60 px.
- Respect the safe area at the bottom of the phone.

## Shape

- Things you press are pills (`radius-pill`) or have `radius-sm`. Cards use `radius-md` or `radius-lg`. `radius-xl` belongs to the Today card.
- No coloured stripes on cards, no shadows on normal cards, no borders on filled cards.

## Motion

- Motion answers a press: a button shrinks a little, the next set opens, the rating fills.
- The only motion that runs by itself is the plate, while the app waits for the model.
- With reduced motion on, everything stands still. The rest timer keeps counting, because it is information.

## States every screen needs

- Empty, loading, no network, error, done. An empty screen says what to do first.
- Focus: 3 px solid `focus`, 3 px offset.
- Selected things have `aria-pressed` or `aria-current` and also change shape, border or check, not only colour.

## Icons

- Line icons, 24 px box, 2.2 px stroke, round ends, in `currentColor`. The set is in `src/shared/ui/atoms/Icon.tsx`.
- An icon stands next to a word. Alone it is allowed only in IconButton.
- The app has no logo. Write the name in plain type. The Plate is a decoration, not a logo.

## Safety copy

- Never weaken or shorten the doctor texts. The app does not name diagnoses.
- Pain always wins: a sore exercise gets no more weight, whatever the model says.

## Where it lives

- `src/shared/config/tokens.css`: every colour, size, radius, gradient and font as a CSS variable.
- `src/shared/config/typography.css`: the `text-` classes.
- Each component has its own CSS module next to it. No colour codes in modules, only variables. Two exceptions, both marked in the code: the metal shades of Plate and two greys of RestTimer.
- `/design-system` in the running app shows every component with sample data.

Placement follows the three FSAA rules: a component is in `shared/ui` only when two or more features need it and it can be described without workouts, exercises or food. Everything else stays in its feature.

| Place | Components | Why here |
|---|---|---|
| `shared/ui/atoms` | Button, IconButton, Icon, Chip, CheckMark, Plate | used by several features |
| `shared/ui/molecules` | SegmentedControl, ListRow, BottomMenu, ConfirmCard | used by several features or pages |
| `features/onboarding` | StepHeader, ChoiceCard, DayPicker, Ruler, Drum | onboarding only |
| `features/plan` | DayCard, ExerciseRow | Plan only |
| `features/install` | UpdateBar | the new-version bar only |
| `features/today` | WorkoutHero, WeekStrip, WeekDayCell, TodayView | Today only |
| `features/workout` | ActiveSet, NumberField, RatingBar, SetRow, RestTimer, WorkoutTopBar, ExerciseProgress, NextExerciseCard, FinishConfirm, WorkoutView | workout only |
| `features/workout-review` | StatTile, ChangeRow, ReviewView | report and review only |
| `features/progress` | ProgressChart | Progress only |
| `features/nutrition` | DishCard | Food only |

When a second feature needs a feature component, move it to `shared/ui` in the same pull request.

ConfirmCard is called DoctorGate in the design. It got a neutral name because both onboarding and food use it.
