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
        if (opts.mode === "right") {
          ctx.textAlign = "left";
          ctx.fillText(text, chartArea.right + 10, el.y);
        } else if (opts.mode === "above") {
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(text, el.x, el.y - 10);
        } else {
          const value = chart.data.datasets[opts.datasetIndex || 0].data[i];
          const v = Array.isArray(value) ? value[1] : value;
          const off = opts.offset || 6;
          if (v < 0) { ctx.textAlign = "right"; ctx.fillText(text, el.x - off, el.y); }
          else { ctx.textAlign = "left"; ctx.fillText(text, el.x + off, el.y); }
        }
      });
      ctx.restore();
    },
  };

  // A vertical reference line on the x axis. options.plugins.refLine = { x, label }
  const refLine = {
    id: "refLine",
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || opts.x == null) return;
      const { ctx, chartArea, scales } = chart;
      const x = scales.x.getPixelForValue(opts.x);
      if (x < chartArea.left || x > chartArea.right) return;
      const T = App.theme();
      ctx.save();
      ctx.strokeStyle = T.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, chartArea.top + 16);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      if (opts.label) {
        ctx.font = `700 12px ${T.font}`;
        ctx.fillStyle = T.text;
        ctx.textBaseline = "top";
        const w = ctx.measureText(opts.label).width;
        const right = x + 6 + w <= chartArea.right;
        ctx.textAlign = right ? "left" : "right";
        ctx.fillText(opts.label, right ? x + 6 : x - 6, chartArea.top);
      }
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

  Chart.register(endLabels, refLine, slopeLabels);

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

  App.redrawAllCharts = () => {
    for (const [id, entry] of registry) if (entry.build) App.chart(id, entry.build);
  };
})();
