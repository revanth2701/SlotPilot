import { useNavigate } from "react-router-dom";
import { GraduationCap, Plane, Users, Puzzle, ArrowRight, Check, ExternalLink } from "lucide-react";
import { EXTENSION_URL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";

// The four service cards on the home page. One restrained style for all four: navy in light mode,
// gold in dark mode (both come from the "primary" colour), so the page reads as one brand.
const SERVICES = [
  {
    tag: "Study abroad",
    title: "Higher Education",
    desc: "Get guidance for studying abroad, university applications, and academic programs",
    Icon: GraduationCap,
    items: ["University Selection", "Document Prep", "Scholarship Guidance", "Application Guidance", "Visa Assistance"],
    cta: "Apply for Higher Education",
    route: "/higher-education",
  },
  {
    tag: "All visa types",
    title: "Visa Services",
    desc: "Expert assistance for all types of visa applications worldwide",
    Icon: Plane,
    items: ["Tourist & Business Visas", "Work & Employment", "Family & Immigration", "Document Review", "Visa Assistance"],
    cta: "Apply for Visa",
    route: "/visa-start",
  },
  {
    tag: "Community",
    title: "Explore Communities",
    desc: "Connect with students and professionals, ask questions, and learn from experiences",
    Icon: Users,
    items: ["Student Networks", "University Groups", "Accommodation", "Tips & Resources", "Travel Companion"],
    cta: "Explore Communities",
    route: "/communities",
  },
  {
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
        const btn = "group/btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-transparent px-4 py-2.5 text-center text-sm font-semibold leading-snug text-primary transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground dark:border-gold/40 dark:bg-gold/[0.06] dark:hover:bg-gold dark:hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";
        return (
          <article
            key={s.title}
            data-service={s.title}
            className="sp-surface sp-surface-hover group relative mb-6 grid grid-rows-[subgrid] row-span-5 rounded-2xl border bg-card p-6 shadow-card transition-[border-color,box-shadow] duration-300 hover:border-primary/30 hover:shadow-elegant"
          >
            <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div className="sp-tile flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-primary/[0.07] text-primary ring-1 ring-inset ring-primary/15 dark:ring-0">
                <s.Icon className="h-[22px] w-[22px]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground dark:bg-white/[0.06] dark:ring-1 dark:ring-inset dark:ring-white/10">{s.tag}</span>
            </div>

            <h3 className="mt-5 text-lg font-semibold leading-snug text-foreground">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>

            <ul className="mt-5 mb-6 space-y-2.5 border-t pt-5 dark:border-white/[0.07]">
              {s.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-foreground/85">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-primary" strokeWidth={2.5} aria-hidden="true" />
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
                  <ArrowRight className="h-4 w-4 flex-none transition-transform duration-200 group-hover/btn:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                </button>
              )}
              {s.note && (
                <button type="button" onClick={() => navigate(s.note.route)}
                  className="mt-3 self-center text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  {s.note.text}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
