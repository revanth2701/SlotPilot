// Reads the slot-alerts sheet (CSV) and turns it into country → visa type → visa centre → slot dates.
import { SLOTS_API_URL } from "./config";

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

// Every row of the sheet becomes one record; nothing is dropped.
// status: "open" (upcoming slot alert), "ghost" (Ghost slot = YES), "past" (slot date already gone),
//         "other" (Kind isn't "slots", e.g. "no slots"), "nodate" (no slot date)
export const NOT_SET = "Not specified";
export function rowsToRecords(rows, { now = Date.now() } = {}) {
  if (!rows.length) return [];
  const head = rows[0].map(norm);
  const idx = {};
  for (const [k, names] of Object.entries(COLS)) idx[k] = head.findIndex((h) => names.includes(h));
  if (idx.slotDate < 0 && idx.country < 0) throw new Error("The sheet doesn't have the expected columns (Country, Slot date).");
  const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
  const today = todayIST(now);
  return rows.slice(1).map((r, i) => {
    const date = parseDay(get(r, "slotDate"));
    const ghost = yes(get(r, "ghost"));
    const kind = get(r, "kind");
    const slotKind = !kind || norm(kind).startsWith("slot");
    return {
      id: i,
      country: titleCase(get(r, "country")) || NOT_SET,
      visa: get(r, "visa") || NOT_SET,
      vac: titleCase(get(r, "vac")) || NOT_SET,
      // "CHENNAI VAC" = biometrics appointment at the Chennai visa application centre;
      // "CHENNAI" (no VAC) = consular interview in Chennai. Both belong to the city "Chennai".
      appt: /\bvac\b/i.test(get(r, "vac")) ? "biometrics" : "interview",
      city: titleCase(get(r, "vac").replace(/\bvac\b/gi, " ").replace(/\s+/g, " ").trim()) || NOT_SET,
      kind,
      date,
      dateText: get(r, "slotDate"),
      seen: parseAlertTime(get(r, "alertTime"), get(r, "alertDate"), get(r, "alertHour")),
      ghost,
      status: !slotKind ? "other" : date == null ? "nodate" : date < today ? "past" : ghost ? "ghost" : "open",
    };
  });
}

export class SlotsNotConnected extends Error {}

// The feed is JSON from the Apps Script: { headers: [...], rows: [[...], ...], updatedAt } or { error }.
export function feedToRecords(feed, opts) {
  if (!feed || feed.error) throw new Error(feed?.error || "The slots feed is empty.");
  if (!Array.isArray(feed.headers) || !Array.isArray(feed.rows)) throw new Error("The slots feed isn't in the expected format.");
  return rowsToRecords([feed.headers, ...feed.rows.map((r) => r.map((v) => (v == null ? "" : String(v))))], opts);
}

export async function fetchSlots({ signal } = {}) {
  if (!SLOTS_API_URL) throw new SlotsNotConnected("The slots feed isn't connected yet.");
  const res = await fetch(SLOTS_API_URL, { signal, cache: "no-store" }); // a plain GET: no extra headers, so no preflight
  if (!res.ok) throw new Error(`The slots feed answered ${res.status}.`);
  const text = await res.text();
  let feed;
  try { feed = JSON.parse(text); } catch { throw new Error("The slots feed didn't return data. Is the web app shared with 'Anyone'?"); }
  return feedToRecords(feed);
}

// ---- grouping for the page -----------------------------------------------------
const byName = (a, b) => (a === NOT_SET) - (b === NOT_SET) || a.localeCompare(b);
// newest alert first; "Not specified" always last
const byLatest = (ka) => (a, b) => (a[ka] === NOT_SET) - (b[ka] === NOT_SET) || (b.lastSeen || 0) - (a.lastSeen || 0) || byName(a[ka], b[ka]);
// rows: "newest" = latest alert first (then soonest date); "soonest" = soonest slot date first (then latest alert)
export const SORTS = {
  newest: (a, b) => (b.seen ?? 0) - (a.seen ?? 0) || (a.date ?? Infinity) - (b.date ?? Infinity),
  soonest: (a, b) => (a.date ?? Infinity) - (b.date ?? Infinity) || (b.seen ?? 0) - (a.seen ?? 0),
};
function stats(recs) {
  const open = new Set(recs.filter((r) => r.status === "open").map((r) => r.vac + "|" + r.date));
  const openDates = recs.filter((r) => r.status === "open").map((r) => r.date);
  const seen = recs.map((r) => r.seen ?? 0);
  return {
    count: recs.length,
    open: open.size,
    earliestOpen: openDates.length ? Math.min(...openDates) : null,
    lastSeen: seen.length ? Math.max(...seen) : 0,
  };
}
const groupBy = (list, key) => list.reduce((m, r) => (m.get(r[key]) ? m.get(r[key]).push(r) : m.set(r[key], [r]), m), new Map());

// All countries in the sheet, always; the period only narrows which rows count.
export function buildTree(records, { sinceMs = null, sort = "newest" } = {}) {
  const inPeriod = (r) => sinceMs == null || (r.seen ?? 0) >= sinceMs;
  return [...groupBy(records, "country").entries()].map(([country, all]) => {
    const recs = all.filter(inPeriod);
    const visas = [...groupBy(all, "visa").keys()].map((visa) => {
      const vr = recs.filter((r) => r.visa === visa);
      const centres = [...groupBy(vr, "vac").entries()].map(([vac, cr]) => ({
        vac,
        rows: cr.slice().sort(SORTS[sort] || SORTS.newest),
        ...stats(cr),
      })).sort(sort === "soonest"
        ? (a, b) => (a.earliestOpen ?? Infinity) - (b.earliestOpen ?? Infinity) || byName(a.vac, b.vac)
        : byLatest("vac"));
      return { visa, centres, ...stats(vr) };
    }).sort(byLatest("visa"));
    return { country, visas, ...stats(recs) };
  }).sort(byLatest("country"));
}

// Per city, the earliest bookable dates for biometrics and for interviews, soonest first
// (sorted by slot date, not by alert time), up to `limit` dates each, every one with the time of
// the most recent alert that showed it. Only bookable rows count: not ghost slots, not dates that
// have passed, not other kinds of alert.
export function earliestByCity(rows, limit = 5) {
  const byCity = new Map();
  for (const r of rows) {
    if (r.status !== "open") continue;
    const e = byCity.get(r.city) || { city: r.city, biometrics: new Map(), interview: new Map() };
    const seen = r.seen ?? 0, dates = e[r.appt], cur = dates.get(r.date);
    if (!cur || seen > cur.seen) dates.set(r.date, { date: r.date, seen });
    byCity.set(r.city, e);
  }
  const pick = (m) => [...m.values()].sort((a, b) => a.date - b.date).slice(0, limit);
  return [...byCity.values()].map((e) => ({ city: e.city, biometrics: pick(e.biometrics), interview: pick(e.interview) }));
}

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
