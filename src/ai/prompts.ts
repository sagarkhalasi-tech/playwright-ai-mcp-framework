import type { PageModel } from './pageModel.ts';

export const SYSTEM_PROMPT = [
  'You are a senior QA engineer who writes Playwright tests in TypeScript.',
  'Use only getByRole, getByLabel, getByTestId or getByText. Never use CSS or XPath.',
  'Never use waitForTimeout. Use web-first assertions with expect().',
  'Answer with code or JSON only, no extra words.',
].join(' ');

export function generateTestPrompt(model: PageModel, goal: string, needsLogin = false): string {
  return [
    'TASK: generate-test',
    `GOAL: ${goal}`,
    `NEEDS_LOGIN: ${needsLogin}`,
    'Write one Playwright spec file. Import { test, expect } from "../../src/fixtures/index.ts".',
    'When NEEDS_LOGIN is true, use the loggedInPage fixture so the test starts logged in.',
    'PAGE_MODEL:',
    JSON.stringify(model),
  ].join('\n');
}

export function healLocatorPrompt(model: PageModel, intent: string, brokenLocator: string): string {
  return [
    'TASK: heal-locator',
    `INTENT: ${intent}`,
    `BROKEN_LOCATOR: ${brokenLocator}`,
    'Pick the element that matches the intent. Answer with JSON like',
    '{"strategy":"role","role":"button","name":"Log in"} or {"strategy":"testId","value":"x"}',
    'or {"strategy":"label","value":"x"}.',
    'PAGE_MODEL:',
    JSON.stringify(model),
  ].join('\n');
}

/** Reads the PAGE_MODEL json that every prompt carries. */
export function readPageModel(prompt: string): PageModel {
  const json = prompt.split('PAGE_MODEL:\n')[1];
  return JSON.parse(json) as PageModel;
}

export function readLine(prompt: string, key: string): string {
  const line = prompt.split('\n').find((l) => l.startsWith(`${key}: `));
  return line ? line.slice(key.length + 2) : '';
}
