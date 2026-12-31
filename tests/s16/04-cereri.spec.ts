import { test, expect, type Page } from '@playwright/test';
import { LIST, TODOS, TODO_ID, MOCK_TASKS } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// The body Task Tracker sends on Salvează
type PostBody = {
  title: string;
  completed: boolean;
  priority: string;
  userId: number;
};

// Mocked list: the tests do not depend on the real server
async function mockList(page: Page) {
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
}

test('spied POST: the body sent and the new row', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Report export check';
  let req: PostBody | undefined;
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    req = body;
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(title, 'high');

  await expect(tracker.rows).toHaveCount(4);
  await expect(tracker.taskRow(title)).toContainText('Ridicată');
  expect(req).toMatchObject({
    title: title,
    priority: 'high',
    completed: false,
    userId: 1,
  });
});

test('the server decides the title in the list', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'New report from QA';
  const serverTitle = title.toUpperCase();
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    // The "server" normalises the title: it returns it in uppercase
    await route.fulfill({
      status: 201,
      json: { ...body, title: body.title.toUpperCase(), id: 201 },
    });
  });
  await tracker.goto();

  await tracker.addTask(title);

  // exact: true = whole text, case-sensitive
  await expect(page.getByText(serverTitle, { exact: true })).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('spied DELETE: the id in the URL, row gone', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const toDelete = 'Mocked task: bug report';
  let deletedUrl = '';
  await mockList(page);
  await page.route(TODO_ID, async (route) => {
    if (route.request().method() !== 'DELETE') {
      await route.fallback();
      return;
    }
    deletedUrl = route.request().url();
    await route.fulfill({ status: 200, json: {} });
  });
  await tracker.goto();

  await tracker.deleteTask(toDelete);

  await expect(tracker.taskRow(toDelete)).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(2);
  expect(deletedUrl).toMatch(/\/todos\/2$/);
});

test('response without priority: UI uses the choice', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Task with low priority';
  let req: PostBody | undefined;
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    req = body;
    // The response does NOT contain priority
    await route.fulfill({
      status: 201,
      json: { id: 201, title: body.title },
    });
  });
  await tracker.goto();

  await tracker.addTask(title, 'low');

  await expect(tracker.taskRow(title)).toContainText('Scăzută');
  await expect(tracker.taskRow(title)).toHaveAttribute(
    'data-priority',
    'low',
  );
  await expect(tracker.prioritySelect).toHaveValue('medium');
  expect(req).toMatchObject({ title: title, priority: 'low' });
});

test('expect.poll waits for the request in the spy', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Request counted by the spy';
  const requests: PostBody[] = [];
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    requests.push(body);
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(title);

  // The spy fills up asynchronously: poll retries until it passes
  await expect.poll(() => requests.length).toBe(1);
  expect(requests[0]).toMatchObject({ title: title, priority: 'medium' });
  await expect(tracker.taskRow(title)).toHaveCount(1);
});

test('waitForRequest catches the outgoing POST', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Request caught from the event';
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  await tracker.goto();

  // You start waiting BEFORE the click, without await
  const postRequest = page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/todos'),
  );
  await tracker.addTask(title, 'low');
  const req = await postRequest;

  expect(req.postDataJSON()).toMatchObject({
    title: title,
    priority: 'low',
  });
  await expect(tracker.taskRow(title)).toContainText('Scăzută');
});

test('two saves, two requests, in order', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const first = 'First spied save';
  const second = 'Second spied save';
  const requests: PostBody[] = [];
  await mockList(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as PostBody;
    requests.push(body);
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(first);
  // Between two addTask calls: we wait for the first row (S14 lesson)
  await expect(tracker.taskRow(first)).toBeVisible();
  await tracker.addTask(second);
  await expect(tracker.taskRow(second)).toBeVisible();

  await expect
    .poll(() => requests.map((c) => c.title))
    .toEqual([first, second]);
  await expect(tracker.rows).toHaveCount(5);
});

test('two spied deletions, the ids in order', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const first = MOCK_TASKS[0].title;
  const third = MOCK_TASKS[2].title;
  const ids: string[] = [];
  await mockList(page);
  await page.route(TODO_ID, async (route) => {
    if (route.request().method() !== 'DELETE') {
      await route.fallback();
      return;
    }
    const url = route.request().url();
    ids.push(url.split('/').pop() ?? '');
    await route.fulfill({ status: 200, json: {} });
  });
  await tracker.goto();

  await tracker.deleteTask(first);
  await expect(tracker.taskRow(first)).toHaveCount(0);
  await tracker.deleteTask(third);
  await expect(tracker.taskRow(third)).toHaveCount(0);

  await expect.poll(() => ids).toEqual(['1', '3']);
  await expect(tracker.rows).toHaveCount(1);
  await expect(tracker.taskTitle(MOCK_TASKS[1].title)).toBeVisible();
});
