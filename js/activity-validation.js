import { getLocalDateKey, isValidDateKey } from "./date.js";
import { distanceToMeters } from "./goal-units.js";

const MAX_STEPS = 100000;
const DISTANCE_LIMITS = {
  km: { minimum: 0.01, maximum: 1000 },
  mi: { minimum: 0.01, maximum: 621.371 },
};

/** Validate raw form values and return the normalized record fields when valid. */
export function validateActivity(values, today = getLocalDateKey()) {
  const errors = {};
  const date = String(values.date ?? "").trim();
  const stepsText = String(values.steps ?? "").trim();
  const distanceText = String(values.distance ?? "").trim();
  let steps = null;
  let distanceMeters = null;
  let distanceUnit = null;

  if (!date) {
    errors.date = "Choose the date for this activity.";
  } else if (!isValidDateKey(date)) {
    errors.date = "Choose a real date from 2000 onward.";
  } else if (date > today) {
    errors.date = "Activity cannot be recorded for a future date.";
  }

  if (stepsText !== "") {
    const enteredSteps = Number(stepsText);
    if (!Number.isInteger(enteredSteps) || enteredSteps < 1 || enteredSteps > MAX_STEPS) {
      errors.steps = "Enter a whole number of steps from 1 to 100,000, or leave this field empty.";
    } else {
      steps = enteredSteps;
    }
  }

  if (distanceText !== "") {
    const enteredDistance = Number(distanceText);
    const limits = DISTANCE_LIMITS[values.distanceUnit];

    if (!limits) {
      errors.distance = "Choose kilometres or miles.";
    } else if (!Number.isFinite(enteredDistance) || enteredDistance < limits.minimum || enteredDistance > limits.maximum) {
      errors.distance = `Enter a distance from ${limits.minimum} to ${limits.maximum.toLocaleString()} ${values.distanceUnit}, or leave this field empty.`;
    } else {
      distanceMeters = distanceToMeters(enteredDistance, values.distanceUnit);
      distanceUnit = values.distanceUnit;
    }
  }

  if (stepsText === "" && distanceText === "") {
    errors.measurements = "Enter steps, distance, or both before saving.";
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    activity: { date, steps, distanceMeters, distanceUnit },
  };
}
