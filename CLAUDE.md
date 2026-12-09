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
