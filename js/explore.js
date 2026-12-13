// The Explore section: filters, key numbers, map, quarterly trend, comparison and the
// sortable city table. Also keeps every control's state in the page address (URL).
(function () {
  const App = (window.App = window.App || {});
  const { fmt, esc } = App;
  const $ = id => document.getElementById(id);
  const AREA_MAX = 8000; // right end of the living-area slider; at the end it means "no limit"

  // ---------- State and the URL ----------
  const DEFAULTS = {
    campus: "", city: "", year: "", beds: "", pmin: "", pmax: "", amin: "0", amax: "", bsmt: "any",
    cmpA: "campus:University of Illinois Urbana-Champaign", cmpB: "campus:University of Wisconsin-Madison",
    sort: "medPrice", dir: "desc",
    q7: "3", q8min: "200000", q8max: "400000", q9city: "Champaign, IL", q9year: "2025",
    q10campus: "University of Illinois Urbana-Champaign", q10budget: "400000", q10beds: "3",
  };
  const state = (App.state = Object.assign({}, DEFAULTS));

  App.readURL = () => {
    const p = new URLSearchParams(location.search);
    for (const k of Object.keys(DEFAULTS)) if (p.has(k)) state[k] = p.get(k);
  };
  App.writeURL = () => {
    const p = new URLSearchParams();
    for (const k of Object.keys(DEFAULTS)) if (state[k] !== DEFAULTS[k]) p.set(k, state[k]);
    const qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  };

  // ---------- Filtering ----------
  const toNum = s => (s === "" || s == null ? null : Number(s));

  function filterParts() {
    const pmin = toNum(state.pmin), pmax = toNum(state.pmax);
    const amin = toNum(state.amin) || 0, amax = toNum(state.amax);
    return {
      year: state.year ? Number(state.year) : null,
      beds: state.beds,
      lo: Math.max(pmin ?? App.LO, App.LO),
      hi: Math.min(pmax ?? App.HI, App.HI),
      areaOn: amin > 0 || amax !== null,
      amin, amax,
      bsmt: state.bsmt,
    };
  }

  // Every filter except campus area and city (used by the map and the comparison).
  function matchesNonPlace(r, f) {
    if (!r.valid) return false;
    if (f.year !== null && r.year !== f.year) return false;
    if (f.beds) {
      if (f.beds === "6+") { if (!(r.beds >= 6)) return false; }
      else if (r.beds !== Number(f.beds)) return false;
    }
    if (r.price < f.lo || r.price > f.hi) return false;
    if (f.areaOn) {
      if (!(r.sqft > 0) || r.sqft < f.amin) return false;
      if (f.amax !== null && r.sqft > f.amax) return false;
    }
    if (f.bsmt !== "any" && r.basement !== f.bsmt) return false;
    return true;
  }
  const matchesPlace = r => (!state.campus || r.campus === state.campus) && (!state.city || r.city === state.city);

  // ---------- Summaries ----------
  function summarize(rs) {
    const dom = rs.filter(r => r.dom !== null).map(r => r.dom);
    const area = rs.filter(r => r.sqft > 0);
    return {
      n: rs.length,
      medPrice: App.median(rs.map(r => r.price)),
      medDom: App.median(dom), nDom: dom.length,
      medArea: App.median(area.map(r => r.sqft)), nArea: area.length,
      medPpsf: App.median(area.map(r => r.price / r.sqft)),
    };
  }

  // ---------- Controls setup ----------
  App.initExplore = () => {
    const rows = App.rows;
    const campuses = [...new Set(rows.map(r => r.campus))].sort();
    const cities = [...new Set(rows.map(r => r.city))].sort();
    const years = [...new Set(rows.map(r => r.year).filter(y => y !== null))].sort();
    App.cityCampus = new Map(rows.map(r => [r.city, r.campus]));
    App.campuses = campuses; App.cities = cities; App.years = years;

    $("f-campus").insertAdjacentHTML("beforeend", campuses.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join(""));
    $("f-year").insertAdjacentHTML("beforeend", years.map(y => `<option value="${y}">${y}</option>`).join(""));
    const cmpOptions = `<optgroup label="Campus areas">${campuses.map(c => `<option value="campus:${esc(c)}">${esc(App.shortCampus(c))} (campus area)</option>`).join("")}</optgroup>` +
      `<optgroup label="Cities">${cities.map(c => `<option value="city:${esc(c)}">${esc(c)}</option>`).join("")}</optgroup>`;
    $("cmp-a").innerHTML = cmpOptions;
    $("cmp-b").innerHTML = cmpOptions;

    // Question controls
    const valid = rows.filter(r => r.valid);
    const bedCounts = App.groupBy(valid.filter(r => r.beds !== null), "beds");
    $("q7-beds").innerHTML = [...bedCounts.keys()].sort((a, b) => a - b)
      .map(b => `<option value="${b}">${b} ${b === 1 ? "bedroom" : "bedrooms"} (${fmt.sales(bedCounts.get(b).length)})</option>`).join("");
    $("q9-city").innerHTML = cities.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    $("q9-year").innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join("");
    $("q10-campus").innerHTML = campuses.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

    App.syncControlsFromState();
    bindEvents();
    initMap();
    initTableHeaders();
  };

  function cityOptions() {
    const list = App.cities.filter(c => !state.campus || App.cityCampus.get(c) === state.campus);
    $("f-city").innerHTML = `<option value="">${state.campus ? "All cities in this campus area" : "All cities"}</option>` +
      list.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  }

  const setVal = (id, v) => { const el = $(id); if ([...(el.options || [])].length && ![...el.options].some(o => o.value === v)) return false; el.value = v; return true; };

  App.syncControlsFromState = () => {
    // Drop values the data does not have (for example a mistyped link).
    if (state.campus && !App.campuses.includes(state.campus)) state.campus = "";
    if (state.city && !App.cities.includes(state.city)) state.city = "";
    if (state.city && state.campus && App.cityCampus.get(state.city) !== state.campus) state.campus = App.cityCampus.get(state.city);
    $("f-campus").value = state.campus;
    cityOptions();
    $("f-city").value = state.city;
    if (!setVal("f-year", state.year)) state.year = "";
    if (!setVal("f-beds", state.beds)) state.beds = "";
    $("f-pmin").value = state.pmin;
    $("f-pmax").value = state.pmax;
    $("f-amin").value = state.amin;
    $("f-amax").value = state.amax;
    syncSlider();
    if (!["any", "yes", "no", "unknown"].includes(state.bsmt)) state.bsmt = "any";
    document.querySelector(`input[name="bsmt"][value="${state.bsmt}"]`).checked = true;
    if (!setVal("cmp-a", state.cmpA)) { state.cmpA = DEFAULTS.cmpA; $("cmp-a").value = state.cmpA; }
    if (!setVal("cmp-b", state.cmpB)) { state.cmpB = DEFAULTS.cmpB; $("cmp-b").value = state.cmpB; }
    if (!setVal("q7-beds", state.q7)) { state.q7 = DEFAULTS.q7; $("q7-beds").value = state.q7; }
    $("q8-min").value = state.q8min;
    $("q8-max").value = state.q8max;
    if (!setVal("q9-city", state.q9city)) { state.q9city = DEFAULTS.q9city; $("q9-city").value = state.q9city; }
    if (!setVal("q9-year", state.q9year)) { state.q9year = DEFAULTS.q9year; $("q9-year").value = state.q9year; }
    if (!setVal("q10-campus", state.q10campus)) { state.q10campus = DEFAULTS.q10campus; $("q10-campus").value = state.q10campus; }
    $("q10-budget").value = state.q10budget;
    $("q10-beds").value = state.q10beds;
  };

  // ---------- Living-area slider ----------
  function syncSlider() {
    const amin = toNum(state.amin) || 0, amax = toNum(state.amax);
    const lo = Math.min(Math.max(amin, 0), AREA_MAX);
    const hi = amax === null ? AREA_MAX : Math.min(Math.max(amax, 0), AREA_MAX);
    $("f-amin-range").value = lo;
    $("f-amax-range").value = hi;
    const a = Math.min(lo, hi), b = Math.max(lo, hi);
    $("area-fill").style.left = (a / AREA_MAX * 100) + "%";
    $("area-fill").style.right = (100 - b / AREA_MAX * 100) + "%";
    // Value bubbles above the two handles; when the handles are close they share one bubble.
    const bl = $("area-bubble-lo"), bh = $("area-bubble-hi");
    const loTxt = fmt.int(lo), hiTxt = amax === null ? "No limit" : fmt.int(hi);
    const close = (hi - lo) / AREA_MAX < 0.18;
    bl.textContent = close ? `${loTxt} – ${hiTxt}` : loTxt;
    bl.style.left = ((close ? (lo + hi) / 2 : lo) / AREA_MAX * 100) + "%";
    bh.textContent = hiTxt;
    bh.style.left = (hi / AREA_MAX * 100) + "%";
    bh.hidden = close;
    $("f-amin-range").setAttribute("aria-valuetext", fmt.int(lo) + " square feet");
    $("f-amax-range").setAttribute("aria-valuetext", amax === null ? "No upper limit" : fmt.int(hi) + " square feet");
    const bad = amax !== null && amin > amax;
    $("f-amin").classList.toggle("invalid", bad);
    $("f-amax").classList.toggle("invalid", bad);
    $("area-hint").textContent = bad ? "The minimum is above the maximum, so no sales match."
      : (amin > 0 || amax !== null)
        ? `${fmt.int(amin)} to ${amax === null ? "any size" : fmt.int(amax) + " sq ft"}. Sales with no living area recorded are left out.`
        : "Full range: every sale, including ones with no living area recorded.";
  }

  // ---------- Events ----------
  let timer = null;
  const soon = fn => { clearTimeout(timer); timer = setTimeout(fn, 150); };
  const changed = () => { App.writeURL(); App.renderExplore(); };

  function bindEvents() {
    $("f-campus").addEventListener("change", e => { state.campus = e.target.value; if (state.city && App.cityCampus.get(state.city) !== state.campus) state.city = ""; cityOptions(); $("f-city").value = state.city; changed(); });
    $("f-city").addEventListener("change", e => { state.city = e.target.value; changed(); });
    $("f-year").addEventListener("change", e => { state.year = e.target.value; changed(); });
    $("f-beds").addEventListener("change", e => { state.beds = e.target.value; changed(); });
    for (const k of ["pmin", "pmax"]) {
      $("f-" + k).addEventListener("input", e => { state[k] = e.target.value.trim(); soon(changed); });
    }
    $("f-amin").addEventListener("input", e => { state.amin = e.target.value.trim() || "0"; syncSlider(); soon(changed); });
    $("f-amax").addEventListener("input", e => { state.amax = e.target.value.trim(); syncSlider(); soon(changed); });
    $("f-amin-range").addEventListener("input", e => {
      let v = Number(e.target.value);
      const hi = Number($("f-amax-range").value);
      if (v > hi) { v = hi; e.target.value = v; }
      state.amin = String(v); $("f-amin").value = state.amin; syncSlider(); soon(changed);
    });
    $("f-amax-range").addEventListener("input", e => {
      let v = Number(e.target.value);
      const lo = Number($("f-amin-range").value);
      if (v < lo) { v = lo; e.target.value = v; }
      state.amax = v >= AREA_MAX ? "" : String(v); $("f-amax").value = state.amax; syncSlider(); soon(changed);
    });
    document.querySelectorAll('input[name="bsmt"]').forEach(el => el.addEventListener("change", e => { state.bsmt = e.target.value; changed(); }));
    $("reset-filters").addEventListener("click", () => {
      for (const k of ["campus", "city", "year", "beds", "pmin", "pmax", "amin", "amax", "bsmt"]) state[k] = DEFAULTS[k];
      App.syncControlsFromState(); changed();
    });
    $("copy-link").addEventListener("click", copyLink);
    $("cmp-a").addEventListener("change", e => { state.cmpA = e.target.value; App.writeURL(); renderCompare(); });
    $("cmp-b").addEventListener("change", e => { state.cmpB = e.target.value; App.writeURL(); renderCompare(); });

    // Question controls
    const q = (id, key, fn, typing) => $(id).addEventListener(typing ? "input" : "change", e => {
      state[key] = e.target.value.trim(); App.writeURL(); typing ? soon(fn) : fn();
    });
    q("q7-beds", "q7", App.q7);
    q("q8-min", "q8min", App.q8, true);
    q("q8-max", "q8max", App.q8, true);
    q("q9-city", "q9city", App.q9);
    q("q9-year", "q9year", App.q9);
    q("q10-campus", "q10campus", App.q10);
    q("q10-budget", "q10budget", App.q10, true);
    q("q10-beds", "q10beds", App.q10, true);
  }

  async function copyLink() {
    App.writeURL();
    const url = location.href;
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
      const t = document.createElement("textarea");
      t.value = url; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      t.remove();
    }
    App.toast(ok ? "Link copied. Anyone who opens it sees this view." : "Copy the address from your browser's address bar to share this view.");
  }

  App.toast = msg => {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(App._toastTimer);
    App._toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  };

  // ---------- Map ----------
  let map = null, states = null;
  const markers = new Map();
  const STATES_URL = "vendor/us-states/us-states.json"; // U.S. Census state outlines, saved in this repository

  // The background is drawn from the state outlines in the site's own colors, so it follows light and dark mode.
  const stateStyle = () => {
    const T = App.theme();
    return { color: T.mutedStrong, weight: 1, opacity: 0.9, fillColor: T.card, fillOpacity: 1 };
  };

  function initMap() {
    if (typeof L === "undefined") return;
    map = L.map("map", { scrollWheelZoom: false, zoomSnap: 0.25, minZoom: 3, maxZoom: 9, attributionControl: true });
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('<a href="https://leafletjs.com/">Leaflet</a> · State outlines: U.S. Census Bureau');
    // A pane under the city circles, so the outlines never catch clicks.
    map.createPane("states");
    map.getPane("states").style.zIndex = 350;
    map.getPane("states").style.pointerEvents = "none";
    fetch(STATES_URL)
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(geo => { states = L.geoJSON(geo, { pane: "states", interactive: false, style: stateStyle }).addTo(map); })
      .catch(err => console.warn("State outlines could not be loaded:", err)); // the circles still work without them
    const byCity = App.groupBy(App.rows, "city");
    const pts = [];
    for (const [city, rs] of byCity) {
      const lat = App.median(rs.map(r => r.lat)), lng = App.median(rs.map(r => r.lng));
      pts.push([lat, lng]);
      const m = L.circleMarker([lat, lng], { radius: 8, weight: 2, fillOpacity: 0.85, bubblingMouseEvents: false });
      m.bindTooltip("", { className: "map-tip", direction: "auto", offset: [8, 0] });
      const toggle = () => {
        if (state.city === city) state.city = "";
        else { state.city = city; state.campus = App.cityCampus.get(city); }
        $("f-campus").value = state.campus; cityOptions(); $("f-city").value = state.city;
        changed();
      };
      m.on("click", toggle);
      m.toggleCity = toggle;
      m.addTo(map);
      markers.set(city, m);
    }
    const legend = L.control({ position: "bottomleft" });
    legend.onAdd = () => {
      const d = L.DomUtil.create("div", "map-legend");
      d.innerHTML = '<span class="lg"><i class="sw sw-sel"></i>Selected city</span>' +
        '<span class="lg"><i class="sw sw-on"></i>Matches the filters</span>' +
        '<span class="lg"><i class="sw sw-off"></i>Outside the selection or no sales</span>' +
        '<span class="lg lg-size"><i class="sw sw-s"></i><i class="sw sw-l"></i>Bigger circle = more sales</span>';
      return d;
    };
    legend.addTo(map);
    // Leave room at the bottom for the legend, so no circle hides behind it.
    const fit = () => map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [24, 24], paddingBottomRight: [24, 24 + legend.getContainer().offsetHeight] });
    fit();
    App.fitMap = () => { map.invalidateSize(); fit(); };
  }

  App.updateMapTheme = () => {
    if (states) states.setStyle(stateStyle());
    if (App.rows) renderMap();
  };

  function renderMap() {
    if (!map) return;
    const T = App.theme();
    const f = filterParts();
    const base = App.rows.filter(r => matchesNonPlace(r, f));
    const byCity = App.groupBy(base, "city");
    const maxN = Math.max(1, ...[...byCity.values()].map(v => v.length));
    const focused = document.activeElement; // bringToFront moves a circle and would drop keyboard focus
    for (const [city, m] of markers) {
      const rs = byCity.get(city) || [];
      const s = summarize(rs);
      const selected = state.city === city;
      const inCampus = !state.city && state.campus && App.cityCampus.get(city) === state.campus;
      const dim = (state.city && !selected) || (state.campus && !state.city && !inCampus);
      m.setRadius(rs.length ? 5 + 13 * Math.sqrt(rs.length / maxN) : 4);
      m.setStyle({
        color: T.card,
        weight: selected ? 3 : 1.5,
        fillColor: selected ? T.accent : dim || !rs.length ? T.mutedStrong : T.primary,
        fillOpacity: dim ? 0.55 : 0.9,
      });
      if (selected) m.bringToFront();
      const el = m.getElement(); // only exists once the map has drawn
      if (el && !el.hasAttribute("tabindex")) {
        // Keyboard: each circle is a button you can Tab to and press Enter or Space on.
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.addEventListener("keydown", e => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); m.toggleCity(); }
        });
      }
      if (el) {
        el.setAttribute("aria-label", `${city}: ${rs.length ? `median ${fmt.money(s.medPrice)}, ${fmt.sales(rs.length)}` : "no sales match the filters"}`);
        el.setAttribute("aria-pressed", selected ? "true" : "false");
      }
      m.setTooltipContent(`<strong>${esc(city)}</strong><br>${rs.length ? `Median ${fmt.money(s.medPrice)} · ${fmt.sales(rs.length)}` : "No sales match the filters"}<br><span style="opacity:.8">${selected ? "Click to clear" : "Click to filter to this city"}</span>`);
    }
    if (focused && focused !== document.activeElement && focused.closest && focused.closest("#map")) focused.focus({ preventScroll: true });
  }

  // ---------- Table ----------
  const SORT_ICON = {
    none: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 6l3-3 3 3M5 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    asc: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    desc: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  function initTableHeaders() {
    document.querySelectorAll("#city-table th").forEach(th => {
      const btn = th.querySelector("button");
      btn.insertAdjacentHTML("beforeend", '<span class="icon-slot"></span>');
      btn.addEventListener("click", () => {
        const key = th.dataset.key;
        if (state.sort === key) state.dir = state.dir === "asc" ? "desc" : "asc";
        else { state.sort = key; state.dir = th.dataset.type === "text" ? "asc" : "desc"; }
        App.writeURL(); renderTable(lastRows);
      });
    });
  }

  let lastRows = [];
  function renderTable(rows) {
    lastRows = rows;
    const keys = [...document.querySelectorAll("#city-table th")].map(th => th.dataset.key);
    if (!keys.includes(state.sort)) { state.sort = DEFAULTS.sort; state.dir = DEFAULTS.dir; }
    if (state.dir !== "asc" && state.dir !== "desc") state.dir = "desc";
    const list = [...App.groupBy(rows, "city")].map(([name, rs]) => Object.assign({ name, campus: rs[0].campus, campusShort: App.shortCampus(rs[0].campus) }, summarize(rs)));
    const k = state.sort, mul = state.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      const x = a[k], y = b[k];
      if (x === null && y === null) return a.name.localeCompare(b.name);
      if (x === null) return 1; if (y === null) return -1;
      return (typeof x === "string" ? x.localeCompare(y) : x - y) * mul || a.name.localeCompare(b.name);
    });
    document.querySelectorAll("#city-table th").forEach(th => {
      const on = th.dataset.key === state.sort;
      if (on) th.setAttribute("aria-sort", state.dir === "asc" ? "ascending" : "descending"); else th.removeAttribute("aria-sort");
      th.querySelector(".icon-slot").innerHTML = on ? SORT_ICON[state.dir] : SORT_ICON.none;
    });
    const dash = '<span aria-label="no data">–</span>';
    $("city-table").querySelector("tbody").innerHTML = list.length ? list.map(c => `<tr class="${c.name === state.city ? "selected" : ""}">
      <td>${esc(c.name)}</td>
      <td class="col-campus">${esc(c.campusShort)}</td>
      <td class="num">${fmt.int(c.n)}</td>
      <td class="num">${fmt.money(c.medPrice)}</td>
      <td class="num">${c.medDom === null ? dash : fmt.one(c.medDom)}</td>
      <td class="num col-area">${c.medArea === null ? dash : fmt.int(c.medArea)}</td>
      <td class="num col-ppsf">${c.medPpsf === null ? dash : fmt.money(c.medPpsf)}</td></tr>`).join("")
      : `<tr><td colspan="7">No sales match these filters.</td></tr>`;
    $("table-note").textContent = list.length
      ? `${fmt.int(list.length)} ${list.length === 1 ? "city" : "cities"}. Days on market counts only sales with both a list and a contract date; living area and price per sq ft count only sales with a living area above 0. On a phone, the campus area, living area and price per sq ft columns are hidden, and “Median” and “Days” are the median sale price and median days on market.`
      : "";
  }

  // ---------- Comparison ----------
  function renderCompare() {
    const f = filterParts();
    const base = App.rows.filter(r => matchesNonPlace(r, f));
    const pick = v => {
      const [kind, ...rest] = v.split(":"); const name = rest.join(":");
      const rs = base.filter(r => (kind === "campus" ? r.campus === name : r.city === name));
      return { label: kind === "campus" ? App.shortCampus(name) : name, full: name, s: summarize(rs) };
    };
    const A = pick(state.cmpA), B = pick(state.cmpB);
    const metrics = [
      { name: "Median sale price", key: "medPrice", f: fmt.money },
      { name: "Number of sales", key: "n", f: fmt.int },
      { name: "Median days on market", key: "medDom", f: v => fmt.days(v) },
      { name: "Median living area", key: "medArea", f: v => fmt.int(v) + " sq ft" },
      { name: "Median price per sq ft", key: "medPpsf", f: fmt.money },
    ];
    $("compare").innerHTML = metrics.map(m => {
      const a = A.s[m.key], b = B.s[m.key];
      const max = Math.max(a || 0, b || 0) || 1;
      const bar = (cls, who, v) => `<div class="cmp-bar ${cls}"><i style="width:calc(${(v || 0) / max} * (100% - 9rem))"></i><span>${v === null || (m.key !== "n" && !v) ? "no sales" : m.f(v)}</span><span class="sr-only"> for ${esc(who)}</span></div>`;
      let diff = "";
      if (a && b && a !== b) diff = `${esc(B.label)} is ${fmt.pct(Math.abs(b - a) / a * 100)} ${b > a ? "higher" : "lower"}`;
      else if (a && b) diff = "The same";
      return `<div class="cmp-row"><div class="cmp-metric">${m.name}</div>
        <div class="cmp-bars">${bar("a", A.label, a)}${bar("b", B.label, b)}</div>
        <div class="cmp-diff">${diff}</div></div>`;
    }).join("") + `<p class="field-hint">Blue: ${esc(A.full)}. Orange: ${esc(B.full)}. Percent differences are relative to the first choice.</p>`;
  }

  // ---------- Trend chart ----------
  function renderTrend(rows) {
    const withDate = rows.filter(r => r.year !== null);
    const groups = App.groupBy(withDate, r => r.year * 10 + r.quarter);
    const keys = [...groups.keys()].sort((a, b) => a - b);
    if (!keys.length) { App.figTable("c-trend", "Median sale price by quarter", ["Quarter", "Median sale price", "Sales"], []); return App.chartEmpty("c-trend", "No sales match these filters."); }
    const pts = keys.map(k => ({ label: `${Math.floor(k / 10)} Q${k % 10}`, n: groups.get(k).length, med: App.median(groups.get(k).map(r => r.price)) }));
    $("trend-sub").textContent = `Median of the filtered sales in each quarter of the sale date. ${pts.some(p => p.n < 10) ? "Quarters with fewer than 10 sales are shown as hollow points." : ""}`;
    App.chart("c-trend", T => ({
      type: "line",
      data: {
        labels: pts.map(p => p.label),
        datasets: [{
          data: pts.map(p => p.med),
          borderColor: T.primary,
          borderWidth: 2,
          tension: 0.2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: pts.map(p => p.n < 10 ? T.card : T.primary),
          pointBorderColor: T.primary,
          pointBorderWidth: 2,
        }],
      },
      options: App.baseOptions(T, {
        interaction: { mode: "index", intersect: false },
        scales: {
          x: App.axis(T, "Quarter of sale", { grid: { display: false }, ticks: { color: T.textSecondary, maxRotation: 0, autoSkip: true, maxTicksLimit: App.narrow() ? 4 : 7 } }),
          y: App.axis(T, "Median sale price (USD)", { grace: "10%", ticks: { color: T.textSecondary, maxTicksLimit: 6, callback: v => fmt.moneyShort(v) } }),
        },
        plugins: {
          legend: { display: false },
          tooltip: App.tooltip(T, { callbacks: { title: c => pts[c[0].dataIndex].label, label: c => [`Median: ${fmt.money(c.raw)}`, `Sales: ${fmt.int(pts[c.dataIndex].n)}`] } }),
        },
      }),
    }));
    App.figTable("c-trend", "Median sale price by quarter for the filtered sales", ["Quarter", "Median sale price", "Sales"],
      pts.map(p => ({ cells: [p.label, fmt.money(p.med), fmt.int(p.n)] })));
  }

  // ---------- Key numbers and summary ----------
  function renderKpis(rows, s, totalValid) {
    const none = !rows.length;
    $("k-price").textContent = none ? "–" : fmt.money(s.medPrice);
    $("k-price-sub").textContent = none ? "No sales match" : "Valid prices only";
    $("k-sales").textContent = fmt.int(s.n);
    $("k-sales-sub").textContent = `${fmt.pct(s.n / totalValid * 100)} of ${fmt.int(totalValid)} valid-price sales`;
    $("k-dom").textContent = s.medDom === null ? "–" : fmt.days(s.medDom);
    $("k-dom-sub").textContent = s.nDom ? `From ${fmt.sales(s.nDom)} with both dates` : "No sales with both dates";
    $("k-area").textContent = s.medArea === null ? "–" : fmt.int(s.medArea) + " sq ft";
    $("k-area-sub").textContent = s.nArea ? `From ${fmt.sales(s.nArea)} with a living area` : "No living area recorded";
  }

  function summaryText(n, totalValid) {
    const f = filterParts();
    const bits = [];
    if (state.city) bits.push(state.city);
    else if (state.campus) bits.push(App.shortCampus(state.campus) + " campus area");
    if (state.year) bits.push("sold in " + state.year);
    if (state.beds) bits.push(state.beds === "6+" ? "6 or more bedrooms" : `${state.beds} ${state.beds === "1" ? "bedroom" : "bedrooms"}`);
    if (state.pmin !== "" || state.pmax !== "") bits.push(`${fmt.money(f.lo)} to ${fmt.money(f.hi)}`);
    if (f.areaOn) bits.push(`${fmt.int(f.amin)} to ${f.amax === null ? "any" : fmt.int(f.amax)} sq ft`);
    if (state.bsmt !== "any") bits.push(state.bsmt === "unknown" ? "basement unknown" : state.bsmt === "yes" ? "with a basement" : "no basement");
    const badPrice = state.pmin !== "" && state.pmax !== "" && Number(state.pmin) > Number(state.pmax);
    $("f-pmin").classList.toggle("invalid", badPrice);
    $("f-pmax").classList.toggle("invalid", badPrice);
    return `Showing <strong>${fmt.int(n)}</strong> of ${fmt.int(totalValid)} valid-price sales` + (bits.length ? `: <span class="sr-only">${bits.map(esc).join(", ")}.</span>` : ". No filters are on.") +
      (badPrice ? " The minimum price is above the maximum." : "");
  }

  // ---------- Filter chips: one removable chip for each filter that is on ----------
  const CHIP_X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function chipList() {
    const f = filterParts();
    const out = [];
    if (state.campus) out.push({ id: "campus", text: App.shortCampus(state.campus) + " campus area", clear: () => { state.campus = ""; state.city = ""; } });
    if (state.city) out.push({ id: "city", text: state.city, clear: () => { state.city = ""; } });
    if (state.year) out.push({ id: "year", text: "Sold in " + state.year, clear: () => { state.year = ""; } });
    if (state.beds) out.push({ id: "beds", text: state.beds === "6+" ? "6 or more bedrooms" : `${state.beds} ${state.beds === "1" ? "bedroom" : "bedrooms"}`, clear: () => { state.beds = ""; } });
    if (state.pmin !== "" || state.pmax !== "") out.push({ id: "price", text: `${fmt.money(f.lo)} to ${fmt.money(f.hi)}`, clear: () => { state.pmin = ""; state.pmax = ""; } });
    if (f.areaOn) out.push({ id: "area", text: `${fmt.int(f.amin)} to ${f.amax === null ? "any" : fmt.int(f.amax)} sq ft`, clear: () => { state.amin = "0"; state.amax = ""; } });
    if (state.bsmt !== "any") out.push({ id: "bsmt", text: state.bsmt === "unknown" ? "Basement unknown" : state.bsmt === "yes" ? "With a basement" : "No basement", clear: () => { state.bsmt = "any"; } });
    return out;
  }
  function renderChips() {
    const ul = $("filter-chips");
    const list = chipList();
    ul.hidden = !list.length;
    ul.innerHTML = list.map(c => `<li><button type="button" class="chip" data-chip="${c.id}" aria-label="Remove filter: ${esc(c.text)}">` +
      `<span>${esc(c.text)}</span>${CHIP_X}</button></li>`).join("");
    ul.querySelectorAll("button").forEach((btn, i) => btn.addEventListener("click", () => {
      list[i].clear();
      App.syncControlsFromState(); changed();
      // Keep keyboard focus in the chip row: on the chip that took this one's place, else the last one, else Reset.
      const left = $("filter-chips").querySelectorAll("button");
      (left[Math.min(i, left.length - 1)] || $("reset-filters")).focus();
    }));
  }

  // ---------- Render ----------
  App.renderExplore = () => {
    const f = filterParts();
    const totalValid = App.rows.filter(r => r.valid).length;
    const rows = App.rows.filter(r => matchesNonPlace(r, f) && matchesPlace(r));
    const s = summarize(rows);
    $("filter-summary").innerHTML = summaryText(rows.length, totalValid);
    renderChips();
    $("explore-empty").hidden = rows.length > 0;
    renderKpis(rows, s, totalValid);
    renderTrend(rows);
    renderMap();
    renderTable(rows);
    renderCompare();
  };
})();
