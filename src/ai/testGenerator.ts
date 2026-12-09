import type { Page } from '@playwright/test';
import type { LlmProvider } from './llm.ts';
import { extractPageModel } from './pageModel.ts';
import { generateTestPrompt, SYSTEM_PROMPT } from './prompts.ts';

export interface Verdict {
  ok: boolean;
  problems: string[];
}

/** Rules for AI-written tests. A generated test that breaks a rule is rejected. */
export function validateGeneratedTest(code: string): Verdict {
  const problems: string[] = [];
  if (!/import \{[^}]*\btest\b[^}]*\} from ['"][^'"]*fixtures/.test(code))
    problems.push('must import test from the fixtures');
  if (!/\btest\(/.test(code)) problems.push('has no test() call');
  if (!/expect\(/.test(code)) problems.push('has no assertion');
  if (/waitForTimeout/.test(code)) problems.push('uses waitForTimeout');
  if (/page\.locator\(|\$x\(|xpath=/.test(code)) problems.push('uses CSS or XPath locators');
  if (/\.only\(/.test(code)) problems.push('contains test.only');
  return { ok: problems.length === 0, problems };
}

/** Removes ``` fences that chat models like to add. */
export function stripCodeFences(text: string): string {
  return text.replace(/^```[a-z]*\n/i, '').replace(/\n```\s*$/, '\n');
}

export async function generateTestFile(
  provider: LlmProvider,
  page: Page,
  goal: string,
  needsLogin = false,
): Promise<string> {
  const model = await extractPageModel(page);
  const raw = await provider.complete({
    task: 'generate-test',
    system: SYSTEM_PROMPT,
    prompt: generateTestPrompt(model, goal, needsLogin),
  });
  const code = stripCodeFences(raw);
  const verdict = validateGeneratedTest(code);
  if (!verdict.ok) throw new Error(`Generated test rejected: ${verdict.problems.join('; ')}`);
  return code.endsWith('\n') ? code : `${code}\n`;
}
