import { test, expect } from '../fixtures/api';
import {
  LIST,
  MOCK_TASKS,
  taskApi,
  type TaskApi,
} from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

const DIACRITICS_TITLE = 'Verifică încărcarea: ș, ț, ă, î, â';

test.describe('List – data mocked from the server', () => {
  test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

  test('shows the three mocked tasks', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(3);
    for (const task of MOCK_TASKS) {
      await expect(tracker.taskRow(task.title)).toContainText('Medie');
    }
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });
});

test.describe('List – the server sends an empty list', () => {
  test.use({ initialTasks: [] });

  // Today's real behaviour: no "you have no tasks" message (TT-63)
  test('empty list hides the spinner, no rows', async ({
    tracker,
    listLoad,
  }) => {
    await expect(listLoad.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });
});

// No test.use: the list comes from the server. The route sits in the test,
// so the test asks for page, not tracker (tracker would navigate first).
test('real list, cut to the first two tasks', async ({ page }) => {
  await page.route(LIST, async (route) => {
    // Firefox also asks for zstd, which route.fetch does not decompress
    const response = await route.fetch({
      headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
    });
    const tasks = (await response.json()) as TaskApi[];
    await route.fulfill({ response, json: tasks.slice(0, 2) });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(2);
  await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  await expect(tracker.taskRow('fugiat veniam minus')).toHaveCount(0);
});

test.describe('List – title with diacritics', () => {
  test.use({ initialTasks: [taskApi(7, DIACRITICS_TITLE)] });

  test('the diacritics title reaches the page intact', async ({
    tracker,
    page,
  }) => {
    const checkbox = page.getByRole('checkbox', {
      name: `Finalizat: ${DIACRITICS_TITLE}`,
    });

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskTitle(DIACRITICS_TITLE)).toHaveText(
      DIACRITICS_TITLE,
    );
    await expect(checkbox).not.toBeChecked();
  });
});
