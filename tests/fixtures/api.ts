import { test as base, expect } from './tracker';
import { ListLoad } from '../pages/ListLoad';
import { LIST, TODOS, type TaskApi } from '../api/date';

export type PostBody = Record<string, unknown>;

type ApiOptions = { initialTasks: TaskApi[] | undefined };
type ApiFixtures = { listLoad: ListLoad; postRequests: PostBody[] };

export const test = base.extend<ApiOptions & ApiFixtures>({
  // The list "sent by the server". undefined = the real server
  initialTasks: [undefined, { option: true }],

  // The list route goes on the page BEFORE tracker navigates
  page: async ({ page, initialTasks }, use) => {
    if (initialTasks !== undefined) {
      await page.route(LIST, async (route) => {
        await route.fulfill({ json: initialTasks });
      });
    }
    await use(page);
  },

  listLoad: async ({ page }, use) => {
    await use(new ListLoad(page));
  },

  // Spy + mocked server for POST: keeps the body, answers 201
  postRequests: async ({ page }, use) => {
    const requests: PostBody[] = [];
    await page.route(TODOS, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      const body = route.request().postDataJSON() as PostBody;
      requests.push(body);
      await route.fulfill({ status: 201, json: { ...body, id: 201 } });
    });
    await use(requests);
  },
});

export { expect };
