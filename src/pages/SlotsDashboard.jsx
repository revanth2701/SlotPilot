import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw, MapPin, CalendarDays, Clock, AlertCircle, Info, ChevronDown, ChevronUp, ChevronRight, ArrowLeft, Mail } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { CONTACT_EMAIL } from "@/lib/company";
import { REFRESH_EVERY_MS } from "@/slots/config";
import { fetchSlots, groupSlots, fmtDay, fmtChip, fmtSeen, daysFromToday, ago } from "@/slots/data";

// Three steps, each with its own address so Back and shared links work:
//   /slots                         → countries
//   /slots?country=India           → that country's visa types
//   /slots?country=India&visa=H-1B → visa centres and open dates for that visa type

const PERIODS = [
  { id: "24h", label: "Last 24 hours", ms: 24 * 3600e3 },
  { id: "3d", label: "Last 3 days", ms: 3 * 86400e3 },
  { id: "7d", label: "Last 7 days", ms: 7 * 86400e3 },
  { id: "30d", label: "Last 30 days", ms: 30 * 86400e3 },
  { id: "all", label: "All upcoming", ms: null },
];
const CODES = { india: "IN", canada: "CA", "united kingdom": "GB", uk: "GB", mexico: "MX", "united states": "US", usa: "US", australia: "AU", germany: "DE", ireland: "IE", "united arab emirates": "AE", uae: "AE", nepal: "NP" };
const code = (c) => CODES[c.toLowerCase()] || c.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
const visaName = (v) => (v === "Other" ? "Other visas" : `${v} visa`);
const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const away = (t) => { const d = daysFromToday(t); return d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`; };
const SHOW = 8;

export default function SlotsDashboard() {
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState(null);
  const [period, setPeriod] = useState("30d");
  const [params, setParams] = useSearchParams();
  const [, tick] = useState(0);
  const ctrl = useRef(null);
  const qCountry = params.get("country") || "";
  const qVisa = params.get("visa") || "";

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

  useEffect(() => { window.scrollTo({ top: 0 }); }, [qCountry, qVisa]);

  const go = (country, visa) => {
    const next = {};
    if (country) next.country = country;
    if (visa) next.visa = visa;
    setParams(next);
  };

  const p = PERIODS.find((x) => x.id === period);
  const countries = useMemo(
    () => (slots ? groupSlots(slots, { sinceMs: p.ms == null ? null : Date.now() - p.ms }) : []),
    [slots, p, loadedAt]
  );
  const country = qCountry ? countries.find((c) => same(c.country, qCountry)) : null;
  const visa = country && qVisa ? country.visas.find((v) => same(v.visa, qVisa)) : null;
  const level = !qCountry ? "countries" : !qVisa ? "visas" : "centres";
  const missing = slots && ((qCountry && !country) || (qVisa && !visa));
  // names as written in the sheet, even when the period filter hides them
  const shownCountry = country?.country || slots?.find((s) => same(s.country, qCountry))?.country || qCountry;
  const shownVisa = visa?.visa || slots?.find((s) => same(s.visa, qVisa))?.visa || qVisa;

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
                US visa appointment dates our alerts found recently. Choose a country, then a visa type, to see the open dates at each visa centre.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" aria-hidden="true" />Found in
                <select value={period} onChange={(e) => setPeriod(e.target.value)}
                  className="h-10 rounded-md border bg-card px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {PERIODS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
              </label>
              <Button type="button" variant="outline" onClick={load} disabled={loading} className="h-10">
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />{loading ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
          </div>
          {loadedAt && <p className="mt-3 text-xs text-muted-foreground sm:text-right" aria-live="polite">Updated {ago(loadedAt)}</p>}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm">
            <Crumb on={level === "countries"} onClick={() => go()}>All countries</Crumb>
            {qCountry && <><Sep /><Crumb on={level === "visas"} onClick={() => go(shownCountry)}>{shownCountry}</Crumb></>}
            {qVisa && <><Sep /><Crumb on>{visaName(shownVisa)}</Crumb></>}
          </ol>
        </nav>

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

        {slots && missing && (
          <Empty
            title={qVisa && country ? `No open ${visaName(shownVisa)} dates in ${shownCountry} for this period` : `No open dates in ${shownCountry} for this period`}
            onWiden={period !== "all" ? () => setPeriod("all") : null}
            back={qVisa && country ? { label: `Other visa types in ${country.country}`, onClick: () => go(country.country) } : { label: "All countries", onClick: () => go() }}
          />
        )}

        {slots && !missing && level === "countries" && (
          countries.length === 0
            ? <Empty title="No open slots found for this period" onWiden={period !== "all" ? () => setPeriod("all") : null} />
            : <>
                <StepTitle n={1} title="Choose a country" sub={`${plural(countries.length, "country", "countries")} with open dates`} />
                <Grid>{countries.map((c) => <CountryCard key={c.country} c={c} onOpen={() => go(c.country)} />)}</Grid>
              </>
        )}

        {slots && !missing && level === "visas" && country && (
          <>
            <StepTitle n={2} title={`Visa types in ${country.country}`} sub={`${plural(country.count, "open date")} · latest alert ${ago(country.lastSeen)}`}
              back={{ label: "All countries", onClick: () => go() }} />
            <Grid>{country.visas.map((v) => <VisaCard key={v.visa} v={v} onOpen={() => go(country.country, v.visa)} />)}</Grid>
          </>
        )}

        {slots && !missing && level === "centres" && visa && (
          <>
            <StepTitle n={3} title={`${visaName(visa.visa)} · ${country.country}`}
              sub={`${plural(visa.centres.reduce((n, c) => n + c.slots.length, 0), "open date")} at ${plural(visa.centres.length, "visa centre")}`}
              back={{ label: `Other visa types in ${country.country}`, onClick: () => go(country.country) }} />
            <Grid>{visa.centres.map((ct) => <CentreCard key={ct.vac} ct={ct} />)}</Grid>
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

function Crumb({ on, onClick, children }) {
  return (
    <li>
      {on ? <span aria-current="page" className="font-semibold text-foreground">{children}</span>
        : <button type="button" onClick={onClick} className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{children}</button>}
    </li>
  );
}
const Sep = () => <li aria-hidden="true"><ChevronRight className="h-4 w-4 text-muted-foreground" /></li>;

function StepTitle({ n, title, sub, back }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Step {n} of 3</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {back && <Button type="button" variant="ghost" onClick={back.onClick} className="hover:bg-muted hover:text-foreground"><ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />{back.label}</Button>}
    </div>
  );
}

const Grid = ({ children }) => (
  <div className="grid items-stretch gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))" }}>{children}</div>
);

// a whole-card button
function CardButton({ onClick, label, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="group flex h-full w-full flex-col rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-white/30">
      {children}
      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary dark:text-white">
        View <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </button>
  );
}

function CountryCard({ c, onOpen }) {
  return (
    <CardButton onClick={onOpen} label={`${c.country}: ${plural(c.count, "open date")}, ${plural(c.visas.length, "visa type")}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-primary text-base font-bold tracking-wide text-white dark:bg-white/15" aria-hidden="true">{code(c.country)}</span>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold text-foreground">{c.country}</p>
          <p className="text-xs text-muted-foreground">Latest alert {ago(c.lastSeen)}</p>
        </div>
      </div>
      <dl className="mt-5 grid w-full grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-muted/60 px-3 py-2"><dt className="text-xs text-muted-foreground">Open dates</dt><dd className="text-lg font-bold text-foreground">{c.count}</dd></div>
        <div className="rounded-lg bg-muted/60 px-3 py-2"><dt className="text-xs text-muted-foreground">Visa types</dt><dd className="text-lg font-bold text-foreground">{c.visas.length}</dd></div>
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />Earliest <span className="font-medium text-foreground">{fmtDay(c.earliest)}</span>
      </p>
    </CardButton>
  );
}

function VisaCard({ v, onOpen }) {
  const all = v.centres.flatMap((c) => c.slots);
  const first = v.centres[0];
  return (
    <CardButton onClick={onOpen} label={`${visaName(v.visa)}: ${plural(all.length, "open date")} at ${plural(v.centres.length, "visa centre")}`}>
      <span className="self-start rounded-md bg-amber-100 px-2.5 py-1 text-sm font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">{visaName(v.visa)}</span>
      <p className="mt-4 text-sm text-muted-foreground">
        <span className="text-lg font-bold text-foreground">{all.length}</span> open {all.length === 1 ? "date" : "dates"} at {plural(v.centres.length, "visa centre")}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />Earliest <span className="font-medium text-foreground">{fmtDay(first.slots[0].date)}</span>
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4 flex-none" aria-hidden="true" />{v.centres.map((c) => c.vac).join(", ")}
      </p>
    </CardButton>
  );
}

function CentreCard({ ct }) {
  const [open, setOpen] = useState(false);
  const first = ct.slots[0];
  const shown = open ? ct.slots : ct.slots.slice(0, SHOW);
  return (
    <section aria-label={ct.vac} className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-center gap-1.5 text-lg font-semibold text-foreground"><MapPin className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />{ct.vac}</h3>
        <p className="text-xs text-muted-foreground">{plural(ct.slots.length, "date")}</p>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />
        Earliest <span className="font-medium text-foreground">{fmtDay(first.date)}</span><span>· {away(first.date)}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Open dates at ${ct.vac}`}>
        {shown.map((s) => (
          <li key={s.date} title={s.seen ? `Found ${fmtSeen(s.seen)}` : undefined}
            className="rounded-md border bg-background px-2 py-1 text-xs font-medium tabular-nums text-foreground">{fmtChip(s.date)}</li>
        ))}
      </ul>
      {ct.slots.length > SHOW && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline dark:text-white">
          {open ? <>Show fewer<ChevronUp className="h-3.5 w-3.5" /></> : <>Show all {ct.slots.length} dates<ChevronDown className="h-3.5 w-3.5" /></>}
        </button>
      )}
    </section>
  );
}

function Empty({ title, onWiden, back }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">New dates appear here as soon as our alerts find them.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {back && <Button type="button" variant="outline" onClick={back.onClick}>{back.label}</Button>}
        {onWiden && <Button type="button" onClick={onWiden}>Show all upcoming dates</Button>}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))" }} aria-busy="true" aria-label="Loading slots">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="h-12 w-12 animate-pulse rounded-xl bg-muted" />
          {[0, 1, 2].map((j) => <div key={j} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${90 - j * 20}%` }} />)}
        </div>
      ))}
    </div>
  );
}
