const METERS_PER_KILOMETRE = 1000;
const METERS_PER_MILE = 1609.344;
const MILLILITRES_PER_LITRE = 1000;

/** Convert the user's displayed walking target into the unit stored in Local Storage. */
export function toStoredWalkingGoal(type, displayedTarget, distanceUnit) {
  if (type === "steps") {
    return { type: "steps", targetSteps: displayedTarget };
  }

  const targetMeters = distanceUnit === "km"
    ? displayedTarget * METERS_PER_KILOMETRE
    : displayedTarget * METERS_PER_MILE;

  return { type: "distance", targetMeters, displayUnit: distanceUnit };
}

/** Convert a normalized walking goal back into the unit selected for the form. */
export function toDisplayedWalkingTarget(goal) {
  if (!goal) return "";
  if (goal.type === "steps") return goal.targetSteps;

  const divisor = goal.displayUnit === "km" ? METERS_PER_KILOMETRE : METERS_PER_MILE;
  return goal.targetMeters / divisor;
}

/** Keep the same walking distance when the user switches between km and miles. */
export function convertWalkingDistance(value, fromUnit, toUnit) {
  const targetMeters = fromUnit === "km" ? value * METERS_PER_KILOMETRE : value * METERS_PER_MILE;
  return toUnit === "km" ? targetMeters / METERS_PER_KILOMETRE : targetMeters / METERS_PER_MILE;
}

/** Convert the selected hydration unit into the normalized millilitre value. */
export function toStoredHydrationGoal(displayedTarget, displayUnit) {
  return {
    targetMillilitres: displayUnit === "l" ? displayedTarget * MILLILITRES_PER_LITRE : displayedTarget,
    displayUnit,
  };
}

/** Convert a normalized hydration goal into the value shown by its input. */
export function toDisplayedHydrationTarget(goal) {
  if (!goal) return "";
  return goal.displayUnit === "l"
    ? goal.targetMillilitres / MILLILITRES_PER_LITRE
    : goal.targetMillilitres;
}

/** Keep the same hydration target when the user switches between mL and L. */
export function convertHydrationAmount(value, fromUnit, toUnit) {
  const millilitres = fromUnit === "l" ? value * MILLILITRES_PER_LITRE : value;
  return toUnit === "l" ? millilitres / MILLILITRES_PER_LITRE : millilitres;
}
