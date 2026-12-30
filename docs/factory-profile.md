---
schema: 1
ecosystem: node
package_manager: pnpm
install: pnpm install --frozen-lockfile --prefer-offline
lint: pnpm lint
typecheck: pnpm typecheck
test: pnpm test
test-targeted: pnpm vitest run $FILES
lint-targeted: pnpm exec eslint $FILES
format-targeted: unknown
test-exclude: work/**
ui-libs: react, react-dom, react-router-dom
build: pnpm build
lockfile: pnpm-lock.yaml
commit_rules: unknown
structure: fsaa-layers
playbook: fsaa
unknown: [commit_rules, format-targeted]
door:
  provider: github
  project: Aramex86/gym-app
  query: "ready"
---

# Project passport

## Evidence

- `factory/scripts/ecosystems.js` (detector run): printed `ecosystem: node`,
  `package_manager: pnpm`, `lockfile: pnpm-lock.yaml`,
  `install: pnpm install --frozen-lockfile --prefer-offline`, `lint: pnpm lint`,
  `typecheck: pnpm typecheck`, `test: pnpm test`, `build: pnpm build`,
  `ui-libs: react, react-dom, react-router-dom`, `unknown: []`.
- `package.json`: `"packageManager": "pnpm@10.34.9"`, `"type": "module"`.
  Scripts read exactly: `dev: vite`, `build: tsc -b && vite build`,
  `preview: vite preview`, `lint: eslint .`, `typecheck: tsc --noEmit`,
  `test: vitest run`. Dependencies: `react 19.3.1`, `react-dom 19.3.1`,
  `react-router-dom ^7.18.4`. devDependencies include `eslint ^9`,
  `typescript ~5`, `vitest ^3.0.0`, `eslint-plugin-fsaa 0.1.1`,
  `@typescript-eslint/*`, `eslint-plugin-import`, `@vitejs/plugin-react ^5`,
  `vite ^7`. `pnpm.onlyBuiltDependencies: ["esbuild"]` — matches the AGENTS.md
  script policy.
- `test-targeted` derivation: `test` is `vitest run` and `vitest ^3.0.0` is a
  declared devDependency, so the pnpm+vitest file-scoped form is
  `pnpm vitest run $FILES`. Real test files exist and are the target shape:
  `src/entities/order/__tests__/order.test.ts`,
  `src/entities/project/__tests__/project.test.ts`.
- `lint-targeted` derivation: the `lint` script is `eslint .` and `eslint ^9`
  is declared, so the file-scoped form is `npx eslint $FILES`. Not the
  whole-project `eslint .`.
- `format-targeted` → unknown: no formatter is configured. Globbed for
  `.prettierrc*`, `prettier.config.*`, `biome.json*`, `black`/`ruff` config and
  `.editorconfig` at the repo root — every hit was inside `node_modules/`
  (vendored packages), none at the project root. `package.json` has no
  `format` script. Nothing to derive a rewriting command from.
- `lockfile`: `pnpm-lock.yaml` exists at the repo root (seen). No
  `package-lock.json` and no root `yarn.lock`. Note: one `yarn.lock` exists
  deep inside `node_modules/.pnpm/uri-js@4.4.1/node_modules/uri-js/` — a
  vendored artifact of an installed package, not a second project lockfile;
  it does not violate the AGENTS.md single-lockfile rule.
- `eslint.config.mjs` (read): ESLint 9 flat config encoding the FSAA ladder
  `shared <- entities <- features <- pages <- app`, with
  `no-restricted-imports` per layer, dynamic `import/no-restricted-paths`
  zones for cross-feature isolation, `import/no-cycle`, and
  `fsaaPlugin.configs.recommended`. This is the boundary enforcement AGENTS.md
  refers to.
- `vite.config.ts` (read): Vite 7 + `@vitejs/plugin-react`, plain React SPA,
  with FSAA aliases `@app`, `@pages`, `@features`, `@entities`, `@shared`.
- Layer dirs (Globbed, non-empty — playbook signal 1):
  - `src/features/` — `orders-overview/{index.ts,ui/OrdersOverview.tsx,config/orderColumns.tsx}`,
    `projects-overview/{index.ts,ui/ProjectsOverview.tsx,config/projectColumns.tsx}`
  - `src/entities/` — `order/{api.ts,index.ts,slice.ts,types.ts,__tests__/order.test.ts}`,
    `project/{api.ts,index.ts,slice.ts,types.ts,__tests__/project.test.ts}`
  - `src/shared/` — `config/site.ts`, `ui/atoms/TableCell.tsx`,
    `ui/molecules/table/DataTable.tsx`, `ui/README.md`
  - `src/pages/` — `HomePage.tsx`, `OrdersPage.tsx`, `ProjectsPage.tsx`, `router.tsx`
  - `src/app/` — `main.tsx`, `globals.css` (bootstrap only, as the contract requires)
- `AGENTS.md` (read — playbook signal 2): states FSAA explicitly
  ("FSAA machine contract (fsaa-vite)"), names the layer dirs, and states the
  import rules: "Layers (imports flow only downward, enforced by
  eslint.config.mjs)", "Features never import each other", "src/features/
  <feature>/ — scenarios: index.ts (public API), ui/ (feature components),
  config/ (columns)", "New scenario UI goes to src/features/<feature>/ui/,
  never to pages or app", plus the "Import boundaries" and "Data" sections.
- `factory/scripts/detect-playbook.mjs` (run): verdict `playbook: fsaa`,
  reason "FSAA layer dirs + AGENTS.md layer contract", listing
  `dir: src/features`, `dir: src/entities`, `dir: src/shared`,
  `agent: AGENTS.md mentions FSAA`, `agent: AGENTS.md names the FSAA layer
  dirs`, `agent: AGENTS.md states layer/import rules`.
- `structure: fsaa-layers` — both evidence signals are present (layer dirs
  above + AGENTS.md layer/import contract), so the FSAA addendum applies.
- `ui-libs`: the detector value is confirmed by `package.json` — react,
  react-dom, react-router-dom. No chart or UI-kit library (recharts, chart.js,
  MUI, antd, tailwind, etc.) is declared, so the field lists only what is
  actually present.
- `commit_rules` → unknown: no husky directory, no `.git/hooks/pre-commit`,
  no commitlint config, and no `.husky/**` found. AGENTS.md constrains branch
  names (`feat/<topic>`, `fix/<topic>`) and PR flow, but that is branch
  policy, not a commit-message convention. Absence of hooks is not evidence
  of "plain" — no real evidence of any commit-message rule, so unknown.

## Unknown (human fills)

- `commit_rules` — no husky/commitlint/conventional-commit evidence found. If
  the owner wants conventional commits enforced, say so and we record
  `conventional` and add the tool.
- `format-targeted` — no formatter configured (no prettier/biome/ruff/black).
  The engine will therefore skip the post-developer format step; add a
  formatter config and the command becomes derivable.
