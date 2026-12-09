import { getLocalDateKey, isValidDateKey } from "./date.js";

export const MIN_HYDRATION_ML = 1;
export const MAX_HYDRATION_ML = 5000;
const DISPLAY_UNITS = ["ml", "l"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidTimestamp(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString() === value;
}

export function validateHydrationInput(values, today = getLocalDateKey()) {
  const errors = {};
  const date = String(values.date ?? "").trim();
  const amountText = String(values.amount ?? "").trim();
  const unit = values.unit;
  let amountMl = null;

  if (!isValidDateKey(date)) errors.date = "Choose a real date from 2000 onward.";
  else if (date > today) errors.date = "Intake cannot be recorded for a future date.";

  if (!DISPLAY_UNITS.includes(unit)) {
    errors.unit = "Choose mL or L.";
  } else if (amountText === "") {
    errors.amount = "Enter an amount of water.";
  } else {
    const amount = Number(amountText);
    const isMillilitres = unit === "ml";
    const decimalMatch = amountText.match(/^(?:\d+(?:\.(\d+))?|\.(\d+))$/);
    const fractionalDigits = decimalMatch?.[1] ?? decimalMatch?.[2] ?? "";
    const validPrecision = isMillilitres
      ? Boolean(decimalMatch) && Number.isInteger(amount)
      : Boolean(decimalMatch) && [...fractionalDigits.slice(3)].every((digit) => digit === "0");
    const maxAmount = isMillilitres ? MAX_HYDRATION_ML : MAX_HYDRATION_ML / 1000;

    if (!Number.isFinite(amount) || !validPrecision || amount <= 0 || amount > maxAmount) {
      errors.amount = isMillilitres
        ? "Enter a whole amount from 1 to 5,000 mL."
        : "Enter an amount from 0.001 to 5 L in 0.001 L increments.";
    } else {
      amountMl = isMillilitres ? amount : Math.round(amount * 1000);
    }
  }

  if (Object.keys(errors).length) return { isValid: false, errors };
  return { isValid: true, errors, intake: { date, amountMl, displayUnit: unit } };
}

export function normalizeHydrationRecord(value) {
  if (!isPlainObject(value)) return null;
  if (
    typeof value.id !== "string" || value.id.length === 0 || value.id.length > 100 ||
    !isValidDateKey(value.date) ||
    !Number.isInteger(value.amountMl) || value.amountMl < MIN_HYDRATION_ML || value.amountMl > MAX_HYDRATION_ML ||
    !DISPLAY_UNITS.includes(value.displayUnit) ||
    !isValidTimestamp(value.createdAt) || !isValidTimestamp(value.updatedAt)
  ) return null;

  return {
    id: value.id,
    date: value.date,
    amountMl: value.amountMl,
    displayUnit: value.displayUnit,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function isValidHydrationDate(date, today = getLocalDateKey()) {
  return isValidDateKey(date) && date <= today;
}
