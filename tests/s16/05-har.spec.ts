import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, MESSAGES, TODOS, taskApi } from '../api/date';

// Paths relative to the folder you run from (the repo root)
const HAR_LIST = 'tests/data/hars/todos-lista.har';
const HAR_NEW = 'tests/data/hars/todos-inregistrat.har';

test('the task list comes from the HAR file', async ({ page }) => {
  // Only the list GET asks the HAR; the rest goes to the network
  await page.routeFromHAR(HAR_LIST, { url: LIST });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
});

test('records the real list into a new HAR', async ({ page }) => {
  test.skip(!process.env.HAR_UPDATE, 'runs only with HAR_UPDATE=1');

  // update: true = record; the file is written at context.close()
  await page.routeFromHAR(HAR_NEW, {
    url: LIST,
    update: true,
    updateContent: 'embed',
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
});

test('without url, fallback sends the other requests on', async ({
  page,
}) => {
  // Without url, ALL requests ask the HAR first
  await page.routeFromHAR(HAR_LIST, { notFound: 'fallback' });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('et porro tempora')).toBeVisible();
});

test('a POST missing from the HAR is aborted by default', async ({ page }) => {
  // '**/todos**' catches both the list and the POST; the HAR has only the list
  await page.routeFromHAR(HAR_LIST, { url: '**/todos**' });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(5);

  const dialogPromise = page.waitForEvent('dialog');
  await tracker.addTask('Trap: a POST that is not in the HAR');
  const dialog = await dialogPromise;

  expect(dialog.message()).toBe(MESSAGES.saveError);
  await dialog.accept();
  await expect(tracker.rows).toHaveCount(5);
});

test('the HAR list and the mocked POST work together', async ({
  page,
}) => {
  await page.routeFromHAR(HAR_LIST, { url: LIST });
  await page.route(TODOS, async (route) => {
    const body = route.request().postDataJSON() as { title: string };
    await route.fulfill({ status: 201, json: taskApi(201, body.title) });
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  const name = 'New task: saved on top of the HAR list';
  await tracker.addTask(name, 'low');

  await expect(tracker.taskRow(name)).toContainText('Scăzută');
  await expect(tracker.rows).toHaveCount(6);
});
