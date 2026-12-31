import { test, expect, type Page } from '@playwright/test';
import { LIST, TODOS, MOCK_TASKS } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Careful: the POST goes to jsonplaceholder (real network).
// The list is mocked, so we do not depend on the server twice.
type PostBody = {
  title: string;
  completed: boolean;
  priority: string;
  userId: number;
};

async function mockList(page: Page) {
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
}

test('continue with a changed title reaches server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Saving through the real network';
  const sentTitle = `[QA] ${title}`;
  await mockList(page);
  await page.route(TODOS, async (route) => {
    const req = route.request();
    if (req.method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = req.postDataJSON() as PostBody;
    const newBody = { ...body, title: `[QA] ${body.title}` };
    await route.continue({ postData: JSON.stringify(newBody) });
  });
  await tracker.goto();

  await tracker.addTask(title);

  // jsonplaceholder returns the body it received: UI shows the NEW title
  await expect(tracker.taskTitle(sentTitle)).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('continue with a new header keeps saving', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Saving with a test header';
  await mockList(page);
  await page.route(TODOS, async (route) => {
    const req = route.request();
    if (req.method() !== 'POST') {
      await route.fallback();
      return;
    }
    await route.continue({
      headers: { ...req.headers(), 'x-test': 's16' },
    });
  });
  await tracker.goto();

  await tracker.addTask(title);

  await expect(tracker.taskTitle(title)).toBeVisible();
  await expect(tracker.rows).toHaveCount(4);
});

test('continue with the priority changed in request', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Priority changed on the way';
  await mockList(page);
  await page.route(TODOS, async (route) => {
    const req = route.request();
    if (req.method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = req.postDataJSON() as PostBody;
    const newBody = { ...body, priority: 'high' };
    await route.continue({ postData: JSON.stringify(newBody) });
  });
  await tracker.goto();

  await tracker.addTask(title, 'low');

  await expect(tracker.taskRow(title)).toContainText('Ridicată');
  await expect(tracker.taskRow(title)).toHaveAttribute(
    'data-priority',
    'high',
  );
});
