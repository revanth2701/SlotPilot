import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Sun, Moon, FileText, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "./Logo";
import useTheme from "@/hooks/useTheme";
import { CONTACT_EMAIL } from "@/lib/company";

export const NAV = [
  { to: "/higher-education", label: "Study Abroad" },
  { to: "/visa-start", label: "Visa Services" },
  { to: "/colleges", label: "Colleges" },
  { to: "/communities", label: "Communities" },
];

// The header used on every public page: logo, menu, light/dark switch, Student Login, Fill DS-160.
export default function SiteHeader() {
  const [isDark, setIsDark] = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const studentLogin = () => navigate("/student-login", { state: { redirectTo: location.pathname + location.search } });
  const linkCls = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      isActive ? "text-primary dark:text-white bg-primary/5 dark:bg-white/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkCls}>{n.label}</NavLink>)}
          <a href={`mailto:${CONTACT_EMAIL}`} className={linkCls({ isActive: false })}>Contact</a>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="ghost" size="icon" onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"} title={isDark ? "Light mode" : "Dark mode"} className="h-10 w-10 rounded-full hover:bg-muted hover:text-foreground">
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <Button type="button" variant="ghost" onClick={studentLogin} className="hidden h-10 hover:bg-muted hover:text-foreground sm:inline-flex">
            <LogIn className="mr-1.5 h-4 w-4" />Student Login
          </Button>
          <Button type="button" onClick={() => navigate("/ds-160")} className="hidden h-10 sm:inline-flex">
            <FileText className="mr-1.5 h-4 w-4" />Fill DS-160
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-10 w-10 hover:bg-muted hover:text-foreground lg:hidden" onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-mobile-menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div id="site-mobile-menu" className="border-t bg-card lg:hidden">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkCls}>{n.label}</NavLink>)}
            <a href={`mailto:${CONTACT_EMAIL}`} className={linkCls({ isActive: false })}>Contact</a>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
              <Button type="button" variant="outline" onClick={studentLogin}><LogIn className="mr-1.5 h-4 w-4" />Student Login</Button>
              <Button type="button" onClick={() => navigate("/ds-160")}><FileText className="mr-1.5 h-4 w-4" />Fill DS-160</Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

