# Using Playwright MCP with this repo

MCP (Model Context Protocol) lets an AI agent use tools. The **Playwright MCP server**
(`@playwright/mcp`) gives the agent a real browser: it can open pages, read them, click,
type and check results. In this repo we use it to **explore the demo shop and draft tests**.

## 1. Setup

The file `.mcp.json` in the repo root already has the server config:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "@playwright/mcp@latest",
        "--headless",
        "--isolated",
        "--viewport-size=1280,720",
        "--test-id-attribute=data-testid",
        "--allowed-origins=http://127.0.0.1:3100",
        "--output-dir=reports/mcp"
      ]
    }
  }
}
```

What the options do:

| Option                | Why                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------- |
| `--headless`          | No browser window. Good for servers and CI-like runs. Remove it to watch the agent. |
| `--isolated`          | Fresh browser profile in memory. No cookies or logins are kept.                     |
| `--viewport-size`     | Same screen size every time, so results are repeatable.                             |
| `--test-id-attribute` | Makes the agent understand our `data-testid` attributes.                            |
| `--allowed-origins`   | The browser may only call the local shop. Safer for an AI agent.                    |
| `--output-dir`        | Saves MCP files (snapshots, traces) in `reports/mcp`, which git ignores.            |

Any MCP client can use this file. In Cursor or Claude Code, open the repo and enable the
`playwright` server. For other clients, copy the `command` and `args` into the client settings.

## 2. Start the shop

```bash
npm start        # shop runs at http://127.0.0.1:3100
```

## 3. Explore and draft tests

Give the agent a clear job. Good prompts name the page, the user, and the output rules:

> Open http://127.0.0.1:3100/login.html. Log in as `demo` / `demo123`. Explore the product list,
> cart and checkout. List risky behaviours a tester should check. Then write Playwright tests in
> TypeScript for them. Use `getByRole`, `getByLabel` or `getByTestId` only. No `waitForTimeout`.
> Import `test` and `expect` from `src/fixtures/index.ts`.

The agent uses MCP tools such as `browser_navigate`, `browser_snapshot`, `browser_click` and
`browser_type`. The **snapshot** is a text view of the page (the accessibility tree), so it is
fast and does not need screenshots.

## 4. Review before you keep it

AI-written tests are drafts. Before saving a test to `tests/generated/`:

1. Run it: `npx playwright test tests/generated/my-test.spec.ts`
2. Check that the assertions are real (they check a result, not just "page opened").
3. Replace weak locators with role / label / test id.
4. Add a tag like `@mcp`, and make sure it passes 3 times in a row.

See `tests/generated/mcp-*.spec.ts` for two reviewed examples with the prompts that made them.

## 5. The script version (works without a chat agent)

`npm run ai:generate` does a small version of the same idea in code:

1. Open each shop page with Playwright.
2. Build a **page model** (a short JSON list of links, fields and buttons).
3. Send the model and a goal to an **LLM provider**.
4. Check the answer with simple rules (`validateGeneratedTest`) and save it.

By default the provider is a **mock** with fixed rules, so the output never changes and CI
needs no API key. To use a real model:

```bash
LLM_PROVIDER=openai OPENAI_API_KEY=your-key npm run ai:generate
```

To add another provider, implement the `LlmProvider` interface in `src/ai/llm.ts`
(one method: `complete`).

`npm run ai:check` makes no changes. It fails if `tests/generated/*.generated.spec.ts` is
different from what the generator makes today. CI runs it.

## 6. Self-healing locators

When a button is renamed, a test can fail only because of the old locator. `SelfHealingLocator`
(`src/ai/selfHealing.ts`) tries the normal locator first. If it finds nothing, it asks the LLM
provider for a new one, using the page model and a plain-English intent such as
`"login submit button"`.

Safety rules:

- The new locator must match **exactly one** element.
- Every heal is saved to a report (`reports/healing.json`) so a human can fix the real locator.
- If nothing safe is found, the test fails with a clear message.

## Safety notes

- Keep `--allowed-origins` limited to your own test site.
- Never put API keys in `.mcp.json` or in the repo. Use environment variables.
- Do not point MCP at real customer data.
