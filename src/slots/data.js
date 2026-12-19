// Reads the slot-alerts sheet (CSV) and turns it into country → visa type → visa centre → slot dates.
import { slotsCsvUrl } from "./config";

const IST = "+05:30";
const DAY = 86400000;

// ---- CSV ----------------------------------------------------------------
export function parseCsv(text) {
  const rows = []; let row = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

// ---- dates (the sheet is in IST) ------------------------------------------
const pad = (n) => String(n).padStart(2, "0");
function ymd(s) {
  s = String(s || "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return [+m[1], +m[2], +m[3]];
  m = s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})/); // Google's Date(y,m0,d)
  if (m) return [+m[1], +m[2] + 1, +m[3]];
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); // 20/01/2027 (day first, as used in India)
  if (m) { let d = +m[1], mo = +m[2]; if (mo > 12 && d <= 12) [d, mo] = [mo, d]; return [+m[3], mo, d]; }
  return null;
}
export function parseDay(s) {
  const p = ymd(s); if (!p) return null;
  const t = Date.parse(`${p[0]}-${pad(p[1])}-${pad(p[2])}T00:00:00${IST}`);
  return Number.isNaN(t) ? null : t;
}
export function parseAlertTime(timeStr, dateStr, hourStr) {
  const s = String(timeStr || "").trim();
  const day = parseDay(s) ?? parseDay(dateStr);
  if (day == null) return null;
  const hm = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (hm) return day + (+hm[1]) * 3600000 + (+hm[2]) * 60000 + (+(hm[3] || 0)) * 1000;
  const h = parseInt(hourStr, 10);
  return day + (Number.isFinite(h) ? h * 3600000 : 0);
}
export const todayIST = (now = Date.now()) => parseDay(new Date(now + 5.5 * 3600000).toISOString().slice(0, 10));

// ---- rows -> slots ----------------------------------------------------------
const COLS = {
  alertTime: ["alert time (ist)", "alert time"],
  alertDate: ["alert date (ist)", "alert date"],
  alertHour: ["alert hour (ist)", "alert hour"],
  kind: ["kind"],
  visa: ["visa type", "visa"],
  vac: ["vac location", "vac", "location", "consulate"],
  slotDate: ["slot date", "date"],
  ghost: ["ghost slot", "ghost"],
  country: ["country"],
};
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const yes = (s) => /^(yes|y|true|1)$/i.test(String(s || "").trim());
const titleCase = (s) => String(s || "").trim().toLowerCase().replace(/(^|[\s/(-])([a-z])/g, (m, a, b) => a + b.toUpperCase());

export function rowsToSlots(rows, { now = Date.now() } = {}) {
  if (!rows.length) return [];
  const head = rows[0].map(norm);
  const idx = {};
  for (const [k, names] of Object.entries(COLS)) idx[k] = head.findIndex((h) => names.includes(h));
  if (idx.slotDate < 0 || idx.vac < 0) throw new Error("The sheet doesn't have the expected columns (Slot date, VAC location).");
  const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
  const today = todayIST(now);
  const best = new Map();
  for (const r of rows.slice(1)) {
    const kind = norm(get(r, "kind"));
    if (kind && !kind.startsWith("slot")) continue;          // only slot alerts ("slots"), not e.g. "no slots"
    if (yes(get(r, "ghost"))) continue;                      // ghost slots weren't really bookable
    const vacRaw = get(r, "vac");
    if (!vacRaw || /\btest\b/i.test(vacRaw)) continue;       // test rows
    const date = parseDay(get(r, "slotDate"));
    if (date == null || date < today) continue;              // slot already in the past
    const seen = parseAlertTime(get(r, "alertTime"), get(r, "alertDate"), get(r, "alertHour"));
    const country = titleCase(get(r, "country")) || "Other";
    const visa = get(r, "visa") || "Other";
    const vac = titleCase(vacRaw);
    const key = [country, visa.toLowerCase(), vac, date].join("|");
    const prev = best.get(key);
    if (!prev || (seen ?? 0) > (prev.seen ?? 0)) best.set(key, { country, visa, vac, date, seen });
  }
  return [...best.values()];
}

export async function fetchSlots({ signal } = {}) {
  const res = await fetch(slotsCsvUrl(), { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`The slots sheet answered ${res.status}.`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new Error("The slots sheet isn't shared publicly yet.");
  return rowsToSlots(parseCsv(text));
}

// ---- grouping for the page -----------------------------------------------------
const COUNTRY_ORDER = ["India", "Canada", "United Kingdom", "Uk", "Mexico", "Other"];
export function groupSlots(slots, { visa = "all", sinceMs = null } = {}) {
  const list = slots.filter((s) => (visa === "all" || s.visa.toLowerCase() === visa.toLowerCase()) && (sinceMs == null || (s.seen ?? 0) >= sinceMs));
  const byCountry = new Map();
  for (const s of list) {
    if (!byCountry.has(s.country)) byCountry.set(s.country, new Map());
    const byVisa = byCountry.get(s.country);
    if (!byVisa.has(s.visa)) byVisa.set(s.visa, new Map());
    const byVac = byVisa.get(s.visa);
    if (!byVac.has(s.vac)) byVac.set(s.vac, []);
    byVac.get(s.vac).push(s);
  }
  const countries = [...byCountry.entries()].map(([country, byVisa]) => {
    const visas = [...byVisa.entries()].map(([visa, byVac]) => ({
      visa,
      centres: [...byVac.entries()].map(([vac, ds]) => ({ vac, slots: ds.sort((a, b) => a.date - b.date) }))
        .sort((a, b) => a.slots[0].date - b.slots[0].date),
    })).sort((a, b) => a.visa.localeCompare(b.visa));
    const all = visas.flatMap((v) => v.centres.flatMap((c) => c.slots));
    return { country, visas, count: all.length, lastSeen: Math.max(...all.map((s) => s.seen ?? 0)), earliest: Math.min(...all.map((s) => s.date)) };
  });
  countries.sort((a, b) => {
    const ia = COUNTRY_ORDER.indexOf(a.country), ib = COUNTRY_ORDER.indexOf(b.country);
    if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return b.count - a.count || a.country.localeCompare(b.country);
  });
  return countries;
}

export const visaTypes = (slots) => [...new Set(slots.map((s) => s.visa))].sort((a, b) => (a === "Other") - (b === "Other") || a.localeCompare(b));

// ---- display -------------------------------------------------------------------
const fmtOpts = (o) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o });
export const fmtDay = (t) => { // "Tue, 5 Jan 2027"
  const p = Object.fromEntries(fmtOpts({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
};
export const fmtShortDay = (t) => fmtOpts({ day: "numeric", month: "short" }).format(t);
const yearIST = (t) => +fmtOpts({ year: "numeric" }).format(t);
// "20 Jan" this year, "20 Jan 2027" for later years
export const fmtChip = (t, now = Date.now()) => fmtShortDay(t) + (yearIST(t) !== yearIST(now) ? ` ${yearIST(t)}` : "");
export const fmtMonth = (t) => fmtOpts({ month: "long", year: "numeric" }).format(t);
export const fmtSeen = (t) => fmtOpts({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(t) + " IST";
export const daysFromToday = (t, now = Date.now()) => Math.round((t - todayIST(now)) / DAY);
export function ago(t, now = Date.now()) {
  if (!t) return "";
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? "s" : ""} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
