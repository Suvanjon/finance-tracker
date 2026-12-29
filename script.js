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
  return (Number(n) || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function saveLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

function sheetEnabled() {
  return typeof APPS_SCRIPT_URL === "string" && APPS_SCRIPT_URL.trim() !== "";
}

function setSync(text, status) {
  const el = $("sync-status");
  if (!el) return;
  const cls = status === true ? "ok" : status === false ? "err" : "";
  el.innerHTML = `<span class="dot ${cls}"></span>${text}`;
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

  renderHistory();
}

function renderHistory() {
  const list = $("history-list");
  list.innerHTML = "";

  if (state.transactions.length === 0) {
    list.innerHTML = '<li class="empty">No transactions yet.</li>';
    return;
  }

  [...state.transactions].reverse().forEach((t) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="tx-desc">${escapeHtml(t.description || "Transaction")}</span>
      <span class="tx-meta">
        <span class="tx-type ${t.type}">${t.type}</span>
        <span class="tx-amount ${t.type}">${
          t.type === "earning" ? "+" : "-"
        }${formatMoney(t.amount)}</span>
        <button class="tx-delete" data-id="${escapeHtml(String(t.id))}" title="Delete">&times;</button>
      </span>
    `;
    list.appendChild(li);
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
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
    mode: "no-cors",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

// ---- Actions ----

function addTransaction(e) {
  e.preventDefault();
  const amount = parseFloat($("tx-amount").value);
  const type = $("tx-type").value;
  const description = $("tx-desc").value.trim();

  if (!amount || amount <= 0) return;

  const tx = {
    id: Date.now() + "-" + Math.floor(Math.random() * 1e6),
    date: new Date().toISOString().slice(0, 10),
    type,
    description,
    amount,
  };

  state.transactions.push(tx);
  saveLocal();
  render();

  if (sheetEnabled()) postToSheet({ action: "add", ...tx });

  $("tx-form").reset();
  $("tx-amount").focus();
}

function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => String(t.id) !== String(id));
  saveLocal();
  render();
  if (sheetEnabled()) postToSheet({ action: "delete", id });
}

// ---- Init ----

function init() {
  if (sheetEnabled()) {
    setSync("Loading…", null);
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
        setSync("Synced to Google Sheet", true);
      } else {
        setSync("Local mode (couldn't reach sheet)", false);
      }
      render();
    });
  } else {
    setSync("Local mode (no sheet connected)", false);
    render();
  }
}

$("tx-form").addEventListener("submit", addTransaction);

$("history-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".tx-delete");
  if (btn) deleteTransaction(btn.dataset.id);
});

document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("click", () => {
    $("tx-form").scrollIntoView({ behavior: "smooth" });
  });
});

const now = new Date();
$("date").textContent = now.toLocaleDateString("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

init();
