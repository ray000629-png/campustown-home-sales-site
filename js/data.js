// Loading the CSV, and the small statistics and formatting helpers every other file uses.
// Every number on the page is computed from data/college_town_home_sales.csv in the browser.
(function () {
  const App = (window.App = window.App || {});

  App.CSV_URL = "data/college_town_home_sales.csv";
  App.LO = 10000;      // valid price: from $10,000 ...
  App.HI = 5000000;    // ... to $5,000,000, inclusive

  // Short campus names for chart axes. Answers and tooltips use the full name.
  App.CAMPUS_SHORT = {
    "Purdue University": "Purdue",
    "The Pennsylvania State University": "Penn State",
    "The University of Iowa": "Iowa",
    "The University of North Carolina at Chapel Hill": "UNC Chapel Hill",
    "University of California, Davis": "UC Davis",
    "University of Florida": "Florida",
    "University of Georgia": "Georgia",
    "University of Illinois Urbana-Champaign": "Illinois",
    "University of Michigan": "Michigan",
    "University of Virginia": "Virginia",
    "University of Wisconsin-Madison": "Wisconsin",
  };
  App.shortCampus = name => App.CAMPUS_SHORT[name] || name;

  App.MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  App.MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // ---------- Formatting ----------
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  const one = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const two = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  App.fmt = {
    money: x => usd.format(x),
    moneyShort: x => {
      const a = Math.abs(x);
      if (a >= 1e6) return "$" + +(x / 1e6).toFixed(a % 1e6 === 0 ? 0 : 2) + "M";
      if (a >= 1e3) return "$" + +(x / 1e3).toFixed(0) + "K";
      return "$" + x;
    },
    int: x => int.format(x),
    one: x => one.format(x),
    two: x => two.format(x),
    pct: x => one.format(x) + "%",
    pct2: x => two.format(x) + "%",
    signedPct: x => (x > 0 ? "+" : x < 0 ? "−" : "") + one.format(Math.abs(x)) + "%",
    days: x => one.format(x) + (x === 1 ? " day" : " days"),
    sales: n => int.format(n) + (n === 1 ? " sale" : " sales"),
  };
  App.esc = s => String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  // A list in plain English: "A", "A and B", "A, B and C".
  App.list = items => items.length <= 1 ? (items[0] || "") :
    items.slice(0, -1).join(", ") + " and " + items[items.length - 1];

  // ---------- Statistics ----------
  App.median = values => {
    if (!values.length) return null;
    const s = Float64Array.from(values).sort();
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  App.mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  App.sum = values => values.reduce((a, b) => a + b, 0);

  // All items that share the best value (ties are reported together).
  App.best = (items, value, highest) => {
    if (!items.length) return [];
    const target = highest ? Math.max(...items.map(value)) : Math.min(...items.map(value));
    return items.filter(it => Math.abs(value(it) - target) < 1e-9);
  };

  App.groupBy = (rows, key) => {
    const m = new Map();
    for (const r of rows) {
      const k = typeof key === "function" ? key(r) : r[key];
      let g = m.get(k);
      if (!g) m.set(k, (g = []));
      g.push(r);
    }
    return m;
  };

  // ---------- CSV ----------
  // Handles quoted fields with commas, doubled quotes and line breaks. Every field stays text;
  // only the columns the page needs are converted below, so zipcode, county_fips and
  // parcel_number keep their leading zeros.
  App.parseCSV = text => {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    for (let i = 0, n = text.length; i < n; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (ch !== "\r") field += ch;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  };

  const DAY = 86400000;
  const dayNumber = s => {
    // "YYYY-MM-DD" to a whole day count, in UTC so daylight saving never shifts it.
    const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    return Date.UTC(y, m - 1, d) / DAY;
  };
  const num = s => (s === "" ? null : Number(s));

  // onProgress(bytesReceived, totalBytes or null) is called while the file downloads.
  // The total is only known when the server sends the file uncompressed.
  App.load = async onProgress => {
    const res = await fetch(App.CSV_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    let text;
    if (res.body && res.body.getReader && typeof TextDecoder !== "undefined") {
      const len = Number(res.headers.get("content-length"));
      const total = !res.headers.get("content-encoding") && len > 0 ? len : null;
      const reader = res.body.getReader(), dec = new TextDecoder("utf-8"), parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        got += value.length;
        parts.push(dec.decode(value, { stream: true }));
        if (onProgress) onProgress(got, total);
      }
      parts.push(dec.decode());
      text = parts.join("");
    } else {
      text = await res.text();
    }
    const table = App.parseCSV(text);
    const header = table.shift();
    const col = name => {
      const i = header.indexOf(name);
      if (i < 0) throw new Error("column " + name + " not found");
      return i;
    };
    const C = {
      id: col("listing_id"), city: col("city"), state: col("state"), campus: col("university"),
      price: col("sale_price"), beds: col("beds"), sqft: col("living_area_sqft"),
      lat: col("latitude"), lng: col("longitude"), miles: col("miles_to_campus"),
      list: col("list_date"), contract: col("contract_date"), sale: col("sale_date"),
      bsmt: col("has_basement"), tax: col("tax_annual_amount"),
    };
    const rows = [];
    for (const r of table) {
      if (r.length < header.length) continue; // a blank last line
      const price = Number(r[C.price]);
      const list = r[C.list], contract = r[C.contract], sale = r[C.sale];
      const bsmt = r[C.bsmt];
      rows.push({
        id: r[C.id],
        city: r[C.city] + ", " + r[C.state],
        campus: r[C.campus],
        price,
        valid: price >= App.LO && price <= App.HI,
        beds: num(r[C.beds]),
        sqft: num(r[C.sqft]),
        lat: Number(r[C.lat]),
        lng: Number(r[C.lng]),
        miles: Number(r[C.miles]),
        dom: list && contract ? dayNumber(contract) - dayNumber(list) : null,
        year: sale ? +sale.slice(0, 4) : null,
        month: sale ? +sale.slice(5, 7) : null,
        quarter: sale ? Math.ceil(+sale.slice(5, 7) / 3) : null,
        basement: bsmt === "1" ? "yes" : bsmt === "0" ? "no" : "unknown",
        tax: num(r[C.tax]),
      });
    }
    return rows;
  };
})();
