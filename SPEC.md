# WATCH — Weight, Activity Tracker & Calorie Helper

> **Build spec for Claude Code.** Save this file as `SPEC.md` in the repo root. It is the single source of truth for what to build and how to work.
>
> Placeholders resolved: GitHub user `ivc003`, repo `watch-calorie-helper`.
>
> - Repo: `https://github.com/ivc003/watch-calorie-helper`
> - Project page: `https://ivc003.github.io/watch-calorie-helper/`
> - App: `https://ivc003.github.io/watch-calorie-helper/app/`

---

## 0. Context & hard constraints

This is a final project for DSC 190 (Tools of the Trade), **web app option**. Due **Wed Dec 9, 2026** (late deadline Thu Dec 10). Grading requirements, all mandatory:

1. Solves a non-trivial problem.
2. Source code in a **public GitHub repo** with an **organic commit history** (many meaningful commits, not one big dump — see §11).
3. A **GitHub Pages page** that explains: what the tool is and what problem it solves; how to use it with examples **and screenshots**; a link to the repo; a link to the app.
4. The app is deployed and **stays reachable** until grades are submitted. It runs entirely in the browser on GitHub Pages. **No login** (avoids having to hand out credentials).

Time is short: favor a polished, working V1 over extra features. If a feature threatens the deadline, cut it and note it in "Future work".

### Working rules for Claude Code
- Work **only inside this repository folder**. Ask before installing anything globally or touching files outside the repo.
- **Never read, print, or commit `.env`.** The USDA key lives there; the nutrition script loads it itself.
- Before every commit run `git status` and stage files deliberately; do not blindly `git add -A`.
- Start in **plan mode**: read this spec, propose the milestone plan, and ask me only questions that block progress.
- Prove completion with evidence: show the test/build command output, and for UI work take a screenshot (Playwright) and look at it.
- Stop and wait for my review at the **checkpoints** in §12.

---

## 1. Product summary

WATCH turns a person's body stats, activity level, and goal into:
1. A **safe calorie and macro target**.
2. A **long-term transformation timeline**: projected weight curve, goal date, phases, and milestones.
3. A **7-day meal plan** with **at least 3 options for every breakfast, lunch, and dinner**, chosen from a recipe library scored against a **preference quiz**. Plan days are rearranged by **drag and drop**.
4. **Day-to-day views**: calorie ring, macro bars, and per-meal breakdown.
5. A **weight log** with an **actual-vs-projected chart**.

All nutrition numbers come from **one source: USDA FoodData Central (FDC)**. They are fetched once at build time by a Python script and shipped as static JSON. The browser never calls an API and never sees a key.

Design language: **Apple-inspired**. Clean, airy, rounded, frosted glass, smooth motion. **Do not** use Apple logos, trademarks, SF Symbols, or bundled SF Pro font files. Use the system font stack and `lucide-react` icons.

---

## 2. Tech stack (use exactly this unless blocked)

| Concern | Choice |
|---|---|
| Build | Vite, multi-page (landing page + app) |
| UI | React 18 + TypeScript (strict) |
| Styling | Tailwind CSS with design tokens as CSS variables |
| State | Zustand + `persist` middleware → `localStorage` (versioned schema) |
| Routing (app) | `react-router` **HashRouter**, so refreshes never 404 on Pages |
| Charts | Recharts; the calorie ring is a custom SVG component |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` (pointer, touch, and keyboard sensors) |
| Icons | `lucide-react` |
| Motion | CSS transitions; Framer Motion only if needed; respect `prefers-reduced-motion` |
| Unit tests | Vitest |
| Screenshots / smoke test | Playwright (dev dependency) |
| Data pipeline | Python 3.11+ run with **`uv run`** using PEP 723 inline script dependencies (`httpx`, `pyyaml`, `python-dotenv`) |
| CI/CD | GitHub Actions → `actions/deploy-pages` |
| Lint/format | ESLint + Prettier (keep config minimal) |

`vite.config.ts`: `base: '/watch-calorie-helper/'`. Rollup inputs: `index.html` (landing page) and `app/index.html` (the app).

### Repo layout
```
watch-calorie-helper/
├── SPEC.md                    # this file
├── CLAUDE.md                  # short agent notes (see §13)
├── README.md                  # summary + links (mirrors landing page essentials)
├── .gitignore                 # node_modules, dist, .env, .venv, playwright artifacts
├── .env.example               # USDA_API_KEY=your_key_here
├── .claude/settings.json      # permissions.deny: ["Read(./.env)"]
├── index.html                 # landing / project page (GitHub Pages "page")
├── app/index.html             # app entry
├── src/
│   ├── landing/               # landing page TSX/CSS (or plain HTML + CSS)
│   ├── app/                   # App shell, routes
│   ├── components/            # UI kit: Card, Button, SegmentedControl, Ring, Sheet, Stepper, Chip...
│   ├── features/
│   │   ├── onboarding/
│   │   ├── quiz/
│   │   ├── plan/              # week grid, DnD, recipe sheet, generator UI
│   │   ├── today/
│   │   ├── progress/          # projection + weight log + charts
│   │   └── profile/
│   ├── lib/
│   │   ├── calc/              # bmr.ts, tdee.ts, targets.ts, projection.ts, trend.ts, units.ts
│   │   ├── planner/           # filter.ts, score.ts, generate.ts, rng.ts
│   │   └── storage/           # schema, migrations, export/import
│   ├── data/                  # types + loader for recipes.json
│   └── styles/tokens.css
├── public/data/recipes.json   # GENERATED by scripts/build_nutrition.py (committed)
├── data/
│   ├── ingredients.yaml       # ingredient catalog → pinned fdc_id + allergen/animal flags
│   ├── recipes/               # one YAML file per cuisine (chinese.yaml, thai.yaml, indian.yaml, ...)
│   └── usda_cache/            # raw FDC JSON responses (committed: public domain, reproducible builds)
├── scripts/
│   ├── build_nutrition.py     # resolve + fetch + compute + validate → public/data/recipes.json
│   └── screenshots.ts         # Playwright: load demo data, capture screenshots
├── docs/screenshots/          # PNGs used on the landing page
├── tests/                     # Vitest unit tests (or colocated *.test.ts)
└── .github/workflows/deploy.yml
```

---

## 3. Nutrition data pipeline (USDA FoodData Central, fetched once)

### Why build-time
GitHub Pages is static, so any key in browser code is public. USDA deactivates keys found online. The key therefore stays in `.env` locally. The script runs on my machine and writes `public/data/recipes.json` plus a raw cache. Both are committed, so CI builds never need the key.

### Inputs
**`data/ingredients.yaml`**: the catalog of every ingredient used by any recipe.
```yaml
chickpeas_canned_drained:
  query: "chickpeas, canned, drained"     # used only by `resolve`
  fdc_id: null                            # pinned after review; NEVER guessed from memory
  fdc_description: null                   # filled by resolve, for human review
  animal: none        # none | meat | poultry | fish | shellfish | dairy | egg | honey
  allergens: []       # subset of: peanut, tree_nut, dairy, gluten, egg, soy, shellfish, fish, sesame
  tags: [legume]      # free-form: spicy, cilantro, mushroom, tofu, pork, beef, ...
```
**`data/recipes/<cuisine>.yaml`**: original recipes (write them yourself; do not copy text from websites).
```yaml
- id: chana-masala
  name: Chana Masala
  cuisine: indian
  meals: [lunch, dinner]          # breakfast | lunch | dinner | snack (may be several)
  servings: 4
  time_min: 35
  difficulty: easy                # easy | medium | involved
  cost: 1                         # 1=$ 2=$$ 3=$$$
  spice: 2                        # 0 none … 3 hot
  tags: [one-pot, meal-prep, high-fiber]
  ingredients:
    - { item: chickpeas_canned_drained, grams: 480, display: "2 cans (15 oz), drained" }
    - { item: canola_oil, grams: 14, display: "1 tbsp" }
  steps:
    - "..."
```
Diet flags (vegan, vegetarian, pescatarian) and allergens are **derived from the ingredient catalog**, never hand-typed on recipes.

### Script: `uv run scripts/build_nutrition.py <command>`
- `resolve`: for each catalog entry with `fdc_id: null`, call `GET /fdc/v1/foods/search` (`dataType=Foundation,SR Legacy` first, then `Survey (FNDDS)`; **avoid Branded**). Write the top 5 candidates to `data/resolve_review.md`. Claude then picks the best match and pins `fdc_id` and `fdc_description`. Match the **state the food is weighed in** (raw vs cooked rice, dry vs cooked lentils, drained canned beans).
- `fetch`: batch `POST /fdc/v1/foods` (≤20 ids per request) for all pinned ids not already in `data/usda_cache/`. Save raw responses there.
- `build`: compute per-recipe and per-serving nutrition from the cache only. No network.
- `all`: resolve-check → fetch → build → validate.

### Nutrient extraction (verify against a real cached response before trusting it)
FDC Foundation and SR Legacy values are **per 100 g**. Match nutrients by **nutrient number** and handle both the full and abridged response shapes:
- Energy kcal `208`. **Fallbacks:** `958` (Atwater specific), then `957` (Atwater general). Last resort: compute 4·protein + 4·carbs + 9·fat and flag the ingredient.
- Protein `203`, Fat `204`, Carbohydrate `205`, Fiber `291`, Total sugars `269`, Sodium `307`.

### Output: `public/data/recipes.json`
```json
{
  "generatedAt": "2026-12-08",
  "source": { "name": "USDA FoodData Central", "url": "https://fdc.nal.usda.gov/", "license": "CC0 1.0" },
  "recipes": [{
    "id": "chana-masala", "name": "...", "cuisine": "indian", "meals": ["lunch","dinner"],
    "servings": 4, "timeMin": 35, "difficulty": "easy", "cost": 1, "spice": 2,
    "diet": { "vegan": true, "vegetarian": true, "pescatarian": true },
    "allergens": [], "tags": [], "ingredientTags": [],
    "perServing": { "kcal": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0, "sugar": 0, "sodium": 0 },
    "ingredients": [{ "name": "...", "grams": 0, "display": "...", "fdcId": 0 }],
    "steps": ["..."]
  }]
}
```

### Validation (script fails loudly)
- Every ingredient is pinned and cached; every recipe references known ingredients.
- Per-serving kcal is between 50 and 1,100 (snacks 50 to 400).
- |reported kcal − (4P + 4C + 9F)| ≤ 15%, otherwise warn and print the offending ingredients.
- Print a summary table: recipe, cuisine, meals, kcal/serving, P/C/F.

**Gotchas:** count all cooking oil; use edible-portion weights; soy sauce contains gluten (use tamari for gluten-free variants as separate recipes or ingredient choices).

**Attribution:** the app's recipe sheet and the landing page both show "Nutrition data: USDA FoodData Central (public domain)", with a link to the FDC page for each ingredient.

---

## 4. Recipe library (target ≈ 52 original recipes)

Asian cuisines must be well represented, with **Chinese, Thai, and Indian** as first-class cuisines. Each one gets vegetarian options and a spread of cook times.

| Slot | Total eligible | Chinese | Thai | Indian | Others (Japanese, Korean, Vietnamese, Mediterranean, Mexican, American) |
|---|---|---|---|---|---|
| Breakfast | ≥ 13 | ≥ 2 | ≥ 2 | ≥ 3 | rest |
| Lunch | ≥ 14 | ≥ 3 | ≥ 3 | ≥ 3 | rest |
| Dinner | ≥ 15 | ≥ 3 | ≥ 3 | ≥ 3 | rest |
| Snack | ≥ 10 | ≥ 2 | ≥ 1 | ≥ 2 | rest |

Recipes may count toward several slots (for example, lunch and dinner).

**Inspiration list** (write your own versions):
- **Chinese:** ginger chicken congee, tomato-egg stir-fry, steamed fish with ginger and scallion, mapo tofu (lighter), beef and broccoli, garlic bok choy with tofu, cold sesame cucumber, scallion egg pancake, dan dan–style noodles, tea eggs.
- **Thai:** basil chicken (pad krapow), Thai omelette over jasmine rice, tom yum with shrimp, green curry with vegetables, larb gai lettuce cups, green papaya salad, pad see ew (lighter), rice soup (khao tom), fresh spring rolls.
- **Indian:** poha, vegetable upma, moong dal chilla, masala omelette, idli with sambar, chana masala, dal tadka, palak paneer (or tofu), oven chicken tikka, rajma, cucumber raita, roasted spiced chana.
- **Others:** overnight oats, Greek yogurt bowl, avocado egg toast, chicken burrito bowl, salmon teriyaki bowl, bibimbap, pho-style chicken soup, Mediterranean lentil salad, turkey chili, edamame, hummus with veggies.

**Coverage test (must pass):**
- For every diet in {omnivore, pescatarian, vegetarian, vegan} combined with every single allergen exclusion in {none, peanut, tree_nut, dairy, gluten, egg, soy, shellfish, fish, sesame}: **≥ 3 eligible recipes for each of breakfast, lunch, and dinner**, and ≥ 2 snacks.
- Add recipes until this passes.

---

## 5. Calculation engine (`src/lib/calc`, pure functions, fully unit-tested)

Store everything **in metric** internally. The UI has an **imperial/metric toggle** (default imperial: lb, ft/in).

- **BMI** = kg / m². Display it with its category and a one-line note that BMI ignores body composition.
- **BMR (Mifflin-St Jeor):**
  - Male: 10·kg + 6.25·cm − 5·age + 5.
  - Female: same, but −161.
  - "Prefer not to say": average of the two (−78).
  - Test: male, 80 kg, 180 cm, 30 y → 1780.
- **TDEE** = BMR × activity factor: sedentary 1.2, light 1.375, moderate 1.55, very active 1.725, athlete 1.9. Each option needs a plain-English description and examples.
- **Goal:** lose, maintain, or gain, plus target weight and pace.
  - Lose: gentle 0.25%, standard 0.5%, ambitious 0.75% of body weight per week (hard cap 1%).
  - Gain: gentle 0.25%, standard 0.5% per week.
- **Energy:** 7,700 kcal per kg. Daily delta = weekly kg × 7700 / 7.
- **Safety rails** (show a friendly banner whenever one applies):
  - Calorie floor: 1,200 (female), 1,500 (male), 1,350 (unspecified).
  - Deficit ≤ 25% of TDEE.
  - Target weight must give BMI ≥ 18.5. Otherwise block it and explain.
  - Age 18 to 80 only. Under 18 shows a kind "not designed for you yet" message.
  - If a rail lowers the pace, the timeline extends; tell the user.
- **Macros:**
  - Protein: 1.6 g/kg for lose or gain, 1.2 g/kg for maintain. Use the goal weight when BMI ≥ 30.
  - Fat: 27% of kcal (min 0.6 g/kg).
  - Carbs: the remainder.
  - Fiber target: 14 g per 1,000 kcal.
- **Projection** (`projection.ts`): a weekly simulation that **recomputes BMR/TDEE as weight changes**, so the curve flattens realistically. Weight changes by (target kcal − TDEE(w)) × 7 / 7700 each week. It returns weekly points, the goal date, and milestones. Cap the simulation at 104 weeks; if the goal is unreachable in that time, say so.
- **Phases** shown on the timeline:
  - Weeks 1–2: "Adjustment" (water weight can swing the scale).
  - Middle: "Steady progress".
  - Final 15% of the distance: "Fine-tuning".
  - After the goal: "Maintenance" at the new TDEE.
  - Milestones at every 25% of the distance, plus each 5 lb / 2.5 kg.
- **Trend weight** (`trend.ts`): exponentially smoothed moving average of logged weights (α = 0.1, missing days interpolated). Status compares trend to projection: **ahead / on track / behind** within a ±1% band.

---

## 6. Preference quiz (one question per screen, progress bar, back button, takes under 1 minute)

1. **Diet:** omnivore, pescatarian, vegetarian, vegan. *(hard filter)*
2. **Allergies and avoid** (multi): peanut, tree nut, dairy, gluten, egg, soy, shellfish, fish, sesame. *(hard filter)*
3. **Dislikes** (multi chips): cilantro, mushrooms, tofu, eggplant, coconut, pork, beef, very spicy, seafood. *(strong penalty)*
4. **Cuisines you love** (multi): Chinese, Thai, Indian, Japanese, Korean, Vietnamese, Mediterranean, Mexican, American. *(boost)*
5. **Spice tolerance:** mild, medium, hot.
6. **Weeknight cooking time:** ≤15, ≤30, ≤45 min, or no limit.
7. **Cooking skill:** beginner, comfortable, adventurous.
8. **Budget:** $, $$, $$$.
9. **Snacks per day:** 0, 1, 2.
10. **Meal prep?** Yes means dinners can repeat as next-day lunch leftovers.

The quiz can be retaken from Profile. Retaking re-scores the plan and asks before overwriting manual changes.

---

## 7. Meal-plan generator (`src/lib/planner`, unit-tested)

- **Daily split:** breakfast 25%, lunch 35%, dinner 30%, snacks 10%. Without snacks, redistribute proportionally.
- **Hard filters:** diet and allergens. These are **never** violated (there is a test for this).
- **Score per recipe and slot** = cuisine boost + time fit + skill fit + budget fit + spice fit − dislike penalty + calorie-fit + protein-density bonus.
- **Portion scaling:** choose servings from {0.5, 0.75, 1, 1.25, 1.5, 2} to land each slot closest to its kcal share. Show "1.25 servings".
- **Variety:** the same recipe is not used twice within 3 days (except meal-prep leftovers). No more than 3 days in a row with the same cuisine for the same slot.
- **Options:** each slot stores its chosen recipe plus **2 alternates**, so there are ≥ 3 options per breakfast, lunch, and dinner.
- **Seeded RNG:** plans are reproducible from a stored seed. A "Shuffle week" button changes the seed.
- Daily totals land within ±10% of the target where the library allows. Report the actual numbers.

---

## 8. Screens & UX

**Navigation:** a bottom tab bar on mobile and a top segmented control on desktop. Tabs: **Today · Plan · Progress · Profile**.

### First run (onboarding stepper)
1. Welcome.
2. Body: height, weight, age, sex, units toggle.
3. Activity.
4. Goal: target weight and pace, with a live preview of the goal date.
5. Quiz.
6. Your Plan summary: calories, macros, and a mini timeline, then a "Start" button.

Also on the welcome screen: **"Try with sample data"**, which loads a demo profile, a generated plan, and **5 weeks of realistic weight logs** so a grader sees every chart immediately.

### Today
- Calorie **ring**: planned calories vs target. Concentric thin rings for protein, carbs, and fat.
- Macro bars.
- A timeline of the day's meals as cards (photo-free: a colored cuisine badge and an emoji-free icon).
- A stacked bar of calories by meal.
- A date switcher for the week.

### Plan
- **7-day × 4-row grid** (Breakfast, Lunch, Dinner, Snack).
- Drag a card to another day in the **same meal row** to swap them. Cross-row drops are rejected with a gentle shake.
- A **Suggestions tray** (side panel on desktop, bottom sheet on mobile) lists filtered, ranked recipes that can be dragged into any compatible cell.
- Tapping a card opens a **recipe sheet** with:
  - The **3 options** for that slot, as a segmented control to switch.
  - Ingredients in grams and friendly units, and the steps.
  - Time, difficulty, and per-serving and scaled nutrition.
  - The USDA attribution.
- Day totals update live under each column, colored green / amber / red vs target.
- A **keyboard and touch alternative** to dragging: "Move to…" in the sheet.

### Progress
- **Transformation timeline chart:**
  - Projected weight curve.
  - Dashed goal line, phase bands, milestone dots with dates, and a "today" marker.
  - Tooltip shows date, projected weight, and kcal target.
- Milestone cards, for example: "−5 lb by Jan 12".
- **Weight log:**
  - Quick-add field (defaults to today; editable date).
  - List with edit and delete.
- **Actual vs projected chart:**
  - Raw entries as dots, trend line, projected line, and goal line.
  - Status pill: ahead / on track / behind.
  - A "Re-plan from today" button restarts the projection from the current trend weight.
- Weekly bar chart: planned daily kcal vs target line.

### Profile
- Edit stats and goal; recompute with a confirm step.
- Retake quiz; units toggle; light/dark/system theme.
- **Export / Import JSON backup.** Reset all data, with a confirm step.
- An "About the math" section with formulas and sources, and a "Not medical advice" note.

**Empty states, loading states, and error states** are designed, not blank. All `localStorage` access is wrapped in try/catch. A schema `version` field with a migration function is included.

---

## 9. Visual design system (Apple-inspired)

- **Font:** `-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", system-ui, sans-serif`. Large bold titles (34/28/22 px), 17 px body, tabular numbers for stats.
- **Light colors:** background `#F5F5F7`, card `#FFFFFF`, primary text `#1D1D1F`, secondary `#6E6E73`, separators `rgba(0,0,0,0.08)`.
- **Dark colors:** background `#000000`, card `#1C1C1E`, elevated card `#2C2C2E`, text `#F5F5F7`.
- **Accents:** blue `#0A84FF` (primary actions), green `#34C759` (on track), orange `#FF9500` (warning), red `#FF3B30`. Ring colors: kcal `#FF2D55`, protein `#30D158`, carbs `#0A84FF`, fat `#FFD60A`.
- **Shape:** 20 px card radius, 12 px controls, pill segmented controls. Soft shadows (`0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.06)`).
- **Surfaces:** sticky headers and the tab bar use `backdrop-filter: blur(20px) saturate(180%)` with a translucent background.
- **Spacing:** 4 px grid, generous white space, max content width 1100 px.
- **Motion:** 200–300 ms ease-out, spring-like scale on press (0.97). Drag overlay lifts with a shadow. Animated ring fill on load.
- **Accessibility:** WCAG AA contrast, visible focus rings, ARIA labels on charts (with a text summary under each chart), keyboard DnD, 44 px tap targets.
- **Responsive:** perfect at 375 px (iPhone) and 1440 px desktop. On mobile the Plan grid becomes a horizontally scrollable, snap-to-day view.

---

## 10. Landing page (`index.html`, the GitHub Pages "page" that gets graded)

Same visual language. Sections:
1. **Hero:** "WATCH: Weight, Activity Tracker & Calorie Helper", a one-line pitch, a **Launch the app** button (`./app/`), and a **View on GitHub** button.
2. **The problem:** calorie apps make you log everything but don't tell you *what to eat* or *how long it will take*. WATCH plans the meals and the timeline from your body, goal, and tastes.
3. **How to use it:** 5 numbered steps with **screenshots** from `docs/screenshots/`. Mention the "Try with sample data" shortcut.
4. **Features:** a grid of cards.
5. **How the numbers work:** Mifflin-St Jeor, activity factors, safety rails, projection model, trend smoothing.
6. **Data source:** USDA FoodData Central, fetched once at build time, and why (static hosting, key security, quota-proof).
7. **Hosting & alternatives:**
   - Why GitHub Pages.
   - Netlify, Vercel, or Cloudflare Pages (same static model, plus preview deploys).
   - Cloudflare Workers or Vercel Functions (a serverless proxy for live USDA search).
   - Render or Fly (full backend; free tiers may sleep).
   - Supabase or Firebase (accounts and sync, at the cost of login).
8. **Built with:** the stack, and that it was built with Claude Code.
9. **Limitations & disclaimer:** estimates only, not medical advice, adults 18+.
10. **Footer:** repo link, app link, USDA attribution.

`scripts/screenshots.ts` (Playwright) starts `vite preview`, loads the sample data, and captures these at 1440×900, plus mobile 390×844 for Today and Plan:
- onboarding
- quiz
- Today
- Plan (mid-drag if feasible)
- recipe sheet
- Progress timeline
- actual-vs-projected

Run `npm run screenshots` to regenerate.

`README.md`: name, 2–3 sentence description, the app and page links, a usage section, how to rebuild nutrition data (`uv run scripts/build_nutrition.py all`), how to develop (`npm i`, `npm run dev`, `npm test`), and credits.

---

## 11. Commit & push discipline (graded: organic history)

- **Commit after every meaningful, working step.** Not one commit per milestone, not one giant commit. Aim for **25–40 commits** over the project.
- Use **Conventional Commits**: `feat:`, `fix:`, `test:`, `data:`, `docs:`, `style:`, `refactor:`, `ci:`, `chore:`. Messages are imperative and specific, for example:
  - `feat(calc): add Mifflin-St Jeor BMR and TDEE with tests`
  - `data(recipes): add 9 Thai recipes with pinned USDA ids`
- Before each commit: `npm test` and `npm run build` must pass, or the commit message says why not (e.g. `wip(plan): ...`, used sparingly).
- **Push to `origin main` at the end of every milestone** so Pages redeploys and history accumulates over time.
- Never force-push, rewrite, or squash history. Never commit `.env`, `node_modules`, `dist`, or Playwright traces.
- Add recipes in **separate commits per cuisine batch**.
- At the end, `git log --oneline | wc -l` should show a healthy count; report it.

---

## 12. Milestones (in order) & checkpoints

| # | Milestone | Done when | Example commits |
|---|---|---|---|
| M0 | Scaffold | Vite + React + TS + Tailwind + Vitest + ESLint/Prettier run; `.gitignore` (incl. `.env`) committed **first**; `.env.example`; `.claude/settings.json` deny rule; `CLAUDE.md`; `SPEC.md` | `chore: init vite react-ts project`, `chore: add gitignore and env example`, `docs: add SPEC and CLAUDE.md` |
| M1 | Deploy pipeline early | GitHub Actions builds and deploys; landing placeholder at `/` and app placeholder at `/app/` both load on Pages with correct `base` | `ci: deploy to GitHub Pages via actions` |
| **✋ Checkpoint A** | Show me both live URLs before continuing. | | |
| M2 | Calc engine | BMI, BMR, TDEE, targets, rails, macros, projection, trend, units, with thorough Vitest tests | several `feat(calc)` / `test(calc)` commits |
| M3 | Data pipeline + library | Script works end to end; ingredients pinned; ≈52 recipes; `recipes.json` generated; validation + coverage tests pass | `feat(data): nutrition build script`, `data(recipes): chinese batch`, … |
| M4 | Design system + shell + onboarding + quiz | Tokens, UI kit, tab navigation, onboarding stepper, quiz, persisted store, sample-data loader | `style: design tokens`, `feat(ui): segmented control`, `feat(onboarding): …` |
| **✋ Checkpoint B** | Send me desktop + mobile screenshots of onboarding and quiz for look-and-feel approval. | | |
| M5 | Planner + Plan tab | Generator with tests; 7×4 grid; DnD swap; suggestions tray; recipe sheet with 3 options; live totals | `feat(planner): …`, `feat(plan): drag and drop` |
| M6 | Today tab | Ring, macro bars, meal timeline, stacked bar, date switcher | `feat(today): …` |
| M7 | Progress tab | Timeline chart with phases and milestones; weight log CRUD; actual-vs-projected with trend and status; re-plan; weekly bars | `feat(progress): …` |
| **✋ Checkpoint C** | Screenshots of Today, Plan, and Progress with sample data. | | |
| M8 | Polish | Dark mode, a11y pass, responsive pass, empty/error states, export/import, reduced motion | `fix:` / `style:` commits |
| M9 | Landing page + README + screenshots | All §10 content; screenshots generated and embedded; links correct | `docs(site): …` |
| M10 | Final QA | Fresh-browser run-through on the deployed URL: sample data → all tabs → reload persists → mobile viewport. Lighthouse a11y ≥ 90. Report test count, build output, commit count, and live URLs | `chore: final QA fixes` |

**Out of scope for V1** (list under "Future work" on the landing page):
- checking off eaten meals and daily calorie logging
- adaptive TDEE from logged data
- grocery list
- live USDA search through a serverless proxy
- installable offline app (PWA)
- shareable plan links
- Apple Health / CSV import

**Only if time remains after M10:** meal check-off on Today.

---

## 13. `CLAUDE.md` (create this, and keep it this short)

```markdown
# WATCH — agent notes
Spec: SPEC.md (source of truth). Ask before deviating.

## Commands
- npm run dev | npm test | npm run build | npm run preview | npm run screenshots
- uv run scripts/build_nutrition.py all   # needs USDA_API_KEY in .env (never read/print .env)

## Conventions
- Metric internally; convert only in UI. Pure calc/planner functions with Vitest tests.
- Conventional Commits; commit each working step; push at milestone end. No force-push.
- Never hand-type fdc_id; resolve via script and pin after review.

## Gotchas
- Vite base is /watch-calorie-helper/ ; app lives at /app/ and uses HashRouter.
- FDC energy: nutrient 208, else 958, else 957.
- localStorage access must be wrapped in try/catch.
```

---

## 14. Definition of done (final checklist)
- [ ] Public repo with 25+ meaningful commits spread across milestones
- [ ] `https://ivc003.github.io/watch-calorie-helper/` landing page: what, why, how-to with screenshots, repo link, app link
- [ ] `https://ivc003.github.io/watch-calorie-helper/app/` works in a fresh browser; "Try with sample data" shows every chart
- [ ] Calorie target, macros, safety rails, and projection unit-tested
- [ ] ≥ 3 options per breakfast, lunch, and dinner for every diet × single-allergen combo (coverage test green)
- [ ] Strong Chinese, Thai, and Indian representation, per §4 minimums
- [ ] All nutrition from USDA FDC, attributed; no API key anywhere in the repo or bundle (`grep` the `dist/` folder to prove it)
- [ ] Drag and drop works with mouse, touch, and keyboard
- [ ] Light and dark modes; 375 px and 1440 px layouts verified via screenshots
- [ ] `submission.txt` drafted for me (I upload it to Gradescope):
```
option: web
repo: https://github.com/ivc003/watch-calorie-helper
page: https://ivc003.github.io/watch-calorie-helper/
app: https://ivc003.github.io/watch-calorie-helper/app/
```
