import { test as setup, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { DEMO_ACCOUNT } from './cont-demo';
import { USER_FILE } from './fisiere';

setup('log in to Task Tracker and save the session', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const account = new AccountPage(page);

  await login.goto();
  await login.login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);

  // The login takes ~1.2 s: we save only after we reach the account
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(account.email).toHaveText(DEMO_ACCOUNT.email);

  await page.context().storageState({ path: USER_FILE });
});
