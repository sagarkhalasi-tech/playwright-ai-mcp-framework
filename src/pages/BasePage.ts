import type { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  abstract readonly path: string;

  readonly cartCount: Locator;
  readonly navLogin: Locator;
  readonly navLogout: Locator;

  constructor(protected readonly page: Page) {
    this.cartCount = page.getByTestId('cart-count');
    this.navLogin = page.getByRole('link', { name: 'Login' });
    this.navLogout = page.getByRole('link', { name: 'Logout' });
  }

  async open(): Promise<void> {
    await this.page.goto(this.path);
  }
}
