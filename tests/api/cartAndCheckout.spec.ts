import { CheckoutInfoBuilder, PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('API: cart and checkout', () => {
  test('add items and read totals', { tag: '@smoke' }, async ({ loggedInApi }) => {
    const res = await loggedInApi.addToCart(PRODUCT.cleanCode.id, 2);
    expect(res.status()).toBe(201);
    const cart = await (await loggedInApi.cart()).json();
    expect(cart.items).toHaveLength(1);
    expect(cart.totals).toEqual({ subtotal: 59.98, tax: 4.8, shipping: 5.99, total: 70.77 });
  });

  test('same product twice adds the quantity', { tag: '@regression' }, async ({ loggedInApi }) => {
    await loggedInApi.addToCart(PRODUCT.mug.id);
    await loggedInApi.addToCart(PRODUCT.mug.id, 2);
    const cart = await (await loggedInApi.cart()).json();
    expect(cart.items[0].qty).toBe(3);
  });

  test('out of stock gives 409', { tag: '@regression' }, async ({ loggedInApi }) => {
    expect((await loggedInApi.addToCart(PRODUCT.usbHub.id)).status()).toBe(409);
  });

  test('bad quantity gives 400', { tag: '@regression' }, async ({ loggedInApi }) => {
    expect((await loggedInApi.addToCart(PRODUCT.mug.id, 0)).status()).toBe(400);
  });

  test('remove item empties the cart', { tag: '@regression' }, async ({ loggedInApi }) => {
    await loggedInApi.addToCart(PRODUCT.mug.id);
    const cart = await (await loggedInApi.removeFromCart(PRODUCT.mug.id)).json();
    expect(cart.items).toHaveLength(0);
  });

  test(
    'checkout creates an order and lowers stock',
    { tag: '@smoke' },
    async ({ loggedInApi, api }) => {
      const before = await (await api.product(PRODUCT.plantPot.id)).json();
      await loggedInApi.addToCart(PRODUCT.plantPot.id, 2);

      const res = await loggedInApi.checkout(new CheckoutInfoBuilder().build());
      expect(res.status()).toBe(201);
      const order = await res.json();
      expect(order.id).toMatch(/^ORD-\d+$/);
      expect(order.totals.total).toBe(45.41); // 36.5 + 2.92 tax + 5.99 shipping

      const after = await (await api.product(PRODUCT.plantPot.id)).json();
      expect(after.stock).toBe(before.stock - 2);
      expect(
        (await (await loggedInApi.orders()).json()).map((o: { id: string }) => o.id),
      ).toContain(order.id);
    },
  );

  test('checkout with a bad email gives 422', { tag: '@regression' }, async ({ loggedInApi }) => {
    await loggedInApi.addToCart(PRODUCT.mug.id);
    const res = await loggedInApi.checkout(new CheckoutInfoBuilder().withInvalidEmail().build());
    expect(res.status()).toBe(422);
    expect((await res.json()).fields).toEqual(['email']);
  });

  test('checkout with an empty cart gives 400', { tag: '@regression' }, async ({ loggedInApi }) => {
    expect((await loggedInApi.checkout(new CheckoutInfoBuilder().build())).status()).toBe(400);
  });
});
