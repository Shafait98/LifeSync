import { displayCurrentDate } from "./date.js";
import { initializeNavigation } from "./navigation.js";
import { initializeTheme } from "./theme.js";
import { initializeProfileForm } from "./profile-form.js";
import { initializeGoalsForm } from "./goals-form.js";
import { initializeActivityForm } from "./activity-form.js";
import { refreshActivitySummaries } from "./activity-dashboard.js";

function initializeApp() {
  initializeTheme();
  initializeNavigation();
  displayCurrentDate();
  initializeProfileForm();
  initializeGoalsForm();
  initializeActivityForm();
  refreshActivitySummaries();
}

initializeApp();
