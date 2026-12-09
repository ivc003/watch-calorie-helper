import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarRange,
  ChartLine,
  Database,
  FlaskConical,
  GripVertical,
  KeyRound,
  Lock,
  MoonStar,
  Salad,
  Scale,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useApplyTheme } from '../app/useTheme';
import welcomeImg from '../../docs/screenshots/onboarding-welcome.png';
import goalImg from '../../docs/screenshots/onboarding-goal.png';
import quizImg from '../../docs/screenshots/quiz-cuisines.png';
import planDragImg from '../../docs/screenshots/plan-drag.png';
import sheetImg from '../../docs/screenshots/recipe-sheet.png';
import todayImg from '../../docs/screenshots/today.png';
import timelineImg from '../../docs/screenshots/progress-timeline.png';
import actualImg from '../../docs/screenshots/progress-actual.png';
import mobileTodayImg from '../../docs/screenshots/mobile-today.png';
import mobilePlanImg from '../../docs/screenshots/mobile-plan.png';

const REPO = 'https://github.com/ivc003/watch-calorie-helper';
const APP = './app/';

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className="mx-auto max-w-[1100px] px-5 py-16 md:py-24"
    >
      <p className="text-[15px] font-semibold text-blue-text">{eyebrow}</p>
      <h2 id={`${id}-h`} className="title-1 mt-1 max-w-3xl md:text-[44px] md:leading-[1.08]">
        {title}
      </h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Shot({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`w-full rounded-card border border-separator bg-card shadow-card ${className}`}
    />
  );
}

const STEPS: { title: string; body: ReactNode; img: string; alt: string }[] = [
  {
    title: 'Start, or try the sample',
    body: (
      <>
        Open the app and tap <strong>Get started</strong>. In a hurry?{' '}
        <strong>Try with sample data</strong> loads a demo user with a full week of meals and five
        weeks of weigh-ins, so every chart is live immediately.
      </>
    ),
    img: welcomeImg,
    alt: 'WATCH welcome screen with Get started and Try with sample data buttons',
  },
  {
    title: 'Tell it about your body and goal',
    body: 'Height, weight, age, sex and activity level, then a target weight and pace. The daily calorie target and goal date update live, and friendly banners explain any safety rail that kicks in.',
    img: goalImg,
    alt: 'Goal step showing a 1,650 kcal daily target and a projected goal date',
  },
  {
    title: 'Answer a 1-minute food quiz',
    body: 'Diet, allergies, dislikes, favourite cuisines, spice, cooking time, skill, budget, snacks and meal prep. Diet and allergies are hard filters; the rest score the recipes.',
    img: quizImg,
    alt: 'Quiz question asking which cuisines you love, with Chinese, Thai, Indian and Japanese selected',
  },
  {
    title: 'Shape your week of meals',
    body: 'A 7-day plan with three options for every meal. Drag a card to another day to swap (mouse, touch or keyboard), drop in suggestions, or tap a card to switch options and read the recipe with USDA nutrition.',
    img: planDragImg,
    alt: 'Plan grid mid-drag: a dinner card lifted over another day, with day totals under each column',
  },
  {
    title: 'Follow the day and log your weight',
    body: 'Today shows the calorie ring, macros and the day’s meals. Progress projects your timeline, and every weigh-in feeds a smoothed trend that tells you if you are ahead, on track or behind.',
    img: actualImg,
    alt: 'Actual vs projected chart with logged weigh-ins, a trend line, the projection and an On track status',
  },
];

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: ShieldCheck,
    title: 'Safe targets',
    body: 'Mifflin-St Jeor BMR, activity factors, calorie floors, a 25% deficit cap and a BMI ≥ 18.5 goal check.',
  },
  {
    icon: CalendarRange,
    title: 'Realistic timeline',
    body: 'A week-by-week simulation that slows down as you get lighter, with phases and milestone dates.',
  },
  {
    icon: Salad,
    title: '54 original recipes',
    body: 'Chinese, Thai and Indian first, plus Japanese, Korean, Vietnamese, Mediterranean, Mexican and American.',
  },
  {
    icon: GripVertical,
    title: 'Drag-and-drop plan',
    body: 'Swap days within a meal row with mouse, touch or keyboard. Three options for every meal.',
  },
  {
    icon: ChartLine,
    title: 'Progress you can trust',
    body: 'Trend weight smooths daily water swings; status compares it to your projection.',
  },
  {
    icon: Database,
    title: 'USDA nutrition',
    body: 'Every ingredient pinned to USDA FoodData Central, with a link to its entry.',
  },
  {
    icon: Lock,
    title: 'Private by default',
    body: 'No account, no server. Data stays in your browser, with JSON export and import.',
  },
  {
    icon: MoonStar,
    title: 'Light and dark',
    body: 'Follows your system theme, respects reduced motion, and meets WCAG AA contrast.',
  },
  {
    icon: Smartphone,
    title: 'Phone to desktop',
    body: 'A bottom tab bar and swipeable days on phones; a full week grid on desktop.',
  },
];

const MATH: { term: string; def: string }[] = [
  {
    term: 'BMR (Mifflin-St Jeor)',
    def: '10 × kg + 6.25 × cm − 5 × age + 5 (men) or − 161 (women); −78 if you prefer not to say.',
  },
  { term: 'Daily burn', def: 'BMR × 1.2, 1.375, 1.55, 1.725 or 1.9 depending on activity.' },
  { term: 'Calorie target', def: 'Pace is 0.25–0.75% of body weight per week; 1 kg ≈ 7,700 kcal.' },
  {
    term: 'Safety rails',
    def: 'Never below 1,200 / 1,500 / 1,350 kcal, deficit ≤ 25% of burn, goal BMI ≥ 18.5, ages 18–80. If a rail slows you down, the timeline gets longer and the app says so.',
  },
  {
    term: 'Macros',
    def: 'Protein 1.6 g/kg (1.2 to maintain), fat 27% of calories, carbs the rest, fiber 14 g per 1,000 kcal.',
  },
  {
    term: 'Projection',
    def: 'Each week, weight changes by (target − burn at that weight) × 7 ÷ 7,700. Burn is recalculated weekly, so the curve flattens.',
  },
  {
    term: 'Trend weight',
    def: 'Exponential moving average (α = 0.1) with missing days interpolated; ±1% band for “on track”.',
  },
];

const HOSTING: { name: string; body: string }[] = [
  {
    name: 'GitHub Pages (used)',
    body: 'Free, static, and deployed by GitHub Actions on every push. Perfect when all data is baked in at build time and nothing needs a server.',
  },
  {
    name: 'Netlify, Vercel, Cloudflare Pages',
    body: 'The same static model, plus preview deploys for every pull request and edge caching.',
  },
  {
    name: 'Cloudflare Workers or Vercel Functions',
    body: 'A small serverless proxy could keep the USDA key secret and allow live ingredient search.',
  },
  {
    name: 'Render or Fly.io',
    body: 'A full backend with a database. Free tiers may sleep, so the first request can be slow.',
  },
  {
    name: 'Supabase or Firebase',
    body: 'Accounts and sync across devices, at the cost of asking users to log in.',
  },
];

const STACK = [
  'Vite (multi-page)',
  'React 18 + TypeScript',
  'Tailwind CSS',
  'Zustand (persisted)',
  'React Router (hash)',
  'Recharts',
  '@dnd-kit',
  'lucide-react',
  'Vitest',
  'Playwright + axe-core',
  'Python + uv (data pipeline)',
  'GitHub Actions',
];

const FUTURE = [
  'Checking off eaten meals and daily calorie logging',
  'Adaptive TDEE learned from your logged weight',
  'Grocery list',
  'Live USDA search through a serverless proxy',
  'Installable offline app (PWA)',
  'Shareable plan links',
  'Apple Health / CSV import',
];

export function Landing() {
  useApplyTheme('system');
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-30 border-b border-separator">
        <nav
          aria-label="Page"
          className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-4 px-5"
        >
          <a href="#top" className="flex items-center gap-2 font-bold">
            <Logo />
            <span className="text-[19px] tracking-tight">WATCH</span>
          </a>
          <div className="flex items-center gap-1 text-[15px]">
            <a
              href="#how"
              className="hidden rounded-full px-3 py-2 text-text-2 hover:text-text sm:inline"
            >
              How to use
            </a>
            <a
              href="#math"
              className="hidden rounded-full px-3 py-2 text-text-2 hover:text-text sm:inline"
            >
              The math
            </a>
            <a
              href={REPO}
              className="hidden rounded-full px-3 py-2 text-text-2 hover:text-text md:inline"
            >
              GitHub
            </a>
            <a
              href={APP}
              className="press ml-1 rounded-full bg-blue px-4 py-2 font-semibold text-white"
            >
              Launch app
            </a>
          </div>
        </nav>
      </header>

      <main id="main" className="overflow-x-clip">
        {/* 1. Hero */}
        <section id="top" className="mx-auto max-w-[1100px] px-5 pb-10 pt-14 text-center md:pt-24">
          <div className="mx-auto w-fit">
            <Logo size={72} />
          </div>
          <h1 className="mx-auto mt-6 max-w-4xl text-[40px] font-bold leading-[1.05] tracking-tight md:text-[64px]">
            WATCH: Weight, Activity Tracker &amp; Calorie Helper
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-[19px] text-text-2 md:text-[22px]">
            Tell it your body, goal and tastes. It works out a safe calorie target, a realistic
            timeline, and a week of meals you will actually want to eat.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={APP}
              className="press inline-flex min-h-13 items-center gap-2 rounded-full bg-blue px-7 text-[17px] font-semibold text-white shadow-card"
            >
              Launch the app <ArrowRight size={18} aria-hidden />
            </a>
            <a
              href={REPO}
              className="press inline-flex min-h-13 items-center gap-2 rounded-full bg-fill px-7 text-[17px] font-semibold"
            >
              View on GitHub
            </a>
          </div>
          <p className="mt-4 text-[15px] text-text-2">
            Free, no account, runs entirely in your browser.{' '}
            <span className="inline-flex items-center gap-1">
              <FlaskConical size={14} aria-hidden /> Try it instantly with sample data.
            </span>
          </p>
          <div className="relative mx-auto mt-12 max-w-[1000px]">
            <Shot
              src={todayImg}
              alt="The Today tab on desktop: calorie ring, macro bars, calories by meal and the day’s meals"
            />
            <img
              src={mobilePlanImg}
              alt="The Plan tab on a phone, with one swipeable column per day"
              loading="lazy"
              className="absolute -bottom-8 -right-2 hidden w-[22%] rounded-[28px] border-4 border-card shadow-lift sm:block md:-right-8"
            />
          </div>
        </section>

        {/* 2. The problem */}
        <Section
          id="problem"
          eyebrow="The problem"
          title="Calorie apps make you log everything. They never tell you what to eat, or how long it will take."
        >
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Scale,
                title: 'Logging is not a plan',
                body: 'Counting what you already ate does not answer “what should I cook tonight?”',
              },
              {
                icon: CalendarRange,
                title: 'Timelines are guesses',
                body: 'Straight-line “lose 1 lb a week” promises ignore that your burn drops as you lose weight.',
              },
              {
                icon: Salad,
                title: 'Generic meal plans',
                body: 'Most plans ignore your allergies, cuisines and budget, so they are abandoned by day three.',
              },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-card bg-card p-6 shadow-card">
                <Icon className="text-blue-text" aria-hidden />
                <h3 className="title-3 mt-3">{title}</h3>
                <p className="mt-2 text-text-2">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-[19px]">
            <strong>WATCH plans the meals and the timeline</strong> from your body, goal and tastes,
            then shows you whether real life is keeping up.
          </p>
        </Section>

        {/* 3. How to use */}
        <div className="bg-card">
          <Section id="how" eyebrow="How to use it" title="Five steps, about two minutes.">
            <ol className="space-y-16 md:space-y-24">
              {STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className="grid items-center gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12"
                >
                  <div className={i % 2 ? 'md:order-2' : ''}>
                    <span className="flex size-10 items-center justify-center rounded-full bg-blue text-[17px] font-bold text-white">
                      {i + 1}
                    </span>
                    <h3 className="title-2 mt-4">{s.title}</h3>
                    <p className="mt-3 text-[17px] text-text-2">{s.body}</p>
                  </div>
                  <Shot src={s.img} alt={s.alt} />
                </li>
              ))}
            </ol>
            <div className="mt-16 grid gap-5 md:grid-cols-2">
              <figure>
                <Shot
                  src={sheetImg}
                  alt="Recipe sheet with three options, nutrition per serving and for your portion, and ingredients"
                />
                <figcaption className="mt-2 text-[15px] text-text-2">
                  Every card opens a recipe sheet: three options, per-serving and portion nutrition,
                  ingredients linked to USDA, steps, and “Move to…”.
                </figcaption>
              </figure>
              <figure>
                <Shot
                  src={timelineImg}
                  alt="Transformation timeline: projected weight curve with phase bands and milestones"
                />
                <figcaption className="mt-2 text-[15px] text-text-2">
                  The transformation timeline: adjustment, steady progress, fine-tuning and
                  maintenance, with milestone dates.
                </figcaption>
              </figure>
            </div>
          </Section>
        </div>

        {/* 4. Features */}
        <Section id="features" eyebrow="Features" title="Everything in one calm, private app.">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-card bg-card p-5 shadow-card">
                <span className="flex size-10 items-center justify-center rounded-full bg-blue/10 text-blue-text">
                  <Icon size={20} aria-hidden />
                </span>
                <h3 className="mt-3 text-[17px] font-semibold">{title}</h3>
                <p className="mt-1 text-[15px] text-text-2">{body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid items-end gap-5 sm:grid-cols-[1fr_auto]">
            <p className="text-[17px] text-text-2">
              Designed for a 375 px phone and a 1440 px desktop alike. On phones the Plan grid
              becomes swipeable days and navigation moves to a bottom tab bar.
            </p>
            <img
              src={mobileTodayImg}
              alt="The Today tab on a phone"
              loading="lazy"
              className="mx-auto w-48 rounded-[28px] border-4 border-card shadow-lift"
            />
          </div>
        </Section>

        {/* 5. How the numbers work */}
        <div className="bg-card">
          <Section
            id="math"
            eyebrow="How the numbers work"
            title="Published formulas, sensible guard rails."
          >
            <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
              {MATH.map((m) => (
                <div key={m.term}>
                  <dt className="font-semibold">{m.term}</dt>
                  <dd className="mt-1 text-text-2">{m.def}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 text-[15px] text-text-2">
              Every formula is unit-tested (125 Vitest tests), including the reference case: a
              30-year-old man, 80 kg and 180 cm, has a BMR of exactly 1,780 kcal.
            </p>
          </Section>
        </div>

        {/* 6. Data source */}
        <Section
          id="data"
          eyebrow="Data source"
          title="USDA FoodData Central, fetched once at build time."
        >
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Database,
                title: 'One trusted source',
                body: 'All 107 ingredients are pinned to FoodData Central entries (Foundation and SR Legacy first), matched to the state they are weighed in: cooked rice, drained beans, raw meat.',
              },
              {
                icon: KeyRound,
                title: 'No key in the browser',
                body: 'GitHub Pages is static, so any API key in the page would be public. A Python script uses the key on the developer’s machine and commits the results instead.',
              },
              {
                icon: BookOpenCheck,
                title: 'Quota-proof and reproducible',
                body: 'Raw USDA responses are cached in the repo, so builds never call the API, never hit a rate limit, and always produce the same numbers.',
              },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-card bg-card p-6 shadow-card">
                <Icon className="text-blue-text" aria-hidden />
                <h3 className="title-3 mt-3">{title}</h3>
                <p className="mt-2 text-text-2">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[15px] text-text-2">
            Nutrition data:{' '}
            <a
              href="https://fdc.nal.usda.gov/"
              className="text-blue-text underline underline-offset-2"
            >
              USDA FoodData Central
            </a>{' '}
            (public domain, CC0). The build script validates every recipe’s calories against
            4·protein + 4·carbs + 9·fat.
          </p>
        </Section>

        {/* 7. Hosting & alternatives */}
        <div className="bg-card">
          <Section
            id="hosting"
            eyebrow="Hosting & alternatives"
            title="Why GitHub Pages, and what else would work."
          >
            <ul className="divide-y divide-separator">
              {HOSTING.map((h) => (
                <li
                  key={h.name}
                  className="grid gap-1 py-4 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-8"
                >
                  <p className="font-semibold">{h.name}</p>
                  <p className="text-text-2">{h.body}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        {/* 8. Built with */}
        <Section id="stack" eyebrow="Built with" title="A modern, fully static stack.">
          <ul className="flex flex-wrap gap-2">
            {STACK.map((s) => (
              <li
                key={s}
                className="rounded-full border border-separator bg-card px-4 py-2 text-[15px]"
              >
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-3xl text-text-2">
            Built with{' '}
            <a
              href="https://claude.com/claude-code"
              className="text-blue-text underline underline-offset-2"
            >
              Claude Code
            </a>{' '}
            as a DSC 190 final project, one small commit at a time. Design language inspired by
            Apple’s Human Interface Guidelines: system fonts, frosted glass and rounded cards, with
            no Apple logos or proprietary assets.
          </p>
        </Section>

        {/* 9. Limitations & disclaimer */}
        <div className="bg-card">
          <Section
            id="limits"
            eyebrow="Limitations & disclaimer"
            title="Estimates, not medical advice."
          >
            <div className="grid gap-8 md:grid-cols-2">
              <div className="space-y-3 text-[17px] text-text-2">
                <p>
                  WATCH is designed for healthy adults aged 18 to 80. Formulas estimate averages;
                  your real burn can differ by 10% or more, which is why the trend line and re-plan
                  button exist.
                </p>
                <p>
                  It is not a substitute for a doctor or registered dietitian. If you are pregnant,
                  have a medical condition, a history of disordered eating, or take medication that
                  affects weight, please get professional advice first.
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Future work</h3>
                <ul className="mt-3 space-y-2 text-text-2">
                  {FUTURE.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span aria-hidden className="text-blue-text">
                        •
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Section>
        </div>

        <section className="mx-auto max-w-[1100px] px-5 py-20 text-center">
          <h2 className="title-1 md:text-[44px]">Ready to see your plan?</h2>
          <a
            href={APP}
            className="press mt-6 inline-flex min-h-13 items-center gap-2 rounded-full bg-blue px-7 text-[17px] font-semibold text-white shadow-card"
          >
            Launch the app <ArrowRight size={18} aria-hidden />
          </a>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="border-t border-separator">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-4 px-5 py-8 text-[15px] text-text-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="font-semibold text-text">WATCH</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <a href={APP} className="underline underline-offset-2 hover:text-text">
              Launch the app
            </a>
            <a href={REPO} className="underline underline-offset-2 hover:text-text">
              Source on GitHub
            </a>
            <a
              href="https://fdc.nal.usda.gov/"
              className="underline underline-offset-2 hover:text-text"
            >
              Nutrition data: USDA FoodData Central (public domain)
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}
