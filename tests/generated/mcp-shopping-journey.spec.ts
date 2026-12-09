import { expect, test } from '../../src/fixtures/index.ts';

/**
 * Example of a test written with the help of Playwright MCP.
 *
 * Prompt given to the AI agent (with .mcp.json enabled and the shop running):
 *   "Open http://127.0.0.1:3100, log in as demo, find a book, add it to the cart,
 *    and check out. Then write a Playwright test using getByRole/getByLabel locators."
 *
 * The agent explored the pages, then proposed this test. A human reviewed it and
 * replaced raw clicks with stable locators and added the total check.
 */
test.describe('MCP example: shopping journey', () => {
  test(
    'log in, buy a book, see the order number',
    { tag: ['@mcp', '@smoke'] },
    async ({ page }) => {
      await page.goto('/login.html');
      await page.getByLabel('Username').fill('demo');
      await page.getByLabel('Password').fill('demo123');
      await page.getByRole('button', { name: 'Log in' }).click();

      await page.getByLabel('Category').selectOption('books');
      const book = page.getByTestId('product-card').filter({ hasText: 'Clean Code' });
      await book.getByRole('button', { name: 'Add to cart' }).click();
      await expect(page.getByRole('status')).toHaveText('Added to cart');

      await page.getByRole('link', { name: /Cart/ }).click();
      await expect(page.getByTestId('total')).toHaveText('$38.38'); // 29.99 + 8% tax + 5.99 shipping

      await page.getByRole('link', { name: 'Go to checkout' }).click();
      await page.getByLabel('Full name').fill('MCP Explorer');
      await page.getByLabel('Email').fill('mcp@example.com');
      await page.getByLabel('Address').fill('1 Agent Road');
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByTestId('order-id')).toHaveText(/^ORD-\d+$/);
    },
  );
});
