import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, CalendarDays, AlertCircle, Info, ChevronDown, ArrowUp, Zap, Fingerprint, Landmark } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { WHATSAPP_CHANNEL_URL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";
import { REFRESH_EVERY_MS, REFRESH_ON_RETURN_MS, OFFICIAL_BOOKING_URL } from "@/slots/config";
import { fetchSlots, SlotsNotConnected, buildTree, earliestByCity, NOT_SET, fmtDay, fmtSeen, ago } from "@/slots/data";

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
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Recent Slots Availability</h1>
                <WhatsAppBadge />
              </div>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                The latest US visa appointment dates our alerts have found. Tap a country to jump to its visa categories and dates.
              </p>
              <ul aria-label="Two kinds of appointment" className="mt-4 flex flex-wrap gap-2 text-sm">
                {Object.values(APPT).map((a) => (
                  <li key={a.title} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${a.chip}`}>
                    <a.Icon className="h-4 w-4 flex-none" aria-hidden="true" />
                    <span><span className="font-semibold">{a.title}</span> · {a.short}</span>
                  </li>
                ))}
              </ul>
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
            <Button asChild className="bg-[#1fa855] text-white hover:bg-[#178a45]"><a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" onClick={() => joined("slots_bottom")}>Join WhatsApp channel</a></Button>
          </div>
        </div>
      </main>
      <WhatsAppPopup />
    </PageShell>
  );
}

// ---- WhatsApp channel ----------------------------------------------------------
// Rules: popup 5 s after landing; "Maybe later" brings it back once, 2 minutes later, and that
// is the last one for the visit (this browser tab). Anyone who clicks a WhatsApp channel link on
// this page is treated as joined and never sees the popup again (remembered in this browser).
const WA_JOINED_KEY = "slotpilot-wa-joined";       // localStorage: "1" once they've clicked Join
const WA_SHOWN_KEY = "slotpilot-wa-popups-shown";  // sessionStorage: popups shown this visit
const WA_FIRST_MS = 5000;
const WA_AGAIN_MS = 2 * 60 * 1000;
const WA_MAX_PER_VISIT = 2;
const store = (kind) => { try { return window[kind]; } catch { return null; } };
const hasJoined = () => store("localStorage")?.getItem(WA_JOINED_KEY) === "1";
// A click on any "Join WhatsApp channel" link: remember it (no more popups) and count it.
function joined(place) {
  markJoined();
  trackClick(CLICK.WHATSAPP, place);
}
function markJoined() {
  try { store("localStorage")?.setItem(WA_JOINED_KEY, "1"); } catch { /* ignore */ }
  window.dispatchEvent(new Event("slotpilot-wa-joined"));
}
const shownThisVisit = () => Number(store("sessionStorage")?.getItem(WA_SHOWN_KEY) || 0);
const countShown = () => { try { store("sessionStorage")?.setItem(WA_SHOWN_KEY, String(shownThisVisit() + 1)); } catch { /* ignore */ } };

function WhatsAppPopup() {
  const [open, setOpen] = useState(false);
  const joinRef = useRef(null);
  const lastFocus = useRef(null);
  const timer = useRef(null);

  const schedule = useCallback((ms) => {
    clearTimeout(timer.current);
    if (hasJoined() || shownThisVisit() >= WA_MAX_PER_VISIT) return;
    const show = () => {
      if (hasJoined() || shownThisVisit() >= WA_MAX_PER_VISIT) return;
      if (document.hidden) { document.addEventListener("visibilitychange", show, { once: true }); return; } // wait until they're looking
      countShown(); lastFocus.current = document.activeElement; setOpen(true);
    };
    timer.current = setTimeout(show, ms);
  }, []);

  useEffect(() => {
    schedule(shownThisVisit() === 0 ? WA_FIRST_MS : WA_AGAIN_MS); // reloaded after "Maybe later": the 2-minute one is still due
    const onJoined = () => { clearTimeout(timer.current); setOpen(false); };
    window.addEventListener("slotpilot-wa-joined", onJoined);
    return () => { clearTimeout(timer.current); window.removeEventListener("slotpilot-wa-joined", onJoined); };
  }, [schedule]);

  const later = useCallback(() => {
    setOpen(false);
    lastFocus.current?.focus?.();
    schedule(WA_AGAIN_MS); // does nothing once the visit's last popup has been shown
  }, [schedule]);

  useEffect(() => {
    if (!open) return;
    joinRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") later();
      if (e.key === "Tab") { // keep focus inside the popup
        const f = [...document.querySelectorAll("#wa-popup a, #wa-popup button")];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, later]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-4 sm:items-center" onMouseDown={(e) => { if (e.target === e.currentTarget) later(); }}>
      <div id="wa-popup" role="dialog" aria-modal="true" aria-labelledby="wa-popup-title" aria-describedby="wa-popup-text"
        className="relative w-full max-w-md rounded-2xl border bg-card p-6 shadow-2xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber-400 text-slate-900" aria-hidden="true">
          <Zap className="h-7 w-7" fill="currentColor" strokeWidth={1.5} />
        </div>
        <h2 id="wa-popup-title" className="mt-4 text-xl font-bold text-foreground">For faster updates, join our WhatsApp channel</h2>
        <p id="wa-popup-text" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          New visa interview dates reach the channel the moment our alerts find them. It's free.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a ref={joinRef} href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" onClick={() => joined("slots_popup")}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#1fa855] sm:flex-1 px-4 text-sm font-semibold text-white hover:bg-[#178a45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <Zap className="mr-1.5 h-4 w-4" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />Join WhatsApp channel
          </a>
          <button type="button" onClick={later}
            className="inline-flex h-11 items-center justify-center rounded-lg border px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

// Round green chat button beside the page heading: pops in, then gives a soft "ping" every few seconds.
function WhatsAppBadge() {
  return (
    <>
      <style>{`
        @keyframes sp-wa-pop { 0% { transform: scale(0); } 70% { transform: scale(1.15); } 100% { transform: scale(1); } }
        @keyframes sp-wa-nudge { 0%, 86%, 100% { transform: scale(1); } 90% { transform: scale(1.14); } 94% { transform: scale(.96); } }
        @keyframes sp-wa-ring { 0% { transform: scale(1); opacity: .55; } 100% { transform: scale(1.6); opacity: 0; } }
        .sp-wa { animation: sp-wa-pop .45s cubic-bezier(.2,.9,.3,1.3) .6s both, sp-wa-nudge 5s ease-in-out 2s infinite; }
        .sp-wa-ring { animation: sp-wa-ring 2.5s ease-out 1.2s infinite; }
        @media (prefers-reduced-motion: reduce) { .sp-wa, .sp-wa-ring { animation: none; } .sp-wa-ring { display: none; } }
      `}</style>
      <a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" onClick={() => joined("slots_badge")}
        aria-label="Join SlotPilot's WhatsApp channel" title="Join our WhatsApp channel"
        className="sp-wa relative inline-grid h-11 w-11 flex-none place-items-center rounded-full bg-[#1fa855] text-white shadow-md transition-colors hover:bg-[#178a45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-12 sm:w-12">
        <span className="sp-wa-ring absolute inset-0 rounded-full bg-[#1fa855]" aria-hidden="true" />
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="relative">
          <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" />
          <path d="M9.2 8.8c.3 2.4 2.4 4.9 5.6 5.8l1-1.2-1.6-1-1 .7c-.9-.4-1.8-1.3-2.2-2.2l.7-1-1-1.6z" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </>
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

// The two kinds of appointment, each with its own colour, icon and words, so they never mix.
const APPT = {
  biometrics: {
    title: "Biometrics (VAC)", short: "fingerprints and photo at the Visa Application Centre",
    Icon: Fingerprint,
    chip: "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-400/30 dark:bg-violet-400/10 dark:text-violet-100",
    head: "bg-violet-600 text-white dark:bg-violet-500/80",
    box: "border-violet-200 dark:border-violet-400/30",
  },
  interview: {
    title: "Interview", short: "visa interview at the US Embassy or Consulate",
    Icon: Landmark,
    chip: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-100",
    head: "bg-sky-700 text-white dark:bg-sky-600/80",
    box: "border-sky-200 dark:border-sky-400/30",
  },
};

function VisaTable({ v }) {
  const cities = useMemo(() => earliestByCity(v.centres.flatMap((c) => c.rows), 5), [v]);
  return (
    <div aria-label={visaName(v.visa)} role="group" className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
        <h3 className="text-lg font-semibold text-foreground">{visaName(v.visa)}</h3>
        <p className="text-sm text-muted-foreground">{v.lastSeen ? `latest alert ${ago(v.lastSeen)}` : ""}</p>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <ApptPanel kind="biometrics" cities={cities} />
        <ApptPanel kind="interview" cities={cities} />
      </div>
    </div>
  );
}

// One coloured box: Biometrics (VAC) or Interview. For each city: its earliest date first,
// then the next earliest (up to 5 in all), each with the time of its alert. Cities with the
// soonest date come first.
function ApptPanel({ kind, cities }) {
  const a = APPT[kind];
  const list = cities.filter((c) => c[kind].length).sort((x, y) => x[kind][0].date - y[kind][0].date || x.city.localeCompare(y.city));
  return (
    <section aria-label={a.title} className={`overflow-hidden rounded-xl border ${a.box}`}>
      <div className={`flex items-center gap-2 px-4 py-2.5 ${a.head}`}>
        <a.Icon className="h-5 w-5 flex-none" aria-hidden="true" />
        <h4 className="font-semibold">{a.title}</h4>
        <span className="ml-auto text-xs opacity-90">earliest availability</span>
      </div>
      {list.length === 0 ? (
        <p className="px-4 py-5 text-sm text-muted-foreground">No {kind === "biometrics" ? "biometrics" : "interview"} dates right now.</p>
      ) : (
        <ul className="divide-y">
          {list.map((c) => (
            <li key={c.city} className="px-4 py-3">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <MapPin className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />{c.city}
              </p>
              <ol className="mt-2 space-y-1.5" aria-label={`${a.title} dates in ${c.city}, earliest first`}>
                {c[kind].map((d, i) => (
                  <li key={d.date} className={`flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg px-3 ${i === 0 ? "bg-emerald-50 py-2 dark:bg-emerald-500/10" : "py-1"}`}>
                    <span className="flex items-center gap-2">
                      <span className={`tabular-nums ${i === 0 ? "text-base font-bold text-foreground" : "text-sm font-medium text-foreground"}`}>{fmtDay(d.date)}</span>
                      {i === 0 && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">Earliest</span>}
                    </span>
                    {d.seen ? <span className="text-xs text-muted-foreground">Alert {fmtSeen(d.seen)}</span> : null}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </section>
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
