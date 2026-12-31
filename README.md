# QualiAdept QA Automation Bootcamp – Session 16: API Mocking
> 🇷🇴 Versiunea în română: https://github.com/gdatcu/qualiadept-s16-mocking

Repository of Session 16 (Module 7 – Network Interception & Advanced Testing): the tests **control the network**.
With `page.route` and `route.fulfill` you decide what "the server sends": a mocked list, an empty list, a 500 error,
a dead network (`route.abort`). With `route.fetch` you modify the real response, with a spy handler you check what goes
to the server, and with a HAR file you replay the network without a server. The fixture chain: `tracker.ts` (S14) → `api.ts`
(`initialTasks`, `listLoad`, `postRequests`).

Application under test: **Task Tracker v1.4** at <https://tasktracker.qualiadept.eu>. Compared with v1.3, `app.js` passes the title,
the priority and the id through `escapeazaHtml()` (the fix for bug TT-64, found with mocking). The identical local copy is in
`task-tracker/` (`BASE_URL=http://localhost:3000`), plus `serve.json`. Until v1.4 is published, the TT-64 tests pass only
on the local copy. The data comes from jsonplaceholder: POST and DELETE respond, but they save nothing.

> 🧪 Documented bugs (not fixed, tested with `test.fail()`): **TT-62** – a POST with a status other than 201 shows
> nothing; **TT-63** – an empty list (`[]`) shows no message.

## Quick start

```bash
git clone https://github.com/gdatcu/qualiadept-s16-mocking-en.git
cd qualiadept-s16-mocking-en
npm install
npx playwright install
npm run check:hygiene
npm run typecheck
npm run test:tracker
```

Requirements: Node.js 22, 24 or 26, `@playwright/test` 1.66 and TypeScript 7.1 (from `package.json`).
Run commands at hand: [CHEATSHEET.md](CHEATSHEET.md).

## What it contains

| Folder / file | Content |
|---|---|
| `tests/api/date.ts` | The patterns `LIST`, `TODOS`, `TODO_ID`, the `TaskApi` type, `MOCK_TASKS`, `MESSAGES`, `taskApi()` – the file name stays as in the Romanian repo |
| `tests/pages/` | The classes from S13 and S15, unchanged, plus `ListLoad` (the list's loading state: spinner / error) |
| `tests/fixtures/` | `tracker.ts` (from S14, unchanged) and `api.ts` (the mocked list, `listLoad`, the `postRequests` spy) |
| `tests/data/hars/` | `todos-lista.har` – the real list, replayed without a server (`routeFromHAR`) |
| `tests/auth/` | The authentication files from S15, unchanged (the `setup` and `teardown` projects) |
| `tests/s16/` | The examples and solutions from chapters 1–5 and 7 of the material |
| `tests/s16-sesiune/` | Mocking on top of the session saved in S15 (`storageState`) |
| `tests/task-tracker/` | Suite A – Task Tracker with the network under control, on Chromium, Firefox and WebKit |
| `tests/demo-mocking/` | Suite B – the official Playwright "api-mocking" demo |
| `tests/playground/` | Suite C – UI Testing Playground, the AJAX page |
| `tests/tema/` | The homework starter (Module 16 on certify.qualiadept.eu) – **no solution** |
| `scripts/check-hygiene.mjs` | S15 hygiene + Mock Hygiene Policy (routes with `await`, no catch-all patterns) |
| `task-tracker/` | The local copy of the application (v1.4) |

## Projects and scripts

| Command | What it does |
|---|---|
| `npm test` | The default projects: `task-tracker-*`, `s16-exemple`, `setup` → `s16-sesiune` → `teardown`, `demo-mocking`, `playground` |
| `npm run test:tracker` | Suite A only (`task-tracker-*`); the main page needs no login, so no `setup` |
| `npm run test:exemple` | The examples from the material (`s16-exemple`) |
| `npm run test:sesiune` | Mocking on top of the S15 session (`s16-sesiune`, with `setup` and `teardown`) |
| `npm run test:demo` | Suite B only (demo.playwright.dev) |
| `npm run test:playground` | Suite C only (UI Testing Playground) |
| `npm run test:tema` | The homework starter (the `tema` project, excluded from `npm test`) |
| `npm run check:hygiene` | S15 hygiene + Mock Hygiene Policy on `tests/` |
| `npm run typecheck` | Type checking (`tsc --noEmit`; `tests/tema` is excluded, the starter is incomplete) |
| `npm run report` | The HTML report |

Local copy: `BASE_URL=http://localhost:3000 npm run test:tracker` (in PowerShell, set `$env:BASE_URL` first); the config
starts `npx serve task-tracker -l 3000` by itself.

## Homework M16

The starter is in `tests/tema/task-tracker-mocking.spec.ts`, identical to the platform Workspace (its comments stay in
Romanian, exactly as on the platform). Each test sets its routes **before** `page.goto('/')`. The rules are checked on the
whole text of the file, comments included: delete the TODOs before you Submit.

The public sites (demo.playwright.dev, UI Testing Playground) can change without notice; the tests on them are not part of
the team's CI.
