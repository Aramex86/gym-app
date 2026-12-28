# Gym app: development plan

Status: approved by the owner. Tasks live in GitHub issues; the label `ready` marks the one that may start.

## 1. What we build

A personal PWA for one user, installed on an Android phone. The user answers an onboarding form, gets a training plan, logs sets in the gym, sends a report to a model after the workout and decides which suggested changes to accept. The app also suggests dishes with their protein.

Interface: Russian, kilograms. Code and docs: English.

### Not in this version

Accounts and several users, sync between devices, calorie counting, food diary, meal schedule, exercise videos, watch support, reminders, social features, app stores.

## 2. Architecture

| Part | Choice |
|---|---|
| App | Vite 7, React 19, react-router 7, TypeScript strict, pnpm. A single-page app |
| Structure | FSAA: `shared <- entities <- features <- pages <- app`. The contract is `AGENTS.md` |
| Look | `docs/design-system.md`, tokens in `src/shared/config/tokens.css` |
| Hosting | Vercel |
| User data | IndexedDB on the phone. No database on the server |
| Server | A few Vercel Functions that call the model. They store nothing |
| Model | External LLM API behind one adapter, so the provider can be replaced |
| Validation | One schema per payload, checked on the server and again before saving |
| Tests | Vitest for logic, Playwright for the main flow |

### Where things live

| Place | What |
|---|---|
| `src/entities/profile` | onboarding answers, health limits |
| `src/entities/exercise` | catalogue |
| `src/entities/plan` | plan, templates, plan versions |
| `src/entities/workout` | workouts, sets, weight rules |
| `src/entities/review` | review of a workout, decisions |
| `src/entities/food` | food limits, product table, dishes |
| `src/shared/libs/storage` | IndexedDB, backup file. Knows no business words |
| `src/features/*` | onboarding, plan, today, workout, workout-review, progress, nutrition, profile |
| `api/` | server functions, outside `src/`. They never import features or pages |

Data access is only in `src/entities/<noun>/api.ts`. Components never call `fetch` or IndexedDB.

### Server functions next to Vite

A plain Vite app has no server of its own. The first try is functions in the root folder `api/`. The Vercel guide for Vite points to Nitro when a framework has no built-in support for functions, so this is checked in the first task with a small `api/ping` on the real address. If the folder does not work, the project takes Nitro, and nothing else in this plan changes.

`vercel.json` sends every address except `/api/*` to `index.html`, so a direct link to a screen works and a wrong API address gives 404, not a page.

### Environment variables

| Name | Use |
|---|---|
| `LLM_API_KEY` | Key of the model provider |
| `LLM_MODEL` | Model id |
| `APP_ACCESS_CODE` | Code the owner types once on the phone |

They are read only in `api/`. None of them may start with `VITE_`, because Vite puts such values into the browser bundle.

### Protection of the model key

- Every model route requires the access code and returns 401 without it.
- Request size is limited and each route has a time limit.
- Without a database there is no reliable request counter on the server. So the owner must set a monthly spending limit at the model provider. This is a release condition.

## 3. Who decides what

| Decision | Model | Code | User |
|---|---|---|---|
| Which exercises are in the plan | proposes, from the catalogue only | checks ids, equipment and limits | accepts |
| Raise the weight or not | may agree with the code or be more careful | sets the upper limit from the ratings | accepts each change |
| How many kilograms | never | always | can correct in the gym |
| Which dishes | proposes, from the product table only | counts protein, removes forbidden products | chooses |

The model can never be bolder than the code. If the code says "hold", the model cannot say "add weight".

## 4. Weight rules

Input for one exercise: working weight, reps, target range `min..max`, weight step, average rating of the sets (1 = very easy, 5 = limit), missed reps, pain flag.

Working weight is the weight used in most sets. On a tie, take the lower one.

Rules, checked from top to bottom:

| # | Condition | Result |
|---|---|---|
| 1 | Pain | No increase. Offer a replacement |
| 2 | Average 4.5 or more, or missed reps, second workout in a row | Minus 10%, rounded down to the step. Reps back to `min` |
| 3 | Average 4.5 or more, or missed reps | No change |
| 4 | Average from 3.5 to below 4.5 | No change |
| 5 | Average from 2.5 to below 3.5, reps below `max` | One more rep |
| 6 | Everything else | Plus 5%, rounded to the nearest step. A tie rounds down. Reps back to `min` |
| 7 | Rule 6 gives the same weight | One more rep, up to `max + 3`. Then one full step up and reps back to `min` |

Checked examples, all are test cases:

| Weight, reps | Range | Step | Average | Result |
|---|---|---|---|---|
| 40 kg x 8 | 8-10 | 2.5 | 2 | 42.5 kg x 8 |
| 35 kg x 10 | 10-12 | 2.5 | 2 | 37.5 kg x 10 |
| 45 kg x 8 | 8-10 | 2.5 | 3 | 45 kg x 9 |
| 45 kg x 10 | 8-10 | 2.5 | 3 | 47.5 kg x 8 |
| 20 kg x 8 | 8-10 | 2.5 | 2 | 20 kg x 9 |
| 12 kg x 10 (dumbbell) | 10-12 | 2 | 2 | 12 kg x 11 |
| 12 kg x 15 (dumbbell) | 10-12 | 2 | 2 | 14 kg x 10 |
| 15 kg x 12 | 12-14 | 2.5 | 4 | 15 kg x 12 |
| 40 kg x 8, second hard workout | 8-10 | 2.5 | 5 | 35 kg x 8 |
| 45 kg x 8, pain | 8-10 | 2.5 | 3 | 45 kg, offer a replacement |

### First two weeks

- Each catalogue exercise has a careful starting weight. The user corrects it in the first set.
- In these weeks, one workout with an average of 4 or more already lowers the weight by 10%.
- After week 2 the normal rules apply.

## 5. Health rules

- Heart, blood pressure, surgery or a fresh injury: no plan until the user confirms that a doctor allowed training.
- Sore areas: exercises tagged with this area are removed by code, not only by the model.
- Diabetes, kidney or stomach disease: the app shows neither the protein target nor dishes. It says that a doctor sets them.
- The app never names a diagnosis and never tells the user to train through pain.

## 6. Data on the phone

| Record | Main fields |
|---|---|
| `profile` | goal, height, weight, age, experience, break in months, days, minutes, equipment, sore areas, medical flags, doctor confirmation |
| `plan` | version, start date, 4 weeks, days, exercises with sets, rep range, rest |
| `workout` | date, plan day, sets with weight, reps, rating, pain, comment, state `active / finished / reviewed` |
| `review` | workout id, summary, one decision per exercise, accepted or not |
| `bodyWeight` | date, kilograms |
| `food` | forbidden products, liked products, last suggestions |
| `settings` | access code, date of the last backup |

- Every record has a schema version. A change of schema needs a migration and a test.
- Each set is saved at once. Closing the app in the middle of a workout loses nothing.
- Accepting a review creates a new plan version. The old one is kept.
- The app asks the browser for persistent storage. This lowers the risk of data loss but does not replace a backup.
- Backup is one JSON file: save and load. The access code is not included.

## 7. Model routes

| Route | Sends | Returns |
|---|---|---|
| `POST /api/plan` | profile, allowed exercise ids | 4-week plan without kilograms |
| `POST /api/review` | finished workout, last workout per exercise, allowed decisions from code | short summary and one decision with a reason per exercise |
| `POST /api/dishes` | forbidden and liked products, meal type, allowed product ids | dishes with product ids and grams |

Rules for all routes:

- Sent only after the user presses a button. The name is never sent. Free-text comments are sent as written, and the screen says so.
- The answer is JSON and is checked against the schema. Unknown exercise or product ids are an error.
- One retry on an invalid answer. Then an honest error with a "Try again" button.
- A test mode returns fixed answers, so development and tests cost nothing.

### Error states every model screen needs

No network, wrong access code, model did not answer in time, invalid answer, provider limit reached. In each case the user's data stays saved and can be sent later.

If the review is not available, the user can apply the result of the code rules without the model.

## 8. Nutrition rules

- Protein target: body weight x 1.6 g, rounded to 5 g. Example: 80 kg gives 130 g.
- The product table holds protein per 100 g and allergen tags. Code counts the protein of a dish from it.
- Forbidden groups are filtered by code. Free-text allergies cannot be checked by code, so the screen tells the user to check the ingredients.

## 9. Tasks

Each line is one GitHub issue and one factory card. One task, one result. The numbers are the order of work.

### Done before the tasks

Project scaffold with lint, types, tests and CI. Design system: tokens, 25 components, `/design-system` page.

### Stage A: usable in the gym, without the model

| # | Task | Kind | After |
|---|---|---|---|
| 01 | App shell, routes and deploy | `feature` | |
| 02 | Phone storage and backup file | `feature` | 01 |
| 03 | Exercise catalogue | `feature` | 01 |
| 04 | Weight rules | `feature` | 03 |
| 05 | Onboarding: goal, body and break | `feature-ui` | 02 |
| 06 | Onboarding: days, health and summary | `feature-ui` | 05 |
| 07 | Plan screen with ready templates | `feature-ui` | 03, 06 |
| 08 | Today screen | `feature-ui` | 07 |
| 09 | Workout screen | `feature-ui` | 04, 08 |
| 10 | Install on Android and offline mode | `feature` | 09 |

After stage A the owner can train with the app. The weight changes by the code rules.

### Stage B: the model

| # | Task | Kind | After |
|---|---|---|---|
| 11 | Model gateway and access code | `feature` | 02 |
| 12 | Plan from the model | `feature` | 07, 11 |
| 13 | Report and review | `feature-ui` | 09, 11 |

### Stage C: the rest

| # | Task | Kind | After |
|---|---|---|---|
| 14 | Progress screen | `feature-ui` | 09 |
| 15 | Dishes and protein | `feature-ui` | 06, 11 |
| 16 | Profile screen | `feature-ui` | 06, 11 |

### How the factory takes a task

- The owner puts the label `ready` on one issue whose earlier tasks are merged. `--next` takes the oldest open issue with this label. The factory does not see the "After" column.
- Pictures and texts of the screens are not in the issue. They lie in `tasks/<name of the task>/design/` on the owner's computer.
- The pull request says `Closes #<number>`, so the issue closes after the merge.

## 10. Checks before release

- Lint, types, unit tests and the main-flow test are green.
- The browser bundle contains neither the model key nor the access code.
- One real workout is logged on the owner's phone with the network off, then reviewed online.
- A backup file made on the phone loads on a clean browser.
- The spending limit is set at the model provider.

## 11. Open questions

- Which model provider and model id? Needed for task 11.
- The smallest weight steps in the gym. The catalogue starts with 2.5 kg for the barbell, 2 kg for dumbbells and 2.5 kg for cable machines.
