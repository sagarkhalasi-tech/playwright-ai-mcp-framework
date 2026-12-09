export interface Product {
  id: number;
  name: string;
  category: 'books' | 'gadgets' | 'home';
  price: number;
  stock: number;
  emoji: string;
}

export interface CartLine {
  productId: number;
  qty: number;
}

export interface Order {
  id: string;
  user: string;
  lines: { productId: number; name: string; qty: number; unitPrice: number }[];
  totals: Totals;
  shipTo: { name: string; email: string; address: string };
}

export interface Totals {
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

export const USERS: Record<string, { password: string; locked: boolean }> = {
  demo: { password: 'demo123', locked: false },
  locked: { password: 'locked123', locked: true },
};

const PRODUCTS: Product[] = [
  { id: 1, name: 'Clean Code', category: 'books', price: 29.99, stock: 25, emoji: '📘' },
  {
    id: 2,
    name: 'Test Automation Handbook',
    category: 'books',
    price: 39.5,
    stock: 12,
    emoji: '📗',
  },
  { id: 3, name: 'Wireless Mouse', category: 'gadgets', price: 24.0, stock: 40, emoji: '🖱️' },
  { id: 4, name: 'Mechanical Keyboard', category: 'gadgets', price: 89.0, stock: 8, emoji: '⌨️' },
  { id: 5, name: 'USB-C Hub', category: 'gadgets', price: 45.75, stock: 0, emoji: '🔌' },
  { id: 6, name: 'Desk Lamp', category: 'home', price: 32.0, stock: 15, emoji: '💡' },
  { id: 7, name: 'Coffee Mug', category: 'home', price: 12.5, stock: 100, emoji: '☕' },
  { id: 8, name: 'Plant Pot', category: 'home', price: 18.25, stock: 30, emoji: '🪴' },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

export class Store {
  products: Product[] = [];
  carts = new Map<string, CartLine[]>();
  orders: Order[] = [];
  sessions = new Map<string, string>();
  private orderSeq = 1000;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.products = PRODUCTS.map((p) => ({ ...p }));
    this.carts.clear();
    this.orders = [];
    this.sessions.clear();
    this.orderSeq = 1000;
  }

  nextOrderId(): string {
    this.orderSeq += 1;
    return `ORD-${this.orderSeq}`;
  }

  cart(user: string): CartLine[] {
    if (!this.carts.has(user)) this.carts.set(user, []);
    return this.carts.get(user)!;
  }

  totals(lines: CartLine[]): Totals {
    const subtotal = round2(
      lines.reduce(
        (sum, l) => sum + this.products.find((p) => p.id === l.productId)!.price * l.qty,
        0,
      ),
    );
    const tax = round2(subtotal * 0.08);
    const shipping = subtotal === 0 || subtotal >= 100 ? 0 : 5.99;
    return { subtotal, tax, shipping, total: round2(subtotal + tax + shipping) };
  }
}
