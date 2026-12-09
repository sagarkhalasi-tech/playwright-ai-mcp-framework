import { BasePage } from './BasePage.ts';

export class ProductsPage extends BasePage {
  readonly path = '/index.html';

  readonly cards = this.page.getByTestId('product-card');
  readonly search = this.page.getByLabel('Search');
  readonly category = this.page.getByLabel('Category');
  readonly message = this.page.getByRole('status');

  card(name: string) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  async addToCart(name: string): Promise<void> {
    await this.card(name).getByRole('button').click();
  }

  async searchFor(text: string): Promise<void> {
    await this.search.fill(text);
  }

  async filterBy(category: 'books' | 'gadgets' | 'home' | ''): Promise<void> {
    await this.category.selectOption(category);
  }
}
