import { BasePage } from './BasePage.ts';

export class CartPage extends BasePage {
  readonly path = '/cart.html';

  readonly rows = this.page.getByTestId('cart-row');
  readonly emptyMessage = this.page.getByText('Your cart is empty.');
  readonly subtotal = this.page.getByTestId('subtotal');
  readonly tax = this.page.getByTestId('tax');
  readonly shipping = this.page.getByTestId('shipping');
  readonly total = this.page.getByTestId('total');
  readonly checkoutLink = this.page.getByRole('link', { name: 'Go to checkout' });

  row(name: string) {
    return this.rows.filter({ hasText: name });
  }

  async remove(name: string): Promise<void> {
    await this.page.getByRole('button', { name: `Remove ${name}` }).click();
  }
}
