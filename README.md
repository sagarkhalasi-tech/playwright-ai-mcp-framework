# playwright-ai-mcp-framework

A complete **Playwright + TypeScript** test framework that shows how to use **AI and MCP** in
test automation. It tests a small **shop website that lives inside this repo**, so everything
runs on your computer (and in GitHub Actions) with **no internet and no API keys**.

![CI](https://github.com/sagarkhalasi-tech/playwright-ai-mcp-framework/actions/workflows/ci.yml/badge.svg)

## What is inside

| Part                      | What it does                                                                   |
| ------------------------- | ------------------------------------------------------------------------------ |
| **Demo shop** (`app/`)    | Express app with login, products, cart, checkout and a REST API                |
| **Framework** (`src/`)    | Page objects, fixtures, API client, test data builders, env config             |
| **Tests** (`tests/`)      | UI, API, accessibility (axe), visual, AI and generated tests                   |
| **AI test generator**     | Reads a page, asks an LLM for a test, checks the answer, saves it              |
| **Self-healing locators** | If a locator breaks, asks an LLM for a new one and logs the change             |
| **Mock LLM**              | A fake LLM with fixed rules. Same input, same output. CI needs no key          |
| **Playwright MCP**        | `.mcp.json` so an AI agent can explore the shop and draft tests                |
| **CI**                    | Lint, typecheck, smoke, full run, reports, traces and screenshots as artifacts |

## Quickstart

You need Node.js 20 or newer.

```bash
git clone https://github.com/sagarkhalasi-tech/playwright-ai-mcp-framework.git
cd playwright-ai-mcp-framework
npm ci
npx playwright install chromium

npm test              # run everything (the shop starts by itself)
npm run report        # open the HTML report
```

Other commands:

| Command                        | What it does                            |
| ------------------------------ | --------------------------------------- |
| `npm run test:smoke`           | Only tests tagged `@smoke` (fast)       |
| `npm run test:regression`      | Only tests tagged `@regression`         |
| `npm run test:ui` / `test:api` | One project only                        |
| `npm run test:a11y`            | Accessibility checks with axe           |
| `npm run test:visual`          | Screenshot comparison                   |
| `npm run test:visual:update`   | Save new screenshot baselines           |
| `npm run test:ai`              | Tests for the AI helpers                |
| `npm run test:generated`       | AI and MCP generated tests              |
| `npm run ai:generate`          | Make the generated tests again          |
| `npm run ai:check`             | Fail if generated tests are out of date |
| `npm start`                    | Start the shop at http://127.0.0.1:3100 |
| `npm run check`                | Lint, format check and typecheck        |

Demo login: `demo` / `demo123` (and `locked` / `locked123`, which is blocked).

## Framework architecture

```mermaid
flowchart LR
    subgraph Tests
        UI[UI tests]
        API[API tests]
        A11Y[Accessibility tests]
        VIS[Visual tests]
        GEN[Generated tests]
        AIT[AI helper tests]
    end

    subgraph Framework["Framework (src/)"]
        FIX[Fixtures]
        PO[Page objects]
        CL[API client]
        DATA[Data builders]
        ENV[Env config]
    end

    subgraph AI["AI layer (src/ai/)"]
        GENR[Test generator]
        HEAL[Self-healing locator]
        PROV{{LLM provider}}
        MOCK[Mock provider]
        REAL[OpenAI provider]
    end

    SHOP[(Demo shop<br/>Express + REST API)]
    MCP[Playwright MCP server<br/>+ AI agent]

    UI --> FIX
    API --> FIX
    A11Y --> FIX
    VIS --> FIX
    GEN --> FIX
    AIT --> GENR
    AIT --> HEAL
    FIX --> PO
    FIX --> CL
    FIX --> DATA
    ENV --> FIX
    PO --> SHOP
    CL --> SHOP
    GENR --> PROV
    HEAL --> PROV
    PROV --> MOCK
    PROV -.-> REAL
    MCP -->|explores| SHOP
    MCP -->|drafts| GEN
```

## Test flow

```mermaid
flowchart TD
    A([npm test]) --> B[Playwright reads playwright.config.ts]
    B --> C[webServer starts the demo shop]
    C --> D{Shop healthy?<br/>GET /api/health}
    D -- no --> X([Stop with error])
    D -- yes --> E[Run projects in parallel:<br/>ui, api, a11y, visual, ai, generated]
    E --> F[Fixture logs in through the API<br/>and gives each test its own cart]
    F --> G[Test uses page objects and data builders]
    G --> H{Passed?}
    H -- yes --> I[Next test]
    H -- no --> J{Retries left?}
    J -- yes --> K[Retry and record a trace]
    K --> G
    J -- no --> L[Save screenshot and video]
    I --> M[Write HTML, JUnit and JSON reports]
    L --> M
```

## CI flow

```mermaid
flowchart LR
    PR[Push or pull request] --> Q[Quality<br/>lint, format, typecheck,<br/>shop API tests]
    Q --> S[Smoke<br/>tests tagged @smoke]
    S --> E[Full run<br/>ai:check + all projects]
    E --> ART[(Artifacts)]
    ART --> R1[playwright-report<br/>HTML report]
    ART --> R2[test-results<br/>traces, screenshots, videos]
    ART --> R3[reports<br/>JUnit and JSON]
```

CI uses `LLM_PROVIDER=mock`, so it never needs a secret. Artifacts are saved even when tests fail.

## Folder structure

```text
.
├── app/                    Demo shop (Express server + plain HTML pages)
│   ├── server.ts           REST API and static pages
│   ├── store.ts            In-memory data (products, carts, orders)
│   └── public/             HTML, CSS, JS and fonts
├── src/
│   ├── config/env.ts       One place for settings (port, base URL, LLM provider)
│   ├── api/apiClient.ts    API client used by tests
│   ├── pages/              Page objects (Login, Products, Cart, Checkout)
│   ├── fixtures/           Custom test fixtures (pages, api, loggedInPage)
│   ├── data/builders.ts    Test data builders
│   ├── helpers/a11y.ts     axe accessibility helper
│   └── ai/                 LLM provider, mock, generator, self-healing locator
├── scripts/generate-tests.ts   AI test generator (run with npm run ai:generate)
├── tests/
│   ├── ui/                 Browser tests
│   ├── api/                REST API tests
│   ├── a11y/               axe accessibility tests
│   ├── visual/             Screenshot tests
│   ├── ai/                 Tests for the AI helpers
│   └── generated/          AI and MCP made tests
├── docs/mcp-guide.md       How to use Playwright MCP with an AI agent
├── .mcp.json               Playwright MCP server config
├── .github/workflows/ci.yml
└── playwright.config.ts
```

## Main ideas

- **Page objects** keep locators in one place. Tests read like short stories.
- **Fixtures** give each test what it needs: a page, an API client, or an already logged-in page.
- **Test isolation**: each login gets its own cart, so tests run in parallel without fighting.
- **Data builders** create test data with good defaults, so a test shows only what matters.
- **Tags**: `@smoke` is the fast set, `@regression` is the wider set, plus `@a11y`, `@visual`, `@mcp`, `@generated`.
- **Retries and evidence**: in CI each failed test is retried twice. Traces, screenshots and
  videos are saved for failures.
- **Visual tests** use bundled fonts, so screenshots match on every machine. Baselines are made
  on Linux Chromium. If you work on another system, run `npm run test:visual:update` there.

## AI and MCP

Read [docs/mcp-guide.md](docs/mcp-guide.md) for the full guide. Short version:

1. **MCP**: an AI agent uses `.mcp.json` to open the shop in a real browser, explore it, and
   draft tests. A human reviews them. Two examples are in `tests/generated/mcp-*.spec.ts`.
2. **Generator**: `npm run ai:generate` builds specs from page models through an LLM provider.
3. **Self-healing**: `SelfHealingLocator` finds a new locator when an old one breaks. It accepts
   only a locator that matches exactly one element, and it saves every change to a report.
4. **Mock provider**: the default. It makes tests fast, free and the same every time. To try a
   real model, set `LLM_PROVIDER=openai` and `OPENAI_API_KEY`.

## Lint and types

```bash
npm run lint        # ESLint with typescript-eslint
npm run format      # Prettier check
npm run typecheck   # TypeScript, no emit
```

## License

MIT
