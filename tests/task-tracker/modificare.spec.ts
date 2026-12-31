import { test, expect } from '../fixtures/api';
import { LIST, taskApi, type TaskApi } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// The REAL list, modified by the route: route.fetch → modify → fulfill.
// The route sits in the test, so the tests ask for page and open it.
// No zstd: Firefox asks for it, and route.fetch does not decompress it.
const NEW_TITLE = 'Title changed by the route';
const SIXTH = 'Task added by the route';

test.describe('Task Tracker – the real response, modified', () => {
  test('the first task gets a new title', async ({ page }) => {
    await page.route(LIST, async (route) => {
      const response = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const tasks = (await response.json()) as TaskApi[];
      const modified = tasks.map((task) =>
        task.id === 1 ? { ...task, title: NEW_TITLE } : task,
      );
      await route.fulfill({ response, json: modified });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow(NEW_TITLE)).toBeVisible();
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });

  test('the route adds a sixth task', async ({ page }) => {
    await page.route(LIST, async (route) => {
      const response = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const tasks = (await response.json()) as TaskApi[];
      const extended = [...tasks, taskApi(6, SIXTH)];
      await route.fulfill({ response, json: extended });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(6);
    await expect(tracker.taskRow(SIXTH)).toContainText('Medie');
    await expect(tracker.taskRow('et porro tempora')).toBeVisible();
  });

  test('the list comes in reverse order', async ({ page }) => {
    await page.route(LIST, async (route) => {
      const response = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const tasks = (await response.json()) as TaskApi[];
      await route.fulfill({ response, json: tasks.reverse() });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.rows).toContainText([
      'laboriosam mollitia et enim quasi adipisci quia provident illum',
      'et porro tempora',
      'fugiat veniam minus',
      'quis ut nam facilis et officia qui',
      'delectus aut autem',
    ]);
  });
});
