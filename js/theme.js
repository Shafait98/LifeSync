import { readStorage, writeStorage } from "./storage.js";

const THEME_STORAGE_KEY = "lifesync:theme:v1";
const VALID_THEMES = ["light", "dark"];

function applyTheme(theme, toggleButton) {
  document.documentElement.dataset.theme = theme;

  if (toggleButton) {
    const nextTheme = theme === "dark" ? "light" : "dark";
    toggleButton.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    toggleButton.setAttribute("title", `Switch to ${nextTheme} theme`);
  }
}

export function initializeTheme() {
  const toggleButton = document.querySelector("#theme-toggle");
  const systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const savedTheme = readStorage(THEME_STORAGE_KEY);
  const hasSavedTheme = VALID_THEMES.includes(savedTheme);

  applyTheme(hasSavedTheme ? savedTheme : systemTheme, toggleButton);

  if (toggleButton) {
    toggleButton.addEventListener("click", () => {
      const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme, toggleButton);
      writeStorage(THEME_STORAGE_KEY, nextTheme);
    });
  }

  if (!hasSavedTheme && window.matchMedia) {
    const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    systemThemeQuery.addEventListener("change", (event) => {
      if (!VALID_THEMES.includes(readStorage(THEME_STORAGE_KEY))) {
        applyTheme(event.matches ? "dark" : "light", toggleButton);
      }
    });
  }
}
