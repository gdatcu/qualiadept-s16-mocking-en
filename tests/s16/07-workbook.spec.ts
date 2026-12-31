import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LIST,
  TODO_ID,
  MOCK_TASKS,
  MESSAGES,
  taskApi,
  type TaskApi,
} from '../api/date';

test.describe('Ex 1 – mocked list through the fixture', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  test('Ex 1 – three mocked tasks, no real one', async ({
    tracker,
  }) => {
    await expect(tracker.rows).toHaveCount(3);
    await expect(
      tracker.taskRow('Mocked task: login check'),
    ).toBeVisible();
    await expect(
      tracker.taskRow('Mocked task: regression run'),
    ).toBeVisible();
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });
});

const RO_TITLE = 'Verificare câmpuri: ă â î ș ț în titlu';

test.describe('Ex 2 – a task with diacritics', () => {
  test.use({ initialTasks: [taskApi(42, RO_TITLE)] });

  test('Ex 2 – the title with diacritics shows exactly', async ({
    tracker,
    page,
  }) => {
    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskTitle(RO_TITLE)).toHaveText(RO_TITLE);
    // TaskTrackerPage has no locator for a checkbox by name
    await expect(
      page.getByRole('checkbox', { name: `Finalizat: ${RO_TITLE}` }),
    ).toBeVisible();
  });
});

test.describe('Ex 3 – the list fails with 503', () => {
  test.use({ initialTasks: undefined });

  test('Ex 3 – a 503 on the list shows the error message', async ({
    page,
    listLoad,
  }) => {
    await page.route(LIST, async (route) => {
      await route.fulfill({ status: 503, body: 'Service unavailable' });
    });
    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    // #f8d7da in the format computed by the browser
    await expect(listLoad.status).toHaveCSS(
      'background-color',
      'rgb(248, 215, 218)',
    );

    const tracker = new TaskTrackerPage(page);
    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('Ex 4 – spy on POST', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  test('Ex 4 – two tasks send two POST requests', async ({
    tracker,
    postRequests,
  }) => {
    const first = 'Ex 4 – first spied task';
    const second = 'Ex 4 – second spied task';

    await tracker.addTask(first, 'high');
    // The second addTask only after the first row has appeared
    await expect(tracker.taskRow(first)).toBeVisible();
    await tracker.addTask(second, 'low');
    await expect(tracker.taskRow(second)).toBeVisible();

    await expect.poll(() => postRequests.length).toBe(2);
    expect(postRequests[0]).toMatchObject({
      title: first,
      priority: 'high',
      completed: false,
      userId: 1,
    });
    expect(postRequests[1]).toMatchObject({
      title: second,
      priority: 'low',
    });
    await expect(tracker.rows).toHaveCount(5);
  });
});

test.describe('Ex 5 – the real response, modified', () => {
  test.use({ initialTasks: undefined });

  test('Ex 5 – every title gets the [REAL] prefix', async ({
    page,
  }) => {
    await page.route(LIST, async (route) => {
      const response = await route.fetch();
      const data = (await response.json()) as TaskApi[];
      const marked = data.map((task) => ({
        ...task,
        title: `[REAL] ${task.title}`,
      }));
      await route.fulfill({ response, json: marked });
    });

    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const lastRow =
      '[REAL] laboriosam mollitia et enim quasi ' +
      'adipisci quia provident illum';

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.rows.first()).toContainText(
      '[REAL] delectus aut autem',
    );
    await expect(tracker.rows.last()).toContainText(lastRow);
  });
});

test.describe('Ex 6 – failed delete', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  test('Ex 6 – network down on delete, the row stays', async ({
    page,
    tracker,
  }) => {
    const title = 'Mocked task: bug report';
    await page.route(TODO_ID, async (route) => {
      await route.abort('internetdisconnected');
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.deleteTask(title);
    const dialog = await dialogPromise;
    expect(dialog.message()).toBe(MESSAGES.deleteError);
    await dialog.accept();

    await expect(tracker.taskRow(title)).toBeVisible();
    await expect(tracker.rows).toHaveCount(3);
  });
});
