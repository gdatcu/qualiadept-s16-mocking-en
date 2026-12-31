// S16 hygiene check: the S15 rules + the Mock Hygiene Policy (MHP).
// Run: npm run check:hygiene (no browser, no network).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const TESTS = join(ROOT, 'tests');
const HOMEWORK = join(TESTS, 'tema');
// In pieces, so the script does not hold the whole demo password (as in S15)
const DEMO_PASSWORD = ['Playwright', '2026!'].join('');

// MHP 1: the calls that register routes
const ROUTES = [
  'page.route(',
  'context.route(',
  'page.routeFromHAR(',
  'context.routeFromHAR(',
];

// MHP 2: the actions on an intercepted route
const ACTIONS = [
  'route.fulfill(',
  'route.continue(',
  'route.abort(',
  'route.fallback(',
  'route.fetch(',
];

// MHP 3: patterns that catch everything (the page, CSS, scripts)
const CATCH_ALL = /route\(\s*(['"`]\*\*\/\*['"`]|\/\.\*\/)/;

// The S15 rules, per line
const FORBIDDEN = [
  ['waitForTimeout', 'fixed pause: wait for a state'],
  ['page.pause', 'page.pause() left in the test'],
  ['.only(', '.only() stops the rest of the suite'],
  ['expect(await', 'expect(await …) does not retry'],
];
const ABSOLUTE_GOTO = /goto\(\s*['"`]http/;

// All .ts files in tests/, without tests/tema/
function tsFiles(dir) {
  const result = [];
  for (const name of readdirSync(dir)) {
    const filePath = join(dir, name);
    if (statSync(filePath).isDirectory()) {
      if (filePath !== HOMEWORK) result.push(...tsFiles(filePath));
    } else if (name.endsWith('.ts')) {
      result.push(filePath);
    }
  }
  return result;
}

const problems = [];
const report = (file, lineNo, message) => {
  problems.push(`${file}:${lineNo} – ${message}`);
};

function checkLine(file, line, lineNo, isPage) {
  const trimmed = line.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;

  if (ROUTES.some((route) => line.includes(route))) {
    if (!/^(await|return)\s/.test(trimmed)) {
      report(file, lineNo, 'MHP 1: route without await');
    }
  }

  for (const action of ACTIONS) {
    const pos = line.indexOf(action);
    if (pos === -1) continue;
    const before = line.slice(0, pos);
    const hasAwait = /\b(await|return)\s/.test(before);
    if (!hasAwait && !/=>\s*$/.test(before)) {
      report(file, lineNo, `MHP 2: ${action}) without await`);
    }
  }

  if (CATCH_ALL.test(line)) {
    report(file, lineNo, 'MHP 3: catch-all pattern');
  }

  for (const [pattern, message] of FORBIDDEN) {
    if (line.includes(pattern)) report(file, lineNo, message);
  }
  if (line.includes('force: true') && !line.includes('rmSync(')) {
    report(file, lineNo, 'force: true hides the real problem');
  }
  if (ABSOLUTE_GOTO.test(line)) {
    report(file, lineNo, 'goto with an absolute URL: use baseURL');
  }
  if (line.includes(DEMO_PASSWORD) && file !== 'tests/auth/cont-demo.ts') {
    report(file, lineNo, 'demo password outside cont-demo.ts');
  }
  if (isPage && /\b(expect|test)\(/.test(line)) {
    report(file, lineNo, 'page class contains expect( or test(');
  }
}

// Rules on the whole file
function checkFile(file, content) {
  if (/^tests\/task-tracker\/.*\.spec\.ts$/.test(file)) {
    if (!content.includes("from '../fixtures/api'")) {
      report(file, 1, "Suite A imports test from '../fixtures/api'");
    }
    if (content.includes("from '@playwright/test'")) {
      report(file, 1, "Suite A does not import from '@playwright/test'");
    }
    if (content.includes('.login(') || content.includes('TrackerLogin')) {
      report(file, 1, 'Suite A does not log in (the page is public)');
    }
  }
  const isSetup = /^tests\/auth\/.*\.setup\.ts$/.test(file);
  if (isSetup && !content.includes('storageState({ path')) {
    report(file, 1, 'the setup does not save storageState({ path })');
  }
}

const files = tsFiles(TESTS);
for (const filePath of files) {
  const file = relative(ROOT, filePath).split(sep).join('/');
  const content = readFileSync(filePath, 'utf8');
  const isPage = file.startsWith('tests/pages/');
  content.split(/\r?\n/).forEach((line, i) => {
    checkLine(file, line, i + 1, isPage);
  });
  checkFile(file, content);
}

const gitignore = join(ROOT, '.gitignore');
const ignored = existsSync(gitignore) ? readFileSync(gitignore, 'utf8') : '';
if (!ignored.includes('playwright/.auth')) {
  report('.gitignore', 1, 'playwright/.auth is missing (S15 session)');
}

if (problems.length > 0) {
  console.error(`✗ Hygiene: problems found – ${problems.length}`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`  (${files.length} files checked)`);
  process.exit(1);
}
console.log(`✓ Hygiene OK: ${files.length} files checked`);
