import { PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('Cart', () => {
  test(
    'add a product and see it in the cart',
    { tag: '@smoke' },
    async ({ loggedInPage, cartPage }) => {
      await loggedInPage.open();
      await loggedInPage.addToCart(PRODUCT.mouse.name);
      await expect(loggedInPage.message).toHaveText('Added to cart');
      await expect(loggedInPage.cartCount).toHaveText('1');

      await cartPage.open();
      await expect(cartPage.rows).toHaveCount(1);
      await expect(cartPage.row(PRODUCT.mouse.name)).toContainText('$24.00');
    },
  );

  test(
    'totals include tax and shipping',
    { tag: '@regression' },
    async ({ loggedInPage, loggedInApi, cartPage }) => {
      await loggedInApi.addToCart(PRODUCT.cleanCode.id, 2); // 59.98
      await cartPage.open();
      await expect(cartPage.subtotal).toHaveText('$59.98');
      await expect(cartPage.tax).toHaveText('$4.80');
      await expect(cartPage.shipping).toHaveText('$5.99');
      await expect(cartPage.total).toHaveText('$70.77');
      void loggedInPage;
    },
  );

  test(
    'shipping is free over $100',
    { tag: '@regression' },
    async ({ loggedInPage, loggedInApi, cartPage }) => {
      await loggedInApi.addToCart(PRODUCT.keyboard.id, 2); // 178
      await cartPage.open();
      await expect(cartPage.shipping).toHaveText('$0.00');
      void loggedInPage;
    },
  );

  test(
    'remove an item',
    { tag: '@regression' },
    async ({ loggedInPage, loggedInApi, cartPage }) => {
      await loggedInApi.addToCart(PRODUCT.mug.id);
      await cartPage.open();
      await cartPage.remove(PRODUCT.mug.name);
      await expect(cartPage.emptyMessage).toBeVisible();
      void loggedInPage;
    },
  );
});
