#!/usr/bin/env node
// Click a selector and screenshot the result to see if dropdowns open
import { createRequire } from 'node:module';

const refRequire = createRequire(
  '/Users/soto/src/openmetadata-reference/openmetadata-ui/src/main/resources/ui/package.json'
);
const { chromium } = refRequire('playwright');

const url = process.argv[2];
const selector = process.argv[3];
const out = process.argv[4] ?? '/tmp/click-check.png';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();

const events = [];
page.on('console', (m) => events.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => events.push(`[pageerror] ${e.message}`));

await page.goto(url, { waitUntil: 'domcontentloaded' });

// Try login if password input is visible
const pwd = page.locator('input[type=password]').first();
if (await pwd.isVisible().catch(() => false)) {
  await page
    .locator('input[type=email], input[name=email]')
    .first()
    .fill('admin@open-metadata.org');
  await pwd.fill('admin');
  await page.locator('button[type=submit]').first().click();
  await page
    .waitForLoadState('networkidle', { timeout: 10_000 })
    .catch(() => {});
}

await page
  .waitForLoadState('networkidle', { timeout: 5_000 })
  .catch(() => {});

console.log('=== url before click ===');
console.log(page.url());

const target = page.locator(selector).first();
const visible = await target.isVisible().catch(() => false);
console.log(`target visible: ${visible}`);
console.log(`target count: ${await page.locator(selector).count()}`);

if (visible) {
  await target.click();
  await page.waitForTimeout(500);
}

await page.screenshot({ path: out, fullPage: false });

const visibleMenus = await page.evaluate(() =>
  Array.from(
    document.querySelectorAll('[role=menu], [data-state=open], [data-radix-popper-content-wrapper]')
  )
    .slice(0, 20)
    .map((el) => ({
      role: el.getAttribute('role'),
      state: el.getAttribute('data-state'),
      text: (el.innerText ?? '').slice(0, 200),
    }))
);

console.log('\n=== open menus / popovers after click ===');
console.log(JSON.stringify(visibleMenus, null, 2));
console.log('\n=== console events ===');
console.log(events.slice(-30).join('\n'));

await browser.close();
