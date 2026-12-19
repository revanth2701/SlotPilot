// Where the slots dashboard reads its data.
// The slot-alerts Google Sheet stays private: a small Apps Script attached to it
// (apps-script/slots-api.gs) returns only the slot columns as JSON.
//
// Paste the script's "Web app" URL here (it ends in /exec), or set VITE_SLOTS_API_URL at build time.
// It isn't a secret: anyone can read the feed, which is the point of the page.
export const SLOTS_API_URL = (import.meta.env.VITE_SLOTS_API_URL || "").trim();

export const REFRESH_EVERY_MS = 2 * 60 * 1000; // re-read the feed every 2 minutes while the page is open
