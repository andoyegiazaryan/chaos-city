import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  timeout: 15000,
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: { ...devices['iPhone 11 landscape'], baseURL: 'http://localhost:4173' },
  webServer: { command: 'node tools/serve.mjs . 4173', url: 'http://localhost:4173', reuseExistingServer: true },
});
