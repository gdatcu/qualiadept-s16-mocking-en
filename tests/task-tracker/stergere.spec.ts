import { test, expect } from '../fixtures/api';
import { MESSAGES, MOCK_TASKS, TODO_ID } from '../api/date';

// The list starts from the 3 mocked tasks; DELETE goes to /todos/<id>
test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

const TITLE = 'Mocked task: bug report';

test.describe('Task Tracker – deleting with a mocked server', () => {
  test('mocked DELETE 200 removes the row from the list', async ({
    tracker,
    page,
  }) => {
    await page.route(TODO_ID, async (route) => {
      if (route.request().method() !== 'DELETE') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 200, json: {} });
    });

    await tracker.deleteTask(TITLE);

    await expect(tracker.taskRow(TITLE)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(2);
  });

  test('DELETE with 500 shows the alert and keeps the row', async ({
    tracker,
    page,
  }) => {
    await page.route(TODO_ID, async (route) => {
      if (route.request().method() !== 'DELETE') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 500, body: 'Mocked error' });
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.deleteTask(TITLE);
    const dialog = await dialogPromise;

    expect(dialog.message()).toBe(MESSAGES.deleteError);
    await dialog.accept();
    await expect(tracker.taskRow(TITLE)).toBeVisible();
    await expect(tracker.taskRow(TITLE)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });
});
