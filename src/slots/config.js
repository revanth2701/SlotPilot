// Where the slots dashboard reads its data.
// The slot-alerts Google Sheet stays private: a small Apps Script attached to it
// (apps-script/slots-api.gs) returns only the slot columns as JSON.
//
// The script's "Web app" URL (it ends in /exec). VITE_SLOTS_API_URL at build time overrides it.
// It isn't a secret: anyone can read the feed, which is the point of the page.
const DEFAULT_SLOTS_API_URL = "https://script.google.com/macros/s/AKfycbyWEfGHNUWovYLdh9_WHCwmlXzsk51icWHZTxzr8IeUR_BmY5-ItjRCRBC8sUVQxTV3/exec";
export const SLOTS_API_URL = (import.meta.env.VITE_SLOTS_API_URL || DEFAULT_SLOTS_API_URL).trim();

export const REFRESH_EVERY_MS = 2 * 60 * 1000; // re-read the feed every 2 minutes while the page is open

// Where applicants book their US visa interview (the official scheduling site; it shows its own sign-in).
// Use the site's home address, not a copied sign-in link: those contain one-time codes and expire.
export const OFFICIAL_BOOKING_URL = "https://www.usvisascheduling.com/";
