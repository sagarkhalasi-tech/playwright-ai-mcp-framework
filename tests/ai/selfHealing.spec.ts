import fs from 'node:fs';
import type { LlmProvider } from '../../src/ai/llm.ts';
import { MockLlmProvider } from '../../src/ai/mockProvider.ts';
import { SelfHealingLocator } from '../../src/ai/selfHealing.ts';
import { expect, test } from '../../src/fixtures/index.ts';

test.describe('Self-healing locators', () => {
  test(
    'a working locator is used as is (no AI call)',
    { tag: '@smoke' },
    async ({ page }, testInfo) => {
      await page.goto('/login.html');
      const provider = new MockLlmProvider();
      const healer = new SelfHealingLocator(page, provider, testInfo.outputPath('healing.json'));
      const button = await healer.resolve(
        { strategy: 'role', role: 'button', name: 'Log in' },
        'login submit button',
      );
      await expect(button).toBeVisible();
      expect(provider.calls).toHaveLength(0);
      expect(healer.events).toHaveLength(0);
    },
  );

  test(
    'a stale locator is healed and the login works',
    { tag: '@smoke' },
    async ({ page, loginPage }, testInfo) => {
      const reportFile = testInfo.outputPath('healing.json');
      await loginPage.open();
      const healer = new SelfHealingLocator(page, new MockLlmProvider(), reportFile);

      // "Sign in" was the old button name. The page now says "Log in".
      const submit = await healer.resolve(
        { strategy: 'role', role: 'button', name: 'Sign in' },
        'login submit button',
      );
      await loginPage.username.fill('demo');
      await loginPage.password.fill('demo123');
      await submit.click();
      await expect(page).toHaveURL(/index\.html/);

      expect(healer.events).toEqual([
        {
          intent: 'login submit button',
          broken: { strategy: 'role', role: 'button', name: 'Sign in' },
          healed: { strategy: 'role', role: 'button', name: 'Log in' },
          provider: 'mock',
        },
      ]);
      expect(JSON.parse(fs.readFileSync(reportFile, 'utf8'))).toHaveLength(1);
    },
  );

  test(
    'a stale label is healed too',
    { tag: '@regression' },
    async ({ page, loginPage }, testInfo) => {
      await loginPage.open();
      const healer = new SelfHealingLocator(
        page,
        new MockLlmProvider(),
        testInfo.outputPath('healing.json'),
      );
      const field = await healer.resolve(
        { strategy: 'label', value: 'User name' },
        'username field',
      );
      await field.fill('demo');
      await expect(loginPage.username).toHaveValue('demo');
      expect(healer.events[0].healed).toEqual({ strategy: 'label', value: 'Username' });
    },
  );

  test(
    'fails with a clear message when nothing matches',
    { tag: '@regression' },
    async ({ page }, testInfo) => {
      await page.goto('/login.html');
      const healer = new SelfHealingLocator(
        page,
        new MockLlmProvider(),
        testInfo.outputPath('healing.json'),
      );
      await expect(
        healer.resolve({ strategy: 'testId', value: 'gone' }, 'quantum teleporter'),
      ).rejects.toThrow('Could not heal locator for "quantum teleporter"');
    },
  );

  test(
    'rejects a suggestion that matches many elements',
    { tag: '@regression' },
    async ({ page }, testInfo) => {
      await page.goto('/index.html');
      await expect(page.getByRole('button', { name: 'Add to cart' }).first()).toBeVisible();
      const ambiguous: LlmProvider = {
        name: 'ambiguous',
        complete: async () =>
          JSON.stringify({ strategy: 'role', role: 'button', name: 'Add to cart' }),
      };
      const healer = new SelfHealingLocator(page, ambiguous, testInfo.outputPath('healing.json'));
      await expect(
        healer.resolve({ strategy: 'testId', value: 'gone' }, 'add button'),
      ).rejects.toThrow('is not unique');
    },
  );

  test('rejects an answer that is not JSON', { tag: '@regression' }, async ({ page }, testInfo) => {
    await page.goto('/login.html');
    const chatty: LlmProvider = {
      name: 'chatty',
      complete: async () => 'Sure! Try the blue button.',
    };
    const healer = new SelfHealingLocator(page, chatty, testInfo.outputPath('healing.json'));
    await expect(healer.resolve({ strategy: 'testId', value: 'gone' }, 'x')).rejects.toThrow(
      'no usable answer',
    );
  });
});
