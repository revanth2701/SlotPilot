import { useEffect, useState } from "react";

// Light / dark mode, shared by every page. Applies the "dark" class to <html>.
//
// * By default the site follows the device's light/dark setting, and switches live when it changes.
// * Only clicking the header switch saves a choice (localStorage "theme-choice"). Choosing the
//   same mode as the device clears it, so the site goes back to following the device.
// * The old "theme" key was saved automatically on every first visit, which froze the theme for
//   many visitors; it is ignored and removed.
//
// index.html has a matching inline script that sets the class before React loads (no flash).
const CHOICE_KEY = "theme-choice";
const query = () => window.matchMedia?.("(prefers-color-scheme: dark)");
const systemDark = () => {
  try {
    return query()?.matches ?? false;
  } catch {
    return false;
  }
};
const readChoice = () => {
  try {
    localStorage.removeItem("theme");
    const c = localStorage.getItem(CHOICE_KEY);
    return c === "dark" || c === "light" ? c : null;
  } catch {
    return null;
  }
};

export default function useTheme() {
  const [choice, setChoice] = useState(readChoice);
  const [sysDark, setSysDark] = useState(systemDark);
  const isDark = choice ? choice === "dark" : sysDark;

  // Follow the device setting live.
  useEffect(() => {
    const mq = query();
    if (!mq) return undefined;
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener ? mq.addEventListener("change", onChange) : mq.addListener?.(onChange);
    return () => (mq.removeEventListener ? mq.removeEventListener("change", onChange) : mq.removeListener?.(onChange));
  }, []);

  // Keep other open tabs in step with a choice made here.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === CHOICE_KEY) setChoice(e.newValue === "dark" || e.newValue === "light" ? e.newValue : null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  // Same API as before: setIsDark(bool) or setIsDark((d) => !d). Called only from the switch.
  const setIsDark = (next) => {
    const dark = typeof next === "function" ? next(isDark) : !!next;
    const value = dark === systemDark() ? null : dark ? "dark" : "light";
    try {
      if (value) localStorage.setItem(CHOICE_KEY, value);
      else localStorage.removeItem(CHOICE_KEY);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
    setChoice(value);
  };

  return [isDark, setIsDark];
}
