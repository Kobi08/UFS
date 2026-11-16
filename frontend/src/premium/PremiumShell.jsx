import { useEffect, useState } from "react";
import PremiumWave from "./PremiumWave.jsx";
import "./premium-foundation.css";

const THEMES = ["light", "dark", "auto"];

function readTheme() {
  try {
    const value = window.localStorage.getItem("uc-mode");
    return THEMES.includes(value) ? value : "light";
  } catch {
    return "light";
  }
}

export default function PremiumShell({ children }) {
  const [calm, setCalm] = useState(() => {
    try {
      return localStorage.getItem("uc-calm") === "true";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.calm = String(calm);
    try {
      localStorage.setItem("uc-calm", String(calm));
    } catch {
      /* optional preference */
    }
  }, [calm]);
  const [themeMode, setThemeMode] = useState(readTheme);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const resolvedTheme =
    themeMode === "auto"
      ? currentHour >= 6 && currentHour < 18
        ? "light"
        : "dark"
      : themeMode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    const interval = window.setInterval(
      () => setCurrentHour(new Date().getHours()),
      60000,
    );
    try {
      window.localStorage.setItem("uc-mode", themeMode);
    } catch {
      // Preference persistence is optional (e.g. private browsing).
    }
    return () => window.clearInterval(interval);
  }, [themeMode, resolvedTheme]);

  return (
    <div className="uc-premium-shell">
      <PremiumWave theme={resolvedTheme} calm={calm} />
      <div className="uc-premium-tools" aria-label="Appearance controls">
        <button
          className="uc-premium-auto"
          aria-pressed={calm}
          onClick={() => setCalm((v) => !v)}
        >
          Calm {calm ? "on" : "off"}
        </button>
        <button
          className="uc-premium-auto"
          type="button"
          aria-pressed={themeMode === "auto"}
          onClick={() =>
            setThemeMode(themeMode === "auto" ? resolvedTheme : "auto")
          }
        >
          Auto theme
        </button>
        <button
          className="uc-premium-theme"
          type="button"
          aria-label={`Switch to ${resolvedTheme === "light" ? "dark" : "light"} theme`}
          onClick={() =>
            setThemeMode(resolvedTheme === "light" ? "dark" : "light")
          }
        >
          {resolvedTheme === "light" ? "☾" : "☀"}
        </button>
      </div>
      <div className="uc-premium-content">{children}</div>
    </div>
  );
}
