import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, MOCK_TASKS, taskApi } from '../api/date';

test.describe('2.6 the route on the context and on the page', () => {
  test('context.route mocks the page list', async ({
    context,
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await context.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(3);
  });

  test('the page route takes priority over the context', async ({
    context,
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    const fromPage = taskApi(9, 'Response from the page route');
    await context.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [fromPage] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(fromPage.title)).toBeVisible();
  });
});

test.describe('2.6 how long a route lives', () => {
  test('times: 1 mocks only the first load', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(
      LIST,
      async (route) => {
        await route.fulfill({ json: MOCK_TASKS });
      },
      { times: 1 },
    );

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);

    // The second load goes to the real server
    await page.reload();
    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  });

  test('after unroute the list comes from the server', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);

    await page.unroute(LIST);
    await page.reload();
    await expect(tracker.rows).toHaveCount(5);
  });
});

test('page.route does not reach another page', async ({ context, page }) => {
  const first = new TaskTrackerPage(page);
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  await first.goto();
  await expect(first.rows).toHaveCount(3);

  // Same context, new page: the first page's route does not reach here
  const newPage = await context.newPage();
  const second = new TaskTrackerPage(newPage);
  await second.goto();
  await expect(second.rows).toHaveCount(5);
});

test('times: 2 mocks the first two loads', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await page.route(
    LIST,
    async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    },
    { times: 2 },
  );

  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);

  await page.reload();
  await expect(tracker.rows).toHaveCount(3);
  await expect(tracker.taskRow(MOCK_TASKS[0].title)).toBeVisible();

  // The third load: the route is used up, the real data comes
  await page.reload();
  await expect(tracker.rows).toHaveCount(5);
});
