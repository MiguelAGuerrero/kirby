#!/usr/bin/env python3
"""Usual foods and amounts from what US adults ate (SPEC §5.17).

NHANES 2017-2018 dietary recalls (WWEIA individual foods, days 1 and 2) x FNDDS 2017-2018 ingredient recipes:
each reported food is broken into SR Legacy ingredients (recursively, with the recipe's moisture change), then the
ingredients are grouped into Kirby food families by data/survey-map.yaml.

Writes data/canonical/usual.json and data/raw/nhanes-wweia/2017-2018/source.json (download URLs and sha256).
Downloads (about 140 MB) are cached in data/.download/nhanes-wweia/ (git-ignored).

    python3 scripts/usual/nhanes.py            # from the cache, downloading what is missing
Needs pandas, openpyxl, pyyaml.

Per Kirby food:
  reach     share of adults (19+) who eat it on at least one of two recall days (2-day weight WTDR2D);
            "eat it" = at least a quarter of the food's minimum serving that day
  reachDay  the same on a single day (day 1, WTDRD1)
  g50, g90  among day-1 eaters: weighted median and 90th percentile of edible grams per 2,000 kcal eaten that day
Per food-pattern group (`groups`): the same g50 and g90 of the group's USDA equivalents (cup-eq or oz-eq, summed
over its foods) per 2,000 kcal, among adults eating any of the group that day.
  meals     share of the family's grams eaten at breakfast / lunch / dinner / snacks (day 1)
  n         unweighted day-1 eaters
"""
import collections, hashlib, json, os, re, sys, urllib.request
from datetime import date

import pandas as pd, yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CACHE = os.path.join(ROOT, "data/.download/nhanes-wweia")
FILES = {
    "DR1IFF_J.xpt": "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/DR1IFF_J.xpt",
    "DR2IFF_J.xpt": "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/DR2IFF_J.xpt",
    "DEMO_J.xpt": "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/DEMO_J.xpt",
    "fndds-ingredients.xlsx": "https://www.ars.usda.gov/ARSUserFiles/80400530/apps/2017-2018%20FNDDS%20At%20A%20Glance%20-%20FNDDS%20Ingredients.xlsx",
}
# DR1_030Z / DR2_030Z eating occasion (English and Spanish names); everything else is a snack or drink.
MEALS = {1: "breakfast", 5: "breakfast", 10: "breakfast", 2: "lunch", 11: "lunch", 12: "lunch", 3: "dinner", 4: "dinner", 14: "dinner"}
ADULT = 19


def fetch():
    os.makedirs(CACHE, exist_ok=True)
    out = []
    for name, url in FILES.items():
        path = os.path.join(CACHE, name)
        if not os.path.exists(path):
            print(f"downloading {url}", file=sys.stderr)
            urllib.request.urlretrieve(url, path)
        with open(path, "rb") as fh:
            out.append({"name": name, "url": url, "sha256": "sha256:" + hashlib.sha256(fh.read()).hexdigest()})
    return out


def recipes():
    ing = pd.read_excel(os.path.join(CACHE, "fndds-ingredients.xlsx"), header=1)
    ing.columns = ["code", "desc", "cat", "catdesc", "seq", "icode", "idesc", "w", "ret", "mc"]
    ing = ing.dropna(subset=["code"])
    parts, moisture, names = collections.defaultdict(list), {}, {}
    for r in ing.itertuples():
        parts[int(r.code)].append((int(r.icode), float(r.w)))
        moisture[int(r.code)] = float(r.mc or 0)
        if int(r.icode) < 10_000_000:
            names[int(r.icode)] = str(r.idesc)
    memo = {}

    def expand(code, depth=0):
        """SR ingredient grams per gram of an FNDDS food as eaten."""
        if code in memo:
            return memo[code]
        out = collections.Counter()
        ps = parts.get(code)
        if ps and depth <= 8:
            total = sum(w for _, w in ps) * (1 + moisture.get(code, 0) / 100)
            for ic, w in ps:
                share = w / total if total else 0
                if ic >= 10_000_000:  # another FNDDS food used as an ingredient
                    for k, v in expand(ic, depth + 1).items():
                        out[k] += v * share
                else:
                    out[ic] += share
        memo[code] = out
        return out

    return expand, names


def wpct(values, weights, q):
    s = sorted(zip(values, weights))
    tot, acc = sum(w for _, w in s), 0.0
    for v, w in s:
        acc += w
        if acc >= q * tot:
            return v
    return s[-1][0] if s else 0.0


def main():
    files = fetch()
    expand, names = recipes()
    fam_src = yaml.safe_load(open(os.path.join(ROOT, "data/survey-map.yaml")))["families"]
    foods = {f["id"]: f for f in json.load(open(os.path.join(ROOT, "public/data/foods.v1.json")))["foods"]}
    families = {}  # food id -> {ndb: factor}
    for fid, spec in fam_src.items():
        if fid not in foods:
            raise SystemExit(f"data/survey-map.yaml: {fid} is not a food in public/data/foods.v1.json")
        fam = {int(c): float(k) for c, k in spec.get("codes", [])}
        if spec.get("match"):
            rx = re.compile(spec["match"], re.I)
            for c, n in names.items():
                if rx.search(n):
                    fam.setdefault(c, 1.0)
        missing = [c for c in fam if c not in names]
        if missing:
            raise SystemExit(f"data/survey-map.yaml: {fid}: codes not used by any FNDDS 2017-2018 recipe: {missing}")
        families[fid] = fam
    by_code = collections.defaultdict(list)
    for fid, fam in families.items():
        for c, k in fam.items():
            by_code[c].append((fid, k))

    demo = pd.read_sas(os.path.join(CACHE, "DEMO_J.xpt"), format="xport")[["SEQN", "RIDAGEYR"]]
    adults = set(demo[demo.RIDAGEYR >= ADULT].SEQN.astype(int))
    grams = collections.defaultdict(float)  # (day, seqn, fid) -> edible grams
    equiv = collections.defaultdict(float)  # (day, seqn, group) -> USDA food-pattern equivalents (cup-eq or oz-eq)
    meal_g = collections.defaultdict(float)  # (fid, meal) -> weighted grams, day 1
    kcal = collections.defaultdict(float)  # (day, seqn) -> kcal
    wt1, wt2 = {}, {}
    for day in (1, 2):
        p = f"DR{day}"
        d = pd.read_sas(os.path.join(CACHE, f"{p}IFF_J.xpt"), format="xport")
        d = d[d.SEQN.astype(int).isin(adults)]
        for r in d[["SEQN", "WTDRD1", "WTDR2D", f"{p}IFDCD", f"{p}IGRMS", f"{p}IKCAL", f"{p}_030Z"]].itertuples(index=False):
            seqn, w1, w2, code, g, kc, occ = int(r[0]), r[1], r[2], r[3], r[4], r[5], r[6]
            if w1 == w1 and w1 > 0:
                wt1[seqn] = w1
            if w2 == w2 and w2 > 0:
                wt2[seqn] = w2
            if kc == kc:
                kcal[(day, seqn)] += kc
            if code != code or not g or g != g:
                continue
            meal = MEALS.get(int(occ) if occ == occ else -1, "snack")
            for sr, share in expand(int(code)).items():
                # Group totals: one food per ingredient code (dry and canned beans share codes), in that food's
                # equivalents, so canned and dry beans add up in cups and meats in ounces.
                if by_code.get(sr):
                    fid0, k0 = by_code[sr][0]
                    for grp, per100 in foods[fid0].get("equiv", {}).items():
                        equiv[(day, seqn, grp)] += g * share * k0 * per100 / 100
                for fid, k in by_code.get(sr, ()):
                    eaten = g * share * k
                    grams[(day, seqn, fid)] += eaten
                    if day == 1 and seqn in wt1:
                        meal_g[(fid, meal)] += eaten * wt1[seqn]

    day1 = [s for s in wt1 if kcal.get((1, s), 0) > 0]
    two = [s for s in wt2 if kcal.get((1, s), 0) > 0 and kcal.get((2, s), 0) > 0]
    w1tot, w2tot = sum(wt1[s] for s in day1), sum(wt2[s] for s in two)
    out = {}
    for fid in families:
        thr = 0.25 * foods[fid]["caps"]["minServingG"]
        eat1 = [s for s in day1 if grams.get((1, s, fid), 0) >= thr]
        eat2 = [s for s in two if grams.get((1, s, fid), 0) >= thr or grams.get((2, s, fid), 0) >= thr]
        per2000 = [grams[(1, s, fid)] * 2000 / kcal[(1, s)] for s in eat1]
        w = [wt1[s] for s in eat1]
        meals = {m: meal_g.get((fid, m), 0.0) for m in ("breakfast", "lunch", "dinner", "snack")}
        mt = sum(meals.values()) or 1
        out[fid] = {
            "reach": round(sum(wt2[s] for s in eat2) / w2tot, 4),
            "reachDay": round(sum(w) / w1tot, 4),
            "g50": round(wpct(per2000, w, 0.5), 1) if eat1 else None,
            "g90": round(wpct(per2000, w, 0.9), 1) if eat1 else None,
            "meals": {m: round(v / mt, 3) for m, v in meals.items()},
            "n": len(eat1),
            "codes": len(families[fid]),
        }
    # Per food-pattern group (legumes, meat and poultry, nuts and seeds...): how much people who eat the group eat of
    # it on a day, summed over its foods, in equivalents per 2,000 kcal. A plan's legumes are judged as a whole: three
    # kinds of beans each at a usual amount add up to far more beans than anyone usually eats.
    groups = {}
    for grp in sorted({k for f in families for k in foods[f].get("equiv", {})}):
        eaters = [s for s in day1 if equiv.get((1, s, grp), 0) > 0]
        per2000 = [equiv[(1, s, grp)] * 2000 / kcal[(1, s)] for s in eaters]
        w = [wt1[s] for s in eaters]
        groups[grp] = {
            "reachDay": round(sum(w) / w1tot, 4),
            "g50": round(wpct(per2000, w, 0.5), 2) if eaters else None,
            "g90": round(wpct(per2000, w, 0.9), 2) if eaters else None,
            "n": len(eaters),
        }
    canon = {
        "source": "nhanes.wweia.2017-2018",
        "groups": groups,
        "builtAt": date.today().isoformat(),
        "population": f"adults {ADULT}+, day 1 n={len(day1)}, both days n={len(two)}",
        "foods": out,
    }
    with open(os.path.join(ROOT, "data/canonical/usual.json"), "w") as fh:
        json.dump(canon, fh, indent=1, sort_keys=True)
        fh.write("\n")
    raw = os.path.join(ROOT, "data/raw/nhanes-wweia/2017-2018")
    os.makedirs(raw, exist_ok=True)
    with open(os.path.join(raw, "source.json"), "w") as fh:
        json.dump({
            "page": "https://wwwn.cdc.gov/nchs/nhanes/continuousnhanes/default.aspx?BeginYear=2017",
            "retrievedAt": date.today().isoformat(),
            "filter": "Day 1 and day 2 individual foods (DR1IFF_J, DR2IFF_J), demographics (DEMO_J) and FNDDS 2017-2018 ingredients; "
                      "only per-food summaries for the families in data/survey-map.yaml are kept (data/canonical/usual.json)",
            "files": files,
        }, fh, indent=2)
        fh.write("\n")
    for grp, r in groups.items():
        print(f"group {grp:20s} day {r['reachDay']*100:5.1f}%  g50 {r['g50']}  g90 {r['g90']} equivalents per 2,000 kcal  n {r['n']}")
    for fid, r in sorted(out.items(), key=lambda kv: -kv[1]["reach"]):
        print(f"{fid:26s} reach {r['reach']*100:5.1f}%  day {r['reachDay']*100:5.1f}%  g50 {r['g50']}  g90 {r['g90']}  n {r['n']}")


if __name__ == "__main__":
    main()
