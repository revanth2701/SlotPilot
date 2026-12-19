/**
 * SlotPilot — slots feed for the website (Google Apps Script web app).
 *
 * The spreadsheet stays private. This script runs as you and returns ONLY the
 * "Alerts" tab, and only the columns listed in COLUMNS below, as JSON, to slotpilot.in/slots.
 *
 * Set up once (about 5 minutes):
 *   1. Open the slots spreadsheet → Extensions → Apps Script.
 *   2. Delete the sample code, paste this whole file, click Save.
 *   3. Deploy → New deployment → gear icon → Web app.
 *        Execute as: Me      Who has access: Anyone
 *   4. Deploy, allow access when Google asks, and copy the "Web app" URL (it ends in /exec).
 *
 * Changing this script later: Deploy → Manage deployments → pencil → Version: New version → Deploy.
 * That keeps the same URL, so the website doesn't need changing.
 */

// The ONLY tab the website reads. Every other tab in the spreadsheet is ignored.
const SHEET_NAME = "Alerts";

// The only columns the website receives (matched by header text, any letter case).
// Anything else in the sheet is never sent.
const COLUMNS = [
  "Alert time (IST)", "Alert date (IST)", "Alert hour (IST)", "Weekday", "Kind",
  "Visa type", "VAC location", "Slot date", "Days ahead", "Ghost slot",
  "Posted to channel", "Country",
];

// Many visitors read the feed at once; keep a copy for this many seconds
// so the sheet is read at most about once a minute.
const CACHE_SECONDS = 60;

function doGet() {
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get("slots-feed");
    if (hit) return json_(hit);

    const body = JSON.stringify(readSlots_());
    if (body.length < 95000) cache.put("slots-feed", body, CACHE_SECONDS); // the cache holds up to 100 KB per entry
    return json_(body);
  } catch (err) {
    return json_(JSON.stringify({ error: String(err && err.message || err) }));
  }
}

function readSlots_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME); // never falls back to another tab
  if (!sheet) throw new Error('No tab named "' + SHEET_NAME + '"');

  // Display values = exactly what you see in the sheet (e.g. "2026-12-12 10:05"),
  // so dates and times stay in IST as typed.
  const values = sheet.getDataRange().getDisplayValues();
  if (!values.length) return { headers: COLUMNS, rows: [], updatedAt: new Date().toISOString() };

  const head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  const picks = COLUMNS.map(function (c) { return head.indexOf(c.toLowerCase()); });

  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (!row.some(function (v) { return String(v).trim() !== ""; })) continue; // skip empty rows
    rows.push(picks.map(function (i) { return i >= 0 ? String(row[i]).trim() : ""; }));
  }
  return { headers: COLUMNS, rows: rows, updatedAt: new Date().toISOString() };
}

function json_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
