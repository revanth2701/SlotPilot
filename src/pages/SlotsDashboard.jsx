import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw, MapPin, CalendarDays, Clock, AlertCircle, Info, ChevronDown, ChevronUp, ChevronRight, ArrowLeft, Mail } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { CONTACT_EMAIL } from "@/lib/company";
import { REFRESH_EVERY_MS } from "@/slots/config";
import { fetchSlots, SlotsNotConnected, buildTree, NOT_SET, fmtDay, fmtSeen, daysFromToday, ago } from "@/slots/data";

// Everything comes from the one Google Sheet, in three steps (each with its own address, so Back and shared links work):
//   /slots                         → every country in the sheet
//   /slots?country=India           → every visa type that country has in the sheet
//   /slots?country=India&visa=H-1B → every row for that visa type, by visa centre

const PERIODS = [
  { id: "all", label: "All time", ms: null },
  { id: "24h", label: "Last 24 hours", ms: 24 * 3600e3 },
  { id: "3d", label: "Last 3 days", ms: 3 * 86400e3 },
  { id: "7d", label: "Last 7 days", ms: 7 * 86400e3 },
  { id: "30d", label: "Last 30 days", ms: 30 * 86400e3 },
];
const CODES = { india: "IN", canada: "CA", "united kingdom": "GB", uk: "GB", mexico: "MX", "united states": "US", usa: "US", australia: "AU", germany: "DE", ireland: "IE", "united arab emirates": "AE", uae: "AE", nepal: "NP" };
const code = (c) => (c === NOT_SET ? "?" : CODES[c.toLowerCase()] || c.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase());
const visaName = (v) => (v === NOT_SET ? "Visa type not specified" : v === "Other" ? "Other visas" : `${v} visa`);
const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const away = (t) => { const d = daysFromToday(t); return d === 0 ? "today" : d === 1 ? "tomorrow" : d > 0 ? `in ${d} days` : `${-d} day${d === -1 ? "" : "s"} ago`; };
const STATUS = {
  open: { label: "Open", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300", note: "upcoming date from a slot alert" },
  ghost: { label: "Ghost", cls: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200", note: "marked as a ghost slot in the sheet, may not be bookable" },
  other: { label: "Other alert", cls: "bg-sky-100 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200", note: "another kind of alert from the sheet (see Kind)" },
  past: { label: "Past", cls: "bg-muted text-muted-foreground", note: "the slot date has gone by" },
  nodate: { label: "No date", cls: "bg-muted text-muted-foreground", note: "no slot date in the sheet" },
};
const ROWS = 10;

export default function SlotsDashboard() {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState(null);
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("newest"); // newest alert first, or soonest slot date first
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
      const r = await fetchSlots({ signal: c.signal });
      setRecords(r); setError(""); setLoadedAt(Date.now());
    } catch (e) {
      if (e.name !== "AbortError") setError(e instanceof SlotsNotConnected ? "soon" : e.message || "Couldn't load the slots.");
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
    () => (records ? buildTree(records, { sinceMs: p.ms == null ? null : Date.now() - p.ms, sort }) : []),
    [records, p, loadedAt, sort]
  );
  const country = qCountry ? countries.find((c) => same(c.country, qCountry)) : null;
  const visa = country && qVisa ? country.visas.find((v) => same(v.visa, qVisa)) : null;
  const level = !qCountry ? "countries" : !qVisa ? "visas" : "centres";
  const missing = records && ((qCountry && !country) || (qVisa && !visa));
  const shownCountry = country?.country || qCountry;
  const shownVisa = visa?.visa || qVisa;
  const totalRows = countries.reduce((n, c) => n + c.count, 0);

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
                US visa appointment dates found by SlotPilot's slot alerts. Choose a country, then a visa type, to see every date we have for it.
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

        {records && missing && (
          <Empty title={qVisa && country ? `${shownCountry} has no ${visaName(shownVisa)} rows in the sheet` : `${shownCountry} isn't in the sheet`}
            back={qVisa && country ? { label: `Visa types in ${country.country}`, onClick: () => go(country.country) } : { label: "All countries", onClick: () => go() }} />
        )}

        {records && !missing && level === "countries" && (
          countries.length === 0
            ? <Empty title="The sheet has no rows yet" />
            : <>
                <StepTitle n={1} title="Choose a country" sub={`${plural(countries.length, "country", "countries")} in the sheet · ${plural(totalRows, "row")}${p.ms ? ` found in the ${p.label.toLowerCase()}` : ""}`} />
                <Grid>{countries.map((c) => <CountryCard key={c.country} c={c} onOpen={() => go(c.country)} />)}</Grid>
              </>
        )}

        {records && !missing && level === "visas" && country && (
          <>
            <StepTitle n={2} title={`Visa types in ${country.country}`}
              sub={`${plural(country.visas.length, "visa type")} · ${plural(country.count, "row")}${country.lastSeen ? ` · latest alert ${ago(country.lastSeen)}` : ""}`}
              back={{ label: "All countries", onClick: () => go() }} />
            <Grid>{country.visas.map((v) => <VisaCard key={v.visa} v={v} onOpen={() => go(country.country, v.visa)} />)}</Grid>
          </>
        )}

        {records && !missing && level === "centres" && visa && (
          <>
            <StepTitle n={3} title={`${visaName(visa.visa)} · ${country.country}`}
              sub={`${plural(visa.count, "row")} at ${plural(visa.centres.length, "visa centre")} · ${plural(visa.open, "open date")}`}
              back={{ label: `Visa types in ${country.country}`, onClick: () => go(country.country) }} />
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Legend />
              <div role="group" aria-label="Sort dates" className="flex items-center gap-1 rounded-lg border bg-card p-1 text-sm">
                {[["newest", "Newest alerts first"], ["soonest", "Soonest date first"]].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}
                    className={`h-9 rounded-md px-3 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      sort === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{label}</button>
                ))}
              </div>
            </div>
            {visa.centres.length === 0
              ? <Empty title={`No ${visaName(visa.visa)} rows found in the ${p.label.toLowerCase()}`} onWiden={() => setPeriod("all")} />
              : <div className="space-y-5">{visa.centres.map((ct) => <CentreTable key={ct.vac} ct={ct} />)}</div>}
          </>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex gap-3">
            <Info className="mt-0.5 h-5 w-5 flex-none text-primary dark:text-white" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Dates come from SlotPilot's automatic slot alerts and can be taken by someone else within minutes, so check the official
              booking site before you plan around one. SlotPilot isn't part of the US Department of State.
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
  <div className="grid items-stretch gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>{children}</div>
);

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

const Stat = ({ k, v }) => (
  <div className="rounded-lg bg-muted/60 px-2.5 py-2"><dt className="whitespace-nowrap text-[11px] text-muted-foreground">{k}</dt><dd className="text-lg font-bold text-foreground">{v}</dd></div>
);
const Earliest = ({ t }) => (
  <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
    <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />
    {t ? <>Earliest open <span className="font-medium text-foreground">{fmtDay(t)}</span></> : "No upcoming open dates"}
  </p>
);

function CountryCard({ c, onOpen }) {
  return (
    <CardButton onClick={onOpen} label={`${c.country}: ${plural(c.visas.length, "visa type")}, ${plural(c.open, "open date")}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-primary text-base font-bold tracking-wide text-white dark:bg-white/15" aria-hidden="true">{code(c.country)}</span>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold text-foreground">{c.country}</p>
          <p className="text-xs text-muted-foreground">{c.lastSeen ? `Latest alert ${ago(c.lastSeen)}` : "No alerts in this period"}</p>
        </div>
      </div>
      <dl className="mt-5 grid w-full grid-cols-3 gap-2 text-sm">
        <Stat k="Visa types" v={c.visas.length} /><Stat k="Open dates" v={c.open} /><Stat k="Rows" v={c.count} />
      </dl>
      <Earliest t={c.earliestOpen} />
    </CardButton>
  );
}

function VisaCard({ v, onOpen }) {
  return (
    <CardButton onClick={onOpen} label={`${visaName(v.visa)}: ${plural(v.count, "row")}, ${plural(v.open, "open date")}`}>
      <span className="self-start rounded-md bg-amber-100 px-2.5 py-1 text-sm font-bold uppercase tracking-wide text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">{visaName(v.visa)}</span>
      <dl className="mt-4 grid w-full grid-cols-3 gap-2 text-sm">
        <Stat k="Centres" v={v.centres.length} /><Stat k="Open dates" v={v.open} /><Stat k="Rows" v={v.count} />
      </dl>
      <Earliest t={v.earliestOpen} />
      {v.centres.length > 0 && (
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />{v.centres.map((c) => c.vac).join(", ")}
        </p>
      )}
    </CardButton>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="What the statuses mean">
      {Object.values(STATUS).map((s) => (
        <li key={s.label} className="flex items-center gap-1.5"><Badge s={s} />{s.note}</li>
      ))}
    </ul>
  );
}
const Badge = ({ s }) => <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>;

function CentreTable({ ct }) {
  const [open, setOpen] = useState(false);
  const rows = open ? ct.rows : ct.rows.slice(0, ROWS);
  const showKind = ct.rows.some((r) => r.status === "other");
  return (
    <section aria-label={ct.vac} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
        <h3 className="flex items-center gap-1.5 text-lg font-semibold text-foreground"><MapPin className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />{ct.vac}</h3>
        <p className="text-sm text-muted-foreground">
          {plural(ct.rows.length, "row")} · {plural(ct.open, "open date")}
          {ct.earliestOpen && <> · earliest open <span className="font-medium text-foreground">{fmtDay(ct.earliestOpen)}</span></>}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-2.5 font-semibold">Slot date</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">When</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Alert received</th>
              {showKind && <th scope="col" className="px-3 py-2.5 font-semibold">Kind</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id} className={r.status === "open" ? "" : "text-muted-foreground"}>
                <td className="whitespace-nowrap px-5 py-2.5 font-medium tabular-nums text-foreground">{r.date != null ? fmtDay(r.date) : r.dateText || "—"}</td>
                <td className="px-3 py-2.5"><Badge s={STATUS[r.status]} /></td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{r.date != null ? away(r.date) : "—"}</td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{r.seen ? fmtSeen(r.seen) : "—"}</td>
                {showKind && <td className="px-3 py-2.5">{r.kind || "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ct.rows.length > ROWS && (
        <div className="border-t px-5 py-3">
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline dark:text-white">
            {open ? <>Show fewer<ChevronUp className="h-4 w-4" /></> : <>Show all {ct.rows.length} rows<ChevronDown className="h-4 w-4" /></>}
          </button>
        </div>
      )}
    </section>
  );
}

function Empty({ title, onWiden, back }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-semibold text-foreground">{title}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {back && <Button type="button" variant="outline" onClick={back.onClick}>{back.label}</Button>}
        {onWiden && <Button type="button" onClick={onWiden}>Show all time</Button>}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }} aria-busy="true" aria-label="Loading slots">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="h-12 w-12 animate-pulse rounded-xl bg-muted" />
          {[0, 1, 2].map((j) => <div key={j} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${90 - j * 20}%` }} />)}
        </div>
      ))}
    </div>
  );
}
