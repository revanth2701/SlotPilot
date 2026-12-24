import { useEffect, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

const FEATURES = [
  {
    title: "Smart Monitoring — No Refreshing",
    text: "SlotPilot watches the portal calendar for you, so open dates are found without refreshing all day. A faster Pro mode is coming soon.",
  },
  {
    title: "Smart Flip",
    text: "Automatically flips between your preferred cities to catch slots wherever they open first.",
  },
  {
    title: "Auto-Book In-Range Dates",
    text: "Set your date range, time range and cities. When a matching slot opens, SlotPilot books it and announces the exact date and time.",
  },
  {
    title: "Every Visa Type, Every Country",
    text: "H1B, H4, B1/B2, F1, F2, L1, L2, J1, O1, TN, E2, K1 and immigrant visas — from all countries to the USA.",
  },
  {
    title: "Instant Alerts",
    text: "Sound, voice and notification alerts the moment a slot opens, plus daily dates on our WhatsApp channel and Instagram.",
  },
  {
    title: "Free To Start",
    text: "No activation to begin. Install from the Chrome Web Store and start monitoring in one click. Pro mode coming soon.",
  },
];


const LOG_LINES = [
  ["text-slate-400", "Monitoring Hyderabad VAC…"],
  ["text-sky-300", "Smart Flip → Chennai VAC"],
  ["text-slate-400", "Monitoring Mumbai VAC…"],
  ["text-amber-300", "Open dates found: 28 Dec, 29 Dec"],
  ["text-emerald-300", "SLOT FOUND! 28 Dec · 10:30 AM"],
  ["text-emerald-300", "Successfully booked by SlotPilot"],
];

function LiveLog() {
  const [count, setCount] = useState(1);
  const [clock, setClock] = useState("");
  useEffect(() => {
    const t = setInterval(() => setCount((c) => (c >= LOG_LINES.length ? 1 : c + 1)), 1600);
    const c = setInterval(() => setClock(new Date().toLocaleTimeString("en-IN", { hour12: false })), 1000);
    return () => { clearInterval(t); clearInterval(c); };
  }, []);
  return (
    <div className="mt-4 space-y-1 rounded-2xl bg-black/60 p-4 font-mono text-xs leading-relaxed">
      {LOG_LINES.slice(0, count).map(([cls, text], i) => (
        <p key={i} className={cls}>[{clock || "12:00:0" + i}] {text}{i === count - 1 ? " ▌" : ""}</p>
      ))}
    </div>
  );
}

function LiveDates() {
  const dates = [["B1/B2", "28 Dec"], ["F-1", "27 Dec"], ["H-1B", "13 Jan"], ["H-4", "13 Jan"]];
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <span className="flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1 text-xs font-extrabold text-red-500">
        <span className="h-2 w-2 animate-ping rounded-full bg-red-500" /> LATEST DATES
      </span>
      {dates.map(([v, d]) => (
        <span key={v} className="rounded-full border px-4 py-1 text-sm font-bold">{v} · <span className="text-emerald-600">{d}</span></span>
      ))}
      <span className="text-xs opacity-60">Slots may no longer be available</span>
    </div>
  );
}

function BotPanel() {
  return (
    <div className="mx-auto mt-12 max-w-md rotate-[-1deg] rounded-3xl bg-slate-950 p-5 text-left shadow-2xl ring-4 ring-primary/30 transition hover:rotate-0">
      <div className="flex items-center justify-between">
        <span className="text-lg font-extrabold tracking-wide text-white">SLOT<span className="text-sky-400">PILOT</span></span>
        <span className="flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
          <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" /> LIVE
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        {["HYDERABAD VAC", "CHENNAI VAC", "MUMBAI VAC", "NEW DELHI VAC"].map((c) => (
          <span key={c} className="rounded-full bg-white/10 px-3 py-1 text-sky-200">✓ {c}</span>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        <button className="animate-pulse rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-400 px-4 py-3 font-extrabold text-slate-950">▶ START MONITORING</button>
        <button className="rounded-2xl bg-white/10 px-4 py-3 font-bold text-white">🔒 PRO · Coming Soon</button>
      </div>
      <LiveLog />
      <p className="mt-3 text-center text-xs text-slate-400">Auto-book ON · Date range set · Alerts ON · Completely free</p>
    </div>
  );
}


function SlotHeatmap() {
  const hot = { 15: 1, 16: 2, 22: 1, 27: 2, 28: 3, 29: 2, 30: 1 };
  const colors = ["bg-slate-800 text-slate-500", "bg-amber-500 text-slate-950", "bg-green-500 text-slate-950", "bg-green-600 text-white shadow-[0_0_14px_#22c55e]"];
  return (
    <section className="mx-auto mt-16 max-w-md rounded-3xl bg-slate-950 p-6 text-left text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Slot Heatmap</h2>
        <span className="flex items-center gap-2 text-xs font-bold text-emerald-300"><span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" /> LIVE</span>
      </div>
      <p className="mt-1 text-sm text-slate-400">December · India VAC · green = slots open</p>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <div key={d} className={`flex aspect-square items-center justify-center rounded-lg text-xs font-bold ${colors[hot[d] || 0]}`}>{d}</div>
        ))}
      </div>
      <div className="mt-4 flex gap-4 text-xs text-slate-400">
        <span><span className="text-green-500">■</span> Open</span>
        <span><span className="text-amber-500">■</span> Few</span>
        <span><span className="text-slate-600">■</span> Full</span>
      </div>
      <p className="mt-4 rounded-2xl bg-white/5 p-3 text-sm">Hottest: <b className="text-emerald-300">28 Dec · Chennai VAC</b> — slots opening now</p>
    </section>
  );
}

export default function ExtensionPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-16">
        <section className="text-center">
          <p className="text-sm font-extrabold uppercase tracking-[0.3em] text-sky-500">US Visa Slots · Auto-Book · Alerts</p>
          <h1 className="mt-3 bg-gradient-to-r from-sky-600 via-emerald-500 to-amber-500 bg-clip-text text-5xl font-black leading-tight text-transparent md:text-6xl">Never Miss<br />A Visa Slot Again</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed">
            The free US visa slot bot that monitors appointment slots for every
            visa type and alerts you the moment one opens — so you never miss a
            slot again.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a
              href="https://chromewebstore.google.com/detail/slotpilot/imlemolchemgjgefpfnjgadhoadcklhn"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
            >
              Add SlotPilot to Chrome — Free
            </a>
            <a
              href="https://whatsapp.com/channel/0029VbERhZbAjPXJm8EKGP2n"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-6 py-3 font-semibold"
            >
              Daily Visa Alerts on WhatsApp
            </a>
          </div>
        </section>

        <LiveDates />
        <BotPanel />
        <SlotHeatmap />
        <section className="mt-14 grid grid-cols-2 gap-4 text-center md:grid-cols-4">
          {[["30s","Monitoring checks"],["13+","Visa types"],["5","India VAC cities"],["$0","Free forever"]].map(([n,l])=>(
            <div key={l} className="rounded-3xl bg-gradient-to-b from-sky-500/10 to-emerald-500/10 p-6">
              <div className="text-4xl font-black">{n}</div><div className="mt-1 text-sm opacity-70">{l}</div>
            </div>))}
        </section>
        <section className="mx-auto mt-16 max-w-3xl overflow-hidden rounded-3xl border text-left">
          <div className="grid grid-cols-3 bg-slate-950 p-4 font-bold text-white"><span></span><span>Manual refreshing</span><span className="text-emerald-300">SlotPilot</span></div>
          {[["Checking slots","All day, by hand","Automatic monitoring"],["Cities","One at a time","Smart Flip, all your cities"],["Booking","You click, slot gone","Auto-book in your range"],["Price","Agents charge thousands","$0, completely free"]].map(([a,b,c])=>(
            <div key={a} className="grid grid-cols-3 gap-2 border-t p-4 text-sm"><b>{a}</b><span className="opacity-60">{b}</span><span className="font-semibold text-emerald-600">{c}</span></div>))}
        </section>

        <section className="mt-16 grid gap-6 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border p-6">
              <h2 className="text-xl font-bold">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed">{f.text}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto mt-20 max-w-3xl space-y-10 text-left">
          {[
            ["1. It sits on top of your portal", "One small panel on the US visa scheduling page. No new tab, no refreshing all day."],
            ["2. It watches so you don't have to", "SlotPilot keeps checking the calendar and flips between your cities, so open dates are caught early."],
            ["3. It lights up when a slot opens", "Sound, voice and a big SLOT FOUND alert — you see it even from across the room."],
            ["4. It books your range, not random dates", "Your cities, your date range, your time range. Nothing outside it gets booked."],
            ["5. It flips cities by itself", "Smart Flip moves between Hyderabad, Chennai, Mumbai, Delhi and Kolkata, so the first open city wins."],
            ["6. You leave with the confirmation", "Exact date and time announced on screen, with a booking report you can copy and share."],
          ].map(([t, d]) => (
            <div key={t}>
              <h2 className="text-2xl font-bold">{t}</h2>
              <p className="mt-2 leading-relaxed opacity-80">{d}</p>
            </div>
          ))}
        </section>

        <section className="mt-20 rounded-3xl bg-slate-950 p-10 text-center text-white">
          <h2 className="text-3xl font-extrabold">Free to start. Pro coming soon.</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Install SlotPilot free and start monitoring in one click — every visa type, every country. A faster Pro mode with faster checks is coming soon.
          </p>
          <a href="https://chromewebstore.google.com/detail/slotpilot/imlemolchemgjgefpfnjgadhoadcklhn" target="_blank" rel="noreferrer" className="mt-6 inline-block rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 px-8 py-3 font-extrabold text-slate-950">
            Add to Chrome — Free
          </a>
        </section>


        <section className="mt-20 rounded-3xl border-2 border-dashed border-sky-400/60 bg-sky-500/5 p-10 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-sky-500">SlotPilot Pro</p>
          <h2 className="mt-2 text-3xl font-extrabold">Pro is coming. Be first in line.</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-80">
            Faster checks, priority alerts and more cities. Join the waitlist
            and we will message you the day Pro opens — early members get the
            launch price.
          </p>
          <form
            className="mx-auto mt-6 flex max-w-md flex-wrap justify-center gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const email = new FormData(e.currentTarget).get("email");
              window.location.href = `mailto:info@slotpilot.in?subject=${encodeURIComponent("SlotPilot Pro Waitlist")}&body=${encodeURIComponent(`Add me to the SlotPilot Pro waitlist: ${email}`)}`;
            }}
          >
            <input name="email" type="email" required placeholder="Your email" className="min-w-56 flex-1 rounded-full border px-5 py-3 text-slate-900" />
            <button className="rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 px-6 py-3 font-extrabold text-slate-950">Join Waitlist</button>
          </form>
          <p className="mt-4 text-sm opacity-70">
            Or follow <a href="https://whatsapp.com/channel/0029VbERhZbAjPXJm8EKGP2n" target="_blank" rel="noreferrer" className="font-bold underline">daily alerts on WhatsApp</a> — Pro launch will be announced there first.
          </p>
        </section>

        <section className="mx-auto mt-20 max-w-3xl text-left">
          <h2 className="text-2xl font-bold">Questions</h2>
          <div className="mt-6 space-y-6">
            {[
              ["Which visa types does it work for?", "H1B, H4, B1/B2, F1, F2, L1, L2, J1, O1, TN, E2, K1 and immigrant visas — from all countries to the USA."],
              ["Do I need to pay or activate?", "The public extension is free with no activation. A Pro mode is coming soon for faster checks."],
              ["Will it book a date I don't want?", "No. It only books inside the cities, date range and time range you set."],
              ["How fast does it check?", "It monitors the calendar automatically and Smart Flip moves between your cities. Pro mode, coming soon, will check even faster."],
              ["Where do I see daily slot dates?", "On our WhatsApp channel, Instagram @slotpilot99 and YouTube @SlotPilotOffl — latest dates every day."],
            ].map(([q, a]) => (
              <div key={q}>
                <h3 className="font-bold">{q}</h3>
                <p className="mt-1 leading-relaxed opacity-80">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16 text-center">
          <h2 className="text-2xl font-bold">How It Works</h2>
          <ol className="mx-auto mt-6 max-w-2xl space-y-3 text-left text-base">
            <li>1. Install SlotPilot from the Chrome Web Store — free, no activation.</li>
            <li>2. Open your US visa scheduling portal and log in as usual.</li>
            <li>3. Pick your cities, date range and time range in SlotPilot.</li>
            <li>4. Press Start Monitoring. SlotPilot watches the calendar and alerts or auto-books when a slot opens.</li>
          </ol>
          <p className="mt-8 text-sm">
            Follow daily slot dates on Instagram{" "}
            <a href="https://www.instagram.com/slotpilot99" target="_blank" rel="noreferrer" className="font-semibold underline">
              @slotpilot99
            </a>{" "}
            and YouTube{" "}
            <a href="https://www.youtube.com/@SlotPilotOffl" target="_blank" rel="noreferrer" className="font-semibold underline">
              @SlotPilotOffl
            </a>
            .
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
