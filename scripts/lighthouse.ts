/**
 * Lighthouse scores for the deployed site (SPEC M10 asks for accessibility ≥ 90).
 *   node --experimental-strip-types scripts/lighthouse.ts [baseUrl]
 * Chromium comes from Playwright and is driven over its remote-debugging port, which avoids
 * chrome-launcher's spawn problems on Windows.
 */
import lighthouse from 'lighthouse';
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'https://ivc003.github.io/watch-calorie-helper/';
const PORT = 9333;
const TARGETS = [
  { name: 'landing', url: BASE },
  { name: 'app', url: `${BASE}app/` },
];
const CATEGORIES = ['accessibility', 'performance', 'best-practices', 'seo'];

async function main() {
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
  let worstA11y = 100;
  try {
    for (const t of TARGETS) {
      for (const formFactor of ['desktop', 'mobile'] as const) {
        const result = await lighthouse(
          t.url,
          { port: PORT, output: 'json', logLevel: 'error', onlyCategories: CATEGORIES },
          formFactor === 'desktop'
            ? {
                extends: 'lighthouse:default',
                settings: {
                  formFactor: 'desktop',
                  screenEmulation: {
                    mobile: false,
                    width: 1350,
                    height: 940,
                    deviceScaleFactor: 1,
                    disabled: false,
                  },
                  throttlingMethod: 'simulate',
                },
              }
            : undefined,
        );
        if (!result) throw new Error(`no result for ${t.url}`);
        const { categories, audits } = result.lhr;
        if (result.lhr.runtimeError)
          console.log(
            `    runtime error: ${result.lhr.runtimeError.code} ${result.lhr.runtimeError.message}`,
          );
        const scores = CATEGORIES.map(
          (c) => `${categories[c].title} ${Math.round((categories[c].score ?? 0) * 100)}`,
        );
        const a11y = Math.round((categories.accessibility.score ?? 0) * 100);
        worstA11y = Math.min(worstA11y, a11y);
        console.log(`${t.name.padEnd(8)} ${formFactor.padEnd(8)} ${scores.join(' · ')}`);
        for (const ref of categories.accessibility.auditRefs) {
          const a = audits[ref.id];
          if (ref.weight > 0 && a.score !== null && a.score < 1)
            console.log(`    a11y: ${a.id} — ${a.title}`);
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(
    `\nLowest accessibility score: ${worstA11y}${worstA11y >= 90 ? ' (meets ≥ 90)' : ' (BELOW 90)'}`,
  );
  process.exit(worstA11y >= 90 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
