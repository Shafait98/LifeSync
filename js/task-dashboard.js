import { getLocalDateKey, formatDateKey } from "./date.js";
import { loadTasks } from "./task-data.js";
import { calculateTaskProgress } from "./task-progress.js";

const percentageFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

function setTaskDashboardProgress(progress) {
  const bar = document.getElementById("task-dashboard-progress");
  const fill = document.getElementById("task-dashboard-progress-fill");
  if (!bar) return;

  const canShowProgress = progress.status === "ready";
  bar.hidden = !canShowProgress;
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", canShowProgress ? String(progress.progressValue) : "0");
  if (canShowProgress) {
    bar.setAttribute("aria-valuetext", `${percentageFormatter.format(progress.percentage)}% complete; ${progress.completed} of ${progress.total} tasks.`);
  } else {
    bar.removeAttribute("aria-valuetext");
  }
  if (fill) fill.style.width = `${canShowProgress ? progress.progressValue : 0}%`;
}

/** Refresh only today's compact task overview on the Dashboard. */
export function refreshTaskDashboard() {
  const summary = document.getElementById("task-dashboard-summary");
  const progressText = document.getElementById("task-dashboard-progress-text");
  if (!summary || !progressText) return;

  const today = getLocalDateKey();
  const dateLabel = formatDateKey(today, { month: "long", day: "numeric" });
  const loaded = loadTasks();
  if (loaded.status === "invalid") {
    summary.textContent = "Today's task counts are unavailable because saved task data could not be read.";
    progressText.textContent = "Open Tasks to review the recovery options.";
    setTaskDashboardProgress({ status: "unavailable" });
    return;
  }

  const progress = calculateTaskProgress(loaded.records, today);
  if (progress.status === "empty") {
    summary.textContent = `No tasks due today (${dateLabel}).`;
    progressText.textContent = "Add a task on today's date to see daily completion.";
  } else {
    summary.textContent = `Today's tasks: ${progress.total} total, ${progress.completed} completed, ${progress.pending} pending.`;
    progressText.textContent = `${percentageFormatter.format(progress.percentage)}% complete today.`;
  }
  setTaskDashboardProgress(progress);
}

export function initializeTaskDashboard() {
  const card = document.getElementById("task-dashboard-summary");
  if (!card || card.dataset.taskDashboardInitialized === "true") return;
  card.dataset.taskDashboardInitialized = "true";

  window.addEventListener("hashchange", refreshTaskDashboard);
  window.addEventListener("focus", refreshTaskDashboard);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshTaskDashboard();
  });
  refreshTaskDashboard();
}
