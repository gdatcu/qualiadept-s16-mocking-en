import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// ListLoad: for exercise 5.3
import { ListLoad } from '../pages/ListLoad';
import { DEMO_ACCOUNT } from '../auth/cont-demo';
import { LIST, MOCK_TASKS } from '../api/date';

test('the S15 session and the mocked list in the same test', async ({
  page,
}) => {
  // 1. The session: cont.html opens directly, without login
  const account = new AccountPage(page);
  await account.goto();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  // 2. The network: the route comes before the navigation to the list
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: MOCK_TASKS });
  });

  // 3. The main page has the Chaos pop-up: the handler comes first
  const tracker = new TaskTrackerPage(page);
  await page.addLocatorHandler(tracker.promoDismiss, async (button) => {
    await button.click();
  });

  await account.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);
  await expect(tracker.rows).toHaveCount(3);
});

test('a failed list does not break the account session', async ({ page }) => {
  const account = new AccountPage(page);
  await account.goto();

  await page.route(LIST, async (route) => {
    await route.fulfill({ status: 500 });
  });
  const listLoad = new ListLoad(page);
  await page.addLocatorHandler(listLoad.promoDismiss, async (button) => {
    await button.click();
  });

  await account.backLink.click();
  await expect(listLoad.loadError).toBeVisible();

  await account.goto();
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);
});
