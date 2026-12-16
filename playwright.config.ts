import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/ui-audit',
  outputDir: './test-results/ui-audit',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: { baseURL: process.env.AUDIT_BASE_URL ?? 'http://localhost:5174', browserName: 'chromium', headless: true, trace: 'retain-on-failure' },
  timeout: 30_000,
});
