import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, MOCK_TASKS, taskApi } from '../api/date';

// Every test sets up its route BEFORE tracker.goto().
// taskApi: used from 2.3 on.

test.describe('2.1 the mocked list', () => {
  test('the list shows the three mocked tasks', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(3);
    const first = MOCK_TASKS[0].title;
    await expect(tracker.taskRow(first)).toBeVisible();
  });
});

test('the route handler runs once, for GET', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const methods: string[] = [];
  await page.route(LIST, async (route) => {
    methods.push(route.request().method());
    await route.fulfill({ json: MOCK_TASKS });
  });

  await tracker.goto();

  expect(methods).toEqual(['GET']);
  await expect(tracker.rows).toHaveCount(3);
});

test.describe('2.3 how many tasks the server sends', () => {
  test('the list with a single mocked task', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const unique = taskApi(7, 'The only task today');
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [unique] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(unique.title)).toBeVisible();
  });

  test('the list with 20 generated tasks', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const twenty = Array.from({ length: 20 }, (_, i) =>
      taskApi(i + 1, `Generated task ${i + 1}`),
    );
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: twenty });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(20);
    await expect(tracker.taskRow('Generated task 20')).toBeVisible();
  });

  test('the list sent with body and contentType', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const two = MOCK_TASKS.slice(0, 2);
    await page.route(LIST, async (route) => {
      await route.fulfill({
        body: JSON.stringify(two),
        contentType: 'application/json',
      });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(2);
    await expect(tracker.taskRow(two[1].title)).toBeVisible();
  });
});

test('the mocked response has status 200 and two tasks', async ({
  page,
}) => {
  const tracker = new TaskTrackerPage(page);
  const two = [taskApi(11, 'The first of two'), taskApi(12, 'The second')];
  await page.route(LIST, async (route) => {
    await route.fulfill({
      status: 200,
      headers: { 'x-sursa': 'mock' },
      json: two,
    });
  });

  // You start waiting BEFORE navigation, without await
  const listResponse = page.waitForResponse(LIST);
  await tracker.goto();
  const response = await listResponse;

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toHaveLength(2);
  await expect(tracker.rows).toHaveCount(2);
});

test.describe('2.4 the empty list (TT-63)', () => {
  test('empty list: zero rows and hidden spinner', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [] });
    });

    await tracker.goto();

    // Today's real behaviour
    await expect(tracker.spinner).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });

  test('the empty list shows a message for the user', async ({
    page,
  }) => {
    // TT-63: the empty list shows no message. Remove test.fail()
    // after the bug is fixed.
    test.fail();
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [] });
    });

    await tracker.goto();

    // The desired behaviour; today it does not exist. Short timeout: the
    // message would appear at once, and the test ends before the pop-up
    await expect(page.getByText('Nu ai niciun task')).toBeVisible({
      timeout: 1_000,
    });
  });
});

test('after the empty list you can add the first task', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const first = 'First task after the empty list';
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: [] });
  });

  await tracker.goto();
  await expect(tracker.rows).toHaveCount(0);
  await tracker.addTask(first);

  await expect(tracker.taskRow(first)).toBeVisible();
  await expect(tracker.rows).toHaveCount(1);
});
