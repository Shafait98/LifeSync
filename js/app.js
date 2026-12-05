import { displayCurrentDate } from "./date.js";
import { initializeNavigation } from "./navigation.js";
import { initializeTheme } from "./theme.js";

function initializeApp() {
  initializeTheme();
  initializeNavigation();
  displayCurrentDate();
}

initializeApp();
