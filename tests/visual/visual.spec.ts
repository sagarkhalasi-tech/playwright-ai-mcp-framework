import { PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

// Screenshots are compared with saved baselines in tests/visual/visual.spec.ts-snapshots.
// Emoji are masked because emoji fonts can differ between machines.
test.describe('Visual checks', () => {
  test('login page', { tag: '@visual' }, async ({ loginPage, page }) => {
    await loginPage.open();
    await expect(page).toHaveScreenshot('login.png', { animations: 'disabled' });
  });

  test('products page', { tag: '@visual' }, async ({ productsPage, page }) => {
    await productsPage.open();
    await expect(productsPage.cards).toHaveCount(8);
    await expect(page).toHaveScreenshot('products.png', {
      mask: [page.locator('.emoji')],
      animations: 'disabled',
    });
  });

  test('cart page', { tag: '@visual' }, async ({ loggedInPage, loggedInApi, cartPage, page }) => {
    await loggedInApi.addToCart(PRODUCT.keyboard.id);
    await cartPage.open();
    await expect(cartPage.rows).toHaveCount(1);
    await expect(page).toHaveScreenshot('cart.png', { animations: 'disabled' });
    void loggedInPage;
  });

  test('checkout page', { tag: '@visual' }, async ({ loggedInPage, checkoutPage, page }) => {
    await checkoutPage.open();
    await expect(page).toHaveScreenshot('checkout.png', { animations: 'disabled' });
    void loggedInPage;
  });
});
