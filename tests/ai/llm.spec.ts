import { createProvider, OpenAiProvider } from '../../src/ai/llm.ts';
import { MockLlmProvider, pickBestElement } from '../../src/ai/mockProvider.ts';
import { generateTestPrompt, healLocatorPrompt, SYSTEM_PROMPT } from '../../src/ai/prompts.ts';
import type { PageModel } from '../../src/ai/pageModel.ts';
import { loadEnv } from '../../src/config/env.ts';
import { expect, test } from '../../src/fixtures/index.ts';

const model: PageModel = {
  url: '/login.html',
  title: 'Login',
  elements: [
    { role: 'heading', name: 'Login', tag: 'h1' },
    { role: 'textbox', name: 'Username', tag: 'input', inForm: true },
    { role: 'textbox', name: 'Password', tag: 'input', inForm: true },
    { role: 'button', name: 'Log in', tag: 'button', inForm: true },
    { role: 'link', name: 'Products', tag: 'a' },
  ],
};

test.describe('LLM providers', () => {
  test('default provider is the mock, so CI needs no key', { tag: '@smoke' }, () => {
    expect(createProvider(loadEnv({}), {}).name).toBe('mock');
  });

  test('openai provider needs a key', { tag: '@regression' }, () => {
    const config = loadEnv({ LLM_PROVIDER: 'openai' });
    expect(() => createProvider(config, {})).toThrow('OPENAI_API_KEY');
    expect(createProvider(config, { OPENAI_API_KEY: 'test-key' })).toBeInstanceOf(OpenAiProvider);
  });

  test('mock gives the same answer every time', { tag: '@regression' }, async () => {
    const provider = new MockLlmProvider();
    const request = {
      task: 'generate-test' as const,
      system: SYSTEM_PROMPT,
      prompt: generateTestPrompt(model, 'Log in'),
    };
    expect(await provider.complete(request)).toBe(await provider.complete(request));
    expect(provider.calls).toHaveLength(2);
  });

  test('mock test uses fixtures and role or label locators', { tag: '@regression' }, async () => {
    const code = await new MockLlmProvider().complete({
      task: 'generate-test',
      system: SYSTEM_PROMPT,
      prompt: generateTestPrompt(model, 'Log in'),
    });
    expect(code).toContain('getByLabel("Username")');
    expect(code).toContain('getByRole(\'button\', { name: "Log in" })');
    expect(code).not.toContain('waitForTimeout');
  });

  test('mock heals by meaning, not by exact words', { tag: '@regression' }, async () => {
    expect(pickBestElement(model, 'login submit button')?.name).toBe('Log in');
    expect(pickBestElement(model, 'password field')?.name).toBe('Password');
    expect(pickBestElement(model, 'something that does not exist')).toBeUndefined();
  });

  test('mock heal answer is JSON', { tag: '@regression' }, async () => {
    const answer = await new MockLlmProvider().complete({
      task: 'heal-locator',
      system: SYSTEM_PROMPT,
      prompt: healLocatorPrompt(model, 'login submit button', 'getByRole(button, "Sign in")'),
    });
    expect(JSON.parse(answer)).toEqual({ strategy: 'role', role: 'button', name: 'Log in' });
  });
});
