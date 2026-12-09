/**
 * AI-assisted test generator.
 *
 *   npm run ai:generate            writes tests/generated/*.generated.spec.ts
 *   npm run ai:check               makes no changes, fails if files are out of date (used in CI)
 *
 * It opens each page of the local shop, builds a small page model, asks the LLM provider
 * for a spec file, checks it with simple rules, and saves it. The default provider is the
 * deterministic mock, so no API key is needed.
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { once } from 'node:events';
import prettier from 'prettier';
import path from 'node:path';
import { generateTestFile } from '../src/ai/testGenerator.ts';
import { createProvider } from '../src/ai/llm.ts';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app/server.ts';

const TARGETS = [
  { file: 'login', url: '/login.html', goal: 'Log in to the shop', auth: false },
  { file: 'products', url: '/index.html', goal: 'Browse and search products', auth: false },
  { file: 'checkout', url: '/checkout.html', goal: 'Fill the checkout form', auth: true },
];

const check = process.argv.includes('--check');
// The script starts its own copy of the shop on a free port.
const server = createApp().listen(0, '127.0.0.1');
await once(server, 'listening');
const baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const provider = createProvider();
const outDir = path.resolve('tests/generated');

const browser = await chromium.launch();
let outOfDate = 0;
try {
  for (const target of TARGETS) {
    const context = await browser.newContext({ baseURL });
    if (target.auth) {
      const res = await context.request.post('/api/login', {
        data: { username: 'demo', password: 'demo123' },
      });
      const { token } = (await res.json()) as { token: string };
      await context.addInitScript((t) => localStorage.setItem('token', t), token);
    }
    const page = await context.newPage();
    await page.goto(target.url);
    await page.waitForLoadState('networkidle');
    const raw = await generateTestFile(provider, page, target.goal, target.auth);
    const file = path.join(outDir, `${target.file}.generated.spec.ts`);
    const options = (await prettier.resolveConfig(file)) ?? {};
    const code = await prettier.format(raw, { ...options, parser: 'typescript' });
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (check) {
      if (current !== code) {
        outOfDate += 1;
        console.error(`Out of date: ${path.relative('.', file)}`);
      }
    } else {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(file, code);
      console.log(`Wrote ${path.relative('.', file)} (provider: ${provider.name})`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (check) {
  if (outOfDate > 0) {
    console.error('Run "npm run ai:generate" and commit the result.');
    process.exit(1);
  }
  console.log('Generated tests are up to date.');
}
