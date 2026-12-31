import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import { LIST, MESSAGES } from '../api/date';

test.describe('3.2 the network goes down while the list loads', () => {
  test('abort without a code shows the error message', async ({ page }) => {
    const listLoad = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      // Without a code: Playwright uses 'failed'
      await route.abort();
    });
    await listLoad.open();

    await expect(listLoad.loadError).toBeVisible();
    await expect(listLoad.status).toHaveText(MESSAGES.listError);
    await expect(tracker.rows).toHaveCount(0);
  });

  const codes = ['internetdisconnected', 'timedout', 'connectionrefused'];
  for (const code of codes) {
    test(`abort with ${code} gives the same message`, async ({ page }) => {
      const listLoad = new ListLoad(page);
      const failed: string[] = [];
      page.on('requestfailed', (req) => {
        if (!req.url().includes('todos?_limit=5')) return;
        // The text differs between browsers: we print it, we do not check it
        console.log(`[${code}] ${req.failure()?.errorText}`);
        failed.push(req.url());
      });
      await page.route(LIST, async (route) => {
        await route.abort(code);
      });
      await listLoad.open();

      await expect(listLoad.status).toHaveText(MESSAGES.listError);
      // The event reaches the test asynchronously: we wait for it with poll
      await expect.poll(() => failed.length).toBe(1);
    });
  }
});

test('with 500 the browser still gets a response', async ({ page }) => {
  const listLoad = new ListLoad(page);
  await page.route(LIST, async (route) => {
    await route.fulfill({ status: 500, body: 'Internal Server Error' });
  });
  // Start the wait BEFORE navigating, without await
  const responsePromise = page.waitForResponse(LIST);
  await listLoad.open();

  const response = await responsePromise;
  expect(response.status()).toBe(500);
  expect(response.ok()).toBe(false);
  await expect(listLoad.status).toHaveText(MESSAGES.listError);
});
