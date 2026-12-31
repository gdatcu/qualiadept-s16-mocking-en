import { test, expect } from '@playwright/test';
import { MOCK_TASKS } from '../api/date';

// Absolute URL: request goes straight to the API, without a page
const SERVER = 'https://jsonplaceholder.typicode.com/todos?_limit=5';
const KEYS = ['completed', 'id', 'title', 'userId'];

test('the real server has the TaskApi keys', async ({ request }) => {
  const response = await request.get(SERVER);
  expect(response.status()).toBe(200);

  const tasks = (await response.json()) as Record<string, unknown>[];
  expect(tasks).toHaveLength(5);
  for (const task of tasks) {
    expect(Object.keys(task).sort()).toEqual(KEYS);
  }
});

test('the mocks in date.ts have the same keys', async () => {
  for (const task of MOCK_TASKS) {
    expect(Object.keys(task).sort()).toEqual(KEYS);
  }
});

test('the server types match TaskApi', async ({
  request,
}) => {
  const response = await request.get(SERVER);
  const tasks = (await response.json()) as Record<string, unknown>[];

  expect(tasks).toHaveLength(5);
  for (const task of tasks) {
    expect(typeof task.userId).toBe('number');
    expect(typeof task.id).toBe('number');
    expect(typeof task.title).toBe('string');
    expect(typeof task.completed).toBe('boolean');
  }
});
