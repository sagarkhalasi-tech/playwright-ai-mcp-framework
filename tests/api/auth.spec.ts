import { expect, test } from '../../src/fixtures/index.ts';

test.describe('API: auth', () => {
  test('login returns a token', { tag: '@smoke' }, async ({ api }) => {
    const result = await api.login();
    expect(result.user).toBe('demo');
    expect(result.token).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('bad password gives 401', { tag: '@regression' }, async ({ api }) => {
    const res = await api.loginRaw('demo', 'nope');
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Invalid username or password' });
  });

  test('locked user gives 403', { tag: '@regression' }, async ({ api }) => {
    expect((await api.loginRaw('locked', 'locked123')).status()).toBe(403);
  });

  test('cart without token gives 401', { tag: '@regression' }, async ({ api }) => {
    expect((await api.cart()).status()).toBe(401);
  });
});
