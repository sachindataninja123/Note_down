const THEME_KEY = "taskpulse:theme";
const listeners = new Set();

const readInitialTheme = () => {
  if (typeof document !== "undefined") {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }
  return "light";
};

let currentTheme = readInitialTheme();

export const getTheme = () => currentTheme;

export const subscribeTheme = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const setTheme = (next) => {
  const normalized = next === "dark" ? "dark" : "light";
  currentTheme = normalized;

  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", normalized === "dark");
    document.documentElement.style.colorScheme = normalized;
    const meta = document.getElementById("theme-color-meta");
    if (meta) {
      meta.setAttribute("content", normalized === "dark" ? "#12141d" : "#ffffff");
    }
  }

  try {
    localStorage.setItem(THEME_KEY, normalized);
  } catch {
    // Ignore storage errors in private browsing
  }

  for (const listener of listeners) listener();
};

export const toggleTheme = () => {
  setTheme(currentTheme === "dark" ? "light" : "dark");
};
