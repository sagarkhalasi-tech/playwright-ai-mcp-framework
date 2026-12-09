import { expect, test } from '../../src/fixtures/index.ts';

/**
 * Example of edge-case tests an AI agent found while exploring with Playwright MCP.
 *
 * Prompt given to the AI agent:
 *   "Explore the shop like a tester. List risky behaviours (empty states, blocked users,
 *    out-of-stock items, bad input) and write one test for each."
 *
 * These are the cases it listed. Each one was checked by a human before it was kept.
 */
test.describe('MCP example: edge cases', () => {
  test('locked user sees a clear message', { tag: '@mcp' }, async ({ page }) => {
    await page.goto('/login.html');
    await page.getByLabel('Username').fill('locked');
    await page.getByLabel('Password').fill('locked123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('alert')).toHaveText('This user is locked out');
  });

  test('empty search shows a friendly message', { tag: '@mcp' }, async ({ page }) => {
    await page.goto('/index.html');
    await page.getByLabel('Search').fill('does-not-exist');
    await expect(page.getByText('No products found')).toBeVisible();
  });

  test('out of stock item has a disabled button', { tag: '@mcp' }, async ({ page }) => {
    await page.goto('/index.html');
    const hub = page.getByTestId('product-card').filter({ hasText: 'USB-C Hub' });
    await expect(hub.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
  });

  test(
    'checkout with a bad email is blocked',
    { tag: '@mcp' },
    async ({ loggedInPage, loggedInApi, page }) => {
      await loggedInApi.addToCart(7);
      await page.goto('/checkout.html');
      await page.getByLabel('Full name').fill('Edge Case');
      await page.getByLabel('Email').fill('nope');
      await page.getByLabel('Address').fill('Nowhere');
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByRole('alert')).toHaveText('Please check: email');
      void loggedInPage;
    },
  );
});
