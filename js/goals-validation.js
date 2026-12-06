/** Validate one walking target before converting it to its normalized storage unit. */
export function validateWalkingGoal(type, rawTarget, distanceUnit) {
  if (rawTarget.trim() === "") {
    return { isValid: false, error: "Enter a daily walking target." };
  }

  const target = Number(rawTarget);
  if (!Number.isFinite(target) || target <= 0) {
    return { isValid: false, error: "Enter a number greater than zero." };
  }

  if (type === "steps") {
    if (!Number.isInteger(target) || target > 100000) {
      return { isValid: false, error: "Enter a whole step target from 1 to 100,000." };
    }
    return { isValid: true, target };
  }

  if (type === "distance") {
    const maximumDistance = distanceUnit === "km" ? 1000 : distanceUnit === "mi" ? 621.371 : null;
    if (maximumDistance === null) {
      return { isValid: false, error: "Choose kilometres or miles." };
    }
    if (target < 0.1 || target > maximumDistance) {
      return { isValid: false, error: `Enter a distance from 0.1 to ${maximumDistance.toLocaleString()} ${distanceUnit}.` };
    }
    return { isValid: true, target };
  }

  return { isValid: false, error: "Choose steps or distance as your walking goal type." };
}

/** Validate one hydration target and return the entered number for unit conversion. */
export function validateHydrationGoal(rawTarget, unit) {
  if (rawTarget.trim() === "") {
    return { isValid: false, error: "Enter a daily hydration target." };
  }

  const target = Number(rawTarget);
  if (!Number.isFinite(target) || target <= 0) {
    return { isValid: false, error: "Enter a number greater than zero." };
  }

  const maximumAmount = unit === "ml" ? 10000 : unit === "l" ? 10 : null;
  const minimumAmount = unit === "ml" ? 1 : unit === "l" ? 0.1 : null;
  if (maximumAmount === null) {
    return { isValid: false, error: "Choose millilitres or litres." };
  }
  if (target < minimumAmount || target > maximumAmount) {
    return { isValid: false, error: `Enter an amount from ${minimumAmount} to ${maximumAmount.toLocaleString()} ${unit}.` };
  }

  return { isValid: true, target };
}
