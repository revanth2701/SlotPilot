import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw, MapPin, CalendarDays, AlertCircle, Info, ChevronDown, ChevronUp, ChevronRight, ArrowLeft } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { WHATSAPP_CHANNEL_URL } from "@/lib/company";
import { REFRESH_EVERY_MS, OFFICIAL_BOOKING_URL } from "@/slots/config";
import { fetchSlots, SlotsNotConnected, buildTree, SORTS, NOT_SET, fmtDay, fmtSeen, daysFromToday, ago } from "@/slots/data";

// Two simple steps, all from the "Alerts" tab of the slots sheet:
//   /slots               → every country in the sheet
//   /slots?country=India → every visa category for that country, with all its dates (newest alert first)

const CODES = { india: "IN", canada: "CA", "united kingdom": "GB", uk: "GB", mexico: "MX", "united states": "US", usa: "US", australia: "AU", germany: "DE", ireland: "IE", "united arab emirates": "AE", uae: "AE", nepal: "NP" };
const code = (c) => (c === NOT_SET ? "?" : CODES[c.toLowerCase()] || c.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase());
const visaName = (v) => (v === NOT_SET ? "Visa type not specified" : v === "Other" ? "Other visas" : `${v} visa`);
const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const away = (t) => { const d = daysFromToday(t); return d === 0 ? "today" : d === 1 ? "tomorrow" : d > 0 ? `in ${d} days` : `${-d} day${d === -1 ? "" : "s"} ago`; };
const anchor = (v) => "visa-" + v.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const STATUS = {
  open: { label: "Available", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  ghost: { label: "Gone quickly", cls: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200" },
  other: { label: "Other alert", cls: "bg-sky-100 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200" },
  past: { label: "Date passed", cls: "bg-muted text-muted-foreground" },
  nodate: { label: "No date", cls: "bg-muted text-muted-foreground" },
};
const ROWS = 10;

export default function SlotsDashboard() {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState(null);
  const [params, setParams] = useSearchParams();
  const [, tick] = useState(0);
  const ctrl = useRef(null);
  const qCountry = params.get("country") || "";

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

  useEffect(() => { window.scrollTo({ top: 0 }); }, [qCountry]);

  const countries = useMemo(() => (records ? buildTree(records) : []), [records, loadedAt]);
  const country = qCountry ? countries.find((c) => same(c.country, qCountry)) : null;
  const open = (name) => setParams(name ? { country: name } : {});

  return (
    <PageShell>
      <section className="border-b bg-gradient-to-b from-primary/[0.06] to-transparent dark:from-white/[0.04]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
          {qCountry && (
            <Button type="button" variant="outline" onClick={() => open()} className="mb-5 h-10">
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />All countries
            </Button>
          )}
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live{loadedAt ? ` · updated ${ago(loadedAt)}` : ""}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {qCountry ? `Visa slots in ${country?.country || qCountry}` : "Recent Slots Availability"}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {qCountry
                  ? "Every visa category for this country, newest alerts first."
                  : "The latest US visa interview dates our alerts have found. Choose a country to see its visa categories and dates."}
              </p>
            </div>
            <Button type="button" variant="outline" onClick={load} disabled={loading} className="h-10">
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />{loading ? "Refreshing…" : "Refresh"}
            </Button>
          </div>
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

        {/* step 1: countries */}
        {records && !qCountry && (
          countries.length === 0
            ? <Empty title="No slot alerts yet" />
            : <>
                <h2 className="mb-4 text-xl font-bold text-foreground">Choose a country</h2>
                <div className="grid items-stretch gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>
                  {countries.map((c) => <CountryCard key={c.country} c={c} onOpen={() => open(c.country)} />)}
                </div>
              </>
        )}

        {/* step 2: one country, all its visa categories */}
        {records && qCountry && !country && (
          <Empty title={`${qCountry} isn't in our slot alerts`} back={() => open()} />
        )}
        {records && country && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {plural(country.visas.length, "visa category", "visa categories")} · {plural(country.open, "date")} available
              {country.lastSeen ? ` · latest alert ${ago(country.lastSeen)}` : ""}
            </p>
            {country.visas.length > 1 && (
              <nav aria-label="Visa categories" className="mb-6 flex flex-wrap gap-2">
                {country.visas.map((v) => (
                  <a key={v.visa} href={`#${anchor(v.visa)}`}
                    className="inline-flex h-9 items-center rounded-full border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {visaName(v.visa)} <span className="ml-1.5 text-muted-foreground">{v.open}</span>
                  </a>
                ))}
              </nav>
            )}
            <div className="space-y-6">
              {country.visas.map((v) => <VisaSection key={v.visa} v={v} />)}
            </div>
          </>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-[1fr_auto] sm:items-center">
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
    </PageShell>
  );
}

function CountryCard({ c, onOpen }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`${c.country}: ${plural(c.visas.length, "visa category", "visa categories")}, ${plural(c.open, "date")} available`}
      className="group flex h-full w-full flex-col rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-white/30">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-primary text-base font-bold tracking-wide text-white dark:bg-white/15" aria-hidden="true">{code(c.country)}</span>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold text-foreground">{c.country}</p>
          <p className="text-xs text-muted-foreground">{c.lastSeen ? `Latest alert ${ago(c.lastSeen)}` : "No alerts yet"}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{plural(c.visas.length, "visa category", "visa categories")}</span> · {plural(c.open, "date")} available
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarDays className="h-4 w-4 flex-none" aria-hidden="true" />
        {c.earliestOpen ? <>Soonest <span className="font-medium text-foreground">{fmtDay(c.earliestOpen)}</span></> : "No upcoming dates right now"}
      </p>
      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary dark:text-white">
        See visa categories <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </button>
  );
}

function VisaSection({ v }) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => v.centres.flatMap((c) => c.rows).sort(SORTS.newest), [v]);
  const shown = all ? rows : rows.slice(0, ROWS);
  const showKind = rows.some((r) => r.status === "other");
  return (
    <section id={anchor(v.visa)} aria-label={visaName(v.visa)} className="scroll-mt-24 overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">{visaName(v.visa)}</h2>
        <p className="text-sm text-muted-foreground">
          {plural(v.open, "date")} available
          {v.earliestOpen && <> · soonest <span className="font-medium text-foreground">{fmtDay(v.earliestOpen)}</span></>}
        </p>
      </div>
      {/* phones: one stacked row per date */}
      <ul className="divide-y sm:hidden">
        {shown.map((r) => (
          <li key={r.id} className={`flex items-start justify-between gap-3 px-4 py-3 ${r.status === "open" ? "" : "text-muted-foreground"}`}>
            <div className="min-w-0">
              <p className="font-semibold tabular-nums text-foreground">{r.date != null ? fmtDay(r.date) : r.dateText || "No date"}</p>
              <p className="mt-0.5 flex items-center gap-1 text-sm"><MapPin className="h-3.5 w-3.5 flex-none" aria-hidden="true" />{r.vac}{r.date != null && <> · {away(r.date)}</>}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Alert received {r.seen ? fmtSeen(r.seen) : "—"}{r.status === "other" && r.kind ? ` · ${r.kind}` : ""}</p>
            </div>
            <span className={`mt-0.5 inline-flex flex-none whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-2.5 font-semibold">Visa centre</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Slot date</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">When</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Alert received</th>
              {showKind && <th scope="col" className="px-3 py-2.5 font-semibold">Kind</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.id} className={r.status === "open" ? "" : "text-muted-foreground"}>
                <td className="whitespace-nowrap px-5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><MapPin className="h-3.5 w-3.5 flex-none text-muted-foreground" aria-hidden="true" />{r.vac}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums text-foreground">{r.date != null ? fmtDay(r.date) : r.dateText || "—"}</td>
                <td className="px-3 py-2.5"><span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span></td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{r.date != null ? away(r.date) : "—"}</td>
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
    </section>
  );
}

function Empty({ title, back }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-semibold text-foreground">{title}</p>
      {back && <Button type="button" variant="outline" onClick={back} className="mt-5">All countries</Button>}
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
