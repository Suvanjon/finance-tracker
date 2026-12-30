// ============================================================
//  CONFIG — Google Form (data entry)  +  Google Sheet (reading)
// ============================================================
//
//  Flow:
//    1. You enter data on this website.
//    2. It is saved into your Google Form (which auto-saves it
//       into your Google Sheet, on the "Form Responses" tab).
//    3. This website reads that Google Sheet and shows the totals.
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
    type:   "entry.1696070506", // Type  (Earning / Expense)
    year:   "entry.70092108",   // Year
    month:  "entry.1475065607", // Month
    amount: "entry.1150615223", // Amount
  },

  // ----------------------------------------------------------
  //  2) DROPDOWN OPTIONS — must match the form's options exactly.
  // ----------------------------------------------------------
  YEAR_OPTIONS: ["2026", "2027", "2028", "2029", "2030"],
  MONTH_OPTIONS: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],

  // ----------------------------------------------------------
  //  3) GOOGLE SHEET — where the website reads data from.
  // ----------------------------------------------------------
  // Must be "Published to the web" (File → Share → Publish to web).
  SHEET_ID: "1_dCNmcNd8HSzRdD31jdxEDBunISCw35cUaUXvpfG7UI",
  SHEET_GID: "409415894", // the "Form Responses 1" tab

  // Column headers (exact text of your form questions).
  // The website uses these to find each value in the sheet.
  COLUMNS: {
    type:   "Type",
    year:   "Year",
    month:  "Month",
    amount: "Amount",
  },
};
