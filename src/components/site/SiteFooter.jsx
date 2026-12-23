import { Link } from "react-router-dom";
import { Instagram, Mail } from "lucide-react";
import Logo from "./Logo";
import { NAV } from "./SiteHeader";
import { STARTED_YEAR, currentYear, CONTACT_EMAIL, INSTAGRAM_URL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";

// The footer used on every public page.
export default function SiteFooter() {
  const link = "inline-flex min-h-[40px] items-center text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded";
  return (
    <footer className="bg-[#0a2f63] text-white dark:border-t dark:border-border dark:bg-[hsl(222_50%_4%)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Study-abroad and visa guidance, from choosing a university to filling your DS-160. Helping clients since {STARTED_YEAR}.
            </p>
            <div className="mt-5 flex gap-3">
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="SlotPilot on Instagram"
                className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white hover:text-[#0a2f63]">
                <Instagram className="h-5 w-5" />
              </a>
              <a href={`mailto:${CONTACT_EMAIL}`} aria-label={`Email ${CONTACT_EMAIL}`}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white hover:text-[#0a2f63]">
                <Mail className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Services</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {NAV.map((n) => <li key={n.to}><Link to={n.to} className={link}>{n.label}</Link></li>)}
              <li><Link to="/ds-160" className={link} onClick={() => trackClick(CLICK.DS160, "footer")}>Fill DS-160</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Company</h2>
            <ul className="mt-3 space-y-1 text-sm">
              <li><a href={`mailto:${CONTACT_EMAIL}`} className={link}>Contact us</a></li>
              <li><Link to="/website-privacy" className={link}>Privacy Policy</Link></li>
              <li><Link to="/terms-of-service" className={link}>Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear()} SlotPilot Consultancy. All rights reserved.</p>
          <p>{CONTACT_EMAIL}</p>
        </div>
      </div>
    </footer>
  );
}
