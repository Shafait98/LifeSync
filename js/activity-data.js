import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";
import { isValidDateKey } from "./date.js";

const ACTIVITY_STORAGE_KEY = "lifesync:activity:v1";
const MAX_STEPS = 100000;
const MIN_DISTANCE_METERS = 10;
const MAX_DISTANCE_METERS = 1000000;
const DISTANCE_UNITS = ["km", "mi"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidTimestamp(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString() === value;
}

function normalizeActivityRecord(value) {
  if (!isPlainObject(value)) return null;

  const steps = value.steps ?? null;
  const distanceMeters = value.distanceMeters ?? null;
  const distanceUnit = value.distanceMeters === null || value.distanceMeters === undefined
    ? null
    : value.distanceUnit;

  if (
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    value.id.length > 100 ||
    !isValidDateKey(value.date) ||
    (steps !== null && (!Number.isInteger(steps) || steps < 1 || steps > MAX_STEPS)) ||
    (distanceMeters !== null && (
      typeof distanceMeters !== "number" ||
      !Number.isFinite(distanceMeters) ||
      distanceMeters < MIN_DISTANCE_METERS ||
      distanceMeters > MAX_DISTANCE_METERS ||
      !DISTANCE_UNITS.includes(distanceUnit)
    )) ||
    (steps === null && distanceMeters === null) ||
    !isValidTimestamp(value.createdAt) ||
    !isValidTimestamp(value.updatedAt)
  ) {
    return null;
  }

  return {
    id: value.id,
    date: value.date,
    steps,
    distanceMeters,
    distanceUnit,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function sortRecordsByDate(records) {
  return [...records].sort((first, second) => second.date.localeCompare(first.date));
}

function normalizeStoredRecords(value) {
  if (!isPlainObject(value) || !Array.isArray(value.records)) return null;

  const records = value.records.map(normalizeActivityRecord);
  if (records.some((record) => record === null)) return null;

  const recordIds = new Set(records.map((record) => record.id));
  const recordDates = new Set(records.map((record) => record.date));
  if (recordIds.size !== records.length || recordDates.size !== records.length) return null;

  return sortRecordsByDate(records);
}

function createRecordId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `activity-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Load the separate activity collection and flag invalid data without replacing it. */
export function loadActivityRecords() {
  if (!hasStorageKey(ACTIVITY_STORAGE_KEY)) {
    return { records: [], status: "empty" };
  }

  const records = normalizeStoredRecords(readStorage(ACTIVITY_STORAGE_KEY));
  if (!records) {
    return { records: [], status: "invalid" };
  }

  return { records, status: records.length > 0 ? "saved" : "empty" };
}

/** Create a record or update the existing record for the same date. */
export function saveDailyActivity(activity) {
  const loadedData = loadActivityRecords();
  if (loadedData.status === "invalid") {
    return { success: false, reason: "invalid-data" };
  }

  const existingRecord = loadedData.records.find((record) => record.date === activity.date);
  const now = new Date().toISOString();
  const candidate = normalizeActivityRecord({
    ...activity,
    id: existingRecord?.id ?? createRecordId(),
    createdAt: existingRecord?.createdAt ?? now,
    updatedAt: now,
  });

  if (!candidate) {
    return { success: false, reason: "invalid-record" };
  }

  const records = sortRecordsByDate([
    ...loadedData.records.filter((record) => record.date !== activity.date),
    candidate,
  ]);

  if (!writeStorage(ACTIVITY_STORAGE_KEY, { records })) {
    return { success: false, reason: "storage-unavailable" };
  }

  return { success: true, record: candidate, records };
}

/** Delete one activity by its record id without affecting other dates. */
export function deleteActivityRecord(recordId) {
  const loadedData = loadActivityRecords();
  if (loadedData.status === "invalid") return { success: false, reason: "invalid-data" };

  const record = loadedData.records.find((item) => item.id === recordId);
  if (!record) return { success: false, reason: "not-found" };

  const records = loadedData.records.filter((item) => item.id !== recordId);
  const saved = records.length === 0
    ? removeStorage(ACTIVITY_STORAGE_KEY)
    : writeStorage(ACTIVITY_STORAGE_KEY, { records });

  if (!saved) return { success: false, reason: "storage-unavailable" };
  return { success: true, record, records };
}

/** Remove only the activity history key as an explicit corruption recovery action. */
export function clearActivityHistory() {
  return removeStorage(ACTIVITY_STORAGE_KEY);
}
