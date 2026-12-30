// Finance Tracker front-end.
// Data entry is saved to a Google Form; totals are read from a Google Sheet.
// All connection settings live in config.js (global `CONFIG`).

// The Google Sheet is the single source of truth — no local cache.
const state = {
  transactions: [],
};

const $ = (id) => document.getElementById(id);

function formatMoney(n) {
  return (
    "৳" +
    (Number(n) || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function isFormConfigured() {
  const e = CONFIG.ENTRY;
  return (
    e &&
    e.type &&
    e.year &&
    e.month &&
    e.amount &&
    !Object.values(e).some((v) => !v || v.includes("PUT_"))
  );
}

function totals() {
  const earning = state.transactions
    .filter((t) => t.type === "earning")
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const expense = state.transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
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

  const count = state.transactions.length;
  $("overview-amount").textContent = String(count);
  $("overview-bar").style.width = `${Math.min((count / 10) * 100, 100)}%`;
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
function submitToForm(tx) {
  if (!isFormConfigured()) {
    console.warn("Google Form entry IDs not configured. Entry saved locally only.");
    setStatus("Form not set up", "err");
    return;
  }

  const body = new URLSearchParams();
  body.set(CONFIG.ENTRY.type, tx.type === "earning" ? "Earning" : "Expense");
  body.set(CONFIG.ENTRY.year, tx.year);
  body.set(CONFIG.ENTRY.month, tx.month);
  body.set(CONFIG.ENTRY.amount, String(tx.amount));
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
    "&gid=" +
    CONFIG.SHEET_GID;
  document.head.appendChild(script);
}

// Convert the Google sheet response into transactions.
function parseSheetResponse(resp) {
  if (!resp || !resp.table) return [];
  const table = resp.table;

  // Column headers. When the sheet has data, Google puts them in
  // cols[].label; when the sheet is empty, the header is the first row.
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
  const typeIdx = col([CONFIG.COLUMNS.type.toLowerCase()]);
  const yearIdx = col([CONFIG.COLUMNS.year.toLowerCase()]);
  const monthIdx = col([CONFIG.COLUMNS.month.toLowerCase()]);
  const amountIdx = col([CONFIG.COLUMNS.amount.toLowerCase()]);

  const txs = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const amount = Number(amountIdx >= 0 ? r[amountIdx] : 0) || 0;
    if (!amount) continue;
    const typeRaw = String(typeIdx >= 0 ? r[typeIdx] : "").toLowerCase();
    txs.push({
      id: "sheet-" + i,
      date: yearIdx >= 0 ? String(r[yearIdx] || "") : "",
      year: yearIdx >= 0 ? String(r[yearIdx] || "") : "",
      month: monthIdx >= 0 ? String(r[monthIdx] || "") : "",
      type: typeRaw === "expense" ? "expense" : "earning",
      description: "",
      amount: amount,
    });
  }
  return txs;
}

// ---- Actions ----

function addEntry(e) {
  e.preventDefault();
  const form = e.target;
  const type = form.dataset.type;
  const year = form.querySelector(".entry-year").value;
  const month = form.querySelector(".entry-month").value;
  const amount = parseFloat(form.querySelector(".entry-amount").value);

  if (!amount || amount <= 0) return;

  const tx = {
    id: Date.now() + "-" + Math.floor(Math.random() * 1e6),
    date: year + "-" + month,
    year,
    month,
    type,
    description: "",
    amount,
  };

  state.transactions.push(tx);
  render();

  submitToForm(tx);

  // The form response lands in the sheet after a few seconds;
  // re-read the sheet (twice, to be safe) to show authoritative totals.
  setTimeout(() => refreshFromSheet(), 4000);
  setTimeout(() => refreshFromSheet(), 12000);

  form.reset();
}

function refreshFromSheet() {
  setStatus("Syncing…", "");
  loadFromSheet((data) => {
    const txs = parseSheetResponse(data);
    state.transactions = txs;
    setStatus(txs.length ? "Synced" : "No sheet data", txs.length ? "ok" : "err");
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
}

document.querySelectorAll(".entry-form").forEach((form) => {
  form.addEventListener("submit", addEntry);
});

$("card-data").addEventListener("click", () => {
  $("main-view").hidden = true;
  $("entry-view").hidden = false;
});

$("back-btn").addEventListener("click", () => {
  $("entry-view").hidden = true;
  $("main-view").hidden = false;
});

init();
