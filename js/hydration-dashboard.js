import { formatDateKey, getLocalDateKey } from "./date.js";
import { loadGoals } from "./goals-data.js";
import { convertHydrationAmount } from "./goal-units.js";
import { loadHydrationRecords } from "./hydration-data.js";
import { calculateHydrationProgress } from "./hydration-progress.js";

const amountFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
const percentageFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function formatAmount(amountMl, unit) {
  const converted = convertHydrationAmount(amountMl, "ml", unit);
  return `${amountFormatter.format(converted)} ${unit === "l" ? "L" : "mL"}`;
}

function formatGoal(goal, unit) {
  const displayedTarget = convertHydrationAmount(goal.targetMillilitres, "ml", unit);
  return `${amountFormatter.format(displayedTarget)} ${unit === "l" ? "L" : "mL"}`;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function setProgressBar(element, fill, progress, accessibleLabel) {
  if (!element) return;
  const canShowProgress = progress.status === "ready";
  element.hidden = !canShowProgress;
  element.setAttribute("aria-label", accessibleLabel);
  element.setAttribute("aria-valuemin", "0");
  element.setAttribute("aria-valuemax", "100");
  element.setAttribute("aria-valuenow", canShowProgress ? String(progress.progressValue) : "0");

  if (canShowProgress && progress.percentage > 100) {
    element.setAttribute("aria-valuetext", `${percentageFormatter.format(progress.percentage)}% of goal; visual indicator capped at 100%.`);
  } else if (canShowProgress) {
    element.setAttribute("aria-valuetext", `${percentageFormatter.format(progress.percentage)}% of goal.`);
  } else {
    element.removeAttribute("aria-valuetext");
  }

  if (fill) fill.style.width = `${canShowProgress ? progress.progressValue : 0}%`;
}

function getProgressMessage(progress, goalStatus, goal, dateLabel) {
  if (goalStatus === "invalid") return "Hydration goal data is unavailable. Review or reset it in Profile & Goals.";
  if (!goal) return `No goal is set. Configure a personal target in Profile & Goals.${progress.hasIntake ? " Intake for this day is still recorded above." : " No intake is recorded for this day yet."}`;
  if (!progress.hasIntake) return `No intake recorded for ${dateLabel} yet.`;
  if (progress.percentage > 100) return `Goal exceeded. ${percentageFormatter.format(progress.percentage)}% of the daily goal has been recorded.`;
  if (progress.percentage === 100) return "Daily hydration goal reached.";
  return `${percentageFormatter.format(progress.percentage)}% of the daily goal recorded. ${formatAmount(progress.remainingMl, goal.displayUnit)} remaining.`;
}

function renderUnavailablePageSummary(storageStatus, dateLabel) {
  setText("hydration-total-value", "Unavailable");
  setText("hydration-goal-value", "—");
  setText("hydration-remaining-value", "—");
  setText("hydration-completion-value", "—");
  setText("hydration-progress-message", storageStatus === "invalid"
    ? "Saved hydration records could not be read. Clear hydration history to recover them."
    : `Choose a valid date to review hydration progress.`);
  setText("hydration-summary-date", dateLabel);
}

function renderHydrationPage(recordsResult, goalsResult, selectedDate) {
  const dateLabel = selectedDate ? formatDateKey(selectedDate) : "Choose a valid date.";
  const intakeError = recordsResult.status === "invalid";
  const goal = goalsResult.goals.hydration;
  const selectedProgress = calculateHydrationProgress(recordsResult.records, selectedDate, goal);

  setText("hydration-summary-date", dateLabel);
  if (intakeError || selectedProgress.status === "invalid-date") {
    renderUnavailablePageSummary(recordsResult.status, dateLabel);
    setProgressBar(
      document.getElementById("hydration-progress-bar"),
      document.getElementById("hydration-progress-fill"),
      { status: "unavailable" },
      `Hydration progress for ${dateLabel}`,
    );
    return;
  }

  const displayUnit = goal?.displayUnit ?? "ml";
  setText("hydration-total-value", formatAmount(selectedProgress.totalMl, displayUnit));
  const goalUnavailable = goalsResult.status === "invalid";
  setText("hydration-goal-value", goalUnavailable ? "Unavailable" : selectedProgress.hasGoal ? formatGoal(goal, displayUnit) : "Not set");
  setText("hydration-remaining-value", selectedProgress.hasGoal ? formatAmount(selectedProgress.remainingMl, displayUnit) : "—");
  setText("hydration-completion-value", selectedProgress.hasGoal ? `${percentageFormatter.format(selectedProgress.percentage)}%` : "—");
  setText("hydration-progress-message", getProgressMessage(selectedProgress, goalsResult.status, goal, dateLabel));

  const setupLink = document.getElementById("hydration-goal-setup-link");
  if (setupLink) {
    setupLink.hidden = Boolean(selectedProgress.hasGoal) && goalsResult.status !== "invalid";
    setupLink.textContent = goalsResult.status === "invalid" ? "Review Profile & Goals" : "Set a hydration goal";
  }

  setProgressBar(
    document.getElementById("hydration-progress-bar"),
    document.getElementById("hydration-progress-fill"),
    selectedProgress,
    `Hydration goal progress for ${dateLabel}`,
  );
}

function renderDashboardCard(recordsResult, goalsResult) {
  const today = getLocalDateKey();
  const goal = goalsResult.goals.hydration;
  const todayProgress = calculateHydrationProgress(recordsResult.records, today, goal);
  const summary = document.getElementById("hydration-dashboard-summary");
  const note = document.getElementById("hydration-dashboard-note");
  const setupLink = document.getElementById("hydration-dashboard-goal-link");
  const progressBar = document.getElementById("hydration-dashboard-progress");
  const progressFill = document.getElementById("hydration-dashboard-progress-fill");

  if (recordsResult.status === "invalid") {
    if (summary) summary.textContent = "Today's hydration total is unavailable because saved records could not be read.";
    if (note) note.textContent = "Open Hydration to review the recovery options.";
    setProgressBar(progressBar, progressFill, { status: "unavailable" }, "Today's hydration goal progress");
    if (setupLink) setupLink.hidden = true;
    return;
  }

  const displayUnit = goal?.displayUnit ?? "ml";
  if (summary) {
    summary.textContent = todayProgress.hasGoal
      ? `${formatAmount(todayProgress.totalMl, displayUnit)} / ${formatGoal(goal, displayUnit)} recorded today`
      : `${formatAmount(todayProgress.totalMl, displayUnit)} recorded today`;
  }

  if (goalsResult.status === "invalid") {
    if (note) note.textContent = "Goal data is unavailable. Review or reset it in Profile & Goals.";
  } else if (!todayProgress.hasGoal) {
    if (note) note.textContent = todayProgress.hasIntake
      ? "Set a hydration goal to see remaining intake and completion."
      : "No intake recorded today. Set a goal in Profile & Goals to see progress.";
  } else if (!todayProgress.hasIntake) {
    if (note) note.textContent = `${formatAmount(todayProgress.remainingMl, displayUnit)} remaining · no intake recorded today yet.`;
  } else if (todayProgress.percentage > 100) {
    if (note) note.textContent = `${percentageFormatter.format(todayProgress.percentage)}% completed · goal exceeded.`;
  } else {
    if (note) note.textContent = `${percentageFormatter.format(todayProgress.percentage)}% completed · ${formatAmount(todayProgress.remainingMl, displayUnit)} remaining.`;
  }

  if (setupLink) setupLink.hidden = todayProgress.hasGoal && goalsResult.status !== "invalid";
  setProgressBar(progressBar, progressFill, todayProgress, "Today's hydration goal progress");
}

/** Refresh selected-day hydration details and the independent local-today summary. */
export function refreshHydrationViews(selectedDate = document.getElementById("hydration-date")?.value) {
  const recordsResult = loadHydrationRecords();
  const goalsResult = loadGoals();
  const selectedDateInput = document.getElementById("hydration-date");
  const dateToRender = selectedDate ?? selectedDateInput?.value ?? "";

  renderHydrationPage(recordsResult, goalsResult, dateToRender);
  renderDashboardCard(recordsResult, goalsResult);
}

export function initializeHydrationDashboard() {
  const page = document.getElementById("hydration");
  const dateInput = document.getElementById("hydration-date");
  if (!page || !dateInput || page.dataset.progressInitialized === "true") return;
  page.dataset.progressInitialized = "true";

  dateInput.addEventListener("change", () => refreshHydrationViews(dateInput.value));
  window.addEventListener("hashchange", () => refreshHydrationViews(dateInput.value));
  window.addEventListener("focus", () => refreshHydrationViews(dateInput.value));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshHydrationViews(dateInput.value);
  });

  refreshHydrationViews(dateInput.value);
}
