# Income Statement — Google Form + Google Sheet

A money dashboard with three cards — **Earning**, **Expense**, **Saving** — that works like this:

1. You enter data on the website (**Data Entry** card).
2. The entry is saved into your **Google Form**, which automatically saves it into your **Google Sheet**.
3. The website reads that **Google Sheet** and shows the totals.

- Live page: https://suvanjon.github.io/finance-tracker/

---

## Project files

| File | Purpose |
|------|---------|
| `index.html` | The page |
| `styles.css` | Styling |
| `script.js` | Logic (submit to form + read sheet) |
| `config.js` | Paste your form/sheet settings here |
| `Code.gs` | *(legacy)* old Apps Script approach — not used anymore |

---

## Setup (one-time, ~5 minutes)

### Step 1 — Set up the Google Form

Open your form: https://docs.google.com/forms/d/1pu6eFm4d6RW3fRabQAoY8orW2CBDllrgIJURYbogYdQ/edit

Add these **4 questions**, in this order:

| # | Question title | Type | Options / notes |
|---|----------------|------|-----------------|
| 1 | `Type` | Multiple choice | `Earning`, `Expense` |
| 2 | `Year` | Short answer | e.g. `2026` |
| 3 | `Month` | Short answer | e.g. `January` (or a Dropdown) |
| 4 | `Amount` | Short answer | e.g. `1500` (numbers only) |

> The form already has one question ("Untitled Question"). You can rename it to
> `Type`, change it to **Multiple choice**, and set the two options. Then add the
> other 3 questions with the **＋** button.

The form is already linked to your sheet — every form response lands on the
**"Form Responses 1"** tab automatically. You don't need to touch the sheet.

### Step 2 — Find the entry IDs

Each question has a hidden ID like `entry.123456789`. Get them easily:

1. In the form editor, click the **⋮ (three-dot) menu** (top-right) → **Get pre-filled link**.
2. Type a sample answer into every field.
3. Click **Get link** → **Copy link**.
4. The copied URL looks like:
   ```
   https://docs.google.com/forms/d/e/1FAIpQLSe.../viewform?usp=pp_url&entry.1696070506=Earning&entry.123456789=2026&...
   ```
5. Each `entry.XXXXXXXX` is a question ID, in the order: Type, Year, Month, Amount.

> 💡 Not sure which ID is which? Just tell me once your form is set up and I'll
> auto-detect the IDs for you.

### Step 3 — Publish the sheet (so the website can read it)

1. Open your sheet: https://docs.google.com/spreadsheets/d/1_dCNmcNd8HSzRdD31jdxEDBunISCw35cUaUXvpfG7UI/edit
2. Menu: **File → Share → Publish to web**.
3. Keep the default (entire document / Web page) and click **Publish**.
4. Click **OK** on the confirmation.

### Step 4 — Fill in `config.js`

Open `config.js` and paste the entry IDs you found in Step 2:

```js
ENTRY: {
  type:   "entry.1696070506",       // Type
  year:   "entry.PUT_YEAR_ID_HERE", // ← replace
  month:  "entry.PUT_MONTH_ID_HERE",// ← replace
  amount: "entry.PUT_AMOUNT_ID_HERE",// ← replace
},
```

The form URL, sheet ID and sheet tab are already filled in for you.

### Step 5 — Open the page

Open `index.html` in your browser (or push to GitHub Pages).

---

## How the columns are matched

The website reads the sheet and finds columns by their **header text** (set in
`config.js` → `COLUMNS`). As long as your questions are named exactly
`Type`, `Year`, `Month`, `Amount`, everything lines up automatically.

- **Earning** card = sum of rows where `Type = Earning`
- **Expense** card = sum of rows where `Type = Expense`
- **Saving** card = Earning − Expense

---

## Troubleshooting

- **Totals don't load** — make sure the sheet is *Published to the web* (Step 3),
  and the sheet ID / gid in `config.js` are correct.
- **"Form not set up"** — one or more entry IDs in `config.js` are still the
  `PUT_...` placeholders. Finish Step 2 and Step 4.
- **Entries not appearing in the sheet** — confirm the entry IDs match your form,
  and the form is linked to the sheet (its **Responses** tab shows responses).
- **Totals lag a few seconds after adding** — normal: the form response takes a
  moment to appear in the sheet; the site re-reads it automatically.
