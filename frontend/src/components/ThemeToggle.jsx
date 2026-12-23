import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { getTheme, subscribeTheme, toggleTheme } from "../utils/theme";

export default function ThemeToggle({ className = "" }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light");
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-600 transition hover:bg-canvas hover:text-ink-900 cursor-pointer ${className}`}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}
