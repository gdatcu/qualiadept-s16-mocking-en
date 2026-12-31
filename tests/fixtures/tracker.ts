import { test as base, expect } from '@playwright/test';
import { TaskTrackerPage, type Priority } from '../pages/TaskTrackerPage';
import { TaskTrackerApp } from '../pages/TaskTrackerApp';
import type { RaportPage } from '../pages/RaportPage';

export type PriorityLabel = 'Scăzută' | 'Medie' | 'Ridicată';

export interface VerifyOptions {
  priority?: PriorityLabel;
  completed?: boolean;
}

export type Verify = (
  name: string,
  options?: VerifyOptions,
) => Promise<void>;

type TrackerFixtures = {
  tracker: TaskTrackerPage;
  app: TaskTrackerApp;
  report: RaportPage;
  verify: Verify;
};

const VALUE: Record<PriorityLabel, Priority> = {
  Scăzută: 'low',
  Medie: 'medium',
  Ridicată: 'high',
};

export const test = base.extend<TrackerFixtures>({
  tracker: async ({ page }, use, testInfo) => {
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();
    await use(tracker);
    // Useful teardown: on failure, the list goes into the report
    if (testInfo.status !== testInfo.expectedStatus) {
      const rows = await tracker.rows.allInnerTexts();
      await testInfo.attach('task-list.txt', {
        body: rows.join('\n'),
        contentType: 'text/plain',
      });
    }
  },

  app: async ({ tracker }, use) => {
    // tracker has already opened the page: we do not navigate again
    await use(new TaskTrackerApp(tracker.page));
  },

  report: async ({ app }, use) => {
    const report = await app.openReport();
    await use(report);
    await report.close();
  },

  verify: async ({ tracker }, use) => {
    await use(async (name, options = {}) => {
      await base.step(`Check task "${name}"`, async () => {
        const row = tracker.taskRow(name);
        const title = tracker.taskTitle(name);

        await expect(row, `Exactly one row "${name}"`).toHaveCount(1);
        await expect(title).toBeVisible();

        if (options.priority !== undefined) {
          await expect(row).toHaveAttribute(
            'data-priority',
            VALUE[options.priority],
          );
          await expect(row).toContainText(options.priority);
        }

        if (options.completed === true) {
          await expect(title).toContainClass('completed');
        } else if (options.completed === false) {
          await expect(title).not.toContainClass('completed');
        }
      });
    });
  },
});

export { expect };
