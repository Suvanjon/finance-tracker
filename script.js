// Finance Tracker front-end.
// APPS_SCRIPT_URL is declared in config.js (global).

const STORAGE_KEY = "finance-tracker-txs";

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const state = {
  transactions: loadLocal(),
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

function saveLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

function sheetEnabled() {
  return typeof APPS_SCRIPT_URL === "string" && APPS_SCRIPT_URL.trim() !== "";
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
}

// ---- Google Sheet sync (JSONP read + no-cors POST) ----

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
  }, 10000);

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
    APPS_SCRIPT_URL +
    (APPS_SCRIPT_URL.includes("?") ? "&" : "?") +
    "callback=" + cbName;
  document.head.appendChild(script);
}

function postToSheet(payload) {
  fetch(APPS_SCRIPT_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(payload),
  }).catch(() => {});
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
    type,
    description: "",
    amount,
  };

  state.transactions.push(tx);
  saveLocal();
  render();

  if (sheetEnabled()) postToSheet({ action: "add", ...tx });

  form.reset();
}

// ---- Init ----

function populateSelectors() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");

  const years = [];
  for (let y = currentYear - 5; y <= currentYear + 5; y++) years.push(y);

  document.querySelectorAll(".entry-year").forEach((sel) => {
    years.forEach((y) => {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      if (y === currentYear) opt.selected = true;
      sel.appendChild(opt);
    });
  });

  document.querySelectorAll(".entry-month").forEach((sel) => {
    sel.value = currentMonth;
  });
}

function init() {
  populateSelectors();
  if (sheetEnabled()) {
    loadFromSheet((data) => {
      if (data && Array.isArray(data.transactions)) {
        state.transactions = data.transactions.map((t) => ({
          id: String(t.id),
          date: t.date || "",
          type: String(t.type || "earning").toLowerCase() === "expense" ? "expense" : "earning",
          description: t.description || "",
          amount: Number(t.amount) || 0,
        }));
        saveLocal();
      }
      render();
    });
  } else {
    render();
  }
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
