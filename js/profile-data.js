import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";

const PROFILE_STORAGE_KEY = "lifesync:profile:v1";
const ACTIVITY_LEVELS = ["", "mostly-sitting", "light", "moderate", "high"];

export function createDefaultProfile() {
  return {
    displayName: "",
    age: null,
    height: { value: null, unit: "cm" },
    weight: { value: null, unit: "kg" },
    activityLevel: "",
  };
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeOptionalNumber(value, minimum, maximum) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) {
    return undefined;
  }

  return value;
}

function normalizeStoredProfile(value) {
  if (!isPlainObject(value) || typeof value.displayName !== "string") {
    return null;
  }

  const displayName = value.displayName.trim();
  if (!displayName || displayName.length > 60) {
    return null;
  }

  const age = normalizeOptionalNumber(value.age, 1, 120);
  if (age !== null && (!Number.isInteger(age) || age === undefined)) {
    return null;
  }

  const savedHeight = value.height ?? {};
  const heightUnit = savedHeight.unit ?? "cm";
  const heightRange = heightUnit === "cm" ? [30, 300] : heightUnit === "in" ? [12, 120] : null;
  if (!isPlainObject(savedHeight) || !heightRange) {
    return null;
  }
  const height = normalizeOptionalNumber(savedHeight.value, ...heightRange);
  if (height === undefined) {
    return null;
  }

  const savedWeight = value.weight ?? {};
  const weightUnit = savedWeight.unit ?? "kg";
  const weightRange = weightUnit === "kg" ? [1, 700] : weightUnit === "lb" ? [1, 1500] : null;
  if (!isPlainObject(savedWeight) || !weightRange) {
    return null;
  }
  const weight = normalizeOptionalNumber(savedWeight.value, ...weightRange);
  if (weight === undefined) {
    return null;
  }

  const activityLevel = value.activityLevel ?? "";
  if (!ACTIVITY_LEVELS.includes(activityLevel)) {
    return null;
  }

  return {
    displayName,
    age,
    height: { value: height, unit: heightUnit },
    weight: { value: weight, unit: weightUnit },
    activityLevel,
  };
}

/** Load the profile while distinguishing a new profile from unreadable saved data. */
export function loadProfile() {
  if (!hasStorageKey(PROFILE_STORAGE_KEY)) {
    return { profile: createDefaultProfile(), status: "empty" };
  }

  const savedProfile = readStorage(PROFILE_STORAGE_KEY);
  const profile = normalizeStoredProfile(savedProfile);

  if (!profile) {
    return { profile: createDefaultProfile(), status: "invalid" };
  }

  return { profile, status: "saved" };
}

/** Save only a validated profile object under the profile-specific key. */
export function saveProfile(profile) {
  const normalizedProfile = normalizeStoredProfile(profile);
  if (!normalizedProfile) {
    return false;
  }

  return writeStorage(PROFILE_STORAGE_KEY, normalizedProfile);
}

/** Remove only the profile key, leaving theme and other app data untouched. */
export function clearProfile() {
  return removeStorage(PROFILE_STORAGE_KEY);
}
