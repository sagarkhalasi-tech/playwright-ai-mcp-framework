import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from './server.ts';
import { Store } from './store.ts';

describe('demo shop API', () => {
  const store = new Store();
  let server: Server;
  let base: string;

  before(async () => {
    server = createApp(store).listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => server.close());
  beforeEach(() => store.reset());

  const call = async (path: string, method = 'GET', body?: unknown, token?: string) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  const login = async () =>
    (await call('/api/login', 'POST', { username: 'demo', password: 'demo123' })).body.token;

  it('health is ok', async () => {
    assert.equal((await call('/api/health')).body.status, 'ok');
  });

  it('rejects bad login and locked user', async () => {
    assert.equal(
      (await call('/api/login', 'POST', { username: 'demo', password: 'x' })).status,
      401,
    );
    assert.equal(
      (await call('/api/login', 'POST', { username: 'locked', password: 'locked123' })).status,
      403,
    );
  });

  it('filters products', async () => {
    const books = (await call('/api/products?category=books')).body;
    assert.equal(books.length, 2);
    assert.equal((await call('/api/products?q=mug')).body[0].name, 'Coffee Mug');
  });

  it('cart needs login and calculates totals', async () => {
    assert.equal((await call('/api/cart')).status, 401);
    const token = await login();
    await call('/api/cart', 'POST', { productId: 1, qty: 2 }, token);
    const cart = (await call('/api/cart', 'GET', undefined, token)).body;
    assert.deepEqual(cart.totals, { subtotal: 59.98, tax: 4.8, shipping: 5.99, total: 70.77 });
  });

  it('blocks out-of-stock items and completes checkout', async () => {
    const token = await login();
    assert.equal((await call('/api/cart', 'POST', { productId: 5 }, token)).status, 409);
    await call('/api/cart', 'POST', { productId: 7 }, token);
    assert.equal((await call('/api/checkout', 'POST', { name: 'A' }, token)).status, 422);
    const order = await call(
      '/api/checkout',
      'POST',
      { name: 'A', email: 'a@b.co', address: '1 Main St' },
      token,
    );
    assert.equal(order.status, 201);
    assert.equal(order.body.id, 'ORD-1001');
  });
});
