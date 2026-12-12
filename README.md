# What homes cost, and how fast they sell, in 18 college towns

An interactive report on the College-town home sales dataset: 35,442 completed home sales in 18 cities around 11 university campuses, collected in March 2026.

**Live site:** https://ray000629-png.github.io/campustown-home-sales-site/

## What the site answers

**Audience:** students, families and university staff comparing college towns, for example someone moving for a degree or a job.

The page has five parts:

1. **Explore.** Filters for campus area, city, year, bedrooms, price range, living area (a slider and number boxes) and basement (Any / Yes / No / Unknown). Key numbers, a clickable map of the 18 cities, a quarterly price trend, a side-by-side comparison and a sortable city table all follow the filters. The filters are saved in the page address, so a copied link reopens the same view.
2. **Q1–Q6**, answered from the full dataset (the filters do not change them):
   - Q1. Highest median sale price by city (Davis, CA, $889,000).
   - Q2. Mean furthest above median, all rows (Athens, GA, 32.8%, driven by one $81,510,000 sale).
   - Q3. Cities that change rank by mean when the price rule is applied (Athens, GA falls 2; Madison, WI and State College, PA rise 1).
   - Q4. Change in median price from 2024 to 2025 by campus area (largest increase: Illinois, +7.6%; decreases: UNC Chapel Hill and UC Davis).
   - Q5. Median days on market by campus area (slowest: Georgia, 27.0 days; fastest: a four-way tie at 7.0 days).
   - Q6. Tax burden by campus area (highest: Illinois, 1.93%; lowest: Purdue, 0.63%).
3. **Q7–Q10**, each with its own controls; the answer and chart update as you change them: lowest median price for a bedroom count, fastest-selling city in a price range, sales by month for a city and year, and median distance to campus for a budget and minimum bedrooms.
4. **Insights**: P1 on impossible prices and how the price rule changes the means, and P2 on working with a coding agent.
5. **Data and methods**: the rules behind every number, how missing values are handled, and the citation.

The numbers above are what the page shows today. The page computes them in your browser from the CSV each time it opens.

## Data notes

- **Valid price:** a `sale_price` from $10,000 to $5,000,000, inclusive. Every number uses valid prices except Q2 and Q3(a), which use all rows, and Q9, which uses every row with a sale date.
- **City** is `city` and `state` together ("Champaign, IL"). **Campus area** is the `university` column.
- **Days on market** is `contract_date − list_date`, only for sales with both dates. A blank date is never treated as zero.
- **Year and month** come from `sale_date`.
- **Medians** unless a question asks for the mean. Ties are always reported in full.
- **No rows are dropped** for sharing a street address; `listing_id` is the key.
- **Missing values:** a blank basement is Unknown, not No; rows without a living area are left out only when the living area filter is narrowed; Q6 uses only tax bills above $0 and under 10% of the price.
- `home_type` is not used, because it is unreliable.

## How it was built

- **Claude Code** (Anthropic's coding agent, in a cloud session) wrote the page, the scripts and the documentation, directed and checked by me. Each step is recorded in `AGENT_LOG.md`.
- **Plain HTML, CSS and JavaScript**, with no build step. GitHub Pages publishes the files as they are (`.github/workflows/pages.yml`).
- **Chart.js** for the charts and **Leaflet** for the map, both saved in `vendor/`. Map tiles by **CARTO** from **OpenStreetMap** data. Fonts: **Inter** and **Source Serif 4** from Google Fonts.
- **Python 3** (standard library) for `scripts/check_answers.py`, which recomputes Q1–Q6 and sample Q7–Q10 settings to check the page: `python3 scripts/check_answers.py`.
- **Playwright with Chromium**, used by the agent to test the page and take screenshots at desktop, tablet and phone width and in dark mode.

### Files

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/site.css` | Styles, including the light and dark color sets |
| `js/data.js` | Loads and reads the CSV; statistics and number formatting |
| `js/charts.js` | Shared chart setup and the theme colors |
| `js/questions.js` | Q1–Q10 and the P1 insight |
| `js/explore.js` | Filters, map, comparison, sortable table and the shareable link |
| `js/main.js` | Starts the page; the light/dark toggle |
| `data/college_town_home_sales.*` | The dataset (never edited) |
| `scripts/check_answers.py` | Independent check of the answers |

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
