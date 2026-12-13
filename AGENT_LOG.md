# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-08: Bar chart of median sale price by city

- **Asked:** "Read AGENTS.md and docs/data_description_sheet.md first. Then add a horizontal bar chart of the median sale price for each city above the table on index.html. Keep the table and the $10,000 rule as they are." Then: "do it again this time"
- **Agent produced:** The agent first found that index.html was still the placeholder page, with no table and no $10,000 rule, so it stopped and proposed a plan instead of guessing. After approval it added `scripts/city_medians.py`, which writes `data/city_median_prices.json` (sales of $10,000 or more only). It replaced `index.html` with a page showing a horizontal bar chart of the 18 city medians, a table of the same numbers under it, and a note stating the $10,000 rule.
- **Checked or changed:** The agent recomputed the medians from the SQLite file. At a $1,000 cutoff they match the description sheet (Ann Arbor $571,000), and at $10,000 they match the script (Ann Arbor $572,000). Its first phone layout cut off city names and pushed values off the screen. It caught this in a screenshot and moved the names above the bars on narrow screens.

## 2026-11-08: Redesign index.html in the style of a reference page

- **Asked:** (with a screenshot of a reference page; prompt written in Chinese, translated here) "Make the web page follow the format of this example from the professor, with a more polished and complete interface and title. The wording can be a little different, and the colors can change too."
- **Agent produced:** A new look for `index.html`: a dark navy header band with a small label, a large title and an intro line; four headline numbers (cities, sales counted, highest and lowest median); the price rule in a highlighted box; the bar chart and the table each in their own card; a Rank column in the table. All numbers still come from `data/city_median_prices.json`.
- **Checked or changed:** The agent took screenshots at desktop width, phone width and in dark mode. Its first version had the headline numbers stuck to the bottom of the header, and on a phone the table was too wide and cut off its last column. It fixed both and checked again.

## 2026-11-08: Finish the README

- **Asked:** "now finish the README FILE in my repo"
- **Agent produced:** Filled in every README section: the site's title, its question and audience, the live site link, fuller data notes (the price rule, how the medians are defined, and what the site does with each of the "Five things that will bite you"), and the tools used. It removed the "Start here" section, as the template says to, and the "Who did what" section, after asking whether I worked alone.
- **Checked or changed:** The agent recounted the 31 sales over $5,000,000 from the CSV before stating it. It could not open the live site from its environment to confirm the link works, so I need to check that link myself.

## 2026-12-12: Turn index.html into a two-question report

- **Asked:** "Turn index.html into a report page for the college-town home sales data. For now, answer only these two questions, each in its own section with a written answer and a chart: Q1. Which city has the highest median sale price? Show the median sale price of every city. Q2. Using all rows (no price rule), which city's mean sale price is furthest above its median, as a percent of the median? Show the mean and median of every city, and explain in one or two sentences what causes the largest gap." (with the rule that a valid price is $10,000 to $5,000,000, and that every number must be computed from the CSV in the page)
- **Agent produced:** A new `index.html` that loads `data/college_town_home_sales.csv` and computes everything in the browser. Q1: a bar chart of the median valid price in all 18 cities (Davis, CA is highest at $889,000). Q2: a mean-and-median dot chart and a table for all rows (Athens, GA, mean 32.8% above median), with an explanation that one $81,510,000 sale lifts Athens' mean from $462,575 to $491,377. It removed `data/city_median_prices.json` and `scripts/city_medians.py`, which the page no longer uses, and updated the README.
- **Checked or changed:** The agent recomputed every city's median, mean and gap in Python and they matched the page. On a phone the Q2 table ran off the right edge. The agent caught this in a screenshot, then hid the Sales column on narrow screens and shortened the last header to "Gap".

## 2026-12-12: Light/dark mode toggle

- **Asked:** "Add a visible light/dark mode toggle button in the page header. Clicking it should set data-theme="light" or "dark" on the <html> element (the CSS already supports both), remember the choice in localStorage, and default to the system setting when nothing is saved. Make the button keyboard accessible with an aria-label. Open a PR when done."
- **Agent produced:** A pill-shaped button in the top right of the header that names the mode it switches to ("☾ Dark" or "☀ Light"). It sets `data-theme` on `<html>`, saves the choice in localStorage under `theme`, and with nothing saved follows the system setting. A small script in `<head>` applies a saved choice before the page draws, so it never flashes the wrong theme.
- **Checked or changed:** The agent tested in a headless browser with the system set to dark: no saved choice gave the dark theme; pressing Enter on the button switched to light and saved it; the choice survived a reload; Space switched it back. Its first phone layout put the button on top of the small label above the title. It caught this in a screenshot and moved the button above that label on narrow screens.

## 2026-12-12: Build the full Part 2 site

- **Asked:** (with the Part 2 requirements file attached) "carefully read this .md file and construct the website based on the requirements" Then, after the agent described its plan: "yes, go for it"
- **Agent produced:** A rebuilt site in `index.html`, `css/site.css` and five files in `js/`.
  - **Explore:** filters for campus area, city, year, bedrooms, price, living area (slider and number boxes kept in sync) and basement (Any / Yes / No / Unknown). Key numbers, a clickable Leaflet map, a quarterly trend chart, a side-by-side comparison and a sortable table all follow the filters, and every setting is saved in the page address.
  - **Q1–Q10:** each with a written answer and a chart, using six chart types.
  - **Also:** the Insights section (P1 computed from the data, P2 drafted for me to rewrite), the Data and methods section, Chart.js and Leaflet saved in `vendor/`, and `scripts/check_answers.py`.
- **Checked or changed:** The agent wrote `scripts/check_answers.py` first and compared every Q1–Q6 answer and several Q7–Q10 settings with the page. All matched, including a four-way tie for the fastest days on market in Q5 and a five-way tie in Q8 at the full price range. In phone screenshots it found the city table running off the screen, long city names cut off at the left of the charts, rotated axis labels, and the page growing wider than a 320-pixel screen. It fixed each and re-measured at 320, 375, 390 and 414 pixels wide. It could not load the CARTO map tiles from its own environment, so I need to check the map background on the live site.

## 2026-12-12: Design round 1, type and layout

- **Asked:** "yes, and give me the options on what the three designs" (the agent offered four design rounds; I picked "Type and layout" first)
- **Agent produced:**
  - **Type and spacing:** one size scale for type (display, section, question, card, body, small, caption, label) and one for spacing, used across the stylesheet.
  - **Header:** a row of key facts (sales, cities, campus areas, sale-date range), all computed from the data.
  - **Section labels:** numbered 01 to 05.
  - **At a glance:** a strip of six tiles above Q1–Q6, each linking to its question.
  - **Question layout:** on wide screens each question's text, controls and answer sit in a column beside its chart and stay in view while the chart scrolls.
  - **Footer:** links to every section.
- **Checked or changed:** In screenshots the agent found that the Q9 City and Year controls had a large gap between them in the new side column, because an older sizing rule for those two fields stretched them. It fixed that. It re-ran the browser test of every control (no errors, and the shared link still reopens the same view) and checked that nothing scrolls sideways at phone, tablet and desktop width.

## 2026-12-12: Design round 2, chart finish

- **Asked:** "merged, and tell me whats the pros and cons for chart finish and control, and the dashboard" Then: "yes, do chart finish and controls" (chart finish is round 2; controls and details will be round 3)
- **Agent produced:**
  - **Context lines:** a dotted gray line on Q1, Q4, Q5, Q6, Q7 and Q8 for the overall value across all cities or areas (for example "All cities: $410,000"), computed from the same rows as the chart. Each line sits behind the bars, and its label sits above the plot.
  - **Notes on the chart:** Q2 now labels the Athens mean with its largest sale ($81.51M). The note is hidden when the screen is too narrow for it.
  - **Table view:** a "Show as a table" toggle under every chart except Q9, which already lists its months. Each table shows the exact numbers behind the chart, with the answer rows shaded.
  - **Source line:** a source line under every chart.
  - **Value labels:** a thin halo in the card color, so they stay readable where a line crosses them.
- **Checked or changed:** The agent checked the four overall values ($410,000, +3.6%, 11.0 days, 1.13%) against a separate Python calculation, and all matched. In its first screenshots the new dotted lines ran through value labels such as "7.0 days". It moved the gray lines behind the bars and added the label halo. It re-ran the browser test of every control (no errors) and checked that nothing scrolls sideways at phone, tablet and desktop width, in light and dark mode.

## 2026-12-12: Design round 3, controls and details

- **Asked:** "merged, go ahead with round 3"
- **Agent produced:**
  - **Filter chips:** under the summary line, one removable chip for each filter that is on (for example "Sold in 2025 ×"). Removing a chip updates the controls, the results and the page address.
  - **Slider bubbles:** above both living-area handles, showing their values. When the handles are close together, they share one bubble.
  - **Map:** a legend (selected city, matches the filters, outside the selection, circle size). The map now leaves room for the legend so no circle hides behind it.
  - **Map keyboard use:** every city circle is now a button you can reach with Tab, filter with Enter or Space, and hear named by a screen reader.
  - **Loading:** a progress bar with the megabytes downloaded, shimmering placeholders for the key numbers, and a short fade when the page is ready.
  - **Tab:** a house icon and a sentence-case tab title.
  - **Wording:** the same names for the same things everywhere ("Median sale price", "Median living area", "Median price per sq ft").
- **Checked or changed:** The agent pressed Tab through the whole page in light and dark mode and checked that each stop shows a focus ring. Every one did except the map circles: Leaflet let you Tab to them, but they showed no ring and did nothing on Enter. It fixed that, then found that choosing a city with Enter lost keyboard focus, because the map moves the selected circle to the front. It fixed that too. It also saw a city tooltip cut off at the top edge of the map and moved tooltips to the side. It removed every chip in turn with the mouse and keyboard and checked the address and focus each time. It re-ran the browser test of every control (no errors) and checked that nothing scrolls sideways at 320, 360, 375, 414, 820 and 1280 pixels wide.

## 2026-12-13: Replace the map background

- **Asked:** "the map cannot show the background now, it shows it need api key to do so, change the map the an image of United state or other free accessible maps"
- **Agent produced:** The map no longer loads CARTO map tiles. It draws U.S. state outlines from a public-domain U.S. Census Bureau GeoJSON file, now saved in `vendor/us-states/` with a note on where it came from. The outlines use the site's own colors, so they switch with light and dark mode. They sit under the city circles and never catch clicks. The Data and methods section and the map's credit line now name the new source.
- **Checked or changed:** The agent checked that the page makes no requests to an outside map service, that the outlines show in light mode, dark mode and on a phone, and that the browser test of every control, including clicking a city on the map, still passes with no errors.
