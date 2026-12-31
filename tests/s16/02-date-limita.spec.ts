import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LIST, taskApi } from '../api/date';

const LONG = 'Very long title '.padEnd(300, 'x');
const DIACRITICS = 'Verifică ţară, şosea, înălţime: ĂÎÂŞŢ';

test.describe('2.5 edge-case data sent by the server', () => {
  test('the 300-character title appears in full', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [taskApi(1, LONG)] });
    });

    await tracker.goto();

    expect(LONG).toHaveLength(300);
    await expect(tracker.taskTitle(LONG)).toHaveText(LONG);
  });

  test('the title with diacritics appears unchanged', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [taskApi(2, DIACRITICS)] });
    });

    await tracker.goto();

    await expect(tracker.taskTitle(DIACRITICS)).toHaveText(DIACRITICS);
  });

  test('a task completed on the server shows unchecked', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const title = 'Already completed on the server';
    await page.route(LIST, async (route) => {
      await route.fulfill({
        json: [{ ...taskApi(3, title), completed: true }],
      });
    });

    await tracker.goto();

    // GET ignores completed: the row starts unchecked
    const checkbox = page.getByRole('checkbox', {
      name: `Finalizat: ${title}`,
    });
    await expect(checkbox).not.toBeChecked();
    await expect(tracker.taskTitle(title)).not.toContainClass('completed');
  });

  test('the priority from the server is ignored on GET', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const title = 'Urgent according to the server';
    await page.route(LIST, async (route) => {
      await route.fulfill({
        json: [{ ...taskApi(4, title), priority: 'high' }],
      });
    });

    await tracker.goto();

    await expect(tracker.taskRow(title)).toContainText('Medie');
    await expect(tracker.taskRow(title)).not.toContainText('Ridicată');
  });
});

// TT-64 (fixed in v1.4): regression tests. They pass only on v1.4.
test.describe('2.5 TT-64 regression: the title is text, not HTML', () => {
  test('the HTML title appears exactly as text', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [taskApi(5, '<b>Important</b>')] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    const title = page.getByText('<b>Important</b>', { exact: true });
    await expect(title).toBeVisible();
  });

  test('the checkbox with quotes in the title has the full name', async ({
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LIST, async (route) => {
      await route.fulfill({ json: [taskApi(6, 'Say "yes"')] });
    });

    await tracker.goto();

    const checkbox = page.getByRole('checkbox', {
      name: 'Finalizat: Say "yes"',
    });
    await expect(checkbox).toBeVisible();
    await expect(tracker.rows).toHaveCount(1);
  });
});

test('a title with &, apostrophe and <task> stays text', async ({ page }) => {
  // TT-64 (fixed in v1.4): regression test
  const tracker = new TaskTrackerPage(page);
  const title = "Ion & Maria's <task>";
  await page.route(LIST, async (route) => {
    await route.fulfill({ json: [taskApi(8, title)] });
  });

  await tracker.goto();

  await expect(page.getByText(title, { exact: true })).toBeVisible();
  const checkbox = page.getByRole('checkbox', { name: `Finalizat: ${title}` });
  await expect(checkbox).toBeVisible();
});
