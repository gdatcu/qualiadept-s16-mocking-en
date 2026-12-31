import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// taskApi and TODO_ID: for exercise 5.2
import {
  LIST,
  MESSAGES,
  MOCK_TASKS,
  TODO_ID,
  taskApi,
} from '../api/date';

test.describe('5.2 mocked list from the fixture', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  test('shows the three mocked tasks', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(3);
    await expect(
      tracker.taskRow('Mocked task: login check'),
    ).toBeVisible();
  });

  test('the POST leaves with the chosen priority', async ({
    tracker,
    postRequests,
  }) => {
    const name = 'New task: checking the api fixture';
    await tracker.addTask(name, 'high');

    await expect(tracker.taskRow(name)).toContainText('Ridicată');
    await expect(tracker.rows).toHaveCount(4);
    expect(postRequests).toHaveLength(1);
    expect(postRequests[0]).toMatchObject({
      title: name,
      completed: false,
      priority: 'high',
      userId: 1,
    });
  });
});

test.describe('5.2 the server sends an empty list', () => {
  test.use({ initialTasks: [] });

  test('the empty list shows no row', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('5.2 the list fails to load', () => {
  // Without the fixture's route: the test sets the error route
  test.use({ initialTasks: undefined });

  test('a 500 on the list shows the error message', async ({
    page,
    listLoad,
  }) => {
    await page.route(LIST, async (route) => {
      await route.fulfill({ status: 500 });
    });
    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(new TaskTrackerPage(page).rows).toHaveCount(0);
  });
});

test.describe('5.2 exercise: a single task, then delete', () => {
  const title = 'Task from the fixture: to delete';
  test.use({ initialTasks: [taskApi(7, title)] });

  test('the mocked delete removes the row from the list', async ({
    tracker,
    page,
  }) => {
    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(title)).toContainText('Medie');

    // DELETE leaves only on click: a route set now is in time
    await page.route(TODO_ID, async (route) => {
      await route.fulfill({ status: 200, json: {} });
    });
    await tracker.deleteTask(title);

    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('Exercise 4: completed from the server', () => {
  const title = 'Mocked task: already completed on the server';
  test.use({
    initialTasks: [{ ...taskApi(9, title), completed: true }],
  });

  test('a completed: true task still appears unchecked', async ({
    tracker,
  }) => {
    const checkbox = tracker.page.getByRole('checkbox', {
      name: `Finalizat: ${title}`,
    });

    await expect(tracker.rows).toHaveCount(1);
    await expect(checkbox).not.toBeChecked();
  });
});
