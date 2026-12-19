// Where the slots dashboard reads its data: SlotPilot's slot-alerts Google Sheet.
// The sheet must be shared as "Anyone with the link can view" (or published to the web).
export const SLOTS_SHEET_ID = "10bwWEmYUZWIAUDZ7Byn7mzio2bMwcgRnbdDbvA6QDo0";

// Optional: a different CSV address, e.g. File > Share > Publish to web > CSV ("…/pub?output=csv").
// It can also be set at build time with VITE_SLOTS_CSV_URL. Leave empty to use the sheet above.
export const SLOTS_CSV_URL = (import.meta.env?.VITE_SLOTS_CSV_URL || "").trim();

export const slotsCsvUrl = () =>
  SLOTS_CSV_URL || `https://docs.google.com/spreadsheets/d/${SLOTS_SHEET_ID}/gviz/tq?tqx=out:csv&headers=1`;

export const REFRESH_EVERY_MS = 2 * 60 * 1000; // re-read the sheet every 2 minutes while the page is open
