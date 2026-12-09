import { CheckoutInfoBuilder, PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('Checkout', () => {
  test(
    'buy a product end to end',
    { tag: '@smoke' },
    async ({ loginPage, productsPage, cartPage, checkoutPage }) => {
      await loginPage.open();
      await loginPage.login({ username: 'demo', password: 'demo123' });
      await productsPage.addToCart(PRODUCT.lamp.name);
      await cartPage.open();
      await cartPage.checkoutLink.click();

      await checkoutPage.submit(new CheckoutInfoBuilder().build());
      await expect(checkoutPage.confirmation).toBeVisible();
      await expect(checkoutPage.orderId).toHaveText(/^ORD-\d+$/);
      await expect(checkoutPage.orderTotal).toHaveText('$40.55'); // 32 + 2.56 tax + 5.99 shipping
    },
  );

  test(
    'invalid email is rejected',
    { tag: '@regression' },
    async ({ loggedInPage, loggedInApi, checkoutPage }) => {
      await loggedInApi.addToCart(PRODUCT.mug.id);
      await checkoutPage.open();
      await checkoutPage.submit(new CheckoutInfoBuilder().withInvalidEmail().build());
      await expect(checkoutPage.error).toHaveText('Please check: email');
      void loggedInPage;
    },
  );

  test(
    'empty cart cannot be ordered',
    { tag: '@regression' },
    async ({ loggedInPage, checkoutPage }) => {
      await checkoutPage.open();
      await checkoutPage.submit(new CheckoutInfoBuilder().build());
      await expect(checkoutPage.error).toHaveText('Cart is empty');
      void loggedInPage;
    },
  );

  test(
    'cart is empty after the order',
    { tag: '@regression' },
    async ({ loggedInPage, loggedInApi, checkoutPage }) => {
      await loggedInApi.addToCart(PRODUCT.mug.id);
      await checkoutPage.open();
      await checkoutPage.submit(new CheckoutInfoBuilder().build());
      await expect(checkoutPage.confirmation).toBeVisible();
      await expect(checkoutPage.cartCount).toHaveText('0');
      void loggedInPage;
    },
  );
});
