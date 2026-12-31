import { test, expect } from '@playwright/test';

// Suite B: the official demo from the Playwright "Mock APIs" guide.
// Public site: if it changes, the tests can fail through no fault of yours.

// The same pattern as in the documentation: any host, then /api/v1/fruits
const FRUITS = '*/**/api/v1/fruits';

type Fruit = { name: string; id: number };

test('demo: the mocked list shows Strawberry', async ({ page }) => {
  await page.route(FRUITS, async (route) => {
    const json: Fruit[] = [{ name: 'Strawberry', id: 21 }];
    await route.fulfill({ json });
  });

  await page.goto('/api-mocking');

  await expect(page.getByText('Strawberry')).toBeVisible();
});

test('demo: Loquat added on top of the real response', async ({ page }) => {
  await page.route(FRUITS, async (route) => {
    const response = await route.fetch();
    const json: Fruit[] = await response.json();
    json.push({ name: 'Loquat', id: 100 });
    await route.fulfill({ response, json });
  });

  await page.goto('/api-mocking');

  await expect(page.getByText('Loquat', { exact: true })).toBeVisible();
});

test('demo: the empty list does not show Strawberry', async ({ page }) => {
  await page.route(FRUITS, async (route) => {
    await route.fulfill({ json: [] });
  });

  const req = page.waitForRequest(FRUITS);
  await page.goto('/api-mocking');
  await req;

  await expect(page.getByText('Strawberry')).toBeHidden();
});
