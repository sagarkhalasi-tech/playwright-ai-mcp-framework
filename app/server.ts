import express, { type NextFunction, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store, USERS } from './store.ts';

type AuthedRequest = Request & { user: string; token: string };

export function createApp(store = new Store()) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), 'public')));

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const token = (req.headers.authorization ?? '').replace('Bearer ', '');
    const user = store.sessions.get(token);
    if (!user) return res.status(401).json({ error: 'Not logged in' });
    (req as AuthedRequest).user = user;
    (req as AuthedRequest).token = token;
    next();
  };

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.post('/api/login', (req, res) => {
    const { username, password } = req.body ?? {};
    const account = USERS[username];
    if (!account || account.password !== password) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    if (account.locked) return res.status(403).json({ error: 'This user is locked out' });
    const token = randomUUID();
    store.sessions.set(token, username);
    res.json({ token, user: username });
  });

  app.post('/api/logout', requireAuth, (req, res) => {
    store.sessions.delete((req.headers.authorization ?? '').replace('Bearer ', ''));
    res.status(204).end();
  });

  app.get('/api/products', (req, res) => {
    const { category, q } = req.query as { category?: string; q?: string };
    let list = store.products;
    if (category) list = list.filter((p) => p.category === category);
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    res.json(list);
  });

  app.get('/api/products/:id', (req, res) => {
    const product = store.products.find((p) => p.id === Number(req.params.id));
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  });

  const cartView = (cartKey: string) => {
    const lines = store.cart(cartKey);
    return {
      items: lines.map((l) => ({
        ...store.products.find((p) => p.id === l.productId)!,
        qty: l.qty,
      })),
      totals: store.totals(lines),
    };
  };

  app.get('/api/cart', requireAuth, (req, res) => res.json(cartView((req as AuthedRequest).token)));

  app.post('/api/cart', requireAuth, (req, res) => {
    const cartKey = (req as AuthedRequest).token;
    const { productId, qty = 1 } = req.body ?? {};
    const product = store.products.find((p) => p.id === Number(productId));
    if (!product) return res.status(404).json({ error: 'Product not found' });
    if (!Number.isInteger(qty) || qty < 1)
      return res.status(400).json({ error: 'Invalid quantity' });
    const line = store.cart(cartKey).find((l) => l.productId === product.id);
    const wanted = (line?.qty ?? 0) + qty;
    if (wanted > product.stock) return res.status(409).json({ error: 'Not enough stock' });
    if (line) line.qty = wanted;
    else store.cart(cartKey).push({ productId: product.id, qty });
    res.status(201).json(cartView(cartKey));
  });

  app.delete('/api/cart/:productId', requireAuth, (req, res) => {
    const cartKey = (req as AuthedRequest).token;
    store.carts.set(
      cartKey,
      store.cart(cartKey).filter((l) => l.productId !== Number(req.params.productId)),
    );
    res.json(cartView(cartKey));
  });

  app.post('/api/checkout', requireAuth, (req, res) => {
    const { user, token } = req as AuthedRequest;
    const lines = store.cart(token);
    if (lines.length === 0) return res.status(400).json({ error: 'Cart is empty' });
    const { name, email, address } = req.body ?? {};
    const problems: string[] = [];
    if (!name) problems.push('name');
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push('email');
    if (!address) problems.push('address');
    if (problems.length) return res.status(422).json({ error: 'Invalid fields', fields: problems });

    const order = {
      id: store.nextOrderId(),
      user,
      lines: lines.map((l) => {
        const p = store.products.find((x) => x.id === l.productId)!;
        p.stock -= l.qty;
        return { productId: p.id, name: p.name, qty: l.qty, unitPrice: p.price };
      }),
      totals: store.totals(lines),
      shipTo: { name, email, address },
    };
    store.orders.push(order);
    store.carts.set(token, []);
    res.status(201).json(order);
  });

  app.get('/api/orders', requireAuth, (req, res) => {
    res.json(store.orders.filter((o) => o.user === (req as AuthedRequest).user));
  });

  // Test helper: puts the app back to its first state. Used by the test framework.
  if (process.env.ENABLE_TEST_API !== 'false') {
    app.post('/api/test/reset', (_req, res) => {
      store.reset();
      res.status(204).end();
    });
  }

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3100);
  createApp().listen(port, '127.0.0.1', () => {
    console.log(`Demo shop running at http://127.0.0.1:${port}`);
  });
}
