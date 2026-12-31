import { type Page, type Locator } from '@playwright/test';

export class InventoryPage {
  readonly page: Page;
  readonly items: Locator;
  readonly firstItem: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    this.page = page;
    this.items = page.getByTestId('inventory-item');
    // Here the position IS the requirement: we check the order after sorting
    this.firstItem = this.items.first();
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.sortSelect = page.getByTestId('product-sort-container');
  }

  product(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  removeButton(name: string): Locator {
    return this.product(name).getByRole('button', { name: 'Remove' });
  }

  async addToCart(name: string) {
    await this.product(name)
      .getByRole('button', { name: 'Add to cart' })
      .click();
  }

  async sortBy(label: string) {
    await this.sortSelect.selectOption({ label });
  }
}
