import { PRODUCT } from '../../src/data/builders.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('API: products', () => {
  test('health check is ok', { tag: '@smoke' }, async ({ request }) => {
    const res = await request.get('/api/health');
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  test('list returns the catalog', { tag: '@smoke' }, async ({ api }) => {
    const res = await api.products();
    expect(res.ok()).toBeTruthy();
    const products = await res.json();
    expect(products).toHaveLength(8);
    expect(products[0]).toMatchObject({ id: 1, name: 'Clean Code', category: 'books' });
  });

  test('filter by category', { tag: '@regression' }, async ({ api }) => {
    const products = await (await api.products({ category: 'gadgets' })).json();
    expect(products.map((p: { name: string }) => p.name)).toEqual([
      'Wireless Mouse',
      'Mechanical Keyboard',
      'USB-C Hub',
    ]);
  });

  test('get one product', { tag: '@regression' }, async ({ api }) => {
    const product = await (await api.product(PRODUCT.lamp.id)).json();
    expect(product.price).toBe(PRODUCT.lamp.price);
  });

  test('unknown product gives 404', { tag: '@regression' }, async ({ api }) => {
    expect((await api.product(9999)).status()).toBe(404);
  });
});
