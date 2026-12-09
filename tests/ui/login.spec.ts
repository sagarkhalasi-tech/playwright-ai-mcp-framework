import { CredentialsBuilder } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('Login', () => {
  test('valid user can log in', { tag: '@smoke' }, async ({ loginPage, productsPage, page }) => {
    await loginPage.open();
    await loginPage.login(new CredentialsBuilder().build());
    await expect(page).toHaveURL(/index\.html/);
    await expect(productsPage.navLogout).toBeVisible();
  });

  test('wrong password shows an error', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(new CredentialsBuilder().withPassword('wrong').build());
    await expect(loginPage.error).toHaveText('Invalid username or password');
  });

  test('locked user is blocked', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(new CredentialsBuilder().lockedUser().build());
    await expect(loginPage.error).toHaveText('This user is locked out');
  });

  test('user can log out', { tag: '@regression' }, async ({ loggedInPage, loginPage, page }) => {
    await loggedInPage.open();
    await loggedInPage.navLogout.click();
    await expect(page).toHaveURL(/login\.html/);
    await expect(loginPage.navLogin).toBeVisible();
  });

  test('cart page needs login', { tag: '@regression' }, async ({ page }) => {
    await page.goto('/cart.html');
    await expect(page).toHaveURL(/login\.html/);
  });
});
