# Income Statement — Monthly Tracker (Google Form + Sheet)

A money dashboard with cards — **Earning**, **Expense**, **Saving**, **Overview** — that tracks data **month by month**.

## How it works

1. You enter one month's data on the website (Year, Month, **Earning**, **Expense**).
2. It's saved into a **Google Form**, which writes to the sheet's **"Form Responses 1"** tab.
3. An **Apps Script** (`Code.gs`) automatically builds a **"Summary"** tab in this format:
   ```
   Year | Month | Earning | Expense | Saving
   ...                          (Saving = Earning - Expense)
         Total |  <sum>  |  <sum>  | <sum>
   ```
4. The website reads the **"Summary"** tab and shows the totals.

## Project files

| File | Purpose |
|------|---------|
| `index.html` | The page |
| `styles.css` | Styling |
| `script.js` | Logic (submit to form + read Summary tab) |
| `config.js` | Form/sheet settings (entry IDs, sheet name) |
| `Code.gs` | Google Apps Script — paste into your sheet's Apps Script editor |

## Setup (one-time)

1. **Form** — questions: `Year` (dropdown), `Month` (dropdown), `Earning` (short answer), `Expense` (short answer).
2. **Apps Script** — open the sheet → **Extensions → Apps Script**, paste `Code.gs`, Save, then run `setup` once (authorize). It creates the "Summary" tab + an auto-update trigger.
3. **Publish the sheet** — **File → Share → Publish to web** → Publish.
4. **config.js** — the entry IDs, sheet ID, and sheet name are already filled in.

## Changing the form questions

If you add/remove/rename form questions, the entry IDs in `config.js` change. Just update the `ENTRY` block (or ask, and the IDs can be auto-detected from the form).
