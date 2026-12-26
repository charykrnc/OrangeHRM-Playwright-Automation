
import { defineConfig, devices } from '@playwright/test';

declare const process: { env: { CI?: string; GITHUB_ACTIONS?: string } };

const githubReporters = process.env.GITHUB_ACTIONS ? [['github'] as const] : [];

export default defineConfig({

  testDir: './tests',

  timeout: 30000,

  retries: process.env.CI ? 2 : 0,

  workers: process.env.CI ? 2 : undefined,

  reporter: [
    ...githubReporters,
    ['./utility/console-progress-reporter.ts'],
    ['html', { open: process.env.CI ? 'never' : 'show' }],
    ['junit', { outputFile: 'test-results/results.xml' }],
    ['./utility/summary-html-reporter.ts', { outputDir: 'custom-report' }]
  ],

  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    headless: process.env.CI ? true : false,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video:'on-all-retries'
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]

});