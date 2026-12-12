# Home prices in 18 college towns

## What this site is for

A one-page report that answers two questions about the College-town home sales dataset:

1. **Which city has the highest median sale price?** A bar chart shows the median sale price of all 18 cities, using valid prices only. Davis, CA is highest at $889,000.
2. **Which city's mean sale price is furthest above its median, as a percent of the median?** Using all rows, a dot chart and a table show the mean and median of every city. Athens, GA is furthest, with a mean 32.8% above its median, mostly because of one $81,510,000 sale.

**Audience:** students, families and university staff comparing college towns.

## Live site

https://ray000629-png.github.io/campustown-home-sales-site/

## Data notes

**How the numbers are made:** the page loads `data/college_town_home_sales.csv` and computes every number in the browser when it opens. There is no summary file and no script to rerun. Every field is read as text, so `zipcode`, `county_fips` and `parcel_number` keep their leading zeros; only `sale_price` is turned into a number.

**City** means the `city` and `state` columns together, for example "Champaign, IL". It is not the `university` column.

**Valid price (Question 1):** a `sale_price` from $10,000 to $5,000,000, inclusive. This leaves out 40 sales under $10,000 (four under $1,000, one at $0) and 31 over $5,000,000, so 35,371 of the 35,442 sales count.

**All rows (Question 2):** no price rule, as the question asks. This is why the means sit above the medians: a mean is pulled up by a few very large sales, and a median is not.

**Median:** the median of an even number of sales is the average of the middle two. Dollar amounts are shown rounded to the dollar, percents to one decimal place.

**What the site does not use, and why** (from "Five things that will bite you" in `docs/data_description_sheet.md`):

- **Days on market:** not shown, so blank list and contract dates do not matter here.
- **Street addresses:** never used to deduplicate. Every row counts once, so the State College condo units that share an address all stay in.
- **`home_type`:** not used, because it labels almost every row `SINGLE_FAMILY`, including condos.
- **Other impossible values** (0 sq ft homes, huge lots, a $1,000,000,000 tax bill): not used, because the page only reads `city`, `state` and `sale_price`.

## Tools we used

- **Claude Code** (Anthropic's AI coding agent) wrote the page, the data script and the documentation. Each step is recorded in `AGENT_LOG.md`.
- **HTML, CSS and JavaScript**, with no libraries or framework. The page reads the CSV itself, and both charts are drawn with plain HTML and CSS.
- **Python 3** standard library, used by the agent to check the page's numbers a second way.
- **Playwright with Chromium**, used by the agent to screenshot the page at desktop and phone width and in dark mode.
- **GitHub Pages** to publish the site, through `.github/workflows/pages.yml`.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
