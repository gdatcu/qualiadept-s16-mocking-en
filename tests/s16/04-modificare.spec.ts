import { test, expect, type Page } from '@playwright/test';
import { LIST, taskApi, type TaskApi } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Careful: these tests depend on jsonplaceholder (real data).
// The base is the REAL response; each test changes a single thing in it.
async function modifyList(
  page: Page,
  change: (tasks: TaskApi[]) => TaskApi[],
) {
  await page.route(LIST, async (route) => {
    const response = await route.fetch();
    const tasks = (await response.json()) as TaskApi[];
    await route.fulfill({ response, json: change(tasks) });
  });
}

test('first title changed in the real response', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const newTitle = 'Title changed in the response';
  await modifyList(page, (tasks) => {
    tasks[0].title = newTitle;
    return tasks;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(newTitle)).toBeVisible();
  await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  await expect(tracker.taskTitle('fugiat veniam minus')).toBeVisible();
});

test('a sixth task added to the real list', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const newTitle = 'Task added to the real response';
  await modifyList(page, (tasks) => {
    tasks.push(taskApi(6, newTitle));
    return tasks;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(6);
  await expect(tracker.rows.last()).toContainText(newTitle);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
});

test('reversed real list starts with laboriosam', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await modifyList(page, (tasks) => tasks.reverse());
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.rows.first()).toContainText('laboriosam mollitia');
  await expect(tracker.rows.last()).toContainText('delectus aut autem');
});

test('real list filtered to the first two', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await modifyList(page, (tasks) => tasks.slice(0, 2));
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(2);
  await expect(tracker.taskTitle('quis ut nam facilis')).toBeVisible();
  await expect(tracker.taskRow('fugiat veniam minus')).toHaveCount(0);
});

test('only the last task gets another title', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const newTitle = 'Last task, modified';
  await modifyList(page, (tasks) =>
    tasks.map((t) => (t.id === 5 ? { ...t, title: newTitle } : t)),
  );
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(newTitle)).toBeVisible();
  await expect(tracker.taskRow('laboriosam mollitia')).toHaveCount(0);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
});

test('completed tasks get a prefix', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const withPrefix = '[COMPLETED] et porro tempora';
  await modifyList(page, (tasks) =>
    tasks.map((t) =>
      t.completed ? { ...t, title: `[COMPLETED] ${t.title}` } : t,
    ),
  );
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('[COMPLETED]')).toHaveCount(1);
  await expect(tracker.taskTitle(withPrefix)).toBeVisible();
});

import { TODOS } from '../api/date';

test('the real response to the POST gets a suffix', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Saving with an adjusted response';
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const response = await route.fetch();
    const real = (await response.json()) as Record<string, unknown>;
    const json = { ...real, title: `${String(real.title)} (verified)` };
    await route.fulfill({ response, json });
  });
  await tracker.goto();

  await tracker.addTask(title);

  await expect(tracker.taskTitle(`${title} (verified)`)).toBeVisible();
  await expect(tracker.rows).toHaveCount(6);
});

test('each change has its own assertion', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const newTitle = 'Title from the AI, verified';
  await modifyList(page, (tasks) => {
    tasks[1].title = newTitle;
    return tasks;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(newTitle)).toBeVisible();
  await expect(tracker.taskRow('quis ut nam facilis')).toHaveCount(0);
});
