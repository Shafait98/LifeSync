import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";

const GOALS_STORAGE_KEY = "lifesync:goals:v1";

export function createEmptyGoals() {
  return { walking: null, hydration: null };
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeWalkingGoal(value) {
  if (value === null) return null;
  if (!isPlainObject(value)) return undefined;

  if (value.type === "steps") {
    if (!Number.isInteger(value.targetSteps) || value.targetSteps < 1 || value.targetSteps > 100000) {
      return undefined;
    }
    return { type: "steps", targetSteps: value.targetSteps };
  }

  if (value.type === "distance") {
    const maximumMeters = 1000000;
    if (
      typeof value.targetMeters !== "number" ||
      !Number.isFinite(value.targetMeters) ||
      value.targetMeters < 100 ||
      value.targetMeters > maximumMeters ||
      !["km", "mi"].includes(value.displayUnit)
    ) {
      return undefined;
    }
    return { type: "distance", targetMeters: value.targetMeters, displayUnit: value.displayUnit };
  }

  return undefined;
}

function normalizeHydrationGoal(value) {
  if (value === null) return null;
  if (!isPlainObject(value)) return undefined;

  if (
    typeof value.targetMillilitres !== "number" ||
    !Number.isFinite(value.targetMillilitres) ||
    value.targetMillilitres < 1 ||
    value.targetMillilitres > 10000 ||
    !["ml", "l"].includes(value.displayUnit)
  ) {
    return undefined;
  }

  return { targetMillilitres: value.targetMillilitres, displayUnit: value.displayUnit };
}

function normalizeGoals(value) {
  if (!isPlainObject(value)) return null;

  const walking = normalizeWalkingGoal(value.walking ?? null);
  const hydration = normalizeHydrationGoal(value.hydration ?? null);
  if (walking === undefined || hydration === undefined || (!walking && !hydration)) {
    return null;
  }

  return { walking, hydration };
}

/** Return empty goals for a new user and flag invalid saved data for recovery. */
export function loadGoals() {
  if (!hasStorageKey(GOALS_STORAGE_KEY)) {
    return { goals: createEmptyGoals(), status: "empty" };
  }

  const goals = normalizeGoals(readStorage(GOALS_STORAGE_KEY));
  if (!goals) {
    return { goals: createEmptyGoals(), status: "invalid" };
  }

  return { goals, status: "saved" };
}

/** Save normalized goals under their own key without touching profile or theme data. */
export function saveGoals(goals) {
  const normalizedGoals = normalizeGoals(goals);
  if (!normalizedGoals) return false;
  return writeStorage(GOALS_STORAGE_KEY, normalizedGoals);
}

/** Remove only saved wellness goals. */
export function clearGoals() {
  return removeStorage(GOALS_STORAGE_KEY);
}
