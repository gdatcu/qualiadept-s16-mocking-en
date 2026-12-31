import { test, expect, type Page } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, MESSAGES, MOCK_TASKS, TODO_ID } from '../api/date';

// The first mocked task has id 1, so the button delete-btn-1
const FIRST = 'Mocked task: login check';

async function openList(page: Page) {
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);
  return tracker;
}

test.describe('3.4 deleting a task fails', () => {
  test('DELETE with 500 leaves the row where it is', async ({ page }) => {
    const tracker = await openList(page);
    await page.route(TODO_ID, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.deleteTask(FIRST);
    const dialog = await dialogPromise;
    expect(dialog.message()).toBe(MESSAGES.deleteError);
    await dialog.accept();

    // The class has no button for a specific row: we take it by data-testid
    const deleteButton = page.getByTestId('delete-btn-1');
    await expect(deleteButton).toHaveText('Șterge');
    await expect(deleteButton).toBeEnabled();
    await expect(tracker.taskRow(FIRST)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });

  test('aborted DELETE shows the same alert', async ({ page }) => {
    const tracker = await openList(page);
    await page.route(TODO_ID, async (route) => {
      await route.abort('connectionreset');
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.deleteTask(FIRST);
    const dialog = await dialogPromise;
    expect(dialog.message()).toBe(MESSAGES.deleteError);
    await dialog.accept();

    const deleteButton = page.getByTestId('delete-btn-1');
    await expect(deleteButton).toHaveText('Șterge');
    await expect(deleteButton).toBeEnabled();
    await expect(tracker.taskRow(FIRST)).toBeVisible();
    await expect(tracker.taskRow(FIRST)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });
});

test('DELETE with 404 keeps the row and alerts', async ({ page }) => {
  const tracker = await openList(page);
  await page.route(TODO_ID, async (route) => {
    await route.fulfill({ status: 404, json: {} });
  });

  const dialogPromise = page.waitForEvent('dialog');
  await tracker.deleteTask(FIRST);
  const dialog = await dialogPromise;
  expect(dialog.message()).toBe(MESSAGES.deleteError);
  await dialog.accept();

  await expect(page.getByTestId('delete-btn-1')).toBeEnabled();
  await expect(tracker.taskRow(FIRST)).toHaveCSS('opacity', '1');
  await expect(tracker.rows).toHaveCount(3);
});

test('the second delete attempt succeeds', async ({ page }) => {
  const tracker = await openList(page);
  await page.route(TODO_ID, async (route) => {
    await route.fulfill({ status: 200, json: {} });
  });
  // Runs first (reverse order), only once
  await page.route(
    TODO_ID,
    async (route) => {
      await route.abort('timedout');
    },
    { times: 1 },
  );

  const dialogPromise = page.waitForEvent('dialog');
  await tracker.deleteTask(FIRST);
  const dialog = await dialogPromise;
  expect(dialog.message()).toBe(MESSAGES.deleteError);
  await dialog.accept();
  // The button must be enabled again before the second click
  await expect(page.getByTestId('delete-btn-1')).toBeEnabled();

  await tracker.deleteTask(FIRST);
  await expect(tracker.taskRow(FIRST)).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(2);
});
