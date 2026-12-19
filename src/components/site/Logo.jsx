import { useId } from "react";
import { Link } from "react-router-dom";

// The SlotPilot mark: a gold paper plane on a navy tile. Same drawing as public/favicon.svg.
export function LogoMark({ className = "h-9 w-9" }) {
  const id = "sp-tile-" + useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0c4594" />
          <stop offset="1" stopColor="#0a2f63" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${id})`} />
      <path d="M6.5 15.6 25.5 7.5l-5.6 17.4-4.3-6.6z" fill="#f5b82e" />
      <path d="m15.6 18.3 9.9-10.8-7.1 13.1z" fill="#d9961a" />
    </svg>
  );
}

// The one SlotPilot logo: mark + wordmark (+ optional tagline). `light` for dark backgrounds.
export default function Logo({ tagline = true, light = false, to = "/", className = "" }) {
  const body = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="flex flex-col leading-none text-left">
        <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-primary dark:text-white"}`}>
          Slot<span className={light ? "text-amber-300" : "text-amber-600 dark:text-amber-400"}>Pilot</span>
        </span>
        {tagline && (
          <span className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${light ? "text-white/70" : "text-muted-foreground"}`}>
            Education &amp; Visa Services
          </span>
        )}
      </span>
    </span>
  );
  return to ? <Link to={to} aria-label="SlotPilot home" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{body}</Link> : body;
}
