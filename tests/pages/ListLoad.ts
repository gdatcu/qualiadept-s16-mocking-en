import { type Page, type Locator } from '@playwright/test';

// The list's loading state (S16): the spinner becomes an error message
export class ListLoad {
  readonly page: Page;
  readonly status: Locator;
  readonly loadError: Locator;
  readonly promoDismiss: Locator;

  constructor(page: Page) {
    this.page = page;
    this.status = page.getByTestId('loading-spinner');
    this.loadError = page.getByText('Eroare la aducerea datelor!', {
      exact: true,
    });
    this.promoDismiss = page.getByRole('button', { name: 'Nu, mulțumesc' });
  }

  // Opens the page WITHOUT waiting for the list (errors, in-flight requests).
  // Do not use it in the same test as tracker.goto().
  async open() {
    await this.page.addLocatorHandler(this.promoDismiss, async (button) => {
      await button.click();
    });
    await this.page.goto('/');
  }
}
