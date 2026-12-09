/**
 * Test data builders. Each builder has good defaults and small "with" methods,
 * so a test only shows the data that matters for that test.
 */
let counter = 0;
const next = () => ++counter;

export interface Credentials {
  username: string;
  password: string;
}

export class CredentialsBuilder {
  private data: Credentials = { username: 'demo', password: 'demo123' };

  withUsername(username: string) {
    this.data.username = username;
    return this;
  }
  withPassword(password: string) {
    this.data.password = password;
    return this;
  }
  lockedUser() {
    this.data = { username: 'locked', password: 'locked123' };
    return this;
  }
  build(): Credentials {
    return { ...this.data };
  }
}

export interface CheckoutInfo {
  name: string;
  email: string;
  address: string;
}

export class CheckoutInfoBuilder {
  private data: CheckoutInfo;

  constructor() {
    const n = next();
    this.data = {
      name: `Test Buyer ${n}`,
      email: `buyer${n}@example.com`,
      address: `${n} Quality Street, Ahmedabad`,
    };
  }

  withName(name: string) {
    this.data.name = name;
    return this;
  }
  withEmail(email: string) {
    this.data.email = email;
    return this;
  }
  withAddress(address: string) {
    this.data.address = address;
    return this;
  }
  withInvalidEmail() {
    this.data.email = 'not-an-email';
    return this;
  }
  build(): CheckoutInfo {
    return { ...this.data };
  }
}

/** Product ids from the demo catalog, with names to make tests easy to read. */
export const PRODUCT = {
  cleanCode: { id: 1, name: 'Clean Code', price: 29.99 },
  handbook: { id: 2, name: 'Test Automation Handbook', price: 39.5 },
  mouse: { id: 3, name: 'Wireless Mouse', price: 24.0 },
  keyboard: { id: 4, name: 'Mechanical Keyboard', price: 89.0 },
  usbHub: { id: 5, name: 'USB-C Hub', price: 45.75 }, // always out of stock
  lamp: { id: 6, name: 'Desk Lamp', price: 32.0 },
  mug: { id: 7, name: 'Coffee Mug', price: 12.5 },
  plantPot: { id: 8, name: 'Plant Pot', price: 18.25 },
} as const;
