import type { Credentials } from '../data/builders.ts';
import { BasePage } from './BasePage.ts';

export class LoginPage extends BasePage {
  readonly path = '/login.html';

  readonly username = this.page.getByLabel('Username');
  readonly password = this.page.getByLabel('Password');
  readonly submit = this.page.getByRole('button', { name: 'Log in' });
  readonly error = this.page.getByRole('alert');

  async login({ username, password }: Credentials): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
