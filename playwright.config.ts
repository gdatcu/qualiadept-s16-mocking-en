import { defineConfig, devices } from '@playwright/test';
import { USER_FILE } from './tests/auth/fisiere';

// Task Tracker: the public address or the local copy (BASE_URL)
const TASK_TRACKER_URL =
  process.env.BASE_URL ?? 'https://tasktracker.qualiadept.eu';
const RUN_LOCALLY = /localhost|127\.0\.0\.1/.test(TASK_TRACKER_URL);

// Shared by the projects that open Task Tracker
const TRACKER = { baseURL: TASK_TRACKER_URL, testIdAttribute: 'data-testid' };

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },

  // The local v1.4 copy starts only when BASE_URL is localhost
  webServer: RUN_LOCALLY
    ? {
        command: 'npx serve task-tracker -l 3000',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
      }
    : undefined,

  projects: [
    // S15: a single login, saved in USER_FILE; teardown deletes it
    {
      name: 'setup',
      testDir: './tests/auth',
      testMatch: /.*\.setup\.ts/,
      teardown: 'teardown',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },
    {
      name: 'teardown',
      testDir: './tests/auth',
      testMatch: /.*\.teardown\.ts/,
    },

    // Suite A: the main page needs no login → no setup, no session
    {
      name: 'task-tracker-chromium',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },
    {
      name: 'task-tracker-firefox',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Firefox'], ...TRACKER },
    },
    {
      name: 'task-tracker-webkit',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Safari'], ...TRACKER },
    },

    // The examples of chapters 1–5 and 7, Chromium only
    {
      name: 's16-exemple',
      testDir: './tests/s16',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },

    // Mocking on top of the S15 session: here the login really matters
    {
      name: 's16-sesiune',
      testDir: './tests/s16-sesiune',
      use: {
        ...devices['Desktop Chrome'],
        ...TRACKER,
        storageState: USER_FILE,
      },
      dependencies: ['setup'],
    },

    // Suite B: the official demo from the Playwright documentation
    {
      name: 'demo-mocking',
      testDir: './tests/demo-mocking',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://demo.playwright.dev',
      },
    },

    // Suite C: UI Testing Playground (public site)
    {
      name: 'playground',
      testDir: './tests/playground',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://uitestingplayground.com',
      },
    },

    // M16 homework: runs only with --project=tema
    {
      name: 'tema',
      testDir: './tests/tema',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
      default: false,
    },
  ],
});
