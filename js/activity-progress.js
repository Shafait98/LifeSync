import { metersToDistance } from "./goal-units.js";

/** Compare one activity measurement with a matching, normalized walking goal. */
export function calculateWalkingProgress(goal, activity) {
  if (!goal) return { status: "no-goal" };

  let target;
  let value;
  let unit;

  if (goal.type === "steps") {
    target = goal.targetSteps;
    unit = "steps";
    if (!Number.isInteger(target) || target <= 0) return { status: "invalid-goal" };
  } else if (goal.type === "distance") {
    target = goal.targetMeters;
    unit = goal.displayUnit;
    if (!Number.isFinite(target) || target <= 0 || !["km", "mi"].includes(unit)) {
      return { status: "invalid-goal" };
    }
  } else {
    return { status: "invalid-goal" };
  }

  if (!activity) {
    return { status: "no-activity", goalType: goal.type, target, unit };
  }

  if (goal.type === "steps") {
    if (activity.steps === null || activity.steps === undefined) {
      return { status: "mismatch", goalType: goal.type, target, unit };
    }
    value = activity.steps;
    if (!Number.isInteger(value) || value < 0) return { status: "invalid-activity", goalType: goal.type, target, unit };
  } else {
    if (activity.distanceMeters === null || activity.distanceMeters === undefined) {
      return { status: "mismatch", goalType: goal.type, target, unit };
    }
    value = activity.distanceMeters;
    if (!Number.isFinite(value) || value < 0) return { status: "invalid-activity", goalType: goal.type, target, unit };
  }

  const percentage = Math.max(0, (value / target) * 100);
  const remaining = Math.max(0, target - value);
  return {
    status: "ready",
    goalType: goal.type,
    target,
    value,
    unit,
    percentage,
    barPercentage: Math.min(100, percentage),
    remaining,
    reached: value >= target,
    exceeded: value > target,
  };
}

/** Format a progress value in steps or in the selected walking goal unit. */
export function formatProgressValue(value, goalType, unit) {
  const displayedValue = goalType === "distance" ? metersToDistance(value, unit) : value;
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: goalType === "steps" ? 0 : 2 })
    .format(displayedValue);
  return goalType === "steps" ? `${formatted} steps` : `${formatted} ${unit}`;
}
