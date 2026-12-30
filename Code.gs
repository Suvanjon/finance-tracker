/************************************************************
 * Finance Tracker — Google Apps Script (bound to your sheet)
 *
 * Maintains a "Summary" tab in this format, rebuilt automatically
 * every time a Google Form response arrives:
 *
 *   Year | Month | Earning | Expense | Saving
 *   ...                        (Saving = Earning - Expense)
 *         Total |  <sum>  |  <sum>  | <sum>
 *
 * SETUP (one-time):
 *   1. Open your sheet → Extensions → Apps Script.
 *   2. Delete any starter code and paste this entire file.
 *   3. Click Save (Ctrl+S).
 *   4. In the toolbar, select the function "setup" and click Run.
 *   5. Approve permissions (Advanced → Go to project → Allow).
 *
 * That's it. The script creates the "Summary" tab now, and updates
 * it automatically on every future form submission.
 ************************************************************/

var FORM_SHEET_NAME = "Form Responses 1"; // where the form writes its responses
var SUMMARY_SHEET_NAME = "Summary";        // the tidy monthly table
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
              "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Run this ONCE to create the trigger and build the first summary.
function setup() {
  deleteTriggers_();
  ScriptApp.newTrigger("onFormSubmit")
    .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
    .onFormSubmit()
    .create();
  rebuildSummary();
}

// Fires automatically on every form submission.
function onFormSubmit(e) {
  rebuildSummary();
}

function deleteTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "onFormSubmit") {
      ScriptApp.deleteTrigger(t);
    }
  });
}

// Parse a possibly-formatted number ("80,150" or "80,150.50") safely.
function toNumber_(v) {
  if (typeof v === "number") return v;
  var s = String(v == null ? "" : v).replace(/[^0-9.\-]/g, "");
  return Number(s) || 0;
}

function getSummarySheet_(ss) {
  var sheet = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SUMMARY_SHEET_NAME);
  }
  return sheet;
}

function rebuildSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var formSheet = ss.getSheetByName(FORM_SHEET_NAME);
  var summary = getSummarySheet_(ss);

  var map = {}; // "year|month" -> {year, month, earning, expense}

  if (formSheet) {
    var data = formSheet.getDataRange().getValues();
    if (data.length > 1) {
      var headers = data[0].map(function (h) { return String(h).trim().toLowerCase(); });
      var iYear = headers.indexOf("year");
      var iMonth = headers.indexOf("month");
      var iEarning = headers.indexOf("earning");
      var iExpense = headers.indexOf("expense");

      for (var i = 1; i < data.length; i++) {
        var row = data[i];
        var year = String(row[iYear] != null ? row[iYear] : "").trim();
        var month = String(row[iMonth] != null ? row[iMonth] : "").trim();
        if (!year || !month) continue;
        var earning = toNumber_(row[iEarning]);
        var expense = toNumber_(row[iExpense]);
        var key = year + "|" + month;
        if (map[key]) {
          map[key].earning += earning;
          map[key].expense += expense;
        } else {
          map[key] = { year: year, month: month, earning: earning, expense: expense };
        }
      }
    }
  }

  var rows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
    if (a.year !== b.year) return a.year.localeCompare(b.year, undefined, { numeric: true });
    return MONTHS.indexOf(a.month) - MONTHS.indexOf(b.month);
  });

  var out = [["Year", "Month", "Earning", "Expense", "Saving"]];
  var totalEarning = 0, totalExpense = 0;
  rows.forEach(function (r) {
    var saving = r.earning - r.expense;
    totalEarning += r.earning;
    totalExpense += r.expense;
    out.push([r.year, r.month, r.earning, r.expense, saving]);
  });
  out.push(["", "Total", totalEarning, totalExpense, totalEarning - totalExpense]);

  summary.clearContents();
  summary.getRange(1, 1, out.length, out[0].length).setValues(out);
  summary.getRange(1, 1, 1, out[0].length).setFontWeight("bold");
  if (out.length > 1) {
    summary.getRange(out.length, 1, 1, out[0].length).setFontWeight("bold");
    summary.getRange(2, 3, out.length - 1, 3).setNumberFormat("#,##0");
  }
  summary.setFrozenRows(1);
  summary.autoResizeColumns(1, out[0].length);
}
