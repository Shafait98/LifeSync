import { displayCurrentDate } from "./date.js";
import { initializeNavigation } from "./navigation.js";
import { initializeTheme } from "./theme.js";
import { initializeProfileForm } from "./profile-form.js";
import { initializeGoalsForm } from "./goals-form.js";
import { initializeActivityForm } from "./activity-form.js";
import { initializeHydrationForm } from "./hydration-form.js";
import { initializeHydrationDashboard } from "./hydration-dashboard.js";
import { initializeTaskForm } from "./task-form.js";
import { initializeTaskDashboard } from "./task-dashboard.js";
import { initializeStudyInterface } from "./study-interface.js";

function initializeApp() {
  initializeTheme();
  initializeNavigation();
  displayCurrentDate();
  initializeProfileForm();
  initializeGoalsForm();
  initializeActivityForm();
  initializeHydrationForm();
  initializeHydrationDashboard();
  initializeTaskDashboard();
  initializeTaskForm();
  initializeStudyInterface();
}

initializeApp();
