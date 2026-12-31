import { test, expect } from '../fixtures/api';
import { MESSAGES, MOCK_TASKS, TODOS } from '../api/date';

// The list starts from the 3 mocked tasks; tracker has already navigated
test.use({ initialTasks: [MOCK_TASKS, { scope: 'test' }] });

test.describe('Task Tracker – adding with a controlled network', () => {
  test('the POST sends the right body and draws the row', async ({
    tracker,
    postRequests,
  }) => {
    const name = 'Adding: performance report';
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

  test('POST without network shows the save alert', async ({
    tracker,
    page,
  }) => {
    const name = 'Adding: save without network';
    await page.route(TODOS, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.abort('internetdisconnected');
    });

    const dialogPromise = page.waitForEvent('dialog');
    await tracker.addTask(name);
    const dialog = await dialogPromise;

    expect(dialog.message()).toBe(MESSAGES.saveError);
    await dialog.accept();
    await expect(tracker.taskRow(name)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
  });

  test('POST with 500 draws nothing and says nothing', async ({
    tracker,
    page,
  }) => {
    const name = 'Adding: the server answers 500';
    await page.route(TODOS, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 500, json: { error: 'mocked' } });
    });

    await tracker.addTask(name, 'low');

    // Today's REAL behaviour: no row, no message (TT-62).
    // The button goes back to "Salvează" only after the response.
    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(name)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
    await expect(tracker.taskInput).toHaveValue(name);
    // TT-61: the button stays disabled, although the field has text
    await expect(tracker.saveButton).toBeDisabled();
  });
});
