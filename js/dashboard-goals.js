import { toDisplayedHydrationTarget, toDisplayedWalkingTarget } from "./goal-units.js";

function formatTarget(value, maximumFractionDigits = 2) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(value);
}

function getWalkingSummary(goal) {
  if (!goal) {
    return "No walking goal set. Choose one in Profile.";
  }

  if (goal.type === "steps") {
    return `Daily goal: ${formatTarget(goal.targetSteps, 0)} steps.`;
  }

  const target = toDisplayedWalkingTarget(goal);
  return `Daily goal: ${formatTarget(target)} ${goal.displayUnit}.`;
}

function getHydrationSummary(goal) {
  if (!goal) {
    return "No hydration goal set. Choose one in Profile & Goals.";
  }

  const target = toDisplayedHydrationTarget(goal);
  const unitLabel = goal.displayUnit === "l" ? "L" : "mL";
  return `Daily goal: ${formatTarget(target)} ${unitLabel}.`;
}

/** Update the concise goal labels shown in the Dashboard overview cards. */
export function renderDashboardGoals(goals, storageStatus = "saved") {
  const walkingSummary = document.querySelector("#walking-goal-summary");
  const hydrationSummary = document.querySelector("#hydration-goal-summary");

  if (storageStatus === "invalid") {
    if (walkingSummary) walkingSummary.textContent = "Saved goal data could not be read. Review your goals in Profile.";
    if (hydrationSummary) hydrationSummary.textContent = "Saved goal data could not be read. Review your goals in Profile.";
    return;
  }

  if (walkingSummary) walkingSummary.textContent = getWalkingSummary(goals.walking);
  if (hydrationSummary) hydrationSummary.textContent = getHydrationSummary(goals.hydration);
}
