// Finance Tracker front-end.
// Each entry is a month's Earning + Expense, saved via a Google Form.
// Totals are read from the "Summary" tab of a Google Sheet.
// All connection settings live in config.js (global `CONFIG`).

// The Google Sheet is the single source of truth — no local cache.
const state = {
  months: [],
};

const $ = (id) => document.getElementById(id);

function formatMoney(n) {
  return (
    "৳" +
    (Number(n) || 0).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}

function parseMoney(v) {
  const s = String(v == null ? "" : v).trim().replace(/,/g, "");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function isFormConfigured() {
  const e = CONFIG.ENTRY;
  return (
    e &&
    e.year &&
    e.month &&
    e.earning &&
    e.expense &&
    !Object.values(e).some((v) => !v || v.includes("PUT_"))
  );
}

function totals() {
  const earning = state.months.reduce((s, m) => s + (Number(m.earning) || 0), 0);
  const expense = state.months.reduce((s, m) => s + (Number(m.expense) || 0), 0);
  return { earning, expense, saving: earning - expense };
}

function render() {
  const { earning, expense, saving } = totals();

  $("earning-amount").textContent = formatMoney(earning);
  $("expense-amount").textContent = formatMoney(expense);
  $("saving-amount").textContent = formatMoney(saving);

  const max = Math.max(earning, expense, Math.abs(saving), 1);
  $("earning-bar").style.width = `${(earning / max) * 100}%`;
  $("expense-bar").style.width = `${(expense / max) * 100}%`;
  $("saving-bar").style.width = `${(Math.abs(saving) / max) * 100}%`;

  const count = state.months.length;
  $("overview-amount").textContent = String(count);
  $("overview-bar").style.width = `${Math.min((count / 12) * 100, 100)}%`;

  renderOverview();
}

function setStatus(text, stateName) {
  const el = $("sync-status");
  const dot = el.querySelector(".dot");
  el.querySelector(".txt").textContent = text;
  dot.className = "dot" + (stateName ? " " + stateName : "");
}

// ---- Submit to Google Form ----
// Google Forms cannot be read cross-origin, so we use a "no-cors" POST.
// The response is opaque (we can't read it), but the entry IS saved.
function submitToForm(entry) {
  if (!isFormConfigured()) {
    console.warn("Google Form entry IDs not configured. Entry saved locally only.");
    setStatus("Form not set up", "err");
    return;
  }

  const body = new URLSearchParams();
  body.set(CONFIG.ENTRY.year, entry.year);
  body.set(CONFIG.ENTRY.month, entry.month);
  body.set(CONFIG.ENTRY.earning, String(entry.earning));
  body.set(CONFIG.ENTRY.expense, String(entry.expense));
  body.set("submit", "Submit");

  fetch(CONFIG.FORM_RESPONSE_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })
    .then(() => setStatus("Saved to form", "ok"))
    .catch(() => setStatus("Saved locally only", "err"));
}

// ---- Read from Google Sheet (via Google's JSONP endpoint) ----
function loadFromSheet(cb) {
  const cbName = "ftcb" + Date.now();
  const script = document.createElement("script");
  let done = false;

  function cleanup() {
    clearTimeout(timer);
    delete window[cbName];
    script.remove();
  }

  const timer = setTimeout(() => {
    if (!done) {
      done = true;
      cleanup();
      cb(null);
    }
  }, 15000);

  window[cbName] = (data) => {
    if (done) return;
    done = true;
    cleanup();
    cb(data);
  };

  script.onerror = () => {
    if (done) return;
    done = true;
    cleanup();
    cb(null);
  };

  script.src =
    "https://docs.google.com/spreadsheets/d/" +
    CONFIG.SHEET_ID +
    "/gviz/tq?tqx=responseHandler:" +
    cbName +
    "&sheet=" +
    encodeURIComponent(CONFIG.SHEET_NAME);
  document.head.appendChild(script);
}

// Convert the Summary tab into month records (skips header + Total row).
function parseSheetResponse(resp) {
  if (!resp || !resp.table) return [];
  const table = resp.table;

  const colLabels = (table.cols || []).map((c) =>
    String((c && c.label) || "").trim()
  );
  const hasLabels = colLabels.some((l) => l !== "");

  let rows = (table.rows || []).map((r) =>
    (r.c || []).map((cell) => (cell ? cell.v : ""))
  );

  let header;
  if (hasLabels) {
    header = colLabels;
  } else {
    header = rows.length ? rows[0].map((h) => String(h || "").trim()) : [];
    rows = rows.slice(1);
  }

  const col = (names) => {
    for (let i = 0; i < header.length; i++) {
      if (names.includes(header[i].toLowerCase())) return i;
    }
    return -1;
  };
  const yearIdx = col([CONFIG.COLUMNS.year.toLowerCase()]);
  const monthIdx = col([CONFIG.COLUMNS.month.toLowerCase()]);
  const earningIdx = col([CONFIG.COLUMNS.earning.toLowerCase()]);
  const expenseIdx = col([CONFIG.COLUMNS.expense.toLowerCase()]);

  const months = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const month = String(monthIdx >= 0 ? r[monthIdx] : "").trim();
    if (month.toLowerCase() === "total") continue; // skip the Total row
    const year = String(yearIdx >= 0 ? r[yearIdx] : "").trim();
    const earning = Number(earningIdx >= 0 ? r[earningIdx] : 0) || 0;
    const expense = Number(expenseIdx >= 0 ? r[expenseIdx] : 0) || 0;
    if (!year || !month) continue;
    months.push({
      id: "m-" + year + "-" + month,
      year,
      month,
      earning,
      expense,
    });
  }
  return months;
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Build the Overview dashboard table (Year / Month / Earning / Expense / Saving).
function renderOverview() {
  const tbody = $("overview-tbody");
  const tfoot = $("overview-tfoot");
  const months = state.months;

  if (!months.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty">No data yet</td></tr>';
    tfoot.innerHTML = "";
    return;
  }

  let totalEarning = 0;
  let totalExpense = 0;
  const rowsHtml = months
    .map((m) => {
      const earning = Number(m.earning) || 0;
      const expense = Number(m.expense) || 0;
      const saving = earning - expense;
      totalEarning += earning;
      totalExpense += expense;
      const savingClass = saving > 0 ? "pos" : saving < 0 ? "neg" : "zero";
      return (
        "<tr>" +
        "<td>" + escapeHtml(m.year) + "</td>" +
        "<td>" + escapeHtml(m.month) + "</td>" +
        '<td class="num">' + formatMoney(earning) + "</td>" +
        '<td class="num">' + formatMoney(expense) + "</td>" +
        '<td class="num ' + savingClass + '">' + formatMoney(saving) + "</td>" +
        "</tr>"
      );
    })
    .join("");

  tbody.innerHTML = rowsHtml;

  const totalSaving = totalEarning - totalExpense;
  tfoot.innerHTML =
    "<tr>" +
    "<td></td>" +
    "<td>Total</td>" +
    '<td class="num earning">' + formatMoney(totalEarning) + "</td>" +
    '<td class="num expense">' + formatMoney(totalExpense) + "</td>" +
    '<td class="num saving">' + formatMoney(totalSaving) + "</td>" +
    "</tr>";
}

// ---- Actions ----

function addEntry(e) {
  e.preventDefault();
  const form = e.target;
  const year = form.querySelector(".entry-year").value;
  const month = form.querySelector(".entry-month").value;
  const earning = parseMoney(form.querySelector(".entry-earning").value);
  const expense = parseMoney(form.querySelector(".entry-expense").value);

  if (earning == null || expense == null || earning < 0 || expense < 0) {
    setStatus("Check amounts", "err");
    return;
  }

  const entry = {
    id: Date.now() + "-" + Math.floor(Math.random() * 1e6),
    year,
    month,
    earning,
    expense,
  };

  // Optimistic update, then reconcile with the sheet.
  upsertMonth(entry);
  render();

  submitToForm(entry);

  setTimeout(() => refreshFromSheet(), 4000);
  setTimeout(() => refreshFromSheet(), 12000);

  form.reset();
}

// Replace-or-add the month (same Year+Month is updated, not duplicated).
function upsertMonth(entry) {
  const i = state.months.findIndex(
    (m) => m.year === entry.year && m.month === entry.month
  );
  if (i >= 0) state.months[i] = entry;
  else state.months.push(entry);
}

function refreshFromSheet() {
  setStatus("Syncing…", "");
  loadFromSheet((data) => {
    const months = parseSheetResponse(data);
    state.months = months;
    setStatus(months.length ? "Synced" : "No sheet data", months.length ? "ok" : "err");
    render();
  });
}

// ---- Init ----

function populateSelectors() {
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const currentMonth = CONFIG.MONTH_OPTIONS[now.getMonth()];

  const years = CONFIG.YEAR_OPTIONS || [];
  document.querySelectorAll(".entry-year").forEach((sel) => {
    years.forEach((y) => {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      if (String(y) === currentYear) opt.selected = true;
      sel.appendChild(opt);
    });
  });

  document.querySelectorAll(".entry-month").forEach((sel) => {
    sel.value = currentMonth;
  });
}

function init() {
  // Remove any cached data left over from the previous version of the app.
  try { localStorage.removeItem("finance-tracker-txs"); } catch {}
  populateSelectors();
  render();
  if (!isFormConfigured()) {
    setStatus("Form not set up", "err");
  }
  refreshFromSheet();

  // Restore the last-viewed page (main / data entry / overview).
  let saved = "main-view";
  try { saved = localStorage.getItem(VIEW_KEY) || "main-view"; } catch {}
  if (!VIEWS.includes(saved)) saved = "main-view";
  showView(saved);
}

document.querySelectorAll(".entry-form").forEach((form) => {
  form.addEventListener("submit", addEntry);
});

const VIEWS = ["main-view", "entry-view", "overview-view"];
const VIEW_KEY = "finance-tracker-view";

function showView(id) {
  VIEWS.forEach((v) => { $(v).hidden = v !== id; });
  try { localStorage.setItem(VIEW_KEY, id); } catch {}
}

$("card-data").addEventListener("click", () => showView("entry-view"));

$("card-overview").addEventListener("click", () => {
  renderOverview();
  showView("overview-view");
});

$("back-btn").addEventListener("click", () => showView("main-view"));
$("overview-back-btn").addEventListener("click", () => showView("main-view"));

init();
