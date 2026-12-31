import { type Route } from '@playwright/test';
import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LIST,
  TODOS,
  TODO_ID,
  MOCK_TASKS,
  MESSAGES,
} from '../api/date';

type RequestKind = 'list' | 'save' | 'delete';
type Fault = '500' | '503' | 'network';
type TestCase = { req: RequestKind; fault: Fault; expected: string };

// The matrix: 3 requests × 3 faults = 9 tests. TODAY's behavior.
const TEST_CASES: TestCase[] = [
  { req: 'list', fault: '500', expected: 'message and 0 rows' },
  { req: 'list', fault: '503', expected: 'message and 0 rows' },
  { req: 'list', fault: 'network', expected: 'message and 0 rows' },
  { req: 'save', fault: '500', expected: 'nothing shown (TT-62)' },
  { req: 'save', fault: '503', expected: 'nothing shown (TT-62)' },
  { req: 'save', fault: 'network', expected: 'save alert' },
  { req: 'delete', fault: '500', expected: 'alert, the row stays' },
  { req: 'delete', fault: '503', expected: 'alert, the row stays' },
  { req: 'delete', fault: 'network', expected: 'alert, the row stays' },
];

const testCasesFor = (req: RequestKind) =>
  TEST_CASES.filter((testCase) => testCase.req === req);

const testTitle = (testCase: TestCase) =>
  `${testCase.req} · ${testCase.fault} → ${testCase.expected}`;

// The only place that knows how the server "fails"
async function withFault(route: Route, fault: Fault) {
  if (fault === 'network') {
    await route.abort('internetdisconnected');
    return;
  }
  await route.fulfill({
    status: Number(fault),
    body: `Mocked error ${fault}`,
  });
}

// The row we try to delete
const TO_DELETE = 'Mocked task: bug report';

test.describe('Matrix – list (GET)', () => {
  test.use({ initialTasks: undefined });

  for (const testCase of testCasesFor('list')) {
    test(testTitle(testCase), async ({ page, listLoad }) => {
      await page.route(LIST, async (route) => {
        await withFault(route, testCase.fault);
      });
      await listLoad.open();

      await expect(listLoad.loadError).toBeVisible();
      const tracker = new TaskTrackerPage(page);
      await expect(tracker.rows).toHaveCount(0);
    });
  }
});

test.describe('Matrix – save (POST)', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  for (const testCase of testCasesFor('save')) {
    test(testTitle(testCase), async ({ page, tracker }) => {
      const title = `Matrix save ${testCase.fault}`;
      let requests = 0;
      await page.route(TODOS, async (route) => {
        if (route.request().method() !== 'POST') {
          await route.fallback();
          return;
        }
        requests += 1;
        await withFault(route, testCase.fault);
      });

      if (testCase.fault === 'network') {
        const dialogPromise = page.waitForEvent('dialog');
        await tracker.addTask(title, 'high');
        const dialog = await dialogPromise;
        expect(dialog.message()).toBe(MESSAGES.saveError);
        await dialog.accept();
      } else {
        await tracker.addTask(title, 'high');
        await expect.poll(() => requests).toBe(1);
        // TT-62: no message; we wait for finally (the text comes back)
        await expect(tracker.saveButton).toHaveText('Salvează');
        await expect(tracker.taskInput).toHaveValue(title);
      }

      await expect(tracker.taskRow(title)).toHaveCount(0);
      await expect(tracker.rows).toHaveCount(3);
    });
  }
});

test.describe('Matrix – delete (DELETE)', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  for (const testCase of testCasesFor('delete')) {
    test(testTitle(testCase), async ({ page, tracker }) => {
      await page.route(TODO_ID, async (route) => {
        await withFault(route, testCase.fault);
      });

      const dialogPromise = page.waitForEvent('dialog');
      await tracker.deleteTask(TO_DELETE);
      const dialog = await dialogPromise;
      expect(dialog.message()).toBe(MESSAGES.deleteError);
      await dialog.accept();

      await expect(tracker.taskRow(TO_DELETE)).toBeVisible();
      await expect(tracker.rows).toHaveCount(3);
    });
  }
});
