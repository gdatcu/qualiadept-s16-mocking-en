import { test, expect, type Page } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LIST,
  MESSAGES,
  MOCK_TASKS,
  TODOS,
  taskApi,
} from '../api/date';

// The mocked list loads successfully, so tracker.goto() is correct
async function openList(page: Page) {
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);
  return tracker;
}

test.describe('3.3 adding a task fails', () => {
  test('aborted POST shows the save alert', async ({ page }) => {
    const tracker = await openList(page);
    const title = 'Save: network down';
    // The POST route can come after goto: the request leaves on the click
    await page.route(TODOS, async (route) => {
      await route.abort('internetdisconnected');
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.addTask(title);
    const dialog = await dialogPromise;
    expect(dialog.message()).toBe(MESSAGES.saveError);
    await dialog.accept();

    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(title)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
    await expect(tracker.taskInput).toHaveValue(title);
  });

  test('POST with 500 draws nothing', async ({ page }) => {
    const tracker = await openList(page);
    const title = 'Save: server with 500';
    await page.route(TODOS, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });

    const responsePromise = page.waitForResponse(TODOS);
    await tracker.addTask(title);
    await responsePromise;

    // The real behaviour (TT-62): no row, no message
    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.saveButton).toBeDisabled(); // TT-61
    await expect(tracker.taskInput).toHaveValue(title);
    await expect(tracker.taskRow(title)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
  });

  test('TT-62: POST with 500 should show a message', async ({
    page,
  }) => {
    // TT-62 not fixed: we know it fails. If it starts to pass, we find out.
    test.fail();
    const tracker = await openList(page);
    await page.route(TODOS, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });
    await tracker.addTask('Save: I expect a message');

    // The class has no locator for the message: we look for it directly.
    // Short timeout: the test ends before the pop-up (2–6 s)
    await expect(page.getByText(MESSAGES.saveError)).toBeVisible({
      timeout: 1_000,
    });
  });

  test('POST with 200 instead of 201 draws nothing', async ({ page }) => {
    const tracker = await openList(page);
    const title = 'Save: response 200';
    await page.route(TODOS, async (route) => {
      // Correct body, wrong status: the app requires exactly 201
      await route.fulfill({ status: 200, json: taskApi(201, title) });
    });

    const responsePromise = page.waitForResponse(TODOS);
    await tracker.addTask(title);
    await responsePromise;

    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(title)).toHaveCount(0);
    await expect(tracker.taskInput).toHaveValue(title);
  });
});

test('POST with 400 behaves like a 500', async ({ page }) => {
  const tracker = await openList(page);
  const title = 'Save: request rejected';
  await page.route(TODOS, async (route) => {
    await route.fulfill({ status: 400, json: { error: 'invalid title' } });
  });

  const responsePromise = page.waitForResponse(TODOS);
  await tracker.addTask(title);
  await responsePromise;

  await expect(tracker.saveButton).toHaveText('Salvează');
  await expect(tracker.taskRow(title)).toHaveCount(0);
  await expect(tracker.taskInput).toHaveValue(title);
  await expect(tracker.rows).toHaveCount(3);
});
