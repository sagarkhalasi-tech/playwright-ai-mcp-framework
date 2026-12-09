import { PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';
import { scanA11y } from '../../src/helpers/a11y.ts';

test.describe('Accessibility (axe)', () => {
  test(
    'login page has no serious problems',
    { tag: ['@a11y', '@smoke'] },
    async ({ loginPage, page }) => {
      await loginPage.open();
      expect(await scanA11y(page)).toEqual([]);
    },
  );

  test(
    'products page has no serious problems',
    { tag: '@a11y' },
    async ({ productsPage, page }) => {
      await productsPage.open();
      await expect(productsPage.cards).toHaveCount(8);
      expect(await scanA11y(page)).toEqual([]);
    },
  );

  test(
    'cart page has no serious problems',
    { tag: '@a11y' },
    async ({ loggedInPage, loggedInApi, cartPage, page }) => {
      await loggedInApi.addToCart(PRODUCT.mug.id);
      await cartPage.open();
      await expect(cartPage.rows).toHaveCount(1);
      expect(await scanA11y(page)).toEqual([]);
      void loggedInPage;
    },
  );

  test(
    'checkout page has no serious problems',
    { tag: '@a11y' },
    async ({ loggedInPage, checkoutPage, page }) => {
      await checkoutPage.open();
      expect(await scanA11y(page)).toEqual([]);
      void loggedInPage;
    },
  );

  test('login form works with the keyboard only', { tag: '@a11y' }, async ({ loginPage, page }) => {
    await loginPage.open();
    await page.keyboard.press('Tab'); // logo link
    await loginPage.username.focus();
    await page.keyboard.type('demo');
    await page.keyboard.press('Tab');
    await page.keyboard.type('demo123');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/index\.html/);
  });

  test('the scanner really finds problems', { tag: '@a11y' }, async ({ page }) => {
    // Safety check for the check: a page with a known problem must be reported.
    await page.setContent('<main><img src="missing.png"><button></button></main>');
    const ids = (await scanA11y(page)).map((v) => v.id);
    expect(ids).toContain('image-alt');
    expect(ids).toContain('button-name');
  });
});
