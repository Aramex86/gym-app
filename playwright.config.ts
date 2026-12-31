// Tooling config (outside FSAA layers): Playwright e2e runner, plan step 18.
import { defineConfig } from '@playwright/test'

/**
 * E2E config. Test files are `e2e/<name>.e2e.ts`, so vitest (`*.test.*`) never picks them.
 * Runs against the production build served by `vite preview` on port 4173.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'ru-RU',
    timezoneId: 'UTC',
    hasTouch: true,
    // A phone: the scroll bar lies over the page and takes no width.
    isMobile: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 180_000,
  },
  projects: [
    {
      name: 'phone-390',
      use: { browserName: 'chromium', viewport: { width: 390, height: 844 } },
    },
    {
      name: 'phone-360',
      testMatch: '**/layout.e2e.ts',
      use: { browserName: 'chromium', viewport: { width: 360, height: 780 } },
    },
  ],
})
