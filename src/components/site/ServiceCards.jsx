import { useNavigate } from "react-router-dom";
import { GraduationCap, Plane, Users, Puzzle, ArrowRight, Check, ExternalLink } from "lucide-react";
import { EXTENSION_URL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";

// The four service cards on the home page. Each service has its own accent colour so the
// cards are easy to tell apart; class names are written out in full so Tailwind keeps them.
const ACCENTS = {
  indigo: {
    bar: "from-indigo-500 to-violet-500",
    tile: "from-indigo-500 to-violet-600 shadow-indigo-500/30",
    tag: "bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/20",
    check: "bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300",
    button: "bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-500 shadow-indigo-600/25",
    hover: "hover:border-indigo-300 hover:shadow-indigo-500/10 dark:hover:border-indigo-400/40",
  },
  sky: {
    bar: "from-sky-400 to-blue-600",
    tile: "from-sky-500 to-blue-600 shadow-sky-500/30",
    tag: "bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/20",
    check: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    button: "bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500 shadow-blue-600/25",
    hover: "hover:border-sky-300 hover:shadow-sky-500/10 dark:hover:border-sky-400/40",
  },
  emerald: {
    bar: "from-emerald-400 to-teal-600",
    tile: "from-emerald-500 to-teal-600 shadow-emerald-500/30",
    tag: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    check: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    button: "bg-emerald-700 hover:bg-emerald-800 focus-visible:ring-emerald-600 shadow-emerald-700/25",
    hover: "hover:border-emerald-300 hover:shadow-emerald-500/10 dark:hover:border-emerald-400/40",
  },
  amber: {
    bar: "from-amber-400 to-orange-600",
    tile: "from-amber-500 to-orange-600 shadow-orange-500/30",
    tag: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
    check: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
    button: "bg-orange-700 hover:bg-orange-800 focus-visible:ring-orange-600 shadow-orange-700/25",
    hover: "hover:border-amber-300 hover:shadow-orange-500/10 dark:hover:border-amber-400/40",
  },
};

const SERVICES = [
  {
    accent: "indigo",
    tag: "Study abroad",
    title: "Higher Education",
    desc: "Get guidance for studying abroad, university applications, and academic programs",
    Icon: GraduationCap,
    items: ["University Selection", "Document Prep", "Scholarship Guidance", "Application Guidance", "Visa Assistance"],
    cta: "Apply for Higher Education",
    route: "/higher-education",
  },
  {
    accent: "sky",
    tag: "All visa types",
    title: "Visa Services",
    desc: "Expert assistance for all types of visa applications worldwide",
    Icon: Plane,
    items: ["Tourist & Business Visas", "Work & Employment", "Family & Immigration", "Document Review", "Visa Assistance"],
    cta: "Apply for Visa",
    route: "/visa-start",
  },
  {
    accent: "emerald",
    tag: "Community",
    title: "Explore Communities",
    desc: "Connect with students and professionals, ask questions, and learn from experiences",
    Icon: Users,
    items: ["Student Networks", "University Groups", "Accommodation", "Tips & Resources", "Travel Companion"],
    cta: "Explore Communities",
    route: "/communities",
  },
  {
    accent: "amber",
    tag: "Chrome extension",
    title: "Slot Booking Extension",
    desc: "Monitor & auto-book visa slots with the SlotPilot Chrome extension",
    Icon: Puzzle,
    items: ["Monitors visa slots", "Auto-books open slots", "Alerts for new dates", "No extra account needed", "Uses your own sign-in"],
    cta: "Add to Chrome",
    href: EXTENSION_URL,
    track: [CLICK.EXTENSION, "home_card"],
    note: { text: "Extension privacy policy", route: "/privacy-policy" },
  },
];

export default function ServiceCards() {
  const navigate = useNavigate();
  return (
    // Each card is a subgrid over 5 shared rows (top, title, text, list, button), so those parts line
    // up across the cards in a row whatever the text length.
    <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
      {SERVICES.map((s) => {
        const a = ACCENTS[s.accent];
        const btn = `group/btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-[15px] font-semibold leading-snug text-white shadow-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 active:scale-[0.98] ${a.button}`;
        const arrow = <ArrowRight className="h-[18px] w-[18px] flex-none transition-transform duration-200 group-hover/btn:translate-x-1" aria-hidden="true" />;
        return (
          <article
            key={s.title}
            data-service={s.accent}
            className={`group relative mb-6 grid grid-rows-[subgrid] row-span-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-white/10 dark:bg-slate-900/70 ${a.hover}`}
          >
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${a.bar}`} aria-hidden="true" />

            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none ${a.tile}`}>
                <s.Icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${a.tag}`}>{s.tag}</span>
            </div>

            <h3 className="mt-5 text-xl font-bold leading-snug tracking-tight text-slate-900 dark:text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>

            <ul className="mt-5 mb-6 space-y-2.5">
              {s.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <span className={`mt-px flex h-5 w-5 flex-none items-center justify-center rounded-full ${a.check}`} aria-hidden="true">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col self-start">
            {s.href ? (
              <a href={s.href} target="_blank" rel="noopener noreferrer" className={btn} data-cta
                onClick={() => s.track && trackClick(...s.track)} aria-label={`${s.cta} (opens the Chrome Web Store)`}>
                {s.cta}
                <ExternalLink className="h-4 w-4 flex-none" aria-hidden="true" />
              </a>
            ) : (
              <button type="button" onClick={() => navigate(s.route)} className={btn} data-cta>
                {s.cta}
                {arrow}
              </button>
            )}
            {s.note ? (
              <button type="button" onClick={() => navigate(s.note.route)}
                className="mt-3 self-center text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-white">
                {s.note.text}
              </button>
            ) : (
              null
            )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
