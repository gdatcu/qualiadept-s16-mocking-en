import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import {
  LIST,
  MESSAGES,
  MOCK_TASKS,
  TODOS,
  TODO_ID,
  taskApi,
} from '../api/date';

// MESSAGES: used in exercise 3.5
const FIRST = 'Mocked task: login check';

// A "gate": a promise that the test opens whenever it wants
function newGate() {
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => {
    release = r;
  });
  return { gate, release };
}

test.describe('3.5 requests held in flight by the test', () => {
  test('the spinner stays visible while the list is in flight', async ({
    page,
  }) => {
    const { gate, release } = newGate();
    const listLoad = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await gate;
      await route.fulfill({ json: MOCK_TASKS });
    });
    // The list is in flight: the spinner stays, so open(), not goto()
    await listLoad.open();

    await expect(listLoad.status).toBeVisible();
    await expect(listLoad.status).toHaveText(
      'Se încarcă datele de la server...',
    );
    await expect(tracker.rows).toHaveCount(0);

    release();
    await expect(listLoad.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('Salvează becomes "Se salvează..." while it waits', async ({
    page,
  }) => {
    const { gate, release } = newGate();
    const tracker = new TaskTrackerPage(page);
    const title = 'In flight: slow save';
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });
    await page.route(TODOS, async (route) => {
      await gate;
      await route.fulfill({ status: 201, json: taskApi(201, title) });
    });
    // The list arrives at once: here goto() is correct
    await tracker.goto();
    await tracker.addTask(title);

    // In flight, the button is named "Se salvează...", and saveButton
    // (exact name "Salvează") no longer finds it: we take it by data-testid
    const saveButton = page.getByTestId('submit-task-btn');
    await expect(saveButton).toHaveText('Se salvează...');
    await expect(saveButton).toBeDisabled();
    await expect(tracker.taskRow(title)).toHaveCount(0);

    release();
    await expect(tracker.taskRow(title)).toBeVisible();
    await expect(tracker.rows).toHaveCount(4);
    await expect(tracker.taskInput).toHaveValue('');
  });

  test('the row fades while the delete is in flight', async ({ page }) => {
    const { gate, release } = newGate();
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: MOCK_TASKS });
    });
    await page.route(TODO_ID, async (route) => {
      await gate;
      await route.fulfill({ status: 200, json: {} });
    });
    await tracker.goto();
    await tracker.deleteTask(FIRST);

    const row = tracker.taskRow(FIRST);
    const deleteButton = page.getByTestId('delete-btn-1');
    await expect(deleteButton).toHaveText('Se șterge...');
    await expect(deleteButton).toBeDisabled();
    await expect(row).toHaveCSS('opacity', '0.6');

    release();
    await expect(row).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(2);
  });
});

test('a list held in flight ends with an error', async ({ page }) => {
  const { gate, release } = newGate();
  const listLoad = new ListLoad(page);
  await page.route(LIST, async (route) => {
    await gate;
    await route.fulfill({ status: 500, body: 'Internal Server Error' });
  });
  await listLoad.open();

  await expect(listLoad.status).toHaveText(
    'Se încarcă datele de la server...',
  );
  await expect(listLoad.loadError).toHaveCount(0);

  release();
  await expect(listLoad.loadError).toBeVisible();
  await expect(listLoad.status).toHaveText(MESSAGES.listError);
});
