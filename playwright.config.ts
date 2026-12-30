
import { defineConfig, devices } from '@playwright/test';

declare const process: { env: { CI?: string; GITHUB_ACTIONS?: string } };

const githubReporters = process.env.GITHUB_ACTIONS ? [['github'] as const] : [];

export default defineConfig({

  testDir: './tests',

  timeout: 30000,

  retries: process.env.CI ? 2 : 0,

  workers: 1,

  reporter: [
    ...githubReporters,
    ['./utils/console-progress-reporter.ts'],
    ['html', { open: process.env.CI ? 'never' : 'show' }],
    ['junit', { outputFile: 'test-results/results.xml' }],
    ['./utils/summary-html-reporter.ts', { outputDir: 'custom-report' }]
  ],

  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video:'on-all-retries'
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' }
    },
    {
      name: 'msedge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop webkit'] }
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] }
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] }
    }
  ]

});