// Anonymous click counts for a few buttons (see supabase/migrations/20261221000000_site_clicks.sql
// and the "Button click counts" part of the Privacy Policy). Sends only which button, where on the
// page, the page path (no query or #part) and nothing about the visitor. Never blocks the click.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const recent = new Map(); // ignore double taps: same button and place within 3 s

export const CLICK = { WHATSAPP: "join_whatsapp", EXTENSION: "add_to_chrome", DS160: "fill_ds160" };

export function trackClick(event, place = "") {
  try {
    if (!SUPABASE_URL || !SUPABASE_KEY) return;
    const k = event + "|" + place, now = Date.now();
    if (now - (recent.get(k) || 0) < 3000) return;
    recent.set(k, now);
    fetch(`${SUPABASE_URL}/rest/v1/rpc/track_click`, {
      method: "POST",
      keepalive: true, // still sent if the page navigates away
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_event: event, p_place: place, p_page: window.location.pathname.slice(0, 100) }),
    }).catch(() => {});
  } catch {
    /* counting must never break the button */
  }
}
