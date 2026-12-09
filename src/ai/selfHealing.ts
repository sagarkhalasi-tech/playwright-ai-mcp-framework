import type { Locator, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import type { LlmProvider } from './llm.ts';
import { extractPageModel } from './pageModel.ts';
import { healLocatorPrompt, SYSTEM_PROMPT } from './prompts.ts';

export type LocatorSpec =
  | { strategy: 'role'; role: string; name: string }
  | { strategy: 'label'; value: string }
  | { strategy: 'testId'; value: string }
  | { strategy: 'text'; value: string };

export interface HealEvent {
  intent: string;
  broken: LocatorSpec;
  healed: LocatorSpec;
  provider: string;
}

export function toLocator(page: Page, spec: LocatorSpec): Locator {
  switch (spec.strategy) {
    case 'role':
      // Role names come from the model, so the type is checked at run time.
      return page.getByRole(spec.role as Parameters<Page['getByRole']>[0], {
        name: spec.name,
        exact: true,
      });
    case 'label':
      return page.getByLabel(spec.value, { exact: true });
    case 'testId':
      return page.getByTestId(spec.value);
    case 'text':
      return page.getByText(spec.value, { exact: true });
  }
}

const describeSpec = (s: LocatorSpec) =>
  s.strategy === 'role' ? `getByRole(${s.role}, "${s.name}")` : `${s.strategy}("${s.value}")`;

function parseSpec(answer: string): LocatorSpec | undefined {
  try {
    const spec = JSON.parse(answer.replace(/^```[a-z]*\n|\n```$/g, '')) as LocatorSpec;
    return ['role', 'label', 'testId', 'text'].includes(spec.strategy) ? spec : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Self-healing locators.
 * 1. Try the normal locator. If it finds exactly one element, use it.
 * 2. If not, send a small model of the page to the LLM and ask for a new locator.
 * 3. Accept the answer only if it finds exactly one element. Save the change to a report,
 *    so a human can fix the real locator later. A heal never hides a bug silently.
 */
export class SelfHealingLocator {
  readonly events: HealEvent[] = [];

  constructor(
    private readonly page: Page,
    private readonly provider: LlmProvider,
    private readonly reportFile = 'reports/healing.json',
  ) {}

  async resolve(spec: LocatorSpec, intent: string): Promise<Locator> {
    const normal = toLocator(this.page, spec);
    if ((await normal.count()) === 1) return normal;

    const model = await extractPageModel(this.page);
    const answer = await this.provider.complete({
      task: 'heal-locator',
      system: SYSTEM_PROMPT,
      prompt: healLocatorPrompt(model, intent, describeSpec(spec)),
    });
    const healedSpec = parseSpec(answer);
    if (!healedSpec) throw new Error(`Could not heal locator for "${intent}": no usable answer`);

    const healed = toLocator(this.page, healedSpec);
    if ((await healed.count()) !== 1) {
      throw new Error(
        `Could not heal locator for "${intent}": suggestion ${describeSpec(healedSpec)} is not unique`,
      );
    }
    this.events.push({ intent, broken: spec, healed: healedSpec, provider: this.provider.name });
    this.save();
    return healed;
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.reportFile), { recursive: true });
    fs.writeFileSync(this.reportFile, `${JSON.stringify(this.events, null, 2)}\n`);
  }
}
