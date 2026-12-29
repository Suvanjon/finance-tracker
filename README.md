# Finance Tracker

A simple money dashboard with three cards — **Earning**, **Expense**, and **Saving** — that saves every entry to a Google Sheet.

- Live page: https://suvanjon.github.io/machine-list/
- Data goes into your spreadsheet **"Finantial Planning.xlsx"** → a **`Transactions`** tab (auto-created on first run).

## Project files

| File | Purpose |
|------|---------|
| `index.html` | The page |
| `styles.css` | Styling |
| `script.js` | Logic + Google Sheet sync |
| `config.js` | Paste your Apps Script URL here |
| `Code.gs` | The Google Apps Script you deploy once |

## One-time setup (connect the page to your sheet)

### 1. Deploy the Apps Script

1. Go to https://script.google.com → **New project**.
2. Delete the starter code and paste the contents of **`Code.gs`**.
3. Confirm `SPREADSHEET_ID` in `Code.gs` is `1k27avpGQMhQQt-FiSdlIyXXSTC4q0F2D` (your sheet).
4. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, then authorize when prompted.
6. Copy the URL ending in `/exec`.

### 2. Point the site at your script

Open **`config.js`** and paste the URL:

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/XXXX/exec";
```

Commit and push (or edit directly on GitHub). The page will then read/write the sheet live.

### 3. (Already done) GitHub Pages

The site is served from the `main` branch root. New pushes go live automatically.

## How data is stored

Every entry is saved as a row in the **`Transactions`** tab:

| ID | Date | Type | Description | Amount |
|----|------|------|-------------|--------|

- **Earning** card = sum of `Earning` rows
- **Expense** card = sum of `Expense` rows
- **Saving** card = Earning − Expense

> Tip: your file is currently an `.xlsx` on Drive. If Apps Script ever complains, open it in Google Sheets and choose **File → Save as Google Sheets**, then update `SPREADSHEET_ID` in `Code.gs`.
