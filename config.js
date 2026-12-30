// ============================================================
//  CONFIG — Google Form (data entry)  +  Google Sheet (reading)
// ============================================================
//
//  Flow:
//    1. You enter a month's Earning + Expense on this website.
//    2. It is saved into your Google Form, which saves it to the sheet.
//    3. An Apps Script (Code.gs) builds a "Summary" tab:
//         Year | Month | Earning | Expense | Saving   (+ Total row)
//    4. This website reads that "Summary" tab and shows the totals.
//
//  See README.md for full setup steps.

const CONFIG = {
  // ----------------------------------------------------------
  //  1) GOOGLE FORM — where new entries are sent.
  // ----------------------------------------------------------
  // The form's submit URL. Keep this unless you replace the form.
  FORM_RESPONSE_URL:
    "https://docs.google.com/forms/d/e/1FAIpQLSeXIoT7am8Q-8QvAVMwi3NryUvoNlc3jU7NFZRm43D-Snid2g/formResponse",

  // Entry IDs of each question in the form (auto-detected).
  ENTRY: {
    year:    "entry.70092108",   // Year
    month:   "entry.1475065607", // Month
    earning: "entry.1150615223", // Earning
    expense: "entry.505005687",  // Expense
  },

  // ----------------------------------------------------------
  //  2) DROPDOWN OPTIONS — must match the form's options exactly.
  // ----------------------------------------------------------
  YEAR_OPTIONS: ["2026", "2027", "2028", "2029", "2030"],
  MONTH_OPTIONS: [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ],

  // ----------------------------------------------------------
  //  3) GOOGLE SHEET — where the website reads data from.
  // ----------------------------------------------------------
  // Must be "Published to the web" (File → Share → Publish to web).
  SHEET_ID: "1_dCNmcNd8HSzRdD31jdxEDBunISCw35cUaUXvpfG7UI",
  SHEET_NAME: "Summary", // the tidy monthly table tab

  // Column headers in the Summary tab (exact text).
  COLUMNS: {
    year:    "Year",
    month:   "Month",
    earning: "Earning",
    expense: "Expense",
  },
};
