// Q1–Q10 and the P1 insight. Q1–Q6 use the full dataset and never follow the Explore filters.
// Q7–Q10 have their own controls and recompute whenever a control changes.
(function () {
  const App = (window.App = window.App || {});
  const { fmt, esc } = App;
  const $ = id => document.getElementById(id);
  const strong = s => `<strong>${esc(s)}</strong>`;
  const setHTML = (id, html) => { $(id).innerHTML = html; };
  const glance = {}; // headline facts for the "at a glance" strip, filled by Q1-Q6

  // Horizontal bar chart of one value per category, the answer categories in orange.
  function hBar(id, items, opts) {
    App.chart(id, T => {
      const hi = new Set(opts.highlight);
      const second = new Set(opts.secondary || []);
      return {
        type: "bar",
        data: {
          labels: items.map(opts.label),
          datasets: [{
            data: items.map(opts.value),
            backgroundColor: items.map((it, i) => hi.has(i) ? T.accent : second.has(i) ? T.primary : T.muted),
            hoverBackgroundColor: items.map((it, i) => hi.has(i) ? T.accent : second.has(i) ? T.primary : T.mutedStrong),
            borderRadius: 4,
            borderSkipped: "start",
            barPercentage: 0.78,
            categoryPercentage: 0.9,
          }],
        },
        options: App.baseOptions(T, {
          indexAxis: "y",
          layout: { padding: { right: (opts.rightPad || 96) * (App.narrow() ? 0.82 : 1), left: opts.leftPad || 0, top: opts.ref ? 24 : 0 } },
          scales: {
            x: App.axis(T, opts.xTitle, Object.assign({
              ticks: { color: T.textSecondary, padding: 6, maxTicksLimit: App.narrow() ? 4 : 8, callback: opts.tick },
            }, opts.xScale || {})),
            y: App.axis(T, App.narrow() ? "" : opts.yTitle, { grid: { display: false }, ticks: App.catTicks(T, i => hi.has(i)), afterFit: App.fitLabels(items.map(opts.label)) }),
          },
          plugins: {
            legend: { display: false },
            tooltip: App.tooltip(T, { callbacks: { title: c => opts.tipTitle(items[c[0].dataIndex]), label: c => opts.tipBody(items[c.dataIndex]) } }),
            endLabels: { labels: items.map(opts.endLabel), bold: items.map((it, i) => hi.has(i)) },
            refLine: opts.ref ? { x: opts.ref.x, label: opts.ref.label, tone: "muted" } : undefined,
          },
        }),
      };
    });
  }

  // ======================= Q1 =======================
  function q1(rows) {
    const valid = rows.filter(r => r.valid);
    const cities = [...App.groupBy(valid, "city")].map(([name, rs]) => ({ name, n: rs.length, med: App.median(rs.map(r => r.price)) }))
      .sort((a, b) => b.med - a.med);
    const top = App.best(cities, c => c.med, true);
    const rest = cities.filter(c => !top.includes(c));
    glance.q1 = { num: fmt.money(top[0].med), text: `<strong>${App.list(top.map(c => esc(c.name)))}</strong>: highest median sale price` };
    const low = App.best(cities, c => c.med, false);
    setHTML("q1-answer",
      `<p>${App.list(top.map(c => strong(c.name)))} ${top.length > 1 ? "tie for" : "has"} the highest median sale price: <strong>${fmt.money(top[0].med)}</strong>` +
      ` (${top.map(c => fmt.sales(c.n)).join(", ")} with a valid price).` +
      ` ${esc(rest[0].name)} is next at ${fmt.money(rest[0].med)}, ${fmt.money(top[0].med - rest[0].med)} lower.` +
      ` The lowest is ${App.list(low.map(c => esc(c.name)))} at ${fmt.money(low[0].med)}.</p>`);
    hBar("c-q1", cities, {
      label: c => c.name, value: c => c.med,
      highlight: cities.map((c, i) => top.includes(c) ? i : -1),
      xTitle: "Median sale price (USD)", yTitle: "City", tick: v => fmt.moneyShort(v),
      tipTitle: c => c.name, tipBody: c => [`Median: ${fmt.money(c.med)}`, `Sales: ${fmt.int(c.n)}`],
      endLabel: c => fmt.money(c.med),
      ref: { x: App.median(valid.map(r => r.price)), label: `All cities: ${fmt.money(App.median(valid.map(r => r.price)))}` },
    });
    App.figTable("c-q1", "Median sale price by city, valid prices", ["City", "Median sale price", "Sales"],
      cities.map(c => ({ cells: [c.name, fmt.money(c.med), fmt.int(c.n)], hi: top.includes(c) })));
  }

  // ======================= Q2 =======================
  function q2(rows) {
    const cities = [...App.groupBy(rows, "city")].map(([name, rs]) => {
      const prices = rs.map(r => r.price).sort((a, b) => a - b);
      const med = App.median(prices), mean = App.mean(prices);
      return { name, prices, n: prices.length, med, mean, gap: (mean - med) / med * 100 };
    }).sort((a, b) => b.gap - a.gap);
    const top = App.best(cities, c => c.gap, true);
    const next = cities.find(c => !top.includes(c));
    const t = top[0];
    glance.q2 = { num: fmt.pct(t.gap), text: `<strong>${App.list(top.map(c => esc(c.name)))}</strong>: mean furthest above the median` };
    const biggest = t.prices[t.prices.length - 1];
    const meanWithout = App.mean(t.prices.slice(0, -1));
    const gapWithout = (meanWithout - t.med) / t.med * 100;
    const over = t.prices.filter(p => p > App.HI).length;
    const datasetMax = Math.max(...rows.map(r => r.price));
    setHTML("q2-answer",
      `<p>${App.list(top.map(c => strong(c.name)))}: the mean sale price, <strong>${fmt.money(t.mean)}</strong>, is <strong>${fmt.pct(t.gap)}</strong> above the median of ${fmt.money(t.med)}` +
      ` (all ${fmt.int(t.n)} sales). ${esc(next.name)} is next at ${fmt.pct(next.gap)}.</p>` +
      `<p><strong>Why:</strong> a few huge sales pull a mean up but barely move a median. ${esc(t.name)} has ${fmt.int(over)} sales over ${fmt.money(App.HI)},` +
      ` and the largest, ${fmt.money(biggest)}${biggest === datasetMax ? ", is the most expensive sale in the whole dataset" : ""}.` +
      ` That one sale alone lifts the mean from ${fmt.money(meanWithout)} to ${fmt.money(t.mean)}; without it the gap would be ${fmt.pct(gapWithout)}.</p>`);

    const hiIdx = new Set(cities.map((c, i) => top.includes(c) ? i : -1));
    App.chart("c-q2", T => ({
      type: "bar",
      data: {
        labels: cities.map(c => c.name),
        datasets: [
          { type: "bar", label: "Gap", data: cities.map(c => [Math.min(c.med, c.mean), Math.max(c.med, c.mean)]),
            backgroundColor: cities.map((c, i) => hiIdx.has(i) ? T.accent : T.mutedStrong), barThickness: 3, borderSkipped: false, order: 3 },
          { type: "line", label: "Median", data: cities.map(c => c.med), indexAxis: "y", showLine: false,
            pointRadius: 6, pointHoverRadius: 8, pointBackgroundColor: T.primary, pointBorderColor: T.card, pointBorderWidth: 2, borderColor: T.primary, order: 2 },
          { type: "line", label: "Mean", data: cities.map(c => c.mean), indexAxis: "y", showLine: false,
            pointRadius: 6, pointHoverRadius: 8, pointBackgroundColor: T.accent, pointBorderColor: T.card, pointBorderWidth: 2, borderColor: T.accent, order: 1 },
        ],
      },
      options: App.baseOptions(T, {
        indexAxis: "y",
        interaction: { mode: "index", axis: "y", intersect: false },
        layout: { padding: { right: App.narrow() ? 58 : 60 } },
        scales: {
          x: App.axis(T, "Sale price (USD)", { min: 0, ticks: { color: T.textSecondary, maxTicksLimit: App.narrow() ? 4 : 8, callback: v => fmt.moneyShort(v) } }),
          y: App.axis(T, App.narrow() ? "" : "City", { grid: { display: false }, ticks: App.catTicks(T, i => hiIdx.has(i)), afterFit: App.fitLabels(cities.map(c => c.name)) }),
        },
        plugins: {
          legend: {
            display: true, position: "top", align: "start",
            labels: { color: T.textSecondary, usePointStyle: true, pointStyle: "circle", boxWidth: 8, boxHeight: 8, padding: 14,
              filter: item => item.datasetIndex > 0, sort: (a, b) => a.datasetIndex - b.datasetIndex, font: { family: T.font, size: 12, weight: 600 } },
          },
          tooltip: App.tooltip(T, {
            filter: item => item.datasetIndex > 0,
            callbacks: {
              title: c => cities[c[0].dataIndex].name,
              label: c => `${c.dataset.label}: ${fmt.money(c.raw)}`,
              footer: c => `Gap: ${fmt.signedPct(cities[c[0].dataIndex].gap)} of the median · ${fmt.sales(cities[c[0].dataIndex].n)}`,
            },
          }),
          endLabels: { datasetIndex: 1, mode: "right", labels: cities.map(c => fmt.signedPct(c.gap)), bold: cities.map((c, i) => hiIdx.has(i)) },
          note: { datasetIndex: 2, index: cities.indexOf(t), text: `Largest sale: ${fmt.moneyShort(biggest)}` },
        },
      }),
    }));
    App.figTable("c-q2", "Mean and median sale price by city, all rows", ["City", "Median", "Mean", "Gap"],
      cities.map(c => ({ cells: [c.name, fmt.money(c.med), fmt.money(c.mean), fmt.signedPct(c.gap)], hi: top.includes(c) })));
  }

  // ======================= Q3 =======================
  function rankBy(groups) {
    const means = [...groups].map(([name, rs]) => ({ name, mean: App.mean(rs.map(r => r.price)), n: rs.length }))
      .sort((a, b) => b.mean - a.mean);
    const out = new Map();
    means.forEach((m, i) => out.set(m.name, Object.assign(m, { rank: i + 1 })));
    return out;
  }
  App.rankByMean = rankBy;

  function q3(rows) {
    const all = rankBy(App.groupBy(rows, "city"));
    const val = rankBy(App.groupBy(rows.filter(r => r.valid), "city"));
    const cities = [...all.values()].map(a => {
      const v = val.get(a.name);
      return { name: a.name, rankAll: a.rank, rankValid: v.rank, meanAll: a.mean, meanValid: v.mean, moved: a.rank - v.rank };
    });
    const changed = cities.filter(c => c.moved !== 0).sort((a, b) => Math.abs(b.moved) - Math.abs(a.moved) || a.rankAll - b.rankAll);
    glance.q3 = { num: `${fmt.int(changed.length)} ${changed.length === 1 ? "city" : "cities"}`, text: `change rank by mean when the price rule is applied` + (changed.length ? `, led by <strong>${esc(changed[0].name)}</strong>` : "") };
    const ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
    const phrase = c => `${strong(c.name)} ${c.moved > 0 ? "rises" : "falls"} <strong>${Math.abs(c.moved)}</strong> ${Math.abs(c.moved) === 1 ? "place" : "places"} (${ord(c.rankAll)} to ${ord(c.rankValid)})`;
    const biggestDrop = changed.find(c => c.moved < 0);
    setHTML("q3-answer", changed.length
      ? `<p>${changed.length === 1 ? "One city changes" : `${fmt.int(changed.length)} cities change`} rank: ${App.list(changed.map(phrase))}. The other ${fmt.int(cities.length - changed.length)} keep their place.</p>` +
        (biggestDrop ? `<p>${esc(biggestDrop.name)}'s mean falls from ${fmt.money(biggestDrop.meanAll)} with all rows to ${fmt.money(biggestDrop.meanValid)} with valid prices, because the price rule removes its sales over ${fmt.money(App.HI)}. That drop lets the cities just below it move up.</p>` : "")
      : `<p>No city changes rank.</p>`);

    const n = cities.length;
    const ordered = cities.slice().sort((a, b) => Math.abs(a.moved) - Math.abs(b.moved)); // changed cities drawn on top
    App.chart("c-q3", T => {
      const narrow = App.narrow();
      return {
        type: "line",
        data: {
          labels: narrow ? ["All rows", "Valid only"] : ["All rows", "Valid prices only"],
          datasets: ordered.map(c => ({
            label: c.name,
            data: [c.rankAll, c.rankValid],
            borderColor: c.moved ? T.accent : T.muted,
            backgroundColor: c.moved ? T.accent : T.mutedStrong,
            borderWidth: c.moved ? 3 : 1.5,
            pointRadius: c.moved ? 5 : 3.5,
            pointHoverRadius: 7,
            pointBorderColor: T.card,
            pointBorderWidth: 1.5,
            highlight: !!c.moved,
            leftLabel: narrow ? `${c.name} ${c.rankAll}` : `${c.name}  ${c.rankAll}`,
            rightLabel: narrow ? `${c.rankValid} ${c.name}` : `${c.rankValid}  ${c.name}`,
            meta: c,
          })),
        },
        options: App.baseOptions(T, {
          layout: { padding: { left: narrow ? 124 : 170, right: narrow ? 124 : 170, top: 8 } },
          scales: {
            x: App.axis(T, "", { grid: { color: T.grid }, offset: false, ticks: { color: T.text, maxRotation: 0, font: { family: T.font, size: narrow ? 11 : 13, weight: 700 }, padding: 10 } }),
            y: { reverse: true, min: 0.5, max: n + 0.5, display: false },
          },
          plugins: {
            legend: { display: false },
            slopeLabels: { enabled: true, size: narrow ? 10.5 : 12 },
            tooltip: App.tooltip(T, {
              callbacks: {
                title: c => c[0].dataset.meta.name,
                label: c => {
                  const m = c.dataset.meta;
                  return c.dataIndex === 0 ? `All rows: rank ${m.rankAll}, mean ${fmt.money(m.meanAll)}` : `Valid prices: rank ${m.rankValid}, mean ${fmt.money(m.meanValid)}`;
                },
                footer: c => { const m = c[0].dataset.meta; return m.moved ? `${m.moved > 0 ? "Up" : "Down"} ${Math.abs(m.moved)} ${Math.abs(m.moved) === 1 ? "place" : "places"}` : "No change in rank"; },
              },
            }),
          },
        }),
      };
    });
    App.figTable("c-q3", "Rank by mean sale price, all rows and valid prices", ["City", "Rank, all rows", "Rank, valid prices", "Change"],
      cities.slice().sort((a, b) => a.rankAll - b.rankAll).map(c => ({
        cells: [c.name, String(c.rankAll), String(c.rankValid), c.moved ? `${c.moved > 0 ? "Up" : "Down"} ${Math.abs(c.moved)}` : "None"], hi: !!c.moved })));
  }

  // ======================= Q4 =======================
  function q4(rows) {
    const valid = rows.filter(r => r.valid);
    const areas = [...App.groupBy(valid, "campus")].map(([name, rs]) => {
      const a = rs.filter(r => r.year === 2024).map(r => r.price), b = rs.filter(r => r.year === 2025).map(r => r.price);
      const m24 = App.median(a), m25 = App.median(b);
      return { name, short: App.shortCampus(name), m24, m25, n24: a.length, n25: b.length, pct: (m25 - m24) / m24 * 100 };
    }).sort((a, b) => b.pct - a.pct);
    const top = App.best(areas, a => a.pct, true).filter(a => a.pct > 0);
    const down = areas.filter(a => a.pct < 0).sort((a, b) => a.pct - b.pct);
    glance.q4 = { num: fmt.signedPct(top[0].pct), text: `<strong>${App.list(top.map(a => esc(App.shortCampus(a.name))))}</strong>: largest rise in median price, 2024 to 2025` };
    const desc = a => `${fmt.money(a.m24)} in 2024 to ${fmt.money(a.m25)} in 2025`;
    setHTML("q4-answer",
      `<p><strong>Largest increase:</strong> ${App.list(top.map(a => strong(a.name)))}, <strong>${fmt.signedPct(top[0].pct)}</strong> (${desc(top[0])}).</p>` +
      `<p><strong>${down.length ? (down.length === 1 ? "One campus area had a decrease" : `${fmt.int(down.length)} campus areas had a decrease`) : "No campus area had a decrease"}${down.length ? ":" : "."}</strong> ` +
      (down.length ? App.list(down.map(a => `${strong(a.name)}, <strong>${fmt.signedPct(a.pct)}</strong> (${desc(a)})`)) + "." : "") + `</p>`);
    const min = Math.min(0, ...areas.map(a => a.pct)), max = Math.max(0, ...areas.map(a => a.pct));
    const span = max - min || 1;
    hBar("c-q4", areas, {
      label: a => a.short, value: a => a.pct,
      highlight: areas.map((a, i) => top.includes(a) ? i : -1),
      secondary: areas.map((a, i) => a.pct < 0 ? i : -1),
      xTitle: "Change in median sale price, 2024 to 2025 (%)", yTitle: "Campus area",
      tick: v => fmt.signedPct(v).replace(".0%", "%"),
      xScale: { suggestedMin: min - span * (App.narrow() ? 0.45 : 0.18), suggestedMax: max + span * (App.narrow() ? 0.3 : 0.12) },
      rightPad: 16,
      tipTitle: a => a.name,
      tipBody: a => [`2024: ${fmt.money(a.m24)} (${fmt.sales(a.n24)})`, `2025: ${fmt.money(a.m25)} (${fmt.sales(a.n25)})`, `Change: ${fmt.signedPct(a.pct)}`],
      endLabel: a => fmt.signedPct(a.pct),
      ref: (() => {
        const a = App.median(valid.filter(r => r.year === 2024).map(r => r.price)), b = App.median(valid.filter(r => r.year === 2025).map(r => r.price));
        const pct = (b - a) / a * 100;
        return { x: pct, label: `All areas: ${fmt.signedPct(pct)}` };
      })(),
    });
    App.figTable("c-q4", "Median sale price in 2024 and 2025 by campus area", ["Campus area", "2024", "2025", "Change"],
      areas.map(a => ({ cells: [a.short, fmt.money(a.m24), fmt.money(a.m25), fmt.signedPct(a.pct)], hi: top.includes(a) || a.pct < 0 })));
  }

  // ======================= Q5 =======================
  function q5(rows) {
    const withDom = rows.filter(r => r.valid && r.dom !== null);
    const areas = [...App.groupBy(withDom, "campus")].map(([name, rs]) => ({ name, short: App.shortCampus(name), n: rs.length, med: App.median(rs.map(r => r.dom)) }))
      .sort((a, b) => b.med - a.med || a.short.localeCompare(b.short));
    const slow = App.best(areas, a => a.med, true), fast = App.best(areas, a => a.med, false);
    glance.q5 = { num: fmt.days(slow[0].med), text: `<strong>${App.list(slow.map(a => esc(App.shortCampus(a.name))))}</strong>: slowest median days on market` };
    const who = (list, word) => list.length === 1
      ? `${strong(list[0].name)}, with a median of <strong>${fmt.days(list[0].med)}</strong> (${fmt.sales(list[0].n)})`
      : `a ${list.length}-way tie at <strong>${fmt.days(list[0].med)}</strong>: ${App.list(list.map(a => `${strong(a.name)} (${fmt.sales(a.n)})`))}`;
    setHTML("q5-answer",
      `<p><strong>Slowest:</strong> ${who(slow)}.</p><p><strong>Fastest:</strong> ${who(fast)}.</p>` +
      `<p>Days on market is the time from listing to contract, so only the ${fmt.int(withDom.length)} valid-price sales with both dates count.</p>`);
    hBar("c-q5", areas, {
      label: a => a.short, value: a => a.med,
      highlight: areas.map((a, i) => slow.includes(a) ? i : -1),
      secondary: areas.map((a, i) => fast.includes(a) ? i : -1),
      xTitle: "Median days on market", yTitle: "Campus area", tick: v => fmt.int(v),
      xScale: { min: 0 }, rightPad: 80,
      tipTitle: a => a.name, tipBody: a => [`Median: ${fmt.days(a.med)}`, `Sales with both dates: ${fmt.int(a.n)}`],
      endLabel: a => fmt.days(a.med),
      ref: { x: App.median(withDom.map(r => r.dom)), label: `All areas: ${fmt.days(App.median(withDom.map(r => r.dom)))}` },
    });
    App.figTable("c-q5", "Median days on market by campus area", ["Campus area", "Median days", "Sales with both dates"],
      areas.map(a => ({ cells: [a.short, fmt.one(a.med), fmt.int(a.n)], hi: slow.includes(a) || fast.includes(a) })));
  }

  // ======================= Q6 =======================
  function q6(rows) {
    const keep = rows.filter(r => r.valid && r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price);
    const areas = [...App.groupBy(keep, "campus")].map(([name, rs]) => {
      const tax = App.sum(rs.map(r => r.tax)), price = App.sum(rs.map(r => r.price));
      return { name, short: App.shortCampus(name), n: rs.length, tax, price, pct: tax / price * 100 };
    }).sort((a, b) => b.pct - a.pct);
    const hi = App.best(areas, a => a.pct, true), lo = App.best(areas, a => a.pct, false);
    glance.q6 = { num: fmt.pct2(hi[0].pct), text: `<strong>${App.list(hi.map(a => esc(App.shortCampus(a.name))))}</strong>: highest tax burden` };
    const who = list => App.list(list.map(a => `${strong(a.name)}, <strong>${fmt.pct2(a.pct)}</strong> (${fmt.money(a.tax)} in tax on ${fmt.money(a.price)} of sales, ${fmt.sales(a.n)})`));
    setHTML("q6-answer",
      `<p><strong>Highest tax burden:</strong> ${who(hi)}.</p><p><strong>Lowest:</strong> ${who(lo)}.</p>` +
      `<p>Each campus area's total annual tax divided by its total sale price, using the ${fmt.int(keep.length)} valid-price sales with a tax bill above $0 and under 10% of the price.</p>`);
    const overall = App.sum(keep.map(r => r.tax)) / App.sum(keep.map(r => r.price)) * 100;
    const hiIdx = new Set(areas.map((a, i) => hi.includes(a) ? i : -1));
    const loIdx = new Set(areas.map((a, i) => lo.includes(a) ? i : -1));
    App.chart("c-q6", T => {
      const color = i => hiIdx.has(i) ? T.accent : loIdx.has(i) ? T.primary : T.mutedStrong;
      return {
        type: "bar",
        data: {
          labels: areas.map(a => a.short),
          datasets: [
            { type: "bar", data: areas.map(a => a.pct), backgroundColor: areas.map((a, i) => hiIdx.has(i) || loIdx.has(i) ? color(i) : T.muted), barThickness: 2, order: 2 },
            { type: "line", data: areas.map(a => a.pct), indexAxis: "y", showLine: false, pointRadius: 7, pointHoverRadius: 9,
              pointBackgroundColor: areas.map((a, i) => color(i)), pointBorderColor: T.card, pointBorderWidth: 2, order: 1 },
          ],
        },
        options: App.baseOptions(T, {
          indexAxis: "y",
          interaction: { mode: "index", axis: "y", intersect: false },
          layout: { padding: { right: 24, top: 24 } },
          scales: {
            x: App.axis(T, "Total annual tax ÷ total sale price (%)", { min: 0, suggestedMax: Math.max(...areas.map(a => a.pct)) * 1.18,
              ticks: { color: T.textSecondary, maxTicksLimit: 6, callback: v => fmt.one(v) + "%" } }),
            y: App.axis(T, App.narrow() ? "" : "Campus area", { grid: { display: false }, ticks: App.catTicks(T, i => hiIdx.has(i) || loIdx.has(i)), afterFit: App.fitLabels(areas.map(a => a.short)) }),
          },
          plugins: {
            legend: { display: false },
            tooltip: App.tooltip(T, {
              filter: item => item.datasetIndex === 1,
              callbacks: {
                title: c => areas[c[0].dataIndex].name,
                label: c => { const a = areas[c.dataIndex]; return [`Tax burden: ${fmt.pct2(a.pct)}`, `Total tax: ${fmt.money(a.tax)}`, `Total sale price: ${fmt.money(a.price)}`, `Sales used: ${fmt.int(a.n)}`]; },
              },
            }),
            endLabels: { datasetIndex: 1, offset: 12, labels: areas.map(a => fmt.pct2(a.pct)), bold: areas.map((a, i) => hiIdx.has(i) || loIdx.has(i)) },
            refLine: { x: overall, label: `All areas: ${fmt.pct2(overall)}`, tone: "muted" },
          },
        }),
      };
    });
    App.figTable("c-q6", "Tax burden by campus area", ["Campus area", "Tax burden", "Total tax", "Sales used"],
      areas.map(a => ({ cells: [a.short, fmt.pct2(a.pct), fmt.money(a.tax), fmt.int(a.n)], hi: hi.includes(a) || lo.includes(a) })));
  }

  // ======================= Q7 =======================
  function sizeBox(id, count) {
    $(id).style.height = Math.max(12, 5 + count * 1.9) + "rem";
  }

  App.q7 = () => {
    const rows = App.rows;
    const beds = Number($("q7-beds").value);
    const sel = rows.filter(r => r.valid && r.beds === beds);
    const allCities = [...new Set(rows.map(r => r.city))].sort();
    const cities = [...App.groupBy(sel, "city")].map(([name, rs]) => ({ name, n: rs.length, med: App.median(rs.map(r => r.price)) }))
      .sort((a, b) => a.med - b.med || a.name.localeCompare(b.name));
    const none = allCities.filter(c => !cities.some(x => x.name === c));
    const word = `${beds}-bedroom`;
    $("q7-chart-title").textContent = `Median sale price of ${word} homes by city`;
    if (!cities.length) {
      setHTML("q7-answer", `<p>No valid-price sales have exactly ${beds} bedrooms. Choose another number.</p>`);
      sizeBox("q7-box", 6);
      App.chartEmpty("c-q7", "No sales match this bedroom count.");
      App.figTable("c-q7", "Median sale price by city", ["City", "Median sale price", "Sales"], []);
      return;
    }
    const low = App.best(cities, c => c.med, false);
    const high = App.best(cities, c => c.med, true);
    const few = cities.filter(c => c.n < 10).length;
    setHTML("q7-answer",
      `<p>For homes with exactly <strong>${beds}</strong> ${beds === 1 ? "bedroom" : "bedrooms"}, ${App.list(low.map(c => strong(c.name)))} ${low.length > 1 ? "tie for" : "has"} the lowest median sale price: <strong>${fmt.money(low[0].med)}</strong> (${low.map(c => fmt.sales(c.n)).join(", ")}).` +
      (cities.length > 1 ? ` The highest is ${App.list(high.map(c => esc(c.name)))} at ${fmt.money(high[0].med)}.` : "") + `</p>` +
      `<p>${sel.length === 1 ? "1 valid-price sale" : `${fmt.int(sel.length)} valid-price sales`} in ${fmt.int(cities.length)} ${cities.length === 1 ? "city" : "cities"}.` +
      (none.length ? ` No ${word} sales in ${App.list(none.map(esc))}.` : "") +
      (few ? ` ${few === 1 ? "One median is" : `${fmt.int(few)} medians are`} based on fewer than 10 sales, so treat ${few === 1 ? "it" : "them"} with care.` : "") + `</p>`);
    sizeBox("q7-box", cities.length);
    hBar("c-q7", cities, {
      label: c => c.name, value: c => c.med,
      highlight: cities.map((c, i) => low.includes(c) ? i : -1),
      xTitle: "Median sale price (USD)", yTitle: "City", tick: v => fmt.moneyShort(v),
      xScale: { min: 0 }, rightPad: App.narrow() ? 126 : 150,
      tipTitle: c => c.name, tipBody: c => [`Median: ${fmt.money(c.med)}`, `Sales: ${fmt.int(c.n)}`],
      endLabel: c => `${fmt.money(c.med)} · ${fmt.int(c.n)}`,
      ref: { x: App.median(sel.map(r => r.price)), label: `All cities: ${fmt.money(App.median(sel.map(r => r.price)))}` },
    });
    App.figTable("c-q7", `Median sale price of ${word} homes by city`, ["City", "Median sale price", "Sales"],
      cities.map(c => ({ cells: [c.name, fmt.money(c.med), fmt.int(c.n)], hi: low.includes(c) })));
  };

  // ======================= Q8 =======================
  const readNum = id => {
    const raw = $(id).value.trim();
    if (raw === "") return null;
    const v = Number(raw);
    return Number.isFinite(v) ? v : NaN;
  };

  App.q8 = () => {
    const min = readNum("q8-min"), max = readNum("q8-max");
    const bad = (v, id) => { $(id).classList.toggle("invalid", v === null || Number.isNaN(v) || v < 0); return v === null || Number.isNaN(v) || v < 0; };
    const badMin = bad(min, "q8-min"), badMax = bad(max, "q8-max");
    if (badMin || badMax) {
      setHTML("q8-answer", `<p>Enter a minimum and a maximum price of $0 or more.</p>`);
      sizeBox("q8-box", 6);
      return App.chartEmpty("c-q8", "Enter a price range to see the chart.");
    }
    if (min > max) {
      setHTML("q8-answer", `<p>The minimum price is higher than the maximum. Swap them to see results.</p>`);
      sizeBox("q8-box", 6);
      return App.chartEmpty("c-q8", "The minimum price is higher than the maximum.");
    }
    const lo = Math.max(min, App.LO), hi = Math.min(max, App.HI);
    const rangeText = `${fmt.money(min)} to ${fmt.money(max)}`;
    const capNote = (min < App.LO || max > App.HI)
      ? ` Only valid prices count, so the range used is ${fmt.money(lo)} to ${fmt.money(hi)}.` : "";
    const sel = lo <= hi ? App.rows.filter(r => r.valid && r.dom !== null && r.price >= lo && r.price <= hi) : [];
    $("q8-chart-title").textContent = `Median days on market by city, ${fmt.moneyShort(min)} to ${fmt.moneyShort(max)}`;
    if (!sel.length) {
      setHTML("q8-answer", `<p>No sales between ${rangeText} have both a list and a contract date.${capNote} Try a wider range.</p>`);
      sizeBox("q8-box", 6);
      App.figTable("c-q8", "Median days on market by city", ["City", "Median days", "Sales used"], []);
      return App.chartEmpty("c-q8", "No sales match this price range.");
    }
    const cities = [...App.groupBy(sel, "city")].map(([name, rs]) => ({ name, n: rs.length, med: App.median(rs.map(r => r.dom)) }))
      .sort((a, b) => a.med - b.med || a.name.localeCompare(b.name));
    const fast = App.best(cities, c => c.med, false);
    const slow = App.best(cities, c => c.med, true);
    setHTML("q8-answer",
      `<p>For sales from ${rangeText}, ` +
      (fast.length === 1
        ? `${strong(fast[0].name)} has the shortest median days on market: <strong>${fmt.days(fast[0].med)}</strong> (${fmt.sales(fast[0].n)} used).`
        : `the shortest median days on market is <strong>${fmt.days(fast[0].med)}</strong>, a ${fast.length}-way tie between ${App.list(fast.map(c => `${strong(c.name)} (${fmt.sales(c.n)})`))}.`) +
      (cities.length > 1 ? ` The longest is ${App.list(slow.map(c => esc(c.name)))} at ${fmt.days(slow[0].med)}.` : "") + `</p>` +
      `<p>${fmt.int(sel.length)} ${sel.length === 1 ? "sale" : "sales"} with both a list and a contract date, in ${fmt.int(cities.length)} ${cities.length === 1 ? "city" : "cities"}.${capNote}</p>`);
    sizeBox("q8-box", cities.length);
    hBar("c-q8", cities, {
      label: c => c.name, value: c => c.med,
      highlight: cities.map((c, i) => fast.includes(c) ? i : -1),
      xTitle: "Median days on market", yTitle: "City", tick: v => fmt.int(v),
      xScale: { min: 0 }, rightPad: App.narrow() ? 118 : 140,
      tipTitle: c => c.name, tipBody: c => [`Median: ${fmt.days(c.med)}`, `Sales used: ${fmt.int(c.n)}`],
      endLabel: c => `${fmt.one(c.med)} d · ${fmt.int(c.n)}`,
      ref: { x: App.median(sel.map(r => r.dom)), label: `All cities: ${fmt.days(App.median(sel.map(r => r.dom)))}` },
    });
    App.figTable("c-q8", "Median days on market by city for the selected price range", ["City", "Median days", "Sales used"],
      cities.map(c => ({ cells: [c.name, fmt.one(c.med), fmt.int(c.n)], hi: fast.includes(c) })));
  };

  // ======================= Q9 =======================
  App.q9 = () => {
    const city = $("q9-city").value, year = Number($("q9-year").value);
    const counts = new Array(12).fill(0);
    for (const r of App.rows) if (r.city === city && r.year === year) counts[r.month - 1]++;
    const total = App.sum(counts);
    const months = counts.map((n, i) => ({ i, n }));
    $("q9-chart-title").textContent = `Number of sales by month, ${city}, ${year}`;
    const lastMonth = Math.max(...App.rows.filter(r => r.year === year).map(r => r.month));
    const partial = lastMonth < 12 ? ` The data was collected in March 2026, so ${year} only has sales through ${App.MONTHS_LONG[lastMonth - 1]}.` : "";
    const grid = $("q9-months");
    if (!total) {
      setHTML("q9-answer", `<p>${esc(city)} has no sales with a sale date in ${year}.${partial}</p>`);
      grid.innerHTML = "";
      return App.chartEmpty("c-q9", "No sales match this city and year.");
    }
    const peak = App.best(months, m => m.n, true);
    const peakSet = new Set(peak.map(m => m.i));
    setHTML("q9-answer",
      `<p>In ${strong(city)} in <strong>${year}</strong>, the peak ${peak.length > 1 ? "months were" : "month was"} ${App.list(peak.map(m => strong(App.MONTHS_LONG[m.i])))}, with <strong>${fmt.sales(peak[0].n)}</strong>${peak.length > 1 ? " each" : ""}, out of ${fmt.int(total)} for the year.${partial}</p>`);
    grid.innerHTML = months.map(m => `<li class="${peakSet.has(m.i) ? "peak" : ""}">${App.MONTHS[m.i]}<b>${fmt.int(m.n)}</b></li>`).join("");
    App.chart("c-q9", T => ({
      type: "line",
      data: {
        labels: App.narrow() ? App.MONTHS.map(m => m[0]) : App.MONTHS,
        datasets: [{
          data: counts,
          borderColor: T.primary,
          borderWidth: 2,
          tension: 0.25,
          fill: false,
          pointRadius: months.map(m => peakSet.has(m.i) ? 7 : 4),
          pointHoverRadius: 8,
          pointBackgroundColor: months.map(m => peakSet.has(m.i) ? T.accent : T.primary),
          pointBorderColor: T.card,
          pointBorderWidth: 2,
        }],
      },
      options: App.baseOptions(T, {
        interaction: { mode: "index", intersect: false },
        layout: { padding: { top: 24, right: 8 } },
        scales: {
          x: App.axis(T, `Month of sale (${year})`, { grid: { display: false }, ticks: { color: T.textSecondary, maxRotation: 0, autoSkip: false } }),
          y: App.axis(T, "Number of sales", { beginAtZero: true, grace: "12%", ticks: { color: T.textSecondary, precision: 0, maxTicksLimit: 6 } }),
        },
        plugins: {
          legend: { display: false },
          tooltip: App.tooltip(T, { callbacks: { title: c => `${App.MONTHS_LONG[c[0].dataIndex]} ${year}`, label: c => fmt.sales(c.raw) } }),
          endLabels: { mode: "above", labels: months.map(m => peakSet.has(m.i) ? fmt.int(m.n) : null), bold: months.map(() => true) },
        },
      }),
    }));
  };

  // ======================= Q10 =======================
  App.q10 = () => {
    const campus = $("q10-campus").value;
    const budget = readNum("q10-budget"), minBeds = readNum("q10-beds");
    const badB = budget === null || Number.isNaN(budget) || budget < 0;
    const badBeds = minBeds === null || Number.isNaN(minBeds) || minBeds < 0;
    $("q10-budget").classList.toggle("invalid", badB);
    $("q10-beds").classList.toggle("invalid", badBeds);
    if (badB || badBeds) {
      setHTML("q10-answer", `<p>Enter a budget of $0 or more and a minimum number of bedrooms of 0 or more.</p>`);
      return App.chartEmpty("c-q10", "Enter a budget and a minimum number of bedrooms.");
    }
    const cap = Math.min(budget, App.HI);
    const sel = App.rows.filter(r => r.valid && r.campus === campus && r.price <= cap && r.beds !== null && r.beds >= minBeds);
    const capNote = budget > App.HI ? ` Prices above ${fmt.money(App.HI)} never count, so the budget used is ${fmt.money(App.HI)}.` : "";
    const lowNote = budget < App.LO ? ` Valid prices start at ${fmt.money(App.LO)}, so a lower budget matches no sales.` : "";
    const bedWord = `at least ${fmt.int(minBeds)} ${minBeds === 1 ? "bedroom" : "bedrooms"}`;
    if (!sel.length) {
      setHTML("q10-answer", `<p>No sales in the ${esc(campus)} area cost ${fmt.money(budget)} or less with ${bedWord}.${capNote}${lowNote} Try a higher budget or fewer bedrooms.</p>`);
      App.figTable("c-q10", "Qualifying sales by distance to campus", ["Miles to campus", "Sales"], []);
      return App.chartEmpty("c-q10", "No sales match these settings.");
    }
    const miles = sel.map(r => r.miles);
    const med = App.median(miles);
    setHTML("q10-answer",
      `<p>In the ${strong(campus)} area, <strong>${fmt.sales(sel.length)}</strong> had a price of ${fmt.money(budget)} or less and ${bedWord}.` +
      ` Their median distance to campus is <strong>${fmt.one(med)} miles</strong> (straight line).${capNote}</p>`);
    const step = 0.5;
    const top = Math.ceil((Math.max(...miles) + 1e-9) / step) * step;
    const bins = [];
    for (let x = 0; x < top - 1e-9; x += step) bins.push({ lo: x, hi: x + step, n: 0 });
    for (const m of miles) bins[Math.min(bins.length - 1, Math.floor(m / step))].n++;
    App.chart("c-q10", T => ({
      type: "bar",
      data: {
        datasets: [{
          data: bins.map(b => ({ x: b.lo + step / 2, y: b.n })),
          backgroundColor: T.primary,
          hoverBackgroundColor: T.accent,
          borderRadius: 3,
          barPercentage: 0.92,
          categoryPercentage: 1,
        }],
      },
      options: App.baseOptions(T, {
        layout: { padding: { top: 24, right: 8 } },
        scales: {
          x: App.axis(T, "Straight-line miles to campus", { type: "linear", min: 0, max: top, grid: { display: false },
            ticks: { color: T.textSecondary, stepSize: top > 10 ? 2 : 1, callback: v => fmt.int(v) } }),
          y: App.axis(T, "Number of sales", { beginAtZero: true, grace: "8%", ticks: { color: T.textSecondary, precision: 0, maxTicksLimit: 6 } }),
        },
        plugins: {
          legend: { display: false },
          tooltip: App.tooltip(T, { callbacks: {
            title: c => { const b = bins[c[0].dataIndex]; return `${fmt.one(b.lo)} to ${fmt.one(b.hi)} miles`; },
            label: c => fmt.sales(c.raw.y),
          } }),
          refLine: { x: med, label: `Median ${fmt.one(med)} mi` },
        },
      }),
    }));
    App.figTable("c-q10", "Qualifying sales by distance to campus", ["Miles to campus", "Sales"],
      bins.map(b => ({ cells: [`${fmt.one(b.lo)} to ${fmt.one(b.hi)}`, fmt.int(b.n)], hi: med >= b.lo && med < b.hi })));
  };

  // ======================= P1 insight =======================
  function p1(rows) {
    const valid = rows.filter(r => r.valid);
    const low = rows.filter(r => r.price < App.LO), high = rows.filter(r => r.price > App.HI);
    const under1k = rows.filter(r => r.price < 1000).length;
    const minP = Math.min(...rows.map(r => r.price)), maxP = Math.max(...rows.map(r => r.price));
    const meanAll = App.mean(rows.map(r => r.price)), meanVal = App.mean(valid.map(r => r.price));
    const medAll = App.median(rows.map(r => r.price)), medVal = App.median(valid.map(r => r.price));
    const byAll = App.groupBy(rows, "city");
    const cities = [...byAll].map(([name, rs]) => {
      const v = rs.filter(r => r.valid);
      const ma = App.mean(rs.map(r => r.price)), mv = App.mean(v.map(r => r.price));
      const da = App.median(rs.map(r => r.price)), dv = App.median(v.map(r => r.price));
      return { name, removed: rs.length - v.length, ma, mv, dMean: mv - ma, dMed: dv - da, pctMean: (mv - ma) / ma * 100, gapAll: (ma - da) / da * 100, gapVal: (mv - dv) / dv * 100 };
    }).filter(c => c.removed > 0).sort((a, b) => Math.abs(b.dMean) - Math.abs(a.dMean));
    const athens = cities[0];
    const allRank = rankBy(byAll), valRank = rankBy(App.groupBy(valid, "city"));
    const moved = [...allRank.values()].filter(c => valRank.get(c.name).rank !== c.rank);
    const signedMoney = x => (x > 0 ? "+" : x < 0 ? "−" : "") + fmt.money(Math.abs(x));
    setHTML("p1-text", `
      <p><strong>The problem.</strong> “Some prices are impossible” is the third of the “Five things that will bite you.” ${fmt.int(low.length)} sales are under $10,000 (${fmt.int(under1k)} under $1,000, the lowest ${fmt.money(minP)}) and ${fmt.int(high.length)} are over $5,000,000, up to ${fmt.money(maxP)}. A $0 sale is not a market price, and an ${fmt.moneyShort(maxP)} “home” is almost certainly a large commercial or apartment property.</p>
      <p><strong>What I did.</strong> I kept only valid prices, from $10,000 to $5,000,000 inclusive, for every number except Q2, Q3(a) and Q9, which ask for all rows. The rule removes ${fmt.int(low.length + high.length)} of ${fmt.int(rows.length)} rows (${fmt.pct2((low.length + high.length) / rows.length * 100)}).</p>
      <p><strong>How it changed the results.</strong> Across all cities the mean falls from ${fmt.money(meanAll)} to ${fmt.money(meanVal)}, while the median ${medAll === medVal ? `stays at ${fmt.money(medAll)}` : `only moves from ${fmt.money(medAll)} to ${fmt.money(medVal)}`}. The effect is concentrated: in ${esc(athens.name)} the mean drops ${fmt.money(Math.abs(athens.dMean))} (${fmt.signedPct(athens.pctMean)}), from ${fmt.money(athens.ma)} to ${fmt.money(athens.mv)}, and its mean-over-median gap shrinks from ${fmt.pct(athens.gapAll)} to ${fmt.pct(athens.gapVal)}. That is enough to reorder the ranking by mean: ${App.list(moved.map(c => `${esc(c.name)} (${c.rank} to ${valRank.get(c.name).rank})`))}. No median in the table below moves by more than ${fmt.money(Math.max(...cities.map(c => Math.abs(c.dMed))))}. This is why the site reports medians, and why every mean here states which rows it uses.</p>`);
    $("p1-table").querySelector("tbody").innerHTML = cities.map(c => `<tr>
      <td>${esc(c.name)}</td><td class="num">${fmt.int(c.removed)}</td><td class="num">${fmt.money(c.ma)}</td><td class="num">${fmt.money(c.mv)}</td>
      <td class="num">${signedMoney(c.dMean)}</td><td class="num">${signedMoney(c.dMed)}</td></tr>`).join("");
  }

  // ======================= Data and methods numbers =======================
  function fills(rows) {
    const vals = {
      "total-rows": fmt.int(rows.length),
      "below-lo": fmt.int(rows.filter(r => r.price < App.LO).length),
      "above-hi": fmt.int(rows.filter(r => r.price > App.HI).length),
      "valid-rows": fmt.int(rows.filter(r => r.valid).length),
      "dom-rows": fmt.int(rows.filter(r => r.dom !== null).length),
      "no-sale-date": fmt.int(rows.filter(r => r.year === null).length),
      "cities": fmt.int(new Set(rows.map(r => r.city)).size),
      "campuses": fmt.int(new Set(rows.map(r => r.campus)).size),
      "date-range": (() => {
        const ym = rows.filter(r => r.year !== null).map(r => r.year * 12 + r.month - 1);
        const a = Math.min(...ym), b = Math.max(...ym);
        const name = v => `${App.MONTHS[v % 12]} ${Math.floor(v / 12)}`;
        return `${name(a)} – ${name(b)}`;
      })(),
    };
    document.querySelectorAll("[data-fill]").forEach(el => { el.textContent = vals[el.dataset.fill]; });
  }

  App.renderFixed = rows => {
    fills(rows);
    q1(rows); q2(rows); q3(rows); q4(rows); q5(rows); q6(rows);
    p1(rows);
    $("glance").innerHTML = ["q1", "q2", "q3", "q4", "q5", "q6"].map(q => `<li><a href="#${q}">
      <span class="g-q">${q.toUpperCase()}</span><span class="g-num">${glance[q].num}</span><span class="g-text">${glance[q].text}</span></a></li>`).join("");
  };
})();
