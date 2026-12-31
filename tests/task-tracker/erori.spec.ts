import { test, expect } from '../fixtures/api';
import { LIST, MESSAGES } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// The list fails: route in the test + listLoad.open(), WITHOUT tracker
test.use({ initialTasks: undefined });

test.describe('Task Tracker – the list does not load', () => {
  test('GET with 500 shows the error message', async ({
    page,
    listLoad,
  }) => {
    await page.route(LIST, async (route) => {
      await route.fulfill({ status: 500, body: 'Mocked error' });
    });
    const list = new TaskTrackerPage(page);

    await listLoad.open();

    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(listLoad.status).toHaveCSS(
      'background-color',
      'rgb(248, 215, 218)',
    );
    await expect(list.rows).toHaveCount(0);
  });

  test('GET with 503 shows the same message', async ({ page, listLoad }) => {
    await page.route(LIST, async (route) => {
      await route.fulfill({
        status: 503,
        headers: { 'retry-after': '120' },
        body: 'Service unavailable',
      });
    });
    const list = new TaskTrackerPage(page);

    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(list.rows).toHaveCount(0);
  });

  test('network down while loading the list', async ({ page, listLoad }) => {
    await page.route(LIST, async (route) => {
      await route.abort('internetdisconnected');
    });
    const list = new TaskTrackerPage(page);

    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(list.rows).toHaveCount(0);
  });

  test('invalid JSON from the server is an error', async ({
    page,
    listLoad,
  }) => {
    await page.route(LIST, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{"title": "unfinished',
      });
    });
    const list = new TaskTrackerPage(page);

    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(list.rows).toHaveCount(0);
  });
});
