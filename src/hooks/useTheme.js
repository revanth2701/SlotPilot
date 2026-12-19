import { useEffect, useState } from "react";

// Light / dark mode, shared by every page: remembered in localStorage ("theme"),
// otherwise follows the device setting. Applies the "dark" class to <html>.
const initial = () => {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
  } catch {
    return false;
  }
};

export default function useTheme() {
  const [isDark, setIsDark] = useState(initial);
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("dark", isDark);
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      /* storage blocked */
    }
  }, [isDark]);
  return [isDark, setIsDark];
}
