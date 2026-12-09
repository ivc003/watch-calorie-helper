# WATCH — Weight, Activity Tracker & Calorie Helper

WATCH turns your body stats, activity level and goal into a **safe calorie and macro target**, a
**realistic transformation timeline**, and a **7-day meal plan** built from 54 original recipes scored
against a quick food quiz. It runs entirely in the browser: no account, no server, and every
nutrition number comes from USDA FoodData Central.

- **App:** https://ivc003.github.io/watch-calorie-helper/app/
- **Project page:** https://ivc003.github.io/watch-calorie-helper/
- **Repo:** https://github.com/ivc003/watch-calorie-helper

![The Today tab: calorie ring, macros and the day's meals](docs/screenshots/today.png)

## Using it

1. Open the app and tap **Get started**, or **Try with sample data** to load a demo user with a
   planned week and five weeks of weigh-ins (every chart is populated immediately).
2. Enter height, weight, age, sex and activity, then a goal weight and pace. The calorie target
   and goal date update live; safety rails explain themselves.
3. Answer the 10-question food quiz (diet, allergies, dislikes, cuisines, spice, time, skill,
   budget, snacks, meal prep).
4. **Plan:** drag a meal card to another day in the same row to swap (mouse, touch or keyboard:
   Space to pick up, arrows to move, Space to drop). Tap a card to switch between its 3 options,
   read the recipe and its USDA nutrition, or use "Move to…". Open **Suggestions** to add recipes.
5. **Today** shows the ring, macros and meals; **Progress** shows the projected timeline,
   milestones, your weight log and actual-vs-projected trend; **Profile** edits stats, retakes the
   quiz, switches units/theme, and exports or imports a JSON backup.

| Plan (mid-drag) | Progress |
| --- | --- |
| ![Plan grid while dragging a card](docs/screenshots/plan-drag.png) | ![Actual vs projected chart](docs/screenshots/progress-actual.png) |

## How the numbers work

- **BMR:** Mifflin-St Jeor (male +5, female −161, unspecified −78). **TDEE** = BMR × 1.2–1.9.
- **Pace:** 0.25 / 0.5 / 0.75% of body weight per week (gain 0.25 / 0.5%), 7,700 kcal per kg.
- **Rails:** floors of 1,200 / 1,500 / 1,350 kcal, deficit ≤ 25% of TDEE, goal BMI ≥ 18.5, ages 18–80.
- **Macros:** protein 1.6 g/kg (1.2 maintaining; goal weight if BMI ≥ 30), fat 27% (≥ 0.6 g/kg),
  carbs the remainder, fiber 14 g per 1,000 kcal.
- **Projection:** weekly simulation that recomputes TDEE as weight changes (capped at 104 weeks),
  with phases and milestones. **Trend:** EWMA (α = 0.1) with a ±1% on-track band.

Everything above is in pure functions under [`src/lib/calc`](src/lib/calc) and
[`src/lib/planner`](src/lib/planner) with Vitest tests.

## Develop

```sh
npm i
npm run dev          # http://localhost:5173/watch-calorie-helper/
npm test             # Vitest: calc, planner, storage, recipe coverage
npm run build        # type-check + production build to dist/
npm run preview
npm run screenshots  # Playwright: regenerate docs/screenshots
npm run a11y         # axe-core audit of every screen, light and dark
```

Pushing to `main` runs tests, builds and deploys to GitHub Pages
([.github/workflows/deploy.yml](.github/workflows/deploy.yml)).

## Rebuilding the nutrition data

Nutrition is fetched **once, at build time**, so no API key ever reaches the browser.

```sh
cp .env.example .env          # add USDA_API_KEY from https://api.data.gov/signup/
uv run scripts/build_nutrition.py all
```

- `data/ingredients.yaml`: every ingredient, pinned to an FDC id (chosen from `resolve` results,
  never typed from memory) plus animal/allergen flags that derive each recipe's diet and allergens.
- `data/recipes/*.yaml`: the original recipes, one file per cuisine group.
- `data/usda_cache/`: raw FDC responses (public domain), so `build` needs no network or key.
- `public/data/recipes.json`: the generated library the app loads.

Other commands: `resolve` (search FDC for unpinned ingredients → `data/resolve_review.md`),
`pin key=fdcId …`, `fetch`, `build`, `validate`.

## Project layout

```
src/app          shell, routes, store, derived hooks
src/components   UI kit (Button, SegmentedControl, Sheet, Ring, …)
src/features     onboarding, quiz, today, plan, progress, profile
src/lib          calc, planner, storage, dates (pure, tested)
src/landing      the project page
scripts          build_nutrition.py, screenshots.ts, a11y.ts
```

## Credits

- Nutrition data: [USDA FoodData Central](https://fdc.nal.usda.gov/) (public domain, CC0).
- Icons: [Lucide](https://lucide.dev/). Charts: [Recharts](https://recharts.org/). Drag and drop:
  [dnd-kit](https://dndkit.com/).
- Recipes are original to this project.
- Built for DSC 190 (Tools of the Trade) with [Claude Code](https://claude.com/claude-code).

**Not medical advice.** WATCH gives estimates for healthy adults aged 18–80.
