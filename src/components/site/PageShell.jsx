import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

// Shared header + footer around a page's own content.
export default function PageShell({ children, footer = true, className = "" }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <div className={`flex-1 ${className}`}>{children}</div>
      {footer && <SiteFooter />}
    </div>
  );
}
