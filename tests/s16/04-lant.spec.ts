import { test, expect } from '@playwright/test';
import { LIST, TODOS, MOCK_TASKS } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

type Body = Record<string, unknown>;

test('the last handler registered runs first', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const order: string[] = [];
  await page.route(LIST, async (route) => {
    order.push('A');
    await route.fulfill({ json: MOCK_TASKS });
  });
  await page.route(LIST, async (route) => {
    order.push('B');
    await route.fallback();
  });
  await page.route(LIST, async (route) => {
    order.push('C');
    await route.fallback();
  });
  await tracker.goto();

  expect(order).toEqual(['C', 'B', 'A']);
  await expect(tracker.rows).toHaveCount(3);
});

test('general logger plus mocked server for POST', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Task through the route chain';
  const methods: string[] = [];
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  // Registered FIRST, runs LAST: decides the response to the POST
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as Body;
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  // Registered LAST, runs FIRST: records the method and passes it on
  await page.route(TODOS, async (route) => {
    methods.push(route.request().method());
    await route.fallback();
  });
  await tracker.goto();

  await tracker.addTask(title);

  await expect(tracker.taskTitle(title)).toBeVisible();
  expect(methods).toContain('POST');
});

test('fallback with postData modifies the request', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const title = 'Title passed through the chain';
  const received: string[] = [];
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  // Runs second: the mocked server sees the ALREADY modified body
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as Body;
    received.push(String(body.title));
    await route.fulfill({ status: 201, json: { ...body, id: 201 } });
  });
  // Runs first: changes the title and passes it on
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const body = route.request().postDataJSON() as Body;
    const newBody = { ...body, title: `[chain] ${String(body.title)}` };
    await route.fallback({ postData: JSON.stringify(newBody) });
  });
  await tracker.goto();

  await tracker.addTask(title);

  await expect(tracker.taskTitle(`[chain] ${title}`)).toBeVisible();
  expect(received).toEqual([`[chain] ${title}`]);
});

test('continue stops the handler chain', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  let oldCalls = 0;
  // Old handler: it would mock the list
  await page.route(LIST, async (route) => {
    oldCalls += 1;
    await route.fulfill({ json: MOCK_TASKS });
  });
  // New handler: continue sends the request straight to the network
  await page.route(LIST, async (route) => {
    await route.continue();
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
  expect(oldCalls).toBe(0);
});

test('a fulfill at the start of the chain stops it', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const order: string[] = [];
  await page.route(LIST, async (route) => {
    order.push('A');
    await route.fulfill({ json: MOCK_TASKS });
  });
  await page.route(LIST, async (route) => {
    order.push('B');
    await route.fallback();
  });
  await page.route(LIST, async (route) => {
    order.push('C');
    await route.fallback();
  });
  await page.route(LIST, async (route) => {
    order.push('D');
    await route.fulfill({ json: [] });
  });
  await tracker.goto();

  expect(order).toEqual(['D']);
  await expect(tracker.rows).toHaveCount(0);
});
