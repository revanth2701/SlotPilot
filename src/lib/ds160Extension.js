// Talks to the DS-160 Autofill Chrome extension (v3.11+) from the admin page.
// The extension's content script (slotpilot-bridge.js) answers window messages on /admin pages.
const FROM_PAGE = "slotpilot-admin", FROM_EXT = "slotpilot-ds160-ext";
let seq = 0;

// A real DS-160 Application ID: AA + 8 letters/digits (e.g. AA00ABC123). Same rule as the database.
export const DS_RE = /^AA[0-9A-Z]{8}$/;
export const validDs = (v) => { const x = String(v ?? "").trim().toUpperCase(); return DS_RE.test(x) ? x : null; };

function request(msg, wantType, timeoutMs) {
  return new Promise((resolve) => {
    const id = `${Date.now()}-${++seq}`;
    const done = (v) => { window.removeEventListener("message", onMsg); clearTimeout(t); resolve(v); };
    const onMsg = (e) => {
      const d = e.data;
      if (e.source === window && d && d.source === FROM_EXT && d.type === wantType && d.id === id) done(d);
    };
    const t = setTimeout(() => done(null), timeoutMs);
    window.addEventListener("message", onMsg);
    window.postMessage({ source: FROM_PAGE, id, ...msg }, window.location.origin);
  });
}

// → { version } if the extension is installed and enabled in this browser, else null.
export async function detectExtension() {
  const r = await request({ type: "ping" }, "pong", 900);
  return r ? { version: r.version } : null;
}

// Starts a new official DS-160 for this S.No in a new tab, filled by Autopilot after the CAPTCHA.
// → { ok, code: "started" | "has_ds" | "unfinished" | "signin", message, ... }
export async function fillWithExtension(sNo, force = false) {
  const r = await request({ type: "fill", sNo, force }, "fillResult", 30000);
  return r || { ok: false, message: "The extension didn't answer. Check it's installed and enabled, then reload this page." };
}
