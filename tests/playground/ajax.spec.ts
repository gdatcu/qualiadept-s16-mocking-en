import { test, expect } from '@playwright/test';

// Suite C: UI Testing Playground, the /ajax page. DEPENDS ON THE SITE:
// we confirm the request address (/ajaxdata) and the texts at run time, in CI.
// If the address differs, you see it with page.on('request') and change AJAX.

const AJAX = '**/ajaxdata';
const BUTTON = 'Button Triggering AJAX Request';
const MOCKED_TEXT = 'Data mocked by QualiAdept';

test('ajax: the mocked response appears at once', async ({ page }) => {
  await page.route(AJAX, async (route) => {
    await route.fulfill({ contentType: 'text/plain', body: MOCKED_TEXT });
  });
  await page.goto('/ajax');

  await page.getByRole('button', { name: BUTTON }).click();

  // Default timeout 5 s: the real server would need ~15 s
  await expect(page.getByText(MOCKED_TEXT)).toBeVisible();
});

test('ajax: the aborted request shows nothing', async ({ page }) => {
  await page.route(AJAX, async (route) => {
    await route.abort();
  });
  await page.goto('/ajax');

  // You start waiting BEFORE the click, so you do not miss the event
  const failure = page.waitForEvent('requestfailed', (req) =>
    req.url().endsWith('/ajaxdata'),
  );
  await page.getByRole('button', { name: BUTTON }).click();
  const req = await failure;

  expect(req.failure()).not.toBeNull();
  await expect(page.getByText(MOCKED_TEXT)).toBeHidden();
});
