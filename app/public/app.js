// Small shared helpers for every page of the demo shop.
const money = (n) => `$${n.toFixed(2)}`;

async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Request failed'), { status: res.status, data });
  return data;
}

function requireLogin() {
  if (!localStorage.getItem('token')) location.href = '/login.html';
}

async function renderHeader() {
  const loggedIn = Boolean(localStorage.getItem('token'));
  document.querySelector('header').innerHTML = `
    <a class="logo" href="/index.html">🛒 Demo Shop</a>
    <nav aria-label="Main">
      <a href="/index.html">Products</a>
      <a href="/cart.html">Cart (<span data-testid="cart-count">0</span>)</a>
      ${loggedIn ? '<a href="#" id="logout">Logout</a>' : '<a href="/login.html">Login</a>'}
    </nav>`;
  document.getElementById('logout')?.addEventListener('click', async (e) => {
    e.preventDefault();
    await api('/api/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('token');
    location.href = '/login.html';
  });
  if (loggedIn) await refreshCartCount();
}

async function refreshCartCount() {
  try {
    const cart = await api('/api/cart');
    document.querySelector('[data-testid="cart-count"]').textContent = cart.items.reduce((s, i) => s + i.qty, 0);
  } catch {
    /* not logged in */
  }
}
