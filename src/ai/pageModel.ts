import type { Page } from '@playwright/test';

/** A small, text-only picture of a page. This is what we send to the LLM. */
export interface PageElement {
  role: string;
  name: string;
  tag: string;
  testId?: string;
  disabled?: boolean;
  /** True when the element is inside a <form>. */
  inForm?: boolean;
}

export interface PageModel {
  url: string;
  title: string;
  elements: PageElement[];
}

/** Reads the interactive parts of the current page (links, buttons, fields, headings). */
export async function extractPageModel(page: Page): Promise<PageModel> {
  // tsx adds a small `__name` helper to functions; the browser does not have it. Define it.
  await page.evaluate('globalThis.__name = globalThis.__name || ((fn) => fn)');
  const elements = await page.evaluate(() => {
    const implicitRole = (el: Element): string => {
      const explicit = el.getAttribute('role');
      if (explicit) return explicit;
      const tag = el.tagName.toLowerCase();
      if (tag === 'a') return 'link';
      if (tag === 'button') return 'button';
      if (tag === 'select') return 'combobox';
      if (/^h[1-6]$/.test(tag)) return 'heading';
      if (tag === 'input') {
        const type = (el as HTMLInputElement).type;
        return type === 'checkbox' ? 'checkbox' : type === 'search' ? 'searchbox' : 'textbox';
      }
      return 'generic';
    };
    const nameOf = (el: Element): string => {
      const aria = el.getAttribute('aria-label');
      if (aria) return aria;
      const labels = (el as HTMLInputElement).labels;
      if (labels && labels.length) return (labels[0].textContent ?? '').trim();
      return ((el as HTMLElement).innerText ?? el.getAttribute('placeholder') ?? '').trim();
    };
    const nodes = Array.from(
      document.querySelectorAll('a[href], button, input, select, textarea, h1, h2, [role="alert"]'),
    );
    return nodes
      .filter((el) => el.checkVisibility())
      .map((el) => ({
        role: implicitRole(el),
        name: nameOf(el).replace(/\s+/g, ' '),
        tag: el.tagName.toLowerCase(),
        testId: el.getAttribute('data-testid') ?? undefined,
        disabled: (el as HTMLButtonElement).disabled || undefined,
        inForm: el.closest('form') !== null || undefined,
      }))
      .filter((el) => el.name || el.testId);
  });
  return { url: new URL(page.url()).pathname, title: await page.title(), elements };
}
