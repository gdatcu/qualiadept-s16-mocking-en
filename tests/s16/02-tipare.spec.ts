import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, TODOS, MOCK_TASKS } from '../api/date';

test.describe('2.2 three kinds of patterns for the list', () => {
  test('the LIST glob catches the initial list', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('the regular expression catches the initial list', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(/\/todos\?_limit=5$/, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('the URL predicate catches the initial list', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const isList = (url: URL) =>
      url.pathname === '/todos' && url.searchParams.get('_limit') === '5';
    await page.route(isList, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });
});

test.describe('2.2 the TODOS pattern trap', () => {
  test('the TODOS pattern misses the list request', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    // Looks like "everything about todos", but a glob needs the whole URL
    await page.route(TODOS, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });

    await tracker.goto();

    // The list came from the real server: the 5 tasks
    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  });
});

test('the pattern without ** misses the list request', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  // Does not start with *: resolved against baseURL (tasktracker...)
  await page.route('todos?_limit=5', async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });

  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('fugiat veniam minus')).toBeVisible();
});

test('the real list URL, read from page.on', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const urls: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/todos')) {
      urls.push(req.url());
    }
  });

  await tracker.goto();

  expect(urls).toEqual([
    'https://jsonplaceholder.typicode.com/todos?_limit=5',
  ]);
});

test('review: the right route gives exactly three rows', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });

  await tracker.goto();

  await expect(tracker.rows).toHaveCount(3);
  const lastRow = MOCK_TASKS[2].title;
  await expect(tracker.taskRow(lastRow)).toBeVisible();
});
