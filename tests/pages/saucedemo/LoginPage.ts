import { type Page, type Locator } from '@playwright/test';
import { InventoryPage } from './InventoryPage';

export type SauceUser = 'standard_user' | 'locked_out_user';

export class LoginPage {
  readonly page: Page;
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.username = page.getByPlaceholder('Username');
    this.password = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.getByText(/locked out/);
  }

  async goto() {
    await this.page.goto('/');
  }

  async submit(user: SauceUser, password = 'secret_sauce') {
    await this.username.fill(user);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async login(user: SauceUser = 'standard_user'): Promise<InventoryPage> {
    await this.submit(user);
    const inventory = new InventoryPage(this.page);
    await inventory.firstItem.waitFor();
    return inventory;
  }
}
