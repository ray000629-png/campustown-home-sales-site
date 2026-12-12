// Starts the page: the light/dark toggle, loading the data, and drawing every section.
(function () {
  const App = (window.App = window.App || {});
  const $ = id => document.getElementById(id);

  // ---------- Light/dark toggle (the button names the mode it switches to) ----------
  const root = document.documentElement;
  const btn = $("theme-toggle");
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (system.matches ? "dark" : "light");
  function updateButton() {
    const next = current() === "dark" ? "light" : "dark";
    btn.setAttribute("aria-label", `Switch to ${next} mode`);
    btn.querySelector(".icon").textContent = next === "dark" ? "☾" : "☀";
    btn.querySelector(".text").textContent = next === "dark" ? "Dark" : "Light";
  }
  function themeChanged() {
    updateButton();
    if (App.rows) { App.redrawAllCharts(); App.updateMapTheme(); }
  }
  btn.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    themeChanged();
  });
  system.addEventListener("change", () => { if (!root.dataset.theme) themeChanged(); });
  updateButton();

  // Charts set some sizes for phones when they are drawn, so redraw when crossing that width.
  window.matchMedia("(max-width: 40rem)").addEventListener("change", () => { if (App.rows) App.redrawAllCharts(); });

  // ---------- Section menu: underline the section on screen ----------
  const links = [...document.querySelectorAll(".toc a")];
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(a => { const s = document.querySelector(a.getAttribute("href")); if (s) io.observe(s); });
  }

  // ---------- Load and draw ----------
  async function start() {
    try {
      const rows = await App.load();
      App.rows = rows;
      $("loading-text").textContent = `Computing the answers from ${new Intl.NumberFormat("en-US").format(rows.length)} sales…`;
      // Wait (briefly) for the web fonts, so chart labels are measured in the right font.
      if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
      App.readURL();
      App.initExplore();
      App.renderFixed(rows);
      App.q7(); App.q8(); App.q9(); App.q10();
      App.renderExplore();
      App.writeURL();
      $("loading").hidden = true;
      $("main").setAttribute("aria-busy", "false");
      if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    } catch (err) {
      console.error(err);
      const box = $("loading");
      box.classList.add("error");
      box.innerHTML = `Sorry, the data could not be loaded (${App.esc ? App.esc(err.message) : err.message}). Please reload the page.`;
    }
  }
  start();
})();
