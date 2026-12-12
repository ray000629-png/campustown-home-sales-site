// Chart.js setup shared by every chart: colors from the page's CSS variables, the tooltip
// style, three small drawing plugins, and a registry so every chart is redrawn when the
// light/dark theme changes.
(function () {
  const App = (window.App = window.App || {});

  App.theme = () => {
    const css = getComputedStyle(document.documentElement);
    const v = name => css.getPropertyValue(name).trim();
    return {
      text: v("--text-primary"),
      textSecondary: v("--text-secondary"),
      textMuted: v("--text-muted"),
      grid: v("--grid"),
      card: v("--card"),
      primary: v("--primary"),
      accent: v("--accent"),
      muted: v("--muted-mark"),
      mutedStrong: v("--muted-mark-strong"),
      tooltipBg: v("--tooltip-bg"),
      tooltipText: v("--tooltip-text"),
      font: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
    };
  };

  Chart.defaults.font.family = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.animation.duration = 250;

  // ---------- Plugins ----------

  // Text labels next to marks. options.plugins.endLabels = { labels, datasetIndex, mode, bold }
  //   mode "bar":   at the end of each horizontal bar (left of negative bars)
  //   mode "right": in the right margin, level with each mark
  //   mode "above": above each point (null labels are skipped)
  const endLabels = {
    id: "endLabels",
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.labels) return;
      const meta = chart.getDatasetMeta(opts.datasetIndex || 0);
      if (!meta || meta.hidden) return;
      const { ctx, chartArea } = chart;
      const T = App.theme();
      ctx.save();
      ctx.textBaseline = "middle";
      meta.data.forEach((el, i) => {
        const text = opts.labels[i];
        if (text == null || text === "") return;
        const bold = opts.bold && opts.bold[i];
        ctx.font = `${bold ? 700 : 500} ${App.narrow() ? 11 : 12}px ${T.font}`;
        ctx.fillStyle = bold ? T.text : T.textSecondary;
        // A thin halo in the card color keeps labels readable where they cross a gridline or reference line.
        ctx.strokeStyle = T.card; ctx.lineWidth = 4; ctx.lineJoin = "round";
        const put = (t, x, y) => { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); };
        if (opts.mode === "right") {
          ctx.textAlign = "left";
          put(text, chartArea.right + 10, el.y);
        } else if (opts.mode === "above") {
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          put(text, el.x, el.y - 10);
        } else {
          const value = chart.data.datasets[opts.datasetIndex || 0].data[i];
          const v = Array.isArray(value) ? value[1] : value;
          const off = opts.offset || 6;
          if (v < 0) { ctx.textAlign = "right"; put(text, el.x - off, el.y); }
          else { ctx.textAlign = "left"; put(text, el.x + off, el.y); }
        }
      });
      ctx.restore();
    },
  };

  // A vertical reference line on the x axis, labeled above the plot.
  // options.plugins.refLine = { x, label, tone }   tone "accent" (an answer) or "muted" (context)
  // Charts that use it leave about 22px of top padding for the label.
  const refLine = {
    id: "refLine",
    // A muted context line sits behind the marks; an accent answer line sits on top.
    beforeDatasetsDraw(chart, _args, opts) { if (opts && opts.tone === "muted") drawRef(chart, opts); },
    afterDatasetsDraw(chart, _args, opts) { if (opts && opts.tone !== "muted") drawRef(chart, opts); },
  };
  function drawRef(chart, opts) {
    {
      if (opts.x == null) return;
      const { ctx, chartArea, scales } = chart;
      const x = scales.x.getPixelForValue(opts.x);
      if (x < chartArea.left - 1 || x > chartArea.right + 1) return;
      const T = App.theme();
      const muted = opts.tone === "muted";
      ctx.save();
      ctx.strokeStyle = muted ? T.textMuted : T.accent;
      ctx.lineWidth = muted ? 1.5 : 2;
      ctx.setLineDash(muted ? [3, 3] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, chartArea.top - 2);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      if (opts.label) {
        ctx.font = `${muted ? 600 : 700} ${App.narrow() ? 11 : 12}px ${T.font}`;
        ctx.fillStyle = muted ? T.textSecondary : T.text;
        ctx.textBaseline = "bottom";
        const w = ctx.measureText(opts.label).width;
        // Keep the label inside the canvas: centered on the line, nudged in at either edge.
        let left = x - w / 2;
        left = Math.max(chartArea.left - 4, Math.min(left, chart.width - w - 4));
        ctx.textAlign = "left";
        ctx.fillText(opts.label, left, chartArea.top - 6);
      }
      ctx.restore();
    }
  }

  // A short note beside one mark. options.plugins.note = { datasetIndex, index, text }
  const note = {
    id: "note",
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.text) return;
      const meta = chart.getDatasetMeta(opts.datasetIndex || 0);
      const el = meta && meta.data[opts.index || 0];
      if (!el) return;
      const { ctx, chartArea } = chart;
      const T = App.theme();
      ctx.save();
      ctx.font = `italic 500 ${App.narrow() ? 11 : 12}px ${T.font}`;
      const w = ctx.measureText(opts.text).width;
      const x0 = el.x + 14;
      if (x0 + w > chartArea.right - 4) { ctx.restore(); return; } // no room: the written answer says it
      ctx.strokeStyle = T.textMuted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(el.x + 8, el.y);
      ctx.lineTo(x0 - 3, el.y);
      ctx.stroke();
      ctx.fillStyle = T.textSecondary;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(opts.text, x0, el.y);
      ctx.restore();
    },
  };

  // Names at both ends of a slope chart. Each dataset carries leftLabel, rightLabel, highlight.
  const slopeLabels = {
    id: "slopeLabels",
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.enabled) return;
      const { ctx } = chart;
      const T = App.theme();
      ctx.save();
      ctx.textBaseline = "middle";
      chart.data.datasets.forEach((ds, i) => {
        const meta = chart.getDatasetMeta(i);
        const [a, b] = meta.data;
        if (!a || !b) return;
        ctx.font = `${ds.highlight ? 700 : 500} ${opts.size || 12}px ${T.font}`;
        ctx.fillStyle = ds.highlight ? T.text : T.textSecondary;
        ctx.textAlign = "right";
        ctx.fillText(ds.leftLabel, a.x - 10, a.y);
        ctx.textAlign = "left";
        ctx.fillText(ds.rightLabel, b.x + 10, b.y);
      });
      ctx.restore();
    },
  };

  Chart.register(endLabels, refLine, note, slopeLabels);

  // ---------- Shared options ----------
  App.tooltip = (T, extra) => Object.assign({
    backgroundColor: T.tooltipBg,
    titleColor: T.tooltipText,
    bodyColor: T.tooltipText,
    footerColor: T.tooltipText,
    titleFont: { family: T.font, weight: 700, size: 13 },
    bodyFont: { family: T.font, size: 12 },
    footerFont: { family: T.font, size: 12, weight: 500 },
    padding: 10,
    cornerRadius: 6,
    displayColors: false,
    caretSize: 5,
  }, extra || {});

  App.axis = (T, title, extra) => Object.assign({
    grid: { color: T.grid, drawTicks: false },
    border: { display: false },
    ticks: { color: T.textSecondary, padding: 6, font: { family: T.font, size: 12 } },
    title: { display: !!title, text: title, color: T.textSecondary, font: { family: T.font, size: 12, weight: 600 }, padding: { top: 8, bottom: 4 } },
  }, extra || {});

  App.baseOptions = (T, extra) => Object.assign({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "nearest", intersect: true },
    plugins: { legend: { display: false }, tooltip: App.tooltip(T) },
  }, extra || {});

  // Category tick labels: answer categories bold and in the main text color.
  App.catTicks = (T, isHighlighted, extra) => Object.assign({
    color: ctx => (isHighlighted(ctx.index) ? T.text : T.textSecondary),
    font: ctx => ({ family: T.font, size: App.narrow() ? 11 : 12, weight: isHighlighted(ctx.index) ? 700 : 500 }),
    padding: 8,
    autoSkip: false,
  }, extra || {});

  // Chart.js caps how wide a side axis may be; on phones that cut long city names.
  // This widens the category axis to fit its longest label.
  App.fitLabels = labels => scale => {
    const ctx = scale.ctx;
    ctx.save();
    ctx.font = `700 ${App.narrow() ? 11 : 12}px Inter, system-ui, sans-serif`;
    const widest = Math.max(...labels.map(l => ctx.measureText(String(l)).width));
    ctx.restore();
    const title = scale.options.title && scale.options.title.display ? 22 : 0;
    const need = Math.ceil(widest) + 12 + title;
    if (scale.width < need) scale.width = need;
  };

  App.narrow = () => window.matchMedia("(max-width: 40rem)").matches;

  // ---------- Registry ----------
  const registry = new Map(); // canvas id -> { chart, build }

  function clearEmpty(canvas) {
    const box = canvas.parentElement;
    const note = box.querySelector(".empty-note");
    if (note) note.remove();
    canvas.hidden = false;
  }

  // Draws (or redraws) a chart. build(T) returns a Chart.js config.
  App.chart = (id, build) => {
    const canvas = document.getElementById(id);
    const prev = registry.get(id);
    if (prev && prev.chart) prev.chart.destroy();
    clearEmpty(canvas);
    const chart = new Chart(canvas, build(App.theme()));
    registry.set(id, { chart, build });
    return chart;
  };

  // Replaces a chart with a friendly message, for settings that match no sales.
  App.chartEmpty = (id, message) => {
    const canvas = document.getElementById(id);
    const prev = registry.get(id);
    if (prev && prev.chart) prev.chart.destroy();
    registry.set(id, { chart: null, build: null, message });
    clearEmpty(canvas);
    canvas.hidden = true;
    const note = document.createElement("p");
    note.className = "empty-note";
    note.textContent = message;
    canvas.parentElement.appendChild(note);
  };

  // "Show as a table" under a chart, with the exact numbers the chart draws.
  // headers: column names; rows: [{ cells: [...], hi: true|false }]. The first column is text, the rest numbers.
  const TABLE_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" class="fig-icon"><rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M2 9.75h12M6.5 3v10" stroke="currentColor" stroke-width="1.2"/></svg>';
  App.figTable = (canvasId, caption, headers, rows) => {
    const fig = document.getElementById(canvasId).closest("figure, .card");
    let foot = fig.querySelector(":scope > .fig-foot");
    if (!foot) {
      foot = document.createElement("div");
      foot.className = "fig-foot";
      foot.innerHTML = `<details class="fig-table"><summary>${TABLE_ICON}<span class="when-closed">Show as a table</span><span class="when-open">Hide the table</span></summary>` +
        `<div class="table-wrap"><table class="data-table compact"><caption class="sr-only"></caption><thead></thead><tbody></tbody></table></div></details>` +
        `<p class="fig-source">Source: College-town home sales dataset, v1.0 (2026)</p>`;
      fig.appendChild(foot);
    }
    const table = foot.querySelector("table");
    table.querySelector("caption").textContent = caption;
    table.querySelector("thead").innerHTML = "<tr>" + headers.map((h, i) => `<th scope="col"${i ? ' class="num"' : ""}>${App.esc(h)}</th>`).join("") + "</tr>";
    table.querySelector("tbody").innerHTML = rows.length
      ? rows.map(r => `<tr${r.hi ? ' class="hi"' : ""}>` + r.cells.map((c, i) => i ? `<td class="num">${App.esc(c)}</td>` : `<th scope="row">${App.esc(c)}</th>`).join("") + "</tr>").join("")
      : `<tr><td colspan="${headers.length}">No sales match these settings.</td></tr>`;
  };

  App.redrawAllCharts = () => {
    for (const [id, entry] of registry) if (entry.build) App.chart(id, entry.build);
  };
})();
