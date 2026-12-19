/**
 * SlotPilot — slots feed for the website (Google Apps Script web app).
 *
 * The spreadsheet stays private. This script runs as you and returns ONLY the
 * "Alerts" tab, and only the columns listed in SLOTS_COLUMNS below, as JSON, to slotpilot.in/slots.
 *
 * Set up once (about 5 minutes). Either:
 *   A. Your sheet already has a script WITHOUT a doGet function: open it (Extensions → Apps Script),
 *      click + next to Files → Script, name it "slots-api", paste this whole file, Save. Your code is untouched.
 *   B. Otherwise (or to keep things separate): go to script.google.com → New project, paste this file, Save.
 * Then:
 *   1. Deploy → New deployment → gear icon → Web app.
 *        Execute as: Me      Who has access: Anyone
 *   2. Deploy, allow access when Google asks, and copy the "Web app" URL (it ends in /exec).
 *
 * Changing this script later: Deploy → Manage deployments → pencil → Version: New version → Deploy.
 * That keeps the same URL, so the website doesn't need changing.
 */

// The slots spreadsheet (the long ID in its link) and the ONLY tab the website reads.
// Every other tab in the spreadsheet is ignored.
const SLOTS_SPREADSHEET_ID = "10bwWEmYUZWIAUDZ7Byn7mzio2bMwcgRnbdDbvA6QDo0";
const SLOTS_TAB = "Alerts";

// The only columns the website receives (matched by header text, any letter case).
// Anything else in the sheet is never sent.
const SLOTS_COLUMNS = [
  "Alert time (IST)", "Alert date (IST)", "Alert hour (IST)", "Weekday", "Kind",
  "Visa type", "VAC location", "Slot date", "Days ahead", "Ghost slot",
  "Posted to channel", "Country",
];

// Many visitors read the feed at once; keep a copy for this many seconds
// so the sheet is read at most about once a minute.
const SLOTS_CACHE_SECONDS = 60;

// A project can have only ONE doGet. If yours already has one, use option B (a separate project).
function doGet() {
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get("slotpilot-slots-feed");
    if (hit) return slotsJson_(hit);

    const body = JSON.stringify(slotsRead_());
    if (body.length < 95000) cache.put("slotpilot-slots-feed", body, SLOTS_CACHE_SECONDS); // the cache holds up to 100 KB per entry
    return slotsJson_(body);
  } catch (err) {
    return slotsJson_(JSON.stringify({ error: String(err && err.message || err) }));
  }
}

function slotsRead_() {
  const book = SpreadsheetApp.openById(SLOTS_SPREADSHEET_ID); // works inside the sheet's own script or in a separate project
  const sheet = book.getSheetByName(SLOTS_TAB); // never falls back to another tab
  if (!sheet) throw new Error('No tab named "' + SLOTS_TAB + '"');

  // Display values = exactly what you see in the sheet (e.g. "2026-12-12 10:05"),
  // so dates and times stay in IST as typed.
  const values = sheet.getDataRange().getDisplayValues();
  if (!values.length) return { headers: SLOTS_COLUMNS, rows: [], updatedAt: new Date().toISOString() };

  const head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  const picks = SLOTS_COLUMNS.map(function (c) { return head.indexOf(c.toLowerCase()); });

  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (!row.some(function (v) { return String(v).trim() !== ""; })) continue; // skip empty rows
    rows.push(picks.map(function (i) { return i >= 0 ? String(row[i]).trim() : ""; }));
  }
  return { headers: SLOTS_COLUMNS, rows: rows, updatedAt: new Date().toISOString() };
}

function slotsJson_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
