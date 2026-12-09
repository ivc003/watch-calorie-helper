/**
 * Fresh-browser run-through of the deployed site (SPEC M10).
 *   node --experimental-strip-types scripts/qa-live.ts [baseUrl]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'https://ivc003.github.io/watch-calorie-helper/';
const OUT = 'test-results/qa-live';
const results: [string, boolean, string?][] = [];
const check = (name: string, ok: boolean, detail?: string) => {
  results.push([name, ok, detail]);
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  // Landing page
  const res = await page.goto(BASE);
  check('landing loads', res?.status() === 200, `HTTP ${res?.status()}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  check('landing title', (await page.title()).startsWith('WATCH'), await page.title());
  const imgs = await page
    .locator('img')
    .evaluateAll((els) => els.map((e) => (e as HTMLImageElement).getAttribute('src')));
  for (const src of imgs.slice(0, 20)) {
    const r = await page.request.get(new URL(src!, BASE).toString());
    if (!r.ok()) check(`screenshot ${src}`, false, `HTTP ${r.status()}`);
  }
  check('landing screenshots load', true, `${imgs.length} images`);
  const repo = await page.getByRole('link', { name: 'View on GitHub' }).getAttribute('href');
  check('repo link', repo === 'https://github.com/ivc003/watch-calorie-helper', repo ?? '');

  // Into the app, fresh storage
  await page
    .getByRole('link', { name: /Launch the app/ })
    .first()
    .click();
  await page.getByRole('heading', { name: 'Welcome to WATCH' }).waitFor();
  check('app opens on welcome in a fresh browser', page.url().endsWith('#/welcome'), page.url());
  await page.getByRole('button', { name: 'Try with sample data' }).click();
  await page.waitForURL(/#\/today/);

  for (const [tab, marker] of [
    ['Today', 'Calories by meal'],
    ['Plan', 'Shuffle week'],
    ['Progress', 'Actual vs projected'],
    ['Profile', 'About the math'],
  ] as const) {
    await page
      .getByRole('navigation', { name: 'Main' })
      .first()
      .getByRole('link', { name: tab })
      .click();
    const ok = await page
      .getByText(marker)
      .first()
      .waitFor({ timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    check(`${tab} tab renders`, ok);
    await page.screenshot({ path: `${OUT}/${tab.toLowerCase()}.png` });
  }
  const cells = await (async () => {
    await page.goto(`${BASE}app/#/plan`);
    return page.locator('[aria-roledescription^="meal card"]').count();
  })();
  check('plan grid has 28 cells (7 days × 4 rows)', cells === 28, String(cells));
  const charts = await (async () => {
    await page.goto(`${BASE}app/#/progress`);
    await page.getByText('Actual vs projected').waitFor();
    await page.waitForTimeout(1000);
    return page.locator('svg.recharts-surface').count();
  })();
  check('progress charts drawn', charts >= 3, `${charts} charts`);

  // Reload persists
  await page.reload();
  await page.getByText('Actual vs projected').waitFor();
  const persisted = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('watch-state') ?? '{}').state;
    return { onboarded: s?.onboarded, weights: s?.weights?.length, plan: !!s?.plan };
  });
  check(
    'reload keeps data',
    persisted.onboarded === true && persisted.weights > 20 && persisted.plan,
    JSON.stringify(persisted),
  );
  await page.goto(`${BASE}app/#/plan`);
  await page.reload();
  check(
    'deep-link refresh does not 404',
    (await page.locator('[aria-roledescription^="meal card"]').count()) === 28,
  );

  // Mobile
  const mobile = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    storageState: await ctx.storageState(),
  });
  const m = await mobile.newPage();
  for (const route of ['today', 'plan', 'progress']) {
    await m.goto(`${BASE}app/#/${route}`);
    await m.waitForTimeout(1500);
    const overflow = await m.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    check(`mobile ${route}: no horizontal overflow`, !overflow);
    await m.screenshot({ path: `${OUT}/mobile-${route}.png` });
  }
  const tabbar = await m.getByRole('navigation', { name: 'Main' }).last().isVisible();
  check('mobile bottom tab bar visible', tabbar);

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
