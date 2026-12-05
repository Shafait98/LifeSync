const ACTIVITY_LEVELS = ["", "mostly-sitting", "light", "moderate", "high"];

function isOptionalNumberInRange(value, minimum, maximum) {
  return value === null || (typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum);
}

/** Return field-specific messages so the form can show errors beside inputs. */
export function validateProfile(profile) {
  const errors = {};

  if (typeof profile.displayName !== "string" || !profile.displayName.trim()) {
    errors.displayName = "Enter a name to display.";
  } else if (profile.displayName.trim().length > 60) {
    errors.displayName = "Use 60 characters or fewer.";
  }

  if (profile.age !== null && (!Number.isInteger(profile.age) || !isOptionalNumberInRange(profile.age, 1, 120))) {
    errors.age = "Enter a whole age from 1 to 120, or leave this field empty.";
  }

  const heightBounds = profile.height.unit === "cm" ? [30, 300] : profile.height.unit === "in" ? [12, 120] : null;
  if (!heightBounds || !isOptionalNumberInRange(profile.height.value, ...heightBounds)) {
    errors.height = profile.height.unit === "cm"
      ? "Enter a height from 30 to 300 cm, or leave this field empty."
      : profile.height.unit === "in"
        ? "Enter a height from 12 to 120 in, or leave this field empty."
        : "Choose cm or in for the height unit.";
  }

  const weightBounds = profile.weight.unit === "kg" ? [1, 700] : profile.weight.unit === "lb" ? [1, 1500] : null;
  if (!weightBounds || !isOptionalNumberInRange(profile.weight.value, ...weightBounds)) {
    errors.weight = profile.weight.unit === "kg"
      ? "Enter a weight from 1 to 700 kg, or leave this field empty."
      : profile.weight.unit === "lb"
        ? "Enter a weight from 1 to 1,500 lb, or leave this field empty."
        : "Choose kg or lb for the weight unit.";
  }

  if (!ACTIVITY_LEVELS.includes(profile.activityLevel)) {
    errors.activityLevel = "Choose one of the listed activity levels.";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}
