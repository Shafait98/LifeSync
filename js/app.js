import { displayCurrentDate } from "./date.js";
import { initializeNavigation } from "./navigation.js";
import { initializeTheme } from "./theme.js";
import { initializeProfileForm } from "./profile-form.js";
import { initializeGoalsForm } from "./goals-form.js";

function initializeApp() {
  initializeTheme();
  initializeNavigation();
  displayCurrentDate();
  initializeProfileForm();
  initializeGoalsForm();
}

initializeApp();
