import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, CalendarDays, AlertCircle, Info, ChevronDown, ChevronUp, ArrowUp, X, Zap } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { WHATSAPP_CHANNEL_URL } from "@/lib/company";
import { REFRESH_EVERY_MS, REFRESH_ON_RETURN_MS, OFFICIAL_BOOKING_URL } from "@/slots/config";
import { fetchSlots, SlotsNotConnected, buildTree, SORTS, NOT_SET, fmtDay, fmtSeen, ago } from "@/slots/data";

// One page, all from the "Alerts" tab of the slots sheet:
//   country names at the top → click one to scroll to that country's section below,
//   where every visa category is listed with its dates (newest alert first).
// Each country section has its own address (/slots#country-canada) for sharing.

const CODES = { india: "IN", canada: "CA", "united kingdom": "GB", uk: "GB", mexico: "MX", "united states": "US", usa: "US", australia: "AU", germany: "DE", ireland: "IE", "united arab emirates": "AE", uae: "AE", nepal: "NP" };
const code = (c) => (c === NOT_SET ? "?" : CODES[c.toLowerCase()] || c.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase());
const visaName = (v) => (v === NOT_SET ? "Visa type not specified" : v === "Other" ? "Other visas" : `${v} visa`);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const countryId = (c) => "country-" + slug(c);
const ROWS = 10;

// Scroll to an element below the sticky site header, and keep the address in step
// (replaceState, so the site's scroll-to-top on navigation doesn't fire).
function scrollToId(id, { smooth = true, updateUrl = true } = {}) {
  const el = document.getElementById(id);
  if (!el) return false;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" });
  if (updateUrl) { try { window.history.replaceState(window.history.state, "", `${window.location.pathname}#${id}`); } catch { /* some embedded viewers block this */ } }
  return true;
}

export default function SlotsDashboard() {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState(null);
  const [, tick] = useState(0);
  const ctrl = useRef(null);
  const jumped = useRef(false);

  const load = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setLoading(true);
    try {
      const r = await fetchSlots({ signal: c.signal });
      setRecords(r); setError(""); setLoadedAt(Date.now());
    } catch (e) {
      if (e.name !== "AbortError") setError(e instanceof SlotsNotConnected ? "soon" : e.message || "Couldn't load the slots.");
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }, []);

  // Auto refresh: every minute while the page is visible, and at once when a visitor
  // comes back to the tab with data older than 30 seconds. Nothing runs while the tab is hidden.
  const lastLoad = useRef(0);
  useEffect(() => { if (loadedAt) lastLoad.current = loadedAt; }, [loadedAt]);
  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, REFRESH_EVERY_MS);
    const onReturn = () => { if (!document.hidden && Date.now() - lastLoad.current > REFRESH_ON_RETURN_MS) load(); };
    document.addEventListener("visibilitychange", onReturn);
    const t = setInterval(() => tick((n) => n + 1), 15000); // keep "updated x ago" fresh
    return () => { clearInterval(id); clearInterval(t); document.removeEventListener("visibilitychange", onReturn); ctrl.current?.abort(); };
  }, [load]);

  const countries = useMemo(() => (records ? buildTree(records) : []), [records, loadedAt]);

  // Opened with /slots#country-canada (or the older /slots?country=Canada)? Scroll there once the data is in.
  useEffect(() => {
    if (!records || jumped.current) return;
    const q = new URLSearchParams(window.location.search).get("country");
    const id = window.location.hash.slice(1) || (q ? countryId(q) : "");
    if (!id) { jumped.current = true; return; }
    // Land on the section, and keep it there while the rest of the page finishes loading,
    // unless the visitor starts scrolling themselves.
    let stopped = false;
    const stop = () => { stopped = true; };
    const evts = ["wheel", "touchstart", "keydown", "mousedown"];
    evts.forEach((e) => window.addEventListener(e, stop, { passive: true, once: true }));
    const timers = [0, 150, 400, 900, 1600].map((ms, i) => setTimeout(() => {
      jumped.current = true; // set here, so React's double-run in development doesn't cancel the jump
      if (!stopped) scrollToId(id, { smooth: false, updateUrl: i === 0 && !!q });
    }, ms));
    const done = setTimeout(() => evts.forEach((e) => window.removeEventListener(e, stop)), 1700);
    return () => { timers.forEach(clearTimeout); clearTimeout(done); evts.forEach((e) => window.removeEventListener(e, stop)); };
  }, [records]);

  const jump = (e, id) => { e.preventDefault(); scrollToId(id); };

  return (
    <PageShell>
      <section id="slots-top" className="scroll-mt-24 border-b bg-gradient-to-b from-primary/[0.06] to-transparent dark:from-white/[0.04]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live · updates every minute{loadedAt ? ` · last update ${ago(loadedAt)}` : ""}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Recent Slots Availability</h1>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                The latest US visa interview dates our alerts have found. Tap a country to jump to its visa categories and dates.
              </p>
            </div>
          </div>

          {records && countries.length > 0 && (
            <nav aria-label="Countries" className="mt-8 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))" }}>
              {countries.map((c) => (
                <a key={c.country} href={`#${countryId(c.country)}`} onClick={(e) => jump(e, countryId(c.country))}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:border-white/30">
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-primary text-sm font-bold tracking-wide text-white dark:bg-white/15" aria-hidden="true">{code(c.country)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">{c.country}</span>
                    <span className="block text-xs text-muted-foreground">{plural(c.open, "date")} · {plural(c.visas.length, "visa type")}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 flex-none text-muted-foreground transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                </a>
              ))}
            </nav>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error === "soon" && (
          <div className="mb-6 rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-semibold text-foreground">Slot dates will appear here soon</p>
            <p className="mt-1 text-sm text-muted-foreground">We're connecting our slot alerts to this page. Please check back shortly.</p>
          </div>
        )}

        {error && error !== "soon" && (
          <div role="alert" className="mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-none text-destructive" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">We couldn't load the latest slots.</p>
              <p className="mt-1 text-muted-foreground">{records ? "Showing the last data we loaded. " : ""}Please try again in a moment.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={load}>Try again</Button>
          </div>
        )}

        {!records && !error && <Skeleton />}

        {records && countries.length === 0 && (
          <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-semibold text-foreground">No slot alerts yet</p>
          </div>
        )}

        <div className="space-y-12">
          {countries.map((c) => <CountrySection key={c.country} c={c} onTop={(e) => jump(e, "slots-top")} />)}
        </div>

        <div className="mt-12 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex gap-3">
            <Info className="mt-0.5 h-5 w-5 flex-none text-primary dark:text-white" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Dates can be taken within minutes, so book as soon as you see one. Join our free WhatsApp channel to get new dates the
              moment we find them. SlotPilot isn't part of the US Department of State.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href={OFFICIAL_BOOKING_URL} target="_blank" rel="noopener noreferrer">Book on the official site</a></Button>
            <Button asChild className="bg-[#1fa855] text-white hover:bg-[#178a45]"><a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer">Join WhatsApp channel</a></Button>
          </div>
        </div>
      </main>
      <WhatsAppPopup />
    </PageShell>
  );
}

// A popup inviting visitors to the WhatsApp channel, 5 seconds after they land on the page.
// Closed once, it stays away for a week (remembered in this browser only).
const POPUP_KEY = "slotpilot-wa-popup-closed";
const POPUP_DELAY_MS = 5000;
const POPUP_QUIET_DAYS = 7;
function WhatsAppPopup() {
  const [open, setOpen] = useState(false);
  const joinRef = useRef(null);
  const lastFocus = useRef(null);

  useEffect(() => {
    try {
      const at = Number(localStorage.getItem(POPUP_KEY) || 0);
      if (at && Date.now() - at < POPUP_QUIET_DAYS * 86400e3) return;
    } catch { /* storage blocked: just show it */ }
    let shown = false;
    const show = () => {
      if (shown) return;
      if (document.hidden) { document.addEventListener("visibilitychange", show, { once: true }); return; } // wait until they're looking
      shown = true; lastFocus.current = document.activeElement; setOpen(true);
    };
    const t = setTimeout(show, POPUP_DELAY_MS);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", show); };
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    try { localStorage.setItem(POPUP_KEY, String(Date.now())); } catch { /* ignore */ }
    lastFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    joinRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") { // keep focus inside the popup
        const f = [...document.querySelectorAll("#wa-popup a, #wa-popup button")];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-4 sm:items-center" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div id="wa-popup" role="dialog" aria-modal="true" aria-labelledby="wa-popup-title" aria-describedby="wa-popup-text"
        className="relative w-full max-w-md rounded-2xl border bg-card p-6 shadow-2xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        <button type="button" onClick={close} aria-label="Close"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber-400 text-slate-900" aria-hidden="true">
          <Zap className="h-7 w-7" fill="currentColor" strokeWidth={1.5} />
        </div>
        <h2 id="wa-popup-title" className="mt-4 text-xl font-bold text-foreground">For faster updates, join our WhatsApp channel</h2>
        <p id="wa-popup-text" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          New visa interview dates reach the channel the moment our alerts find them. It's free.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a ref={joinRef} href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" onClick={close}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-[#1fa855] px-4 text-sm font-semibold text-white hover:bg-[#178a45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <Zap className="mr-1.5 h-4 w-4" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />Join WhatsApp channel
          </a>
          <button type="button" onClick={close}
            className="inline-flex h-11 items-center justify-center rounded-lg border px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

function CountrySection({ c, onTop }) {
  const id = countryId(c.country);
  return (
    <section id={id} aria-labelledby={`${id}-name`} className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-center gap-3 border-b-2 border-primary pb-3 dark:border-white/30">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-primary text-sm font-bold tracking-wide text-white dark:bg-white/15" aria-hidden="true">{code(c.country)}</span>
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-name`} className="text-2xl font-bold tracking-tight text-foreground">{c.country}</h2>
          <p className="text-sm text-muted-foreground">
            {plural(c.visas.length, "visa category", "visa categories")} · {plural(c.open, "date")} available
            {c.lastSeen ? ` · latest alert ${ago(c.lastSeen)}` : ""}
          </p>
        </div>
        <a href="#slots-top" onClick={onTop} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowUp className="h-4 w-4" aria-hidden="true" />All countries
        </a>
      </div>
      <div className="space-y-5">
        {c.visas.map((v) => <VisaTable key={v.visa} v={v} />)}
      </div>
    </section>
  );
}

function VisaTable({ v }) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => v.centres.flatMap((c) => c.rows).sort(SORTS.newest), [v]);
  const shown = all ? rows : rows.slice(0, ROWS);
  const showKind = rows.some((r) => r.status === "other");
  return (
    <div aria-label={visaName(v.visa)} role="group" className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
        <h3 className="text-lg font-semibold text-foreground">{visaName(v.visa)}</h3>
        <p className="text-sm text-muted-foreground">
          {plural(v.open, "date")} available
          {v.earliestOpen && <> · soonest <span className="font-medium text-foreground">{fmtDay(v.earliestOpen)}</span></>}
        </p>
      </div>
      {/* phones: one stacked row per date */}
      <ul className="divide-y sm:hidden">
        {shown.map((r) => (
          <li key={r.id} className="px-4 py-3">
            <div className="min-w-0">
              <p className="font-semibold tabular-nums text-foreground">{r.date != null ? fmtDay(r.date) : r.dateText || "No date"}</p>
              <p className="mt-0.5 flex items-center gap-1 text-sm"><MapPin className="h-3.5 w-3.5 flex-none" aria-hidden="true" />{r.vac}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Alert received {r.seen ? fmtSeen(r.seen) : "—"}{r.status === "other" && r.kind ? ` · ${r.kind}` : ""}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-2.5 font-semibold">Visa centre</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Slot date</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Alert received</th>
              {showKind && <th scope="col" className="px-3 py-2.5 font-semibold">Kind</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><MapPin className="h-3.5 w-3.5 flex-none text-muted-foreground" aria-hidden="true" />{r.vac}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums text-foreground">{r.date != null ? fmtDay(r.date) : r.dateText || "—"}</td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{r.seen ? fmtSeen(r.seen) : "—"}</td>
                {showKind && <td className="px-3 py-2.5">{r.kind || "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > ROWS && (
        <div className="border-t px-5 py-3">
          <button type="button" onClick={() => setAll((o) => !o)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline dark:text-white">
            {all ? <>Show fewer<ChevronUp className="h-4 w-4" /></> : <>Show all {rows.length} dates<ChevronDown className="h-4 w-4" /></>}
          </button>
        </div>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading slots">
      {[0, 1].map((i) => (
        <div key={i} className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          {[0, 1, 2].map((j) => <div key={j} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${90 - j * 20}%` }} />)}
        </div>
      ))}
    </div>
  );
}
