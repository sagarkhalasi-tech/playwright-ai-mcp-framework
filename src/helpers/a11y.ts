import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export interface A11yViolation {
  id: string;
  impact: string | null | undefined;
  help: string;
  nodes: number;
}

/**
 * Runs axe-core on the current page against WCAG 2.0/2.1 A and AA rules.
 * Returns only serious and critical problems, in a short readable shape.
 */
export async function scanA11y(page: Page): Promise<A11yViolation[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length }));
}
