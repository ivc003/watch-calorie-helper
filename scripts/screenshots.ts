/**
 * Captures the screenshots used on the landing page.
 *   npm run screenshots            (builds, starts `vite preview`, writes docs/screenshots/*.png)
 *   npm run screenshots -- quiz    (only shots whose name contains "quiz")
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, type Locator, type Page } from 'playwright';

const PORT = 4173;
const BASE = `http://localhost:${PORT}/watch-calorie-helper`;
const APP = `${BASE}/app/`;
const OUT = 'docs/screenshots';

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

interface Shot {
  name: string;
  viewport: typeof DESKTOP;
  /** Navigate and arrange the page. */
  run: (page: Page) => Promise<void>;
  fullPage?: boolean;
  /** Capture just this element instead of the viewport. */
  target?: (page: Page) => Locator;
}

const card = (page: Page, heading: string) =>
  page.locator('div.rounded-card', { has: page.getByRole('heading', { name: heading }) }).first();

async function sampleAt(page: Page, route: string) {
  await loadSample(page);
  await page.goto(`${APP}#/${route}`);
  await page.waitForTimeout(1500);
}

const click = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).first().click();
/** Segmented controls and choice cards are radios. */
const pick = (page: Page, name: string | RegExp) =>
  page.getByRole('radio', { name }).first().click();

async function freshWelcome(page: Page) {
  await page.goto(APP);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${APP}#/welcome`);
  await page.reload();
  await page.getByRole('heading', { name: 'Welcome to WATCH' }).waitFor();
}

async function toGoal(page: Page) {
  await freshWelcome(page);
  await click(page, 'Get started');
  await page.getByRole('heading', { name: 'About you' }).waitFor();
  await pick(page, 'Female');
  await click(page, 'Continue');
  await pick(page, /Lightly active/);
  await click(page, 'Continue');
  await page.getByRole('heading', { name: 'Your goal' }).waitFor();
}

async function toQuiz(page: Page, question: number) {
  await toGoal(page);
  await click(page, 'Continue to food preferences');
  for (let i = 1; i < question; i++) await click(page, /^(Continue|None, continue)/);
  await page.waitForTimeout(400);
}

async function loadSample(page: Page) {
  await freshWelcome(page);
  await click(page, 'Try with sample data');
  await page.waitForURL(/#\/today/);
  await page.waitForTimeout(800);
}

const SHOTS: Shot[] = [
  { name: 'onboarding-welcome', viewport: DESKTOP, run: freshWelcome },
  { name: 'onboarding-goal', viewport: DESKTOP, run: toGoal },
  {
    name: 'quiz-diet',
    viewport: DESKTOP,
    run: (p) => toQuiz(p, 1),
  },
  {
    name: 'quiz-cuisines',
    viewport: DESKTOP,
    run: async (p) => {
      await toQuiz(p, 4);
      for (const c of ['Thai', 'Indian', 'Chinese', 'Japanese']) await click(p, c);
    },
  },
  { name: 'mobile-onboarding-welcome', viewport: MOBILE, run: freshWelcome },
  { name: 'mobile-onboarding-goal', viewport: MOBILE, run: toGoal },
  { name: 'mobile-quiz-diet', viewport: MOBILE, run: (p) => toQuiz(p, 1) },
  {
    name: 'mobile-quiz-allergies',
    viewport: MOBILE,
    run: async (p) => {
      await toQuiz(p, 2);
      await click(p, 'Peanut');
      await click(p, 'Shellfish');
    },
  },
  { name: 'today', viewport: DESKTOP, run: (p) => sampleAt(p, 'today') },
  { name: 'plan', viewport: DESKTOP, run: (p) => sampleAt(p, 'plan') },
  {
    name: 'recipe-sheet',
    viewport: DESKTOP,
    run: async (p) => {
      await sampleAt(p, 'plan');
      await p.locator('[aria-roledescription^="meal card"]').nth(14).click();
      await p.getByRole('dialog').waitFor();
      await p.waitForTimeout(500);
    },
  },
  {
    name: 'plan-drag',
    viewport: DESKTOP,
    run: async (p) => {
      await sampleAt(p, 'plan');
      // pick up Tuesday's dinner and hold it over Thursday's dinner (mid-drag)
      const cells = p.locator('[aria-roledescription^="meal card"]');
      const from = await cells.nth(2).boundingBox();
      const to = await cells.nth(10).boundingBox();
      if (!from || !to) throw new Error('cells not found');
      await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await p.mouse.down();
      await p.mouse.move(from.x + from.width / 2 + 20, from.y + from.height / 2 + 4, { steps: 4 });
      await p.mouse.move(to.x + to.width / 2 - 10, to.y + to.height / 2 - 14, { steps: 12 });
      await p.waitForTimeout(300);
    },
  },
  { name: 'progress-timeline', viewport: DESKTOP, run: (p) => sampleAt(p, 'progress') },
  {
    name: 'progress-actual',
    viewport: DESKTOP,
    run: (p) => sampleAt(p, 'progress'),
    target: (p) => card(p, 'Actual vs projected'),
  },
  { name: 'mobile-today', viewport: MOBILE, run: (p) => sampleAt(p, 'today') },
  { name: 'mobile-plan', viewport: MOBILE, run: (p) => sampleAt(p, 'plan') },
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
  const filter = process.argv[2];
  const shots = SHOTS.filter((s) => !filter || s.name.includes(filter));
  mkdirSync(OUT, { recursive: true });

  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    shell: true,
    stdio: 'ignore',
  });
  try {
    await waitForServer(`${BASE}/`);
    const browser = await chromium.launch();
    for (const shot of shots) {
      const ctx = await browser.newContext({
        viewport: shot.viewport,
        deviceScaleFactor: 2,
        colorScheme: 'light',
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      await shot.run(page);
      const file = `${OUT}/${shot.name}.png`;
      if (shot.target) await shot.target(page).screenshot({ path: file });
      else await page.screenshot({ path: file, fullPage: shot.fullPage ?? false });
      console.log(`✓ ${file}`);
      await ctx.close();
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
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
