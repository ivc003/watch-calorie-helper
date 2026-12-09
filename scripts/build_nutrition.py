# /// script
# requires-python = ">=3.11"
# dependencies = ["httpx>=0.27", "pyyaml>=6", "python-dotenv>=1"]
# ///
"""WATCH nutrition pipeline: USDA FoodData Central -> public/data/recipes.json.

Usage:  uv run scripts/build_nutrition.py <command>

  resolve            search FDC for every unpinned ingredient; write data/resolve_review.md
  pin KEY=FDCID ...  pin reviewed candidates (id must appear in the resolve results)
  fetch              download every pinned food not yet in data/usda_cache/
  build              compute recipe nutrition from the cache only (no network) + validate
  validate           build + validate without writing recipes.json
  all                resolve-check -> fetch -> build -> validate

The API key is read from .env (USDA_API_KEY) and sent only as an HTTP header. It is never
printed or written anywhere.
"""

from __future__ import annotations

import datetime as dt
import json
import os
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CATALOG = DATA / "ingredients.yaml"
RECIPES_DIR = DATA / "recipes"
CACHE = DATA / "usda_cache"
CANDIDATES = DATA / "resolve_candidates.json"
REVIEW = DATA / "resolve_review.md"
OUT = ROOT / "public" / "data" / "recipes.json"

API = "https://api.nal.usda.gov/fdc/v1"

ANIMALS = {"none", "meat", "poultry", "fish", "shellfish", "dairy", "egg", "honey"}
ALLERGENS = {"peanut", "tree_nut", "dairy", "gluten", "egg", "soy", "shellfish", "fish", "sesame"}
MEALS = {"breakfast", "lunch", "dinner", "snack"}
CUISINES = {
    "chinese", "thai", "indian", "japanese", "korean", "vietnamese",
    "mediterranean", "mexican", "american",
}

# nutrient number -> output key; lists are fallbacks in order
NUTRIENTS = {
    "protein": ["203"],
    "fat": ["204"],
    "carbs": ["205", "205.2"],
    "fiber": ["291", "293"],  # 293 = AOAC 2011.25 total fiber in newer Foundation foods
    "sugar": ["269", "269.3"],
    "sodium": ["307"],
}
ENERGY = ["208", "958", "957"]


class PipelineError(Exception):
    pass


# ---------------------------------------------------------------- catalog io

def load_catalog() -> dict[str, dict]:
    return yaml.safe_load(CATALOG.read_text(encoding="utf-8")) or {}


def _scalar(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, (int, float)):
        return str(v)
    return json.dumps(str(v), ensure_ascii=False)


def save_catalog(cat: dict[str, dict]) -> None:
    """Write the catalog in a stable, human-friendly layout (one block per ingredient)."""
    lines = [
        "# Ingredient catalog: every ingredient used by any recipe.",
        "# fdc_id / fdc_description are pinned from `resolve` output after review. Never guess them.",
        "# animal: none | meat | poultry | fish | shellfish | dairy | egg | honey",
        "# allergens: peanut, tree_nut, dairy, gluten, egg, soy, shellfish, fish, sesame",
        "",
    ]
    for key, e in cat.items():
        lines.append(f"{key}:")
        lines.append(f"  name: {_scalar(e.get('name'))}")
        lines.append(f"  query: {_scalar(e.get('query'))}")
        lines.append(f"  fdc_id: {_scalar(e.get('fdc_id'))}")
        lines.append(f"  fdc_description: {_scalar(e.get('fdc_description'))}")
        lines.append(f"  animal: {e.get('animal', 'none')}")
        lines.append(f"  allergens: [{', '.join(e.get('allergens') or [])}]")
        lines.append(f"  tags: [{', '.join(e.get('tags') or [])}]")
        if e.get("note"):
            lines.append(f"  note: {_scalar(e['note'])}")
        lines.append("")
    CATALOG.write_text("\n".join(lines), encoding="utf-8")


def load_recipes() -> list[dict]:
    recipes: list[dict] = []
    for f in sorted(RECIPES_DIR.glob("*.yaml")):
        for r in yaml.safe_load(f.read_text(encoding="utf-8")) or []:
            r["_file"] = f.name
            recipes.append(r)
    return recipes


# ---------------------------------------------------------------- http

def client():
    import httpx
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
    key = os.environ.get("USDA_API_KEY", "").strip()
    if not key or key == "your_key_here":
        raise PipelineError("USDA_API_KEY is missing. Copy .env.example to .env and add your key.")
    return httpx.Client(base_url=API, headers={"X-Api-Key": key}, timeout=30.0)


def _check(resp) -> dict | list:
    # Report status only: never echo the request (it carries the key header).
    if resp.status_code != 200:
        raise PipelineError(f"FDC request failed: HTTP {resp.status_code} on {resp.request.url.path}")
    return resp.json()


# ---------------------------------------------------------------- nutrients

def nutrient_map(food: dict) -> dict[str, tuple[float, str]]:
    """number -> (amount per 100 g, unit). Handles full, abridged and search-result shapes."""
    out: dict[str, tuple[float, str]] = {}
    for n in food.get("foodNutrients", []):
        if isinstance(n.get("nutrient"), dict):  # full format
            num = n["nutrient"].get("number")
            unit = n["nutrient"].get("unitName", "")
            amt = n.get("amount")
        else:  # abridged / search format
            num = n.get("number") or n.get("nutrientNumber")
            unit = n.get("unitName", "")
            amt = n.get("amount", n.get("value"))
        if num is None or amt is None:
            continue
        out.setdefault(str(num), (float(amt), str(unit).lower()))
    return out


def per100(food: dict) -> tuple[dict[str, float], str]:
    """Nutrients per 100 g and the energy source used ('208', '958', '957' or 'atwater')."""
    m = nutrient_map(food)

    def first(nums: list[str]) -> float | None:
        for num in nums:
            if num in m:
                return m[num][0]
        return None

    vals = {k: first(nums) or 0.0 for k, nums in NUTRIENTS.items()}
    source = "atwater"
    kcal = None
    for num in ENERGY:
        if num in m and m[num][1] in ("kcal", ""):
            kcal, source = m[num][0], num
            break
    if kcal is None:
        kcal = 4 * vals["protein"] + 4 * vals["carbs"] + 9 * vals["fat"]
    vals["kcal"] = kcal
    return vals, source


def cached(fdc_id: int) -> dict | None:
    p = CACHE / f"{fdc_id}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


# ---------------------------------------------------------------- commands

def cmd_resolve() -> None:
    cat = load_catalog()
    todo = [k for k, e in cat.items() if not e.get("fdc_id")]
    cands = json.loads(CANDIDATES.read_text(encoding="utf-8")) if CANDIDATES.exists() else {}
    search = [k for k in todo if k not in cands or "--refresh" in sys.argv]
    if not todo:
        print("resolve: every ingredient is pinned.")
        return
    with client() as c:
        for i, key in enumerate(search, 1):
            q = cat[key].get("query") or key.replace("_", " ")
            found: list[dict] = []
            for types in ("Foundation,SR Legacy", "Survey (FNDDS)"):
                data = _check(c.get("/foods/search", params={"query": q, "dataType": types, "pageSize": 5}))
                found += data.get("foods", [])
                if len(found) >= 5:
                    break
            cands[key] = [
                {
                    "fdcId": f["fdcId"],
                    "description": f["description"],
                    "dataType": f.get("dataType"),
                    "kcal": round(per100(f)[0]["kcal"]),
                }
                for f in found[:5]
            ]
            print(f"[{i}/{len(search)}] {key}: {len(cands[key])} candidates", flush=True)
            # save as we go so a dropped connection never loses earlier results
            CANDIDATES.write_text(json.dumps(cands, indent=1, ensure_ascii=False), encoding="utf-8")
    lines = ["# FDC resolve review", "", "Pick the match for the state the food is weighed in.", ""]
    for key in todo:
        lines.append(f"## {key} — query: `{cat[key].get('query')}`")
        for cnd in cands.get(key, []):
            lines.append(f"- `{cnd['fdcId']}` {cnd['description']} ({cnd['dataType']}, {cnd['kcal']} kcal/100 g)")
        lines.append("")
    REVIEW.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {REVIEW.relative_to(ROOT)}")


def cmd_pin(args: list[str]) -> None:
    cat = load_catalog()
    cands = json.loads(CANDIDATES.read_text(encoding="utf-8")) if CANDIDATES.exists() else {}
    for arg in args:
        key, _, raw_id = arg.partition("=")
        if key not in cat:
            raise PipelineError(f"pin: unknown ingredient {key}")
        fdc_id = int(raw_id)
        match = next((c for c in cands.get(key, []) if c["fdcId"] == fdc_id), None)
        if match is None:
            raise PipelineError(f"pin: {fdc_id} is not among the resolve candidates for {key}")
        cat[key]["fdc_id"] = fdc_id
        cat[key]["fdc_description"] = match["description"]
        print(f"pinned {key} -> {fdc_id} {match['description']}")
    save_catalog(cat)


def resolve_check(cat: dict[str, dict]) -> None:
    missing = [k for k, e in cat.items() if not e.get("fdc_id")]
    if missing:
        raise PipelineError(f"unpinned ingredients (run resolve, then pin): {', '.join(missing)}")


def cmd_fetch() -> None:
    cat = load_catalog()
    resolve_check(cat)
    CACHE.mkdir(parents=True, exist_ok=True)
    ids = sorted({int(e["fdc_id"]) for e in cat.values()} - {int(p.stem) for p in CACHE.glob("*.json")})
    if not ids:
        print("fetch: cache is complete.")
        return
    with client() as c:
        for i in range(0, len(ids), 20):
            batch = ids[i : i + 20]
            foods = _check(c.post("/foods", json={"fdcIds": batch, "format": "full"}))
            got = set()
            for f in foods:
                (CACHE / f"{f['fdcId']}.json").write_text(json.dumps(f, indent=1), encoding="utf-8")
                got.add(f["fdcId"])
            print(f"fetched {len(got)}/{len(batch)} foods")
            if set(batch) - got:
                raise PipelineError(f"FDC returned nothing for {sorted(set(batch) - got)}")


def derive_diet(animals: set[str]) -> dict[str, bool]:
    return {
        "vegan": animals <= {"none"},
        "vegetarian": not animals & {"meat", "poultry", "fish", "shellfish"},
        "pescatarian": not animals & {"meat", "poultry"},
    }


def build(write: bool) -> None:
    cat = load_catalog()
    resolve_check(cat)
    errors: list[str] = []
    warnings: list[str] = []

    for key, e in cat.items():
        if e.get("animal", "none") not in ANIMALS:
            errors.append(f"{key}: bad animal {e.get('animal')}")
        if set(e.get("allergens") or []) - ALLERGENS:
            errors.append(f"{key}: bad allergens {e.get('allergens')}")
        if cached(int(e["fdc_id"])) is None:
            errors.append(f"{key}: fdc {e['fdc_id']} not cached (run fetch)")
    if errors:
        raise PipelineError("catalog problems:\n  " + "\n  ".join(errors))

    food_info: dict[str, tuple[dict[str, float], str]] = {k: per100(cached(int(e["fdc_id"]))) for k, e in cat.items()}
    for k, (_, src) in food_info.items():
        if src == "atwater":
            warnings.append(f"{k}: no energy value in FDC, used 4P+4C+9F")

    seen_ids: set[str] = set()
    out = []
    rows = []
    for r in load_recipes():
        rid = r.get("id")
        where = f"{r.get('_file')}:{rid}"
        if rid in seen_ids:
            errors.append(f"{where}: duplicate id")
        seen_ids.add(rid)
        if r.get("cuisine") not in CUISINES:
            errors.append(f"{where}: unknown cuisine {r.get('cuisine')}")
        meals = r.get("meals") or []
        if not meals or set(meals) - MEALS:
            errors.append(f"{where}: bad meals {meals}")
        servings = r.get("servings") or 0
        if servings <= 0:
            errors.append(f"{where}: servings must be > 0")
            continue

        total = {k: 0.0 for k in ("kcal", *NUTRIENTS)}
        contrib: list[tuple[str, float, float]] = []  # key, kcal, atwater kcal
        animals: set[str] = set()
        allergens: set[str] = set()
        itags: set[str] = set()
        ings = []
        for ing in r.get("ingredients") or []:
            key = ing.get("item")
            if key not in cat:
                errors.append(f"{where}: unknown ingredient {key}")
                continue
            g = float(ing["grams"])
            vals, _ = food_info[key]
            for k in total:
                total[k] += vals[k] * g / 100
            contrib.append((key, vals["kcal"] * g / 100,
                            (4 * vals["protein"] + 4 * vals["carbs"] + 9 * vals["fat"]) * g / 100))
            e = cat[key]
            animals.add(e.get("animal", "none"))
            allergens |= set(e.get("allergens") or [])
            itags |= set(e.get("tags") or [])
            ings.append({"name": e["name"], "grams": g, "display": ing.get("display", f"{g:g} g"),
                         "fdcId": int(e["fdc_id"])})
        if not ings:
            errors.append(f"{where}: no ingredients")
            continue

        ps = {k: v / servings for k, v in total.items()}
        kcal = ps["kcal"]
        lo, hi = (50, 400) if meals == ["snack"] else (50, 1100)
        if not lo <= kcal <= hi:
            errors.append(f"{where}: {kcal:.0f} kcal/serving outside {lo}-{hi}")
        atw = 4 * ps["protein"] + 4 * ps["carbs"] + 9 * ps["fat"]
        if kcal and abs(kcal - atw) / kcal > 0.15:
            bad = [k for k, kc, ak in contrib if kc > 5 and abs(kc - ak) / kc > 0.15]
            warnings.append(f"{where}: kcal {kcal:.0f} vs 4P+4C+9F {atw:.0f}; check {', '.join(bad) or '?'}")

        out.append({
            "id": rid,
            "name": r["name"],
            "cuisine": r["cuisine"],
            "meals": meals,
            "servings": servings,
            "timeMin": r["time_min"],
            "difficulty": r["difficulty"],
            "cost": r["cost"],
            "spice": r["spice"],
            "diet": derive_diet(animals),
            "allergens": sorted(allergens),
            "tags": r.get("tags") or [],
            "ingredientTags": sorted(itags),
            "perServing": {
                "kcal": round(ps["kcal"]),
                "protein": round(ps["protein"], 1),
                "carbs": round(ps["carbs"], 1),
                "fat": round(ps["fat"], 1),
                "fiber": round(ps["fiber"], 1),
                "sugar": round(ps["sugar"], 1),
                "sodium": round(ps["sodium"]),
            },
            "ingredients": ings,
            "steps": r.get("steps") or [],
        })
        rows.append((rid, r["cuisine"], "/".join(m[0].upper() for m in meals), ps))

    print(f"\n{'recipe':32} {'cuisine':13} {'meals':8} {'kcal':>5} {'P':>5} {'C':>5} {'F':>5}")
    for rid, cui, ml, ps in rows:
        print(f"{rid:32} {cui:13} {ml:8} {ps['kcal']:5.0f} {ps['protein']:5.1f} {ps['carbs']:5.1f} {ps['fat']:5.1f}")
    counts = {m: sum(1 for o in out if m in o["meals"]) for m in ("breakfast", "lunch", "dinner", "snack")}
    print(f"\n{len(out)} recipes, {len(cat)} ingredients. Slots: {counts}")
    for w in warnings:
        print(f"WARN  {w}")
    if errors:
        raise PipelineError("validation failed:\n  " + "\n  ".join(errors))
    print("validation: OK")

    if write:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps({
            "generatedAt": dt.date.today().isoformat(),
            "source": {"name": "USDA FoodData Central", "url": "https://fdc.nal.usda.gov/", "license": "CC0 1.0"},
            "recipes": out,
        }, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"wrote {OUT.relative_to(ROOT)}")


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 2
    cmd, rest = argv[0], argv[1:]
    try:
        if cmd == "resolve":
            cmd_resolve()
        elif cmd == "pin":
            cmd_pin(rest)
        elif cmd == "fetch":
            cmd_fetch()
        elif cmd == "build":
            build(write=True)
        elif cmd == "validate":
            build(write=False)
        elif cmd == "all":
            resolve_check(load_catalog())
            cmd_fetch()
            build(write=True)
        else:
            print(__doc__)
            return 2
    except PipelineError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
