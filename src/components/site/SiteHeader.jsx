import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Sun, Moon, FileText, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "./Logo";
import useTheme from "@/hooks/useTheme";
import { CONTACT_EMAIL } from "@/lib/company";
import { trackClick, CLICK } from "@/lib/track";

export const NAV = [
  { to: "/higher-education", label: "Study Abroad" },
  { to: "/visa-start", label: "Visa Services" },
  { to: "/colleges", label: "Colleges" },
  { to: "/communities", label: "Communities" },
  { to: "/extension", label: "Extension" },
];

// The green "live" dot on the Recent Slots Availability button.
const LiveDot = () => (
  <span className="relative mr-2 flex h-2 w-2" aria-hidden="true">
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
  </span>
);

// The header used on every public page: logo, menu, light/dark switch, Student Login, Fill DS-160.
export default function SiteHeader() {
  const [isDark, setIsDark] = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const studentLogin = () => navigate("/student-login", { state: { redirectTo: location.pathname + location.search } });
  const linkCls = ({ isActive }) =>
    `whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      isActive ? "text-primary dark:text-white bg-primary/5 dark:bg-white/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 lg:flex 2xl:ml-6 2xl:gap-1">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkCls}>{n.label}</NavLink>)}
          {/* From 1280 px the slots button takes Contact's place; Contact stays in the footer */}
          <a href={`mailto:${CONTACT_EMAIL}`} className={`${linkCls({ isActive: false })} xl:hidden`}>Contact</a>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="ghost" size="icon" onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"} title={isDark ? "Light mode" : "Dark mode"} className="h-10 w-10 rounded-full hover:bg-muted hover:text-foreground">
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/slots")} aria-current={location.pathname === "/slots" ? "page" : undefined}
            className="hidden h-10 border-emerald-600/30 hover:bg-emerald-50 hover:text-foreground dark:hover:bg-emerald-500/10 xl:inline-flex">
            <LiveDot />Recent Slots Availability
          </Button>
          <Button type="button" variant="ghost" onClick={studentLogin} className="hidden h-10 hover:bg-muted hover:text-foreground sm:inline-flex">
            <LogIn className="mr-1.5 h-4 w-4" />Student Login
          </Button>
          <Button type="button" onClick={() => { trackClick(CLICK.DS160, "header"); navigate("/ds-160"); }} className="hidden h-10 sm:inline-flex">
            <FileText className="mr-1.5 h-4 w-4" />Fill DS-160
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-10 w-10 hover:bg-muted hover:text-foreground xl:hidden" onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-mobile-menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div id="site-mobile-menu" className="border-t bg-card xl:hidden">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
            <NavLink to="/slots" className={(a) => `${linkCls(a)} inline-flex items-center`}><LiveDot />Recent Slots Availability</NavLink>
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkCls}>{n.label}</NavLink>)}
            <a href={`mailto:${CONTACT_EMAIL}`} className={linkCls({ isActive: false })}>Contact</a>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
              <Button type="button" variant="outline" onClick={studentLogin}><LogIn className="mr-1.5 h-4 w-4" />Student Login</Button>
              <Button type="button" onClick={() => { trackClick(CLICK.DS160, "header_menu"); navigate("/ds-160"); }}><FileText className="mr-1.5 h-4 w-4" />Fill DS-160</Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

