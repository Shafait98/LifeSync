import { loadActivityRecords } from "./activity-data.js";
import { calculateWalkingProgress, formatProgressValue } from "./activity-progress.js";
import { formatDateKey, getLocalDateKey, isValidDateKey } from "./date.js";
import { loadGoals } from "./goals-data.js";
import { metersToDistance } from "./goal-units.js";
import { renderDailyActivityRecord } from "./activity-history.js";

const numberFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function formatActivityMeasurements(record) {
  const measurements = [];
  if (record?.steps !== null && record?.steps !== undefined) {
    measurements.push(`${numberFormatter.format(record.steps)} steps`);
  }
  if (record?.distanceMeters !== null && record?.distanceMeters !== undefined) {
    const unit = record.distanceUnit ?? "km";
    measurements.push(`${numberFormatter.format(metersToDistance(record.distanceMeters, unit))} ${unit}`);
  }
  return measurements;
}

function getGoalDescription(goal, goalStatus) {
  if (goalStatus === "invalid") return "Saved walking goal could not be read. Review Profile & goals.";
  if (!goal) return "No walking goal set. Choose one in Profile.";
  if (goal.type === "steps") return `Daily goal: ${numberFormatter.format(goal.targetSteps)} steps.`;
  return `Daily goal: ${numberFormatter.format(metersToDistance(goal.targetMeters, goal.displayUnit))} ${goal.displayUnit}.`;
}

function getDashboardActivityMessage(record, progress, activityStatus, goalStatus) {
  if (activityStatus === "invalid") return "Saved activity data could not be read. Review the Activity section.";
  if (!record) {
    return progress.status === "no-goal"
      ? "No activity recorded today."
      : "No activity recorded today. Log a matching measurement to see progress.";
  }

  const measurements = formatActivityMeasurements(record);
  let message = `Today: ${measurements.join(" · ")}.`;
  if (goalStatus === "invalid") return `${message} Progress is unavailable until the saved goal can be read.`;
  if (progress.status === "no-goal") return `${message} Set a walking goal to see progress.`;
  if (progress.status === "mismatch") {
    const needed = progress.goalType === "steps" ? "steps" : "distance";
    return `${message} Progress cannot be calculated yet; record ${needed} to match your goal.`;
  }
  if (progress.status === "ready") {
    const percentage = numberFormatter.format(progress.percentage);
    const targetMessage = progress.exceeded ? "Goal exceeded" : progress.reached ? "Goal reached" : `${percentage}% of goal`;
    const remaining = formatProgressValue(progress.remaining, progress.goalType, progress.unit);
    return `${message} ${targetMessage}. ${remaining} remaining.`;
  }
  return `${message} Progress is unavailable for this activity.`;
}

function renderDashboardSummary(record, progress, activityStatus, goals) {
  const goalSummary = document.getElementById("walking-goal-summary");
  const activitySummary = document.getElementById("activity-dashboard-summary");
  if (goalSummary) goalSummary.textContent = getGoalDescription(goals.walking, goals.status);
  if (activitySummary) {
    activitySummary.textContent = getDashboardActivityMessage(record, progress, activityStatus, goals.status);
    activitySummary.hidden = false;
  }
}

function getProgressMessage(progress, goalStatus, activityStatus, selectedDate) {
  if (progress.status === "invalid-date") return "Choose a valid activity date to see daily progress.";
  if (goalStatus === "invalid") return "The saved walking goal could not be read. Review or reset it in Profile & goals.";
  if (activityStatus === "invalid") return "Saved activity data could not be read. Clear activity history to recover it.";
  if (progress.status === "no-goal") return "Set a walking goal in Profile & goals to see daily progress.";
  if (progress.status === "no-activity") return `No activity recorded for ${formatDateKey(selectedDate)}. Progress is not calculated.`;
  if (progress.status === "mismatch") {
    return progress.goalType === "steps"
      ? "Step progress cannot be calculated from distance alone. Record steps to compare with this goal."
      : "Distance progress cannot be calculated from steps alone. Record distance to compare with this goal.";
  }
  if (progress.status === "invalid-activity") return "This activity value is invalid, so progress cannot be calculated.";

  const percent = `${numberFormatter.format(progress.percentage)}% complete.`;
  if (progress.exceeded) return `Goal exceeded (${percent})`;
  if (progress.reached) return `Target reached (${percent})`;
  return percent;
}

function renderActivityProgressPanel(record, progress, goalStatus, activityStatus, selectedDate, goal) {
  const panel = document.getElementById("daily-goal-progress-panel");
  const targetElement = document.getElementById("daily-goal-target");
  const progressElement = document.getElementById("daily-goal-progress");
  const labelElement = document.getElementById("daily-progress-label");
  const remainingElement = document.getElementById("daily-progress-remaining");
  if (!panel || !progressElement || !labelElement) return;

  panel.hidden = false;
  const validGoal = goalStatus === "saved" && goal;
  if (targetElement) {
    const target = validGoal
      ? goal.type === "steps" ? goal.targetSteps : goal.targetMeters
      : null;
    const goalType = goal?.type;
    const unit = goalType === "steps" ? "steps" : goal?.displayUnit;
    targetElement.textContent = validGoal
      ? `Daily goal: ${formatProgressValue(target, goalType, unit)}`
      : goalStatus === "invalid" ? "Daily goal unavailable." : "No walking goal configured.";
  }

  const canShowProgress = progress.status === "ready" && activityStatus !== "invalid";
  progressElement.hidden = !canShowProgress;
  labelElement.textContent = getProgressMessage(progress, goalStatus, activityStatus, selectedDate);
  if (canShowProgress) {
    progressElement.value = progress.barPercentage;
    progressElement.setAttribute("aria-label", `${numberFormatter.format(progress.barPercentage)} percent of walking goal`);
  } else {
    progressElement.value = 0;
    progressElement.removeAttribute("aria-label");
  }

  if (remainingElement) {
    remainingElement.hidden = !canShowProgress;
    remainingElement.textContent = canShowProgress
      ? `${progress.reached ? "Remaining" : "Still needed"}: ${formatProgressValue(progress.remaining, progress.goalType, progress.unit)}`
      : "";
  }
}

/** Refresh the dashboard's today summary and the selected day's Activity progress. */
export function refreshActivitySummaries(selectedDate = getLocalDateKey()) {
  const activities = loadActivityRecords();
  const goals = loadGoals();
  const today = getLocalDateKey();
  const selectedDateValid = isValidDateKey(selectedDate);
  const dateToSummarize = selectedDateValid ? selectedDate : today;
  const todayRecord = activities.records.find((record) => record.date === today) ?? null;
  const selectedRecord = activities.records.find((record) => record.date === dateToSummarize) ?? null;
  const goal = goals.goals.walking;

  const todayProgress = calculateWalkingProgress(goal, todayRecord);
  renderDashboardSummary(todayRecord, todayProgress, activities.status, goals);

  const selectedProgress = selectedDateValid
    ? calculateWalkingProgress(goal, selectedRecord)
    : { status: "invalid-date" };
  renderActivityProgressPanel(
    selectedRecord,
    selectedProgress,
    goals.status,
    activities.status,
    dateToSummarize,
    goal,
  );

  if (selectedDateValid && dateToSummarize === today) {
    renderDailyActivityRecord(todayRecord, dateToSummarize, activities.status === "invalid"
      ? "Saved activity data could not be read. Clear activity history to recover it."
      : "No activity has been recorded for this date.");
  }
}
