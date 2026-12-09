/**
 * Accessibility audit with axe-core on every screen, light and dark.
 *   npm run a11y     (builds, starts `vite preview`, exits non-zero on serious/critical issues)
 */
import { spawn, spawnSync } from 'node:child_process';
import AxeBuilder from '@axe-core/playwright';
import { chromium, type Page } from 'playwright';

const PORT = 4174;
const BASE = `http://localhost:${PORT}/watch-calorie-helper`;
const APP = `${BASE}/app/`;

const SCREENS: { name: string; open: (p: Page) => Promise<void> }[] = [
  { name: 'landing', open: (p) => p.goto(`${BASE}/`).then(() => undefined) },
  { name: 'welcome', open: (p) => p.goto(`${APP}#/welcome`).then(() => undefined) },
  {
    name: 'body',
    open: async (p) => {
      await p.goto(`${APP}#/welcome`);
      await p.getByRole('button', { name: 'Get started' }).click();
    },
  },
  ...['today', 'plan', 'progress', 'profile'].map((route) => ({
    name: route,
    open: async (p: Page) => {
      await p.goto(`${APP}#/welcome`);
      await p.getByRole('button', { name: 'Try with sample data' }).click();
      await p.goto(`${APP}#/${route}`);
    },
  })),
  {
    name: 'recipe-sheet',
    open: async (p) => {
      await p.goto(`${APP}#/welcome`);
      await p.getByRole('button', { name: 'Try with sample data' }).click();
      await p.goto(`${APP}#/plan`);
      await p.locator('[aria-roledescription^="meal card"]').first().click();
      await p.getByRole('dialog').waitFor();
    },
  },
];

function waitForServer(url: string, ms = 20_000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () =>
      fetch(url)
        .then((r) => (r.ok ? resolve() : retry()))
        .catch(retry);
    const retry = () =>
      Date.now() - start > ms
        ? reject(new Error('preview server did not start'))
        : setTimeout(tick, 300);
    tick();
  });
}

async function main() {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    shell: true,
    stdio: 'ignore',
  });
  let serious = 0;
  try {
    await waitForServer(`${BASE}/`);
    const browser = await chromium.launch();
    for (const scheme of ['light', 'dark'] as const) {
      for (const s of SCREENS) {
        const ctx = await browser.newContext({
          colorScheme: scheme,
          reducedMotion: 'reduce',
          viewport: { width: 1280, height: 900 },
        });
        const page = await ctx.newPage();
        await s.open(page);
        await page.waitForTimeout(1200);
        const res = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();
        const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        serious += bad.length;
        const label = `${scheme.padEnd(5)} ${s.name.padEnd(13)}`;
        if (!res.violations.length)
          console.log(`✓ ${label} no violations (${res.passes.length} rules passed)`);
        for (const v of res.violations) {
          console.log(`✗ ${label} [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`);
          for (const n of v.nodes.slice(0, 3))
            console.log(`      ${n.target.join(' ')} ${n.failureSummary?.split('\n')[1] ?? ''}`);
        }
        await ctx.close();
      }
    }
    await browser.close();
  } finally {
    // Kill the whole tree (npx -> node vite). On Windows this must run before the shell exits,
    // otherwise the vite child is orphaned and keeps the port and Vite's preview lock.
    if (process.platform === 'win32' && server.pid) {
      spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.kill();
    }
  }
  console.log(
    serious ? `\n${serious} serious/critical issue(s)` : '\nNo serious or critical issues.',
  );
  process.exit(serious ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
