import type { CheckoutInfo } from '../data/builders.ts';
import { BasePage } from './BasePage.ts';

export class CheckoutPage extends BasePage {
  readonly path = '/checkout.html';

  readonly name = this.page.getByLabel('Full name');
  readonly email = this.page.getByLabel('Email');
  readonly address = this.page.getByLabel('Address');
  readonly placeOrder = this.page.getByRole('button', { name: 'Place order' });
  readonly error = this.page.getByRole('alert');
  readonly confirmation = this.page.getByRole('heading', { name: 'Thank you for your order!' });
  readonly orderId = this.page.getByTestId('order-id');
  readonly orderTotal = this.page.getByTestId('order-total');

  async fill(info: CheckoutInfo): Promise<void> {
    await this.name.fill(info.name);
    await this.email.fill(info.email);
    await this.address.fill(info.address);
  }

  async submit(info: CheckoutInfo): Promise<void> {
    await this.fill(info);
    await this.placeOrder.click();
  }
}
