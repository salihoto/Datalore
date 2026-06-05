#!/usr/bin/env node
// Usage: node inspect.mjs <url> [outPng]
//   Optional env: OM_EMAIL, OM_PASSWORD (basic-auth credentials)
// Prints visible page text, console messages, request failures to stdout.
// Saves a fullpage screenshot to outPng (default /tmp/inspect.png).
//
// Resolves `playwright` from /Users/soto/src/openmetadata-reference/openmetadata-ui/.../node_modules
import { createRequire } from 'node:module';

const refRequire = createRequire(
  '/Users/soto/src/openmetadata-reference/openmetadata-ui/src/main/resources/ui/package.json'
);
const { chromium } = refRequire('playwright');

const url = process.argv[2];
const out = process.argv[3] ?? '/tmp/inspect.png';
const email = process.env.OM_EMAIL ?? 'admin@open-metadata.org';
const password = process.env.OM_PASSWORD ?? 'admin';
const noLogin = process.env.NO_LOGIN === '1';

if (!url) {
  console.error('usage: inspect.mjs <url> [outPng]');
  process.exit(2);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();

const events = [];
page.on('console', (m) =>
  events.push(`[console.${m.type()}] ${m.text()}`)
);
page.on('pageerror', (e) => events.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) =>
  events.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`)
);
page.on('response', (r) => {
  if (r.status() >= 400) {
    events.push(`[http ${r.status()}] ${r.request().method()} ${r.url()}`);
  }
});

// Pre-seed token for datalore-ui so we land on the authenticated route
const isDatalore = url.includes(':3001');
if (isDatalore && !noLogin) {
  await ctx.addInitScript({
    content: `try { localStorage.setItem('datalore.token', ${JSON.stringify(
      'eyJraWQiOiJHYjM4OWEtOWY3Ni1nZGpzLWE5MmotMDI0MmJrOTQzNTYiLCJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsImlzQm90IjpmYWxzZSwiaXNzIjoib3Blbi1tZXRhZGF0YS5vcmciLCJpYXQiOjE2NjM5Mzg0NjIsImVtYWlsIjoiYWRtaW5Ab3Blbm1ldGFkYXRhLm9yZyJ9.tS8um_5DKu7HgzGBzS1VTA5uUjKWOCU0B_j08WXBiEC0mr0zNREkqVfwFDD-d24HlNEbrqioLsBuFRiwIWKc1m_ZlVQbG7P36RUxhuv2vbSp80FKyNM-Tj93FDzq91jsyNmsQhyNv_fNr3TXfzzSPjHt8Go0FMMP66weoKMgW2PbXlhVKwEuXUHyakLLzewm9UMeQaEiRzhiTMU3UkLXcKbYEJJvfNFcLwSl9W8JCO_l0Yj3ud-qt_nQYEZwqW6u5nfdQllN133iikV4fM5QZsMCnm8Rq1mvLR0y9bmJiD7fwM1tmJ791TUWqmKaTnP49U493VanKpUAfzIiOiIbhg'
    )}); localStorage.setItem('datalore.user', JSON.stringify({ name: 'admin', email: 'admin@open-metadata.org', isAdmin: true })); } catch {}`,
  });
}

await page.goto(url, { waitUntil: 'domcontentloaded' });

async function tryLogin() {
  // Detect any signin page
  const passwordInput = page.locator('input[type=password]').first();
  const visible = await passwordInput.isVisible().catch(() => false);
  if (!visible) return false;

  const emailInput = page
    .locator('input[type=email], input[name=email], input[id*=email]')
    .first();
  await emailInput.fill(email);
  await passwordInput.fill(password);

  const submit = page
    .locator(
      'button[type=submit], button:has-text("Sign In"), button:has-text("Login"), button:has-text("Log in")'
    )
    .first();
  await submit.click();
  await page
    .waitForLoadState('networkidle', { timeout: 10_000 })
    .catch(() => {});

  return true;
}

if (!noLogin) await tryLogin();
// Re-navigate to the originally requested URL in case login redirected us
if (page.url() !== url) {
  await page
    .goto(url, { waitUntil: 'networkidle', timeout: 15_000 })
    .catch(() => {});
}
await page
  .waitForLoadState('networkidle', { timeout: 10_000 })
  .catch(() => {});

await page.screenshot({ path: out, fullPage: true });

const text = await page.evaluate(() => document.body.innerText ?? '');
const buttons = await page.evaluate(() =>
  Array.from(
    document.querySelectorAll(
      'button, [role=button], a[href], [role=menuitem], [data-testid]'
    )
  )
    .slice(0, 200)
    .map((el) => ({
      tag: el.tagName.toLowerCase(),
      text: (el.innerText ?? '').trim().slice(0, 80),
      testId: el.getAttribute('data-testid'),
      href: el.getAttribute('href'),
    }))
    .filter((x) => x.text || x.testId)
);

console.log('=== url ===');
console.log(page.url());
console.log('\n=== visible text ===');
console.log(text.slice(0, 6000));
console.log('\n=== interactive elements (buttons / links / [data-testid]) ===');
for (const b of buttons) {
  const id = b.testId ? ` data-testid="${b.testId}"` : '';
  const href = b.href ? ` href="${b.href}"` : '';
  console.log(`<${b.tag}${id}${href}>  ${b.text}`);
}
console.log('\n=== events ===');
console.log(events.join('\n'));
console.log(`\n=== screenshot saved to ${out} ===`);

await browser.close();
