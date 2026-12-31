import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import { LIST, MESSAGES, MOCK_TASKS } from '../api/date';

// The list fails: we open with listLoad.open(), not with tracker.goto().
// MOCK_TASKS: used in Exercise 1 of 3.10.
test.describe('3.1 the server answers the list with an error', () => {
  test('list with status 500 shows the error message', async ({
    page,
  }) => {
    const listLoad = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });
    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(tracker.rows).toHaveCount(0);
  });

  // The same scenario, other codes: one test for each
  for (const code of [503, 404]) {
    test(`list with status ${code} shows the same message`, async ({
      page,
    }) => {
      const listLoad = new ListLoad(page);
      const tracker = new TaskTrackerPage(page);
      await page.route(LIST, async (route) => {
        await route.fulfill({ status: code, body: `Error ${code}` });
      });
      await listLoad.open();

      await expect(listLoad.loadError).toBeVisible();
      await expect(listLoad.status).toHaveText(MESSAGES.listError);
      await expect(tracker.rows).toHaveCount(0);
    });
  }

  test('invalid JSON with status 200 still errors', async ({ page }) => {
    const listLoad = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      // Good status, broken body: response.json() throws
      await route.fulfill({ status: 200, body: 'not json' });
    });
    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(tracker.rows).toHaveCount(0);
  });

  test('an object instead of an array hides the message', async ({
    page,
  }) => {
    const listLoad = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      // Valid JSON, wrong shape: data.forEach does not exist on an object
      await route.fulfill({ json: { message: 'x' } });
    });
    await listLoad.open();

    // The spinner is hidden before forEach: the text is written, not shown
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(listLoad.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });
});

test('list with status 429 has the message in red', async ({ page }) => {
  const listLoad = new ListLoad(page);
  await page.route(LIST, async (route) => {
    await route.fulfill({ status: 429, body: 'Too Many Requests' });
  });
  await listLoad.open();

  await expect(listLoad.status).toHaveText(MESSAGES.listError);
  // #f8d7da and #721c24, in the form computed by the browser
  await expect(listLoad.status).toHaveCSS(
    'background-color',
    'rgb(248, 215, 218)',
  );
  await expect(listLoad.status).toHaveCSS('color', 'rgb(114, 28, 36)');
});

test('the error goes away after reloading the page', async ({ page }) => {
  const listLoad = new ListLoad(page);
  const tracker = new TaskTrackerPage(page);
  // Set first, runs last: the server that has recovered
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });
  // Set last, runs first, only once
  await page.route(
    LIST,
    async (route) => {
      await route.fulfill({ status: 503, body: 'Service Unavailable' });
    },
    { times: 1 },
  );

  await listLoad.open();
  await expect(listLoad.loadError).toBeVisible();

  await page.reload();
  await expect(listLoad.status).toBeHidden();
  await expect(tracker.rows).toHaveCount(3);
});

test('list with status 502 is fully checked', async ({ page }) => {
  const listLoad = new ListLoad(page);
  const tracker = new TaskTrackerPage(page);
  await page.route(LIST, async (route) => {
    await route.fulfill({ status: 502, body: 'Bad Gateway' });
  });
  await listLoad.open();

  // What the user sees: the exact message, on the spinner element
  await expect(listLoad.loadError).toBeVisible();
  await expect(listLoad.status).toHaveText(MESSAGES.listError);
  await expect(listLoad.status).not.toHaveText(
    'Se încarcă datele de la server...',
  );
  // What no longer exists: no row, neither real nor old
  await expect(tracker.rows).toHaveCount(0);
});
