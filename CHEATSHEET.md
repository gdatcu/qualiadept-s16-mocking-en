# Playwright Cheatsheet – run commands

*QualiAdept QA Automation Bootcamp · updated for S16 (API Mocking) · Playwright 1.66*

> **🧭 How to use this sheet**
>
> Run every command from the project folder (`qualiadept-s16-mocking` or your own project). Replace whatever is between `< >` with your own value. You can see the full list of options at any time with `npx playwright test --help` or in the [official documentation](https://playwright.dev/docs/test-cli).

## 1. First time on a new computer

**Installation (once per project)**

```bash
node -v                              # Node.js 22 or newer
npm install                          # the dependencies from package.json
npx playwright install               # the browsers: Chromium, Firefox, WebKit
npx playwright install chromium      # Chromium only (faster)
npx playwright --version             # which Playwright version you have
```

## 2. The scripts in the session repo

| Command | What it runs |
|---|---|
| `npm test` | All default projects: Task Tracker × 3 browsers, `s16-exemple`, `setup` → `s16-sesiune` → `teardown`, `demo-mocking`, `playground` |
| `npm run test:tracker` | Only Suite A (Task Tracker), on Chromium, Firefox and WebKit; it needs no login |
| `npm run test:exemple` | The examples from the course material (`tests/s16`) |
| `npm run test:sesiune` | Mocking on top of the saved session (the `setup` project runs automatically first) |
| `npm run test:demo` / `test:playground` | Only the suite for that public site |
| `npm run test:tema` | The homework starter (the `tema` project, excluded from `npm test`) |
| `npm run test:ui` | UI mode (graphical interface, re-runs on save) |
| `npm run report` | Opens the latest HTML report |
| `npm run check:hygiene` | S15 hygiene + Mock Hygiene Policy: `await` on routes, no `'**/*'` |
| `npm run typecheck` | Checks the types (`tsc --noEmit`); Playwright runs the tests even with type errors |

The options below also work with the scripts if you put them after `--`: `npm test -- --headed` or `npm run test:tracker -- -g "adds"`.

## 3. WHAT I run: selecting tests

Every command starts with `npx playwright test`; the table shows only what you add after it.

| npx playwright test … | Effect |
|---|---|
| *(nothing)* | All tests, all projects |
| `tests/s16/` | One folder |
| `02-lista` | The files whose name contains the text |
| `tests/s16/02-lista.spec.ts:15` | Only the test on line 15 |
| `-g "Salvează"` | The tests whose title contains the text (regex) |
| `-g "@smoke"` | The tests with the `@smoke` tag |
| `-G "@lent"` | All tests **except** the ones that match |
| `--project=task-tracker-chromium` | A single project (browser / device) |
| `--project="task-tracker-*"` | Several projects, with a wildcard |
| `--last-failed` | Only the tests that failed in the previous run |
| `--only-changed` | Only the files that are modified and not committed (Git) |
| `--list` | Lists the tests without running them (check whether the projects from `dependencies` also show up in the run) |
| `--no-deps` | Runs the chosen project without the projects it depends on (no `setup`; check with `npx playwright test --help`) |

## 4. HOW I run: visible, debugging, repeating

| Command | Effect |
|---|---|
| `--headed` | You see the browser (by default it runs hidden) |
| `--ui` | UI mode: you pick the tests and see the steps and the DOM at each step |
| `--debug` | Playwright Inspector, step by step (implies `--headed`, 1 worker, no timeout) |
| `--workers=1` | No parallelism: one test after another |
| `-x` | Stops at the first failed test |
| `--repeat-each=10` | Runs each test 10 times (hunting for flaky tests) |
| `--retries=2` | Retries failed tests at most 2 times |
| `--fail-on-flaky-tests` | Fails the run if a test passes only on a retry |
| `--timeout=60000` | A 60 s timeout per test, for this run only |
| `--reporter=line` | Another console report: `list`, `line`, `dot`, `html`… |
| `--trace=on` | Forces the trace for every test, without touching the config |

**Common combinations**

```bash
npx playwright test --project=task-tracker-chromium --headed -x
npx playwright test tests/s16/02-lista.spec.ts --project=s16-exemple --debug
npx playwright test -g "delete" --repeat-each=5 --workers=1
npx playwright test --last-failed --trace=on
```

## 5. AFTER the run: report and trace

**Reports and evidence**

```bash
npx playwright show-report                          # the HTML report (playwright-report/)
npx playwright show-trace test-results/<folder>/trace.zip
npx playwright show-trace                           # opens the viewer, then you load the file
```

The screenshots, videos and traces of failed tests are in `test-results/<test-name>/`. You can also open a trace at [trace.playwright.dev](https://trace.playwright.dev), directly in the browser.

## 6. Screenshot, video and trace: quick switch-on

| Option (in `use`) | Values | Recommended |
|---|---|---|
| `screenshot` | `'off'`, `'on'`, `'only-on-failure'` | `'only-on-failure'` |
| `video` | `'off'`, `'on'`, `'retain-on-failure'`, `'on-first-retry'` | `'retain-on-failure'` |
| `trace` | `'off'`, `'on'`, `'on-first-retry'`, `'retain-on-failure'`… | `'on-first-retry'` |

Screenshot and video have no command-line option. The trick: tie them once to an environment variable, then switch them on whenever you want, without editing the config again.

**playwright.config.ts (use fragment)**

```ts
use: {
  screenshot: process.env.SCREENSHOT === 'on' ? 'on' : 'only-on-failure',
  video: process.env.VIDEO === 'on' ? 'on' : 'retain-on-failure',
  trace: 'on-first-retry',
},
```

**Switching on video and screenshots for one run**

```bash
# PowerShell (Windows)
$env:VIDEO="on"; $env:SCREENSHOT="on"
npx playwright test --project=task-tracker-chromium
Remove-Item Env:VIDEO, Env:SCREENSHOT
# bash (macOS / Linux / Git Bash)
VIDEO=on SCREENSHOT=on npx playwright test --project=task-tracker-chromium
```

For a single test file only, write at its top: `test.use({ video: 'on', screenshot: 'on' });`

## 7. Only on a specific browser or device

A **project** in the config = a browser or an emulated device. You add the project once, then pick it with `--project`.

**playwright.config.ts (projects fragment)**

```ts
projects: [
  { name: 'task-tracker-chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } },
  { name: 'Mobile Safari', use: { ...devices['iPhone 15'] } },   // uses WebKit
],
```

**Running on a device**

```bash
# quotes, because the name has a space
npx playwright test --project="Mobile Safari"
# every project whose name starts with Mobile, with the browser visible
npx playwright test --project="Mobile*" --headed
# the list of available devices
node -e "console.log(Object.keys(require('@playwright/test').devices))"
# record a test directly on an emulated phone
npx playwright codegen --device="iPhone 15" https://tasktracker.qualiadept.eu
```

For a single file you change only what you need, for example `test.use({ viewport: { width: 375, height: 667 }, locale: 'ro-RO' });`. For a complete phone (user agent, touch, WebKit) use a project.

## 8. The target environment and environment variables

| Variable | PowerShell | bash |
|---|---|---|
| `BASE_URL` (the local app) | `$env:BASE_URL="http://localhost:3000"` | `BASE_URL=http://localhost:3000` |
| `CI` (simulates the CI server) | `$env:CI="true"` | `CI=true` |
| `PWDEBUG` (Inspector) | `$env:PWDEBUG="1"` | `PWDEBUG=1` |

In bash you put the variable right before the command (`BASE_URL=http://localhost:3000 npx playwright test`) and it applies only to that command. In PowerShell you set it separately and it stays active until you close the terminal; you remove it with `Remove-Item Env:BASE_URL`.

## 9. The network: HAR and observing

**Recording traffic into a HAR from the command line**

```bash
npx playwright open --save-har=tests/data/hars/nou.har \
  --save-har-glob="**/todos*" https://tasktracker.qualiadept.eu
```

In PowerShell you write the command on a single line (without `\`). The file is written when you close the browser. For a run with a trace (the network shows up in the trace's Network tab): `npx playwright test --project=s16-exemple --trace=on`.

## 10. Problem → command

| Situation | What you run |
|---|---|
| "Executable doesn't exist" | `npx playwright install` |
| `TypeError: Cannot read properties of undefined` at `new …Page(page)` | The 1.65 pitfall (`useDefineForClassFields`): locators are created in the constructor; check with `npm run typecheck` |
| `check:hygiene` exits with code 1 | Move the locator into the page class and the setup into a fixture, and import `test`, `expect` from the fixtures |
| `ENOENT … playwright/.auth/user.json` | The `setup` project did not run: don't use `--no-deps`; in UI mode enable `setup` in the filters and run it once |
| The authenticated test lands on `login.html?next=cont.html` | The session is missing, has expired (8 h) or the cookie and localStorage hold different tokens: run `setup` again |
| The login test does not see the form | It starts already logged in: `login.html` sends you to the account; add `test.use({ storageState: { cookies: [], origins: [] } })` |
| I pushed `playwright/.auth/` to Git by mistake | Remove it from the repo (`git rm -r --cached playwright/.auth`), add it to `.gitignore`, change the account password |
| `globalSetup` does not see `page` | That's normal: it has no fixtures; you launch `chromium.launch()` yourself and pass `baseURL` explicitly |
| The route catches nothing, you see the real data | You added the route after `goto()` or the pattern does not match the whole URL: `'**/todos?_limit=5'`, not `'**/todos'` |
| The page no longer loads at all | The pattern catches everything (`'**/*'`): narrow it down to the API address |
| The test waits 30 s at `tracker.goto()` | The list fails or is held "in flight": open the page with `listLoad.open()` |
| The alert does not show up in the test | Start `page.waitForEvent('dialog')` BEFORE the click |
| `routeFromHAR` aborts a request | The request is not in the HAR: set a precise `url` or `notFound: 'fallback'` |
| The TT-64 tests fail on the public address | v1.4 is not published yet: run on the local copy, with `BASE_URL=http://localhost:3000` |
| I want to see what the test does | `--headed` or `--ui` |
| A test fails and I don't understand why | `--debug`, then `show-report` → the test's trace |
| It fails only sometimes | `--repeat-each=10 --workers=1` |
| I fixed it and want to re-run only what failed | `--last-failed` |
| The run takes too long | `--project=<a single project>` or a single file |
| `net::ERR_CONNECTION_REFUSED` on localhost | The local app isn't running or `BASE_URL` is still set |
| "test.only is not allowed" | `CI` is set and a `test.only` was left in the code |
