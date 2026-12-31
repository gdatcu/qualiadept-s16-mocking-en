import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LIST,
  TODOS,
  TODO_ID,
  MOCK_TASKS,
  type TaskApi,
} from '../api/date';

// Chapter 1: we observe the real network, WITHOUT mocking
const LIST_URL = 'https://jsonplaceholder.typicode.com/todos?_limit=5';

test.describe('The Task Tracker network, without mocking', () => {
  test('the list goes to jsonplaceholder as a GET', async ({ page }) => {
    const requests: string[] = [];
    const responses: string[] = [];

    // The listeners go on BEFORE navigation
    page.on('request', (req) => {
      requests.push(`${req.method()} ${req.url()}`);
    });
    page.on('response', (response) => {
      responses.push(`${response.status()} ${response.url()}`);
    });

    const tracker = new TaskTrackerPage(page);
    await tracker.goto();
    await expect(tracker.rows).toHaveCount(5);

    const list = requests.filter((c) => c.includes('todos?_limit=5'));
    expect(list).toEqual([`GET ${LIST_URL}`]);
    expect(responses).toContain(`200 ${LIST_URL}`);
  });

  test('waitForResponse catches the list of 5 tasks', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);

    // You start the wait BEFORE navigation, without await
    const responsePromise = page.waitForResponse(LIST);
    await tracker.goto();
    const response = await responsePromise;

    expect(response.status()).toBe(200);
    const tasks = (await response.json()) as TaskApi[];
    expect(tasks).toHaveLength(5);
    expect(tasks[0].title).toBe('delectus aut autem');
  });
});

test('DELETE goes to /todos/1 on Șterge', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  // The wait starts BEFORE the click
  const requestPromise = page.waitForRequest(TODO_ID);
  await tracker.deleteTask('delectus aut autem');
  const req = await requestPromise;

  expect(req.method()).toBe('DELETE');
  expect(req.url()).toMatch(/\/todos\/1$/);
  await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('POST sends the full body to the server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const name = 'Network: task sent to the server';

  // Spy: the request really goes out, we only read it
  const requestPromise = page.waitForRequest(TODOS);
  await tracker.addTask(name, 'high');
  const req = await requestPromise;

  expect(req.method()).toBe('POST');
  expect(req.postDataJSON()).toEqual({
    title: name,
    completed: false,
    priority: 'high',
    userId: 1,
  });
  await expect(tracker.taskRow(name)).toContainText('Ridicată');
});

test('POST with low priority reaches the server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const name = 'Network: task with low priority';

  const requestPromise = page.waitForRequest(TODOS);
  await tracker.addTask(name, 'low');
  const req = await requestPromise;

  expect(req.postDataJSON()).toMatchObject({
    title: name,
    priority: 'low',
  });
  await expect(tracker.taskRow(name)).toContainText('Scăzută');
});

test('the real shape has the same keys as the mock', async ({ request }) => {
  const response = await request.get(LIST_URL);
  expect(response.ok()).toBe(true);

  const real = (await response.json()) as TaskApi[];
  expect(real).toHaveLength(5);

  const realKeys = Object.keys(real[0]).sort();
  const mockKeys = Object.keys(MOCK_TASKS[0]).sort();
  expect(realKeys).toEqual(mockKeys);
});

test('every real task has the TaskApi types', async ({ request }) => {
  const response = await request.get(LIST_URL);
  const real = (await response.json()) as TaskApi[];
  expect(real).toHaveLength(5);

  for (const task of real) {
    expect(typeof task.userId).toBe('number');
    expect(typeof task.id).toBe('number');
    expect(typeof task.title).toBe('string');
    expect(typeof task.completed).toBe('boolean');
  }
});

test('requests go out in the order GET, POST, DELETE', async ({ page }) => {
  const methods: string[] = [];
  page.on('request', (req) => {
    const api = req.url().startsWith('https://jsonplaceholder');
    if (api && req.method() !== 'OPTIONS') {
      methods.push(req.method());
    }
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const name = 'Network: task for the request order';
  await tracker.addTask(name);
  await expect(tracker.taskRow(name)).toBeVisible();

  await tracker.deleteTask('et porro tempora');
  await expect(tracker.taskRow('et porro tempora')).toHaveCount(0);

  expect(methods).toEqual(['GET', 'POST', 'DELETE']);
});

test('the POST response comes with 201 and the title', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const name = 'Network: the server response to POST';

  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith('/todos') &&
      response.request().method() === 'POST',
  );
  await tracker.addTask(name);
  const response = await responsePromise;

  expect(response.status()).toBe(201);
  const body = (await response.json()) as TaskApi;
  expect(body.title).toBe(name);
  expect(typeof body.id).toBe('number');
  await expect(tracker.taskRow(name)).toBeVisible();
});

test('no request to the API fails on load', async ({ page }) => {
  const failed: string[] = [];
  page.on('requestfailed', (req) => {
    failed.push(req.url());
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(5);

  const api = failed.filter((url) => url.includes('jsonplaceholder'));
  expect(api).toEqual([]);
});
