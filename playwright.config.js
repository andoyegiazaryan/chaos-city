import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { ...devices['iPhone 11 landscape'], baseURL: 'http://localhost:4173' },
  webServer: { command: 'node tools/serve.mjs . 4173', url: 'http://localhost:4173', reuseExistingServer: true },
});
