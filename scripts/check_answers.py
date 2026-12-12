"""Independent check of the site's Q1-Q6 answers, and sample Q7-Q10 settings.

Reads data/college_town_home_sales.csv with the Python standard library and prints
the numbers the website should show. The website computes its numbers in the browser;
this script exists only to check them a second way. It writes no files.

Run:  python3 scripts/check_answers.py
"""
import csv
import statistics as st
from collections import defaultdict
from datetime import date
from pathlib import Path

CSV = Path(__file__).resolve().parent.parent / "data" / "college_town_home_sales.csv"
LO, HI = 10_000, 5_000_000

with open(CSV, newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))  # every field is read as text

for r in rows:
    r["price"] = int(r["sale_price"])
    r["name"] = f'{r["city"]}, {r["state"]}'
    r["valid"] = LO <= r["price"] <= HI
    if r["list_date"] and r["contract_date"]:
        r["dom"] = (date.fromisoformat(r["contract_date"]) - date.fromisoformat(r["list_date"])).days
    else:
        r["dom"] = None

valid = [r for r in rows if r["valid"]]


def group(rs, key):
    g = defaultdict(list)
    for r in rs:
        g[r[key]].append(r)
    return g


def money(x):
    return f"${x:,.0f}"


print(f"Rows: {len(rows):,}  valid price: {len(valid):,}")

print("\nQ1  median sale price by city (valid prices)")
q1 = sorted(((st.median([r["price"] for r in v]), k, len(v)) for k, v in group(valid, "name").items()), reverse=True)
for m, k, n in q1:
    print(f"  {k:22} {money(m):>12}  n={n}")

print("\nQ2  mean vs median by city (all rows)")
q2 = []
for k, v in group(rows, "name").items():
    p = [r["price"] for r in v]
    mean, med = st.mean(p), st.median(p)
    q2.append(((mean - med) / med * 100, k, mean, med))
for gap, k, mean, med in sorted(q2, reverse=True):
    print(f"  {k:22} mean {money(mean):>11}  median {money(med):>11}  gap {gap:.1f}%")

print("\nQ3  rank by mean: all rows vs valid prices")
mean_all = {k: st.mean([r["price"] for r in v]) for k, v in group(rows, "name").items()}
mean_val = {k: st.mean([r["price"] for r in v]) for k, v in group(valid, "name").items()}
rank_all = {k: i + 1 for i, k in enumerate(sorted(mean_all, key=mean_all.get, reverse=True))}
rank_val = {k: i + 1 for i, k in enumerate(sorted(mean_val, key=mean_val.get, reverse=True))}
for k in sorted(rank_all, key=rank_all.get):
    d = rank_all[k] - rank_val[k]
    flag = f"  moves {'up' if d > 0 else 'down'} {abs(d)}" if d else ""
    print(f"  {k:22} all #{rank_all[k]:<2} {money(mean_all[k]):>11}   valid #{rank_val[k]:<2} {money(mean_val[k]):>11}{flag}")

print("\nQ4  median price change 2024 -> 2025 by campus area (valid prices)")
for k, v in sorted(group(valid, "university").items()):
    a = st.median([r["price"] for r in v if r["sale_date"][:4] == "2024"])
    b = st.median([r["price"] for r in v if r["sale_date"][:4] == "2025"])
    print(f"  {k:50} {money(a):>10} -> {money(b):>10}  {(b - a) / a * 100:+.1f}%")

print("\nQ5  median days on market by campus area (valid prices, both dates)")
for k, v in sorted(group(valid, "university").items(), key=lambda kv: st.median([r["dom"] for r in kv[1] if r["dom"] is not None])):
    d = [r["dom"] for r in v if r["dom"] is not None]
    print(f"  {k:50} {st.median(d):.1f} days  n={len(d)}")

print("\nQ6  tax burden by campus area (valid prices, 0 < tax < 10% of price)")
q6 = []
for k, v in group(valid, "university").items():
    keep = [r for r in v if r["tax_annual_amount"] and 0 < float(r["tax_annual_amount"]) < 0.1 * r["price"]]
    q6.append((sum(float(r["tax_annual_amount"]) for r in keep) / sum(r["price"] for r in keep) * 100, k, len(keep)))
for pct, k, n in sorted(q6, reverse=True):
    print(f"  {k:50} {pct:.2f}%  n={n}")


def q7(beds):
    g = group([r for r in valid if int(r["beds"]) == beds], "name")
    return sorted((st.median([r["price"] for r in v]), k, len(v)) for k, v in g.items())


def q8(lo, hi):
    lo, hi = max(lo, LO), min(hi, HI)
    g = group([r for r in valid if lo <= r["price"] <= hi and r["dom"] is not None], "name")
    return sorted((st.median([r["dom"] for r in v]), k, len(v)) for k, v in g.items())


def q9(city, year):
    c = [0] * 12
    for r in rows:
        if r["name"] == city and r["sale_date"][:4] == str(year):
            c[int(r["sale_date"][5:7]) - 1] += 1
    return c


def q10(campus, budget, min_beds):
    s = [float(r["miles_to_campus"]) for r in valid
         if r["university"] == campus and r["price"] <= min(budget, HI) and int(r["beds"]) >= min_beds]
    return (st.median(s) if s else None), len(s)


print("\nQ7  3 bedrooms, lowest three:", q7(3)[:3])
print("Q7  5 bedrooms, lowest three:", q7(5)[:3])
print("Q8  $200,000-$400,000, shortest three:", q8(200_000, 400_000)[:3])
print("Q8  $0-$99,999,999 (capped), shortest three:", q8(0, 99_999_999)[:3])
print("Q9  Champaign, IL 2025:", q9("Champaign, IL", 2025))
print("Q9  Madison, WI 2024:", q9("Madison, WI", 2024))
print("Q10 UIUC, $400,000, 3+ beds:", q10("University of Illinois Urbana-Champaign", 400_000, 3))
print("Q10 Michigan, $750,000, 4+ beds:", q10("University of Michigan", 750_000, 4))
