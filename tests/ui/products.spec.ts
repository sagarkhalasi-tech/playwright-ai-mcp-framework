import { PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('Products', () => {
  test('shows the full catalog', { tag: '@smoke' }, async ({ productsPage }) => {
    await productsPage.open();
    await expect(productsPage.cards).toHaveCount(8);
  });

  test('search narrows the list', { tag: '@regression' }, async ({ productsPage }) => {
    await productsPage.open();
    await productsPage.searchFor('mug');
    await expect(productsPage.cards).toHaveCount(1);
    await expect(productsPage.card(PRODUCT.mug.name)).toBeVisible();
  });

  test('category filter works', { tag: '@regression' }, async ({ productsPage }) => {
    await productsPage.open();
    await productsPage.filterBy('books');
    await expect(productsPage.cards).toHaveCount(2);
  });

  test('empty search shows a message', { tag: '@regression' }, async ({ productsPage, page }) => {
    await productsPage.open();
    await productsPage.searchFor('zzz-no-match');
    await expect(page.getByText('No products found')).toBeVisible();
  });

  test('out of stock item cannot be added', { tag: '@regression' }, async ({ productsPage }) => {
    await productsPage.open();
    await expect(productsPage.card(PRODUCT.usbHub.name).getByRole('button')).toBeDisabled();
  });

  test(
    'guest is sent to login when adding',
    { tag: '@regression' },
    async ({ productsPage, page }) => {
      await productsPage.open();
      await productsPage.addToCart(PRODUCT.mug.name);
      await expect(page).toHaveURL(/login\.html/);
    },
  );
});
