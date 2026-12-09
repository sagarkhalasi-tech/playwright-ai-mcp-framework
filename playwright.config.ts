import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from './src/config/env.ts';

const env = loadEnv();

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: env.isCI,
  retries: env.isCI ? 2 : 0,
  workers: env.isCI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.03 },
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ['json', { outputFile: 'reports/results.json' }],
  ],
  use: {
    baseURL: env.baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    testIdAttribute: 'data-testid',
  },
  projects: [
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'a11y', testDir: './tests/a11y', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'visual',
      testDir: './tests/visual',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
    { name: 'api', testDir: './tests/api' },
    { name: 'ai', testDir: './tests/ai' },
    {
      name: 'generated',
      testDir: './tests/generated',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Starts the local demo shop by itself, on your machine and in CI.
  webServer: {
    command: 'npx tsx app/server.ts',
    url: `${env.baseURL}/api/health`,
    reuseExistingServer: !env.isCI,
    timeout: 30_000,
    env: { PORT: String(env.port) },
  },
});
