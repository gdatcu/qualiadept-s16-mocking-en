import { type Page, type Locator } from '@playwright/test';

export type TodoFilter = 'All' | 'Active' | 'Completed';

export class TodoPage {
  readonly page: Page;
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly counter: Locator;
  readonly toggleAll: Locator;
  readonly clearCompletedButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newTodo = page.getByPlaceholder('What needs to be done?');
    // listitem would also catch the filters in the footer
    this.items = page.getByTestId('todo-item');
    this.counter = page.getByTestId('todo-count');
    this.toggleAll = page.getByLabel('Mark all as complete');
    this.clearCompletedButton = page.getByRole('button', {
      name: 'Clear completed',
    });
  }

  async goto() {
    // './' keeps /todomvc/ from the baseURL
    await this.page.goto('./');
  }

  async addTodo(text: string) {
    await this.newTodo.fill(text);
    await this.newTodo.press('Enter');
  }

  async addTodos(...texts: string[]) {
    for (const text of texts) {
      await this.addTodo(text);
    }
  }

  todoItem(text: string): Locator {
    return this.items.filter({ hasText: text });
  }

  async toggleTodo(text: string) {
    await this.todoItem(text)
      .getByRole('checkbox', { name: 'Toggle Todo' })
      .check();
  }

  async completeAll() {
    await this.toggleAll.check();
  }

  async filterBy(name: TodoFilter) {
    await this.page.getByRole('link', { name, exact: true }).click();
  }

  async clearCompleted() {
    await this.clearCompletedButton.click();
  }
}
