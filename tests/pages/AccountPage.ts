import { type Page, type Locator } from '@playwright/test';

export class AccountPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly email: Locator;
  readonly sessionCreated: Locator;
  readonly backLink: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Contul meu' });
    this.email = page.getByTestId('account-email');
    this.sessionCreated = page.getByTestId('session-created');
    this.backLink = page.getByRole('link', {
      name: 'Înapoi la Task Tracker',
    });
    this.logoutButton = page.getByRole('button', { name: 'Deconectare' });
  }

  async goto() {
    await this.page.goto('/cont.html');
  }

  async logout() {
    await this.logoutButton.click();
  }
}
