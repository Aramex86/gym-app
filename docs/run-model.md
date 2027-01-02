# Run the model

The model is called only by the server functions in `api/`. The browser never sees the provider key.

## Variables

All four are server variables. Set them in the Vercel project settings. None starts with `VITE_`, because Vite would put it into the browser bundle. `.env.sample` lists the names; copy it to `.env.local` for local work.

| Name | Meaning |
| --- | --- |
| `LLM_API_KEY` | Ollama Cloud key. |
| `LLM_MODEL` | Model name: `glm-5.3` (owner decision 2027-01-02). |
| `APP_ACCESS_CODE` | The code the owner types once on the phone. Make it long and random. |
| `LLM_MODE` | `fake` for tests and local work. Unset or `live` in production. |

## Provider

The provider is Ollama Cloud (`https://ollama.com/api/chat`). It is chosen in one file: `api/_lib/provider.ts`. Ollama Cloud has no structured outputs, so the server schema check is the only guard on the model answer.

## Request rules

- Header `x-access-code` carries the access code on every request.
- Body limit: 64 KB.
- Time limit: 60 s for the model work of one request, with one retry.

| Error kind | Status |
| --- | --- |
| `wrong_code` | 401 |
| `bad_request` | 400 |
| `provider_limit` | 429 |
| `server` | 500 |
| `invalid_answer` | 502 |
| `timeout` | 504 |

`network` exists only in the app (no answer came back); the server never sends it.

## Route `/api/plan`

`POST /api/plan` uses the same guard rules and error mapping as above.

### Request fields

| Field | Type | Notes |
| --- | --- | --- |
| `goal` | string | 1..40 chars |
| `heightCm` | number | user height |
| `weightKg` | number | user weight |
| `age` | number | user age |
| `experience` | string | 1..40 chars |
| `breakMonths` | number | training break length |
| `days` | string[] | one or more of `mon..sun` |
| `minutes` | number | target session length |
| `equipment` | string[] | 0..10 items |
| `soreAreas` | string[] | 0..10 items |
| `healthDetails` | string | max 500 chars |
| `allowedExerciseIds` | string[] | 1..400 ids; model must use only these ids |

### Answer fields

| Field | Type | Notes |
| --- | --- | --- |
| `explanation` | string | 1..300 chars |
| `weeks` | array | exactly 4 items (`week` 1..4) |
| `weeks[].days` | array | day list for selected `days` |
| `weeks[].days[].weekDay` | string | `mon..sun` |
| `weeks[].days[].exercises` | array | 1..12 items |
| `weeks[].days[].exercises[].exerciseId` | string | must be from `allowedExerciseIds` |
| `weeks[].days[].exercises[].sets` | number | integer 1..6 |
| `weeks[].days[].exercises[].repMin` | number | integer 1..20 |
| `weeks[].days[].exercises[].repMax` | number | integer 1..20 |
| `weeks[].days[].exercises[].restSeconds` | number | integer 30..300 |

### Error kinds

| Error kind | Status |
| --- | --- |
| `wrong_code` | 401 |
| `bad_request` | 400 |
| `provider_limit` | 429 |
| `server` | 500 |
| `invalid_answer` | 502 |
| `timeout` | 504 |

When `LLM_MODE=fake`, `/api/plan` returns a schema-valid fake 4-week plan built from the request `allowedExerciseIds`.
`restSeconds` and `explanation` are stored in the saved plan, but the workout screen does not read `restSeconds` yet.

## Local work

`pnpm dev` runs no functions. To run the functions, use `vercel dev` with `LLM_MODE=fake`.

## Vercel

Check that Fluid compute is on in the Vercel project, so a function may run longer than 60 s.

## Release condition

**The owner must set a monthly spending limit at the provider before the release.** There is no request counter (no database), so this limit is the only cap on cost.
