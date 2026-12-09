import { test as base, expect } from '@playwright/test';
import { ApiClient } from '../api/apiClient.ts';
import { CartPage } from '../pages/CartPage.ts';
import { CheckoutPage } from '../pages/CheckoutPage.ts';
import { LoginPage } from '../pages/LoginPage.ts';
import { ProductsPage } from '../pages/ProductsPage.ts';

interface Fixtures {
  api: ApiClient;
  /** An API client that is already logged in as the demo user. */
  loggedInApi: ApiClient;
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /** A browser page that is already logged in (token set through the API, no UI login). */
  loggedInPage: ProductsPage;
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ApiClient(request));
  },

  loggedInApi: async ({ request }, use) => {
    const client = new ApiClient(request);
    await client.login();
    await use(client);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),

  loggedInPage: async ({ page, loggedInApi }, use) => {
    const token = loggedInApi.sessionToken;
    // Seed the token only once per tab, so a real logout in a test still works.
    await page.addInitScript((t) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('token', t);
    }, token);
    await use(new ProductsPage(page));
  },
});

export { expect };
