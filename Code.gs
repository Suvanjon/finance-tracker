/************************************************************
 * Finance Tracker — Google Sheets connector (Google Apps Script)
 *
 * HOW TO DEPLOY (one-time, ~2 minutes):
 *   1. Go to https://script.google.com  →  "New project".
 *   2. Delete any starter code and paste this entire file.
 *   3. Check SPREADSHEET_ID below matches your sheet/file.
 *   4. Click "Deploy" → "New deployment".
 *      - Type: "Web app"
 *      - Execute as: "Me"
 *      - Who has access: "Anyone"
 *   5. Click "Deploy", authorize the permissions prompt.
 *   6. Copy the "/exec" URL and paste it into config.js
 *      (the APPS_SCRIPT_URL value) in the website.
 *
 * It auto-creates a "Transactions" tab on first run with
 * columns: ID | Date | Type | Description | Amount
 ************************************************************/

// 👇 Your spreadsheet ID (from the URL between /d/ and /edit)
const SPREADSHEET_ID = "1zpTja18gW0eab0iAdt8m3kHY3UYIEZJProZu_UZgXdM";

const SHEET_NAME = "Transactions";
const HEADERS = ["ID", "Date", "Type", "Description", "Amount"];

function getSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readTransactions_() {
  const sheet = getSheet_();
  const rows = sheet.getDataRange().getValues();
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row[0] && !row[1] && !row[2] && !row[4]) continue;
    const typeRaw = String(row[2] || "").toLowerCase();
    out.push({
      id: String(row[0] || ""),
      date: String(row[1] || ""),
      type: typeRaw === "expense" ? "expense" : "earning",
      description: String(row[3] || ""),
      amount: Number(row[4]) || 0
    });
  }
  return out;
}

// GET (used via JSONP so it works cross-origin from the live page)
function doGet(e) {
  const callback = (e && e.parameter && e.parameter.callback) || "callback";
  let result;
  try {
    result = { success: true, sheetId: SPREADSHEET_ID, transactions: readTransactions_() };
  } catch (err) {
    result = { success: false, sheetId: SPREADSHEET_ID, error: String(err) };
  }
  return ContentService
    .createTextOutput(callback + "(" + JSON.stringify(result) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

// POST (add / delete) — the site sends with Content-Type: text/plain
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const sheet = getSheet_();

    if (body.action === "delete") {
      const id = String(body.id);
      const rows = sheet.getDataRange().getValues();
      for (let i = rows.length - 1; i >= 1; i--) {
        if (String(rows[i][0]) === id) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
      return json_({ success: true });
    }

    const id = String(body.id || (Date.now() + "-" + Math.floor(Math.random() * 1e6)));
    const date = body.date || new Date().toISOString().slice(0, 10);
    const type = body.type === "expense" ? "Expense" : "Earning";
    const description = String(body.description || "");
    const amount = Number(body.amount) || 0;

    sheet.appendRow([id, date, type, description, amount]);
    return json_({ success: true });
  } catch (err) {
    return json_({ success: false, error: String(err) });
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
