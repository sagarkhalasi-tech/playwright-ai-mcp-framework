import type { LlmProvider } from '../../src/ai/llm.ts';
import { MockLlmProvider } from '../../src/ai/mockProvider.ts';
import {
  generateTestFile,
  stripCodeFences,
  validateGeneratedTest,
} from '../../src/ai/testGenerator.ts';
import { expect, test } from '../../src/fixtures/index.ts';

const GOOD = `import { expect, test } from '../../src/fixtures/index.ts';
test('x', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Go' })).toBeVisible();
});`;

const fakeProvider = (answer: string): LlmProvider => ({
  name: 'fake',
  complete: async () => answer,
});

test.describe('AI test generator', () => {
  test('accepts a good test', { tag: '@smoke' }, () => {
    expect(validateGeneratedTest(GOOD)).toEqual({ ok: true, problems: [] });
  });

  test('rejects bad habits', { tag: '@regression' }, () => {
    const bad = `import { test } from '@playwright/test';
test.only('x', async ({ page }) => {
  await page.waitForTimeout(1000);
  await page.locator('.btn').click();
});`;
    const { ok, problems } = validateGeneratedTest(bad);
    expect(ok).toBe(false);
    expect(problems).toEqual(
      expect.arrayContaining([
        'must import test from the fixtures',
        'has no assertion',
        'uses waitForTimeout',
        'uses CSS or XPath locators',
        'contains test.only',
      ]),
    );
  });

  test('removes code fences', { tag: '@regression' }, () => {
    expect(stripCodeFences('```typescript\nconst a = 1;\n```')).toBe('const a = 1;\n');
  });

  test('builds a spec from a real page with the mock', { tag: '@regression' }, async ({ page }) => {
    await page.goto('/login.html');
    const code = await generateTestFile(new MockLlmProvider(), page, 'Log in to the shop');
    expect(validateGeneratedTest(code).ok).toBe(true);
    expect(code).toContain('Generated: Log in to the shop');
  });

  test(
    'throws when the model answer breaks the rules',
    { tag: '@regression' },
    async ({ page }) => {
      await page.goto('/login.html');
      await expect(
        generateTestFile(fakeProvider('test.only("x", async () => {});'), page, 'x'),
      ).rejects.toThrow('Generated test rejected');
    },
  );

  test('accepts an answer wrapped in code fences', { tag: '@regression' }, async ({ page }) => {
    await page.goto('/login.html');
    const code = await generateTestFile(
      fakeProvider(`\`\`\`typescript\n${GOOD}\n\`\`\``),
      page,
      'x',
    );
    expect(code.startsWith('import')).toBe(true);
  });
});
