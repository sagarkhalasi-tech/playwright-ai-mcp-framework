import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface LoginResult {
  token: string;
  user: string;
}

/** Thin wrapper over Playwright's request context for the demo shop REST API. */
export class ApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  private headers() {
    return this.token ? { Authorization: `Bearer ${this.token}` } : undefined;
  }

  async login(username = 'demo', password = 'demo123'): Promise<LoginResult> {
    const res = await this.request.post('/api/login', { data: { username, password } });
    if (!res.ok()) throw new Error(`Login failed with status ${res.status()}`);
    const body = (await res.json()) as LoginResult;
    this.token = body.token;
    return body;
  }

  loginRaw(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/api/login', { data: { username, password } });
  }

  products(query: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/api/products', { params: query });
  }

  product(id: number): Promise<APIResponse> {
    return this.request.get(`/api/products/${id}`);
  }

  cart(): Promise<APIResponse> {
    return this.request.get('/api/cart', { headers: this.headers() });
  }

  addToCart(productId: number, qty = 1): Promise<APIResponse> {
    return this.request.post('/api/cart', { data: { productId, qty }, headers: this.headers() });
  }

  removeFromCart(productId: number): Promise<APIResponse> {
    return this.request.delete(`/api/cart/${productId}`, { headers: this.headers() });
  }

  checkout(info: unknown): Promise<APIResponse> {
    return this.request.post('/api/checkout', { data: info, headers: this.headers() });
  }

  orders(): Promise<APIResponse> {
    return this.request.get('/api/orders', { headers: this.headers() });
  }

  get sessionToken(): string {
    if (!this.token) throw new Error('Not logged in yet');
    return this.token;
  }
}
