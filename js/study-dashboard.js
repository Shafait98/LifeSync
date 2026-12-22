import { formatDateKey, getLocalDateKey } from "./date.js";
import { loadStudySessions } from "./study-data.js";
import { calculateDailyStudyProgress, formatStudyDuration } from "./study-progress.js";

/** Render the Dashboard's independent summary for today's local date. */
export function refreshStudyDashboard() {
  const summary = document.getElementById("study-dashboard-summary");
  const detail = document.getElementById("study-dashboard-detail");
  if (!summary || !detail) return;

  const loaded = loadStudySessions();
  if (loaded.status === "invalid") {
    summary.textContent = "Today's study activity is unavailable because saved Study data could not be read.";
    detail.textContent = "Open Study to review the recovery options.";
    return;
  }

  const today = getLocalDateKey();
  const progress = calculateDailyStudyProgress(loaded.records, today, today);
  if (progress.sessionCount === 0) {
    summary.textContent = "No study sessions have been recorded today.";
    detail.textContent = "Sessions from earlier dates are not included in today's summary.";
    return;
  }

  summary.textContent = `Today's study time: ${formatStudyDuration(progress.totalMinutes)}.`;
  detail.textContent = `${progress.sessionCount} ${progress.sessionCount === 1 ? "session" : "sessions"} recorded for ${formatDateKey(today, { month: "long", day: "numeric" })}.`;
}

export function initializeStudyDashboard() {
  const summary = document.getElementById("study-dashboard-summary");
  if (!summary || summary.dataset.studyDashboardInitialized === "true") return;
  summary.dataset.studyDashboardInitialized = "true";

  window.addEventListener("hashchange", refreshStudyDashboard);
  window.addEventListener("focus", refreshStudyDashboard);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshStudyDashboard();
  });
  refreshStudyDashboard();
}
