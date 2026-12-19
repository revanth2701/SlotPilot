import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, MapPin, CalendarDays, Clock, AlertCircle, Info, ChevronDown, ChevronUp, Mail } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { CONTACT_EMAIL } from "@/lib/company";
import { REFRESH_EVERY_MS } from "@/slots/config";
import { fetchSlots, groupSlots, visaTypes, fmtDay, fmtChip, fmtSeen, daysFromToday, ago } from "@/slots/data";

const PERIODS = [
  { id: "24h", label: "Last 24 hours", ms: 24 * 3600e3 },
  { id: "3d", label: "Last 3 days", ms: 3 * 86400e3 },
  { id: "7d", label: "Last 7 days", ms: 7 * 86400e3 },
  { id: "30d", label: "Last 30 days", ms: 30 * 86400e3 },
  { id: "all", label: "All upcoming", ms: null },
];
const CODES = { india: "IN", canada: "CA", "united kingdom": "GB", uk: "GB", mexico: "MX", "united states": "US", usa: "US", australia: "AU", germany: "DE", ireland: "IE", "united arab emirates": "AE", uae: "AE", nepal: "NP" };
const code = (c) => CODES[c.toLowerCase()] || c.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
const SHOW = 8;

export default function SlotsDashboard() {
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState(null);
  const [visa, setVisa] = useState("all");
  const [period, setPeriod] = useState("30d");
  const [, tick] = useState(0);
  const ctrl = useRef(null);

  const load = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setLoading(true);
    try {
      const s = await fetchSlots({ signal: c.signal });
      setSlots(s); setError(""); setLoadedAt(Date.now());
    } catch (e) {
      if (e.name !== "AbortError") setError(e.message || "Couldn't load the slots.");
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, REFRESH_EVERY_MS);
    const t = setInterval(() => tick((n) => n + 1), 30000); // keep "x min ago" fresh
    return () => { clearInterval(id); clearInterval(t); ctrl.current?.abort(); };
  }, [load]);

  const types = useMemo(() => (slots ? visaTypes(slots) : []), [slots]);
  useEffect(() => { if (visa !== "all" && slots && !types.some((t) => t.toLowerCase() === visa.toLowerCase())) setVisa("all"); }, [types, visa, slots]);
  const p = PERIODS.find((x) => x.id === period);
  const countries = useMemo(
    () => (slots ? groupSlots(slots, { visa, sinceMs: p.ms == null ? null : Date.now() - p.ms }) : []),
    [slots, visa, p, loadedAt]
  );
  const total = countries.reduce((n, c) => n + c.count, 0);

  return (
    <PageShell>
      <section className="border-b bg-gradient-to-b from-primary/[0.06] to-transparent dark:from-white/[0.04]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live · updates every 2 minutes
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Recent Slots Availability</h1>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                US visa appointment dates our alerts found recently, grouped by country, visa type and visa centre.
                Slots fill fast, so treat these as a guide and book as soon as you can.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {loadedAt && <span className="text-sm text-muted-foreground" aria-live="polite">Updated {ago(loadedAt)}</span>}
              <Button type="button" variant="outline" onClick={load} disabled={loading} className="h-10">
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />{loading ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
          </div>

          {slots && (
            <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div role="group" aria-label="Visa type" className="flex flex-wrap gap-2">
                {["all", ...types].map((t) => {
                  const on = visa.toLowerCase() === t.toLowerCase();
                  return (
                    <button key={t} type="button" aria-pressed={on} onClick={() => setVisa(t)}
                      className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"}`}>
                      {t === "all" ? "All visa types" : t}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" aria-hidden="true" />Found in
                <select value={period} onChange={(e) => setPeriod(e.target.value)}
                  className="h-9 rounded-md border bg-card px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {PERIODS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
              </label>
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <div role="alert" className="mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-none text-destructive" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">We couldn't load the latest slots.</p>
              <p className="mt-1 text-muted-foreground">{slots ? "Showing the last slots we loaded. " : ""}Please try again in a moment.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={load}>Try again</Button>
          </div>
        )}

        {!slots && !error && <Skeleton />}

        {slots && (
          <>
            <p className="mb-5 text-sm text-muted-foreground" aria-live="polite">
              {total ? <><span className="font-semibold text-foreground">{total}</span> open date{total > 1 ? "s" : ""} across {countries.length} {countries.length > 1 ? "countries" : "country"}</> : null}
            </p>
            {countries.length === 0 ? (
              <Empty onWiden={period !== "all" ? () => setPeriod("all") : null} onAllVisas={visa !== "all" ? () => setVisa("all") : null} />
            ) : (
              <div className="grid items-start gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))" }}>
                {countries.map((c) => <CountryColumn key={c.country} c={c} />)}
              </div>
            )}
          </>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex gap-3">
            <Info className="mt-0.5 h-5 w-5 flex-none text-primary dark:text-white" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Dates come from SlotPilot's automatic slot alerts and can be taken by someone else within minutes. We only show slots that
              could actually be booked, and hide dates that have already passed. SlotPilot isn't part of the US Department of State.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to="/ds-160">Fill DS-160</Link></Button>
            <Button asChild><a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Help booking a visa slot")}`}><Mail className="mr-2 h-4 w-4" aria-hidden="true" />Get booking help</a></Button>
          </div>
        </div>
      </main>
    </PageShell>
  );
}

function CountryColumn({ c }) {
  const id = `country-${c.country.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <header className="flex items-center gap-3 border-b bg-primary px-5 py-4 text-white dark:bg-white/10">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-white/15 text-sm font-bold tracking-wide" aria-hidden="true">{code(c.country)}</span>
        <div className="min-w-0 flex-1">
          <h2 id={id} className="truncate text-lg font-semibold leading-tight">{c.country}</h2>
          <p className="text-xs opacity-80">Latest alert {ago(c.lastSeen)}</p>
        </div>
        <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">{c.count} date{c.count > 1 ? "s" : ""}</span>
      </header>
      <div className="divide-y">
        {c.visas.map((v) => (
          <div key={v.visa} className="px-5 py-4">
            <h3 className="mb-3 inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
              {v.visa === "Other" ? "Other visas" : `${v.visa} visa`}
            </h3>
            <div className="space-y-4">
              {v.centres.map((ct) => <Centre key={ct.vac} ct={ct} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Centre({ ct }) {
  const [open, setOpen] = useState(false);
  const first = ct.slots[0];
  const d = daysFromToday(first.date);
  const shown = open ? ct.slots : ct.slots.slice(0, SHOW);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex items-center gap-1.5 font-semibold text-foreground"><MapPin className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />{ct.vac}</p>
        <p className="text-xs text-muted-foreground">{ct.slots.length} date{ct.slots.length > 1 ? "s" : ""}</p>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />
        Earliest <span className="font-medium text-foreground">{fmtDay(first.date)}</span>
        <span>· {d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}</span>
      </p>
      <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={`Open dates at ${ct.vac}`}>
        {shown.map((s) => (
          <li key={s.date} title={s.seen ? `Found ${fmtSeen(s.seen)}` : undefined}
            className="rounded-md border bg-background px-2 py-1 text-xs font-medium tabular-nums text-foreground">
            {fmtChip(s.date)}
          </li>
        ))}
      </ul>
      {ct.slots.length > SHOW && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline dark:text-white">
          {open ? <>Show fewer<ChevronUp className="h-3.5 w-3.5" /></> : <>Show all {ct.slots.length} dates<ChevronDown className="h-3.5 w-3.5" /></>}
        </button>
      )}
    </div>
  );
}

function Empty({ onWiden, onAllVisas }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-semibold text-foreground">No open slots found for this filter</p>
      <p className="mt-1 text-sm text-muted-foreground">New dates appear here as soon as our alerts find them.</p>
      <div className="mt-5 flex justify-center gap-2">
        {onAllVisas && <Button type="button" variant="outline" onClick={onAllVisas}>Show all visa types</Button>}
        {onWiden && <Button type="button" onClick={onWiden}>Show all upcoming dates</Button>}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))" }} aria-busy="true" aria-label="Loading slots">
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-2xl border bg-card">
          <div className="h-[72px] animate-pulse bg-muted" />
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((j) => <div key={j} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${90 - j * 20}%` }} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
