import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";
import { getLocalDateKey, isValidDateKey } from "./date.js";
import { isValidStudyDate, normalizeStudyRecord, validateStudySession } from "./study-validation.js";

export const STUDY_STORAGE_KEY = "lifesync:study:v1";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sortByRecentDate(records) {
  return [...records].sort((first, second) =>
    second.date.localeCompare(first.date) ||
    second.createdAt.localeCompare(first.createdAt) ||
    first.id.localeCompare(second.id));
}

function sortBySelectedDate(records) {
  return [...records].sort((first, second) =>
    second.createdAt.localeCompare(first.createdAt) || first.id.localeCompare(second.id));
}

function normalizeStudyCollection(value) {
  if (!isPlainObject(value) || Object.keys(value).length !== 1 || !Array.isArray(value.records)) return null;

  const records = value.records.map(normalizeStudyRecord);
  if (records.some((record) => record === null)) return null;
  if (new Set(records.map((record) => record.id)).size !== records.length) return null;
  return records;
}

function createSessionId(existingIds) {
  let id;
  do {
    id = globalThis.crypto?.randomUUID?.()
      ?? `study-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  } while (existingIds.has(id));
  return id;
}

function nextUpdatedTimestamp(previousTimestamp) {
  const previousTime = Date.parse(previousTimestamp);
  return new Date(Math.max(Date.now(), previousTime + 1)).toISOString();
}

function writeStudyRecords(records) {
  if (records.length === 0) return removeStorage(STUDY_STORAGE_KEY);
  return writeStorage(STUDY_STORAGE_KEY, { records });
}

/** Load and validate the complete Study collection without changing invalid data. */
export function loadStudySessions() {
  if (!hasStorageKey(STUDY_STORAGE_KEY)) return { records: [], status: "empty" };

  const records = normalizeStudyCollection(readStorage(STUDY_STORAGE_KEY));
  if (!records) return { records: [], status: "invalid" };
  return { records: sortByRecentDate(records), status: records.length > 0 ? "saved" : "empty" };
}

/** Return sessions for one real local date, newest created session first. */
export function getStudySessionsForDate(date, today = getLocalDateKey()) {
  if (!isValidDateKey(date) || !isValidStudyDate(date, today)) {
    return { records: [], status: "invalid-date" };
  }

  const loaded = loadStudySessions();
  return {
    ...loaded,
    records: sortBySelectedDate(loaded.records.filter((session) => session.date === date)),
  };
}

/** Return a bounded list of most recent sessions, newest date first. */
export function getRecentStudySessions(limit = 20) {
  const loaded = loadStudySessions();
  const maximum = Number.isInteger(limit) && limit >= 0 ? limit : 20;
  return { ...loaded, records: loaded.records.slice(0, maximum) };
}

/** Validate and create one independent study session. */
export function createStudySession(values, today = getLocalDateKey()) {
  const loaded = loadStudySessions();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const validation = validateStudySession(values, today);
  if (!validation.isValid) return { success: false, reason: "invalid-session", errors: validation.errors };

  const now = new Date().toISOString();
  const record = normalizeStudyRecord({
    ...validation.session,
    id: createSessionId(new Set(loaded.records.map((session) => session.id))),
    createdAt: now,
    updatedAt: now,
  });
  if (!record) return { success: false, reason: "invalid-session" };

  const records = sortByRecentDate([...loaded.records, record]);
  if (!writeStorage(STUDY_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, record, records };
}

/** Edit exactly one session while retaining its ID and creation timestamp. */
export function updateStudySession(sessionId, values, today = getLocalDateKey()) {
  const loaded = loadStudySessions();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const existing = loaded.records.find((session) => session.id === sessionId);
  if (!existing) return { success: false, reason: "not-found" };

  const validation = validateStudySession(values, today);
  if (!validation.isValid) return { success: false, reason: "invalid-session", errors: validation.errors };

  const record = normalizeStudyRecord({
    ...validation.session,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: nextUpdatedTimestamp(existing.updatedAt),
  });
  if (!record) return { success: false, reason: "invalid-session" };

  const records = sortByRecentDate(loaded.records.map((session) => session.id === existing.id ? record : session));
  if (!writeStorage(STUDY_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, record, records };
}

/** Delete only the requested session ID and leave all other records intact. */
export function deleteStudySession(sessionId) {
  const loaded = loadStudySessions();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const session = loaded.records.find((record) => record.id === sessionId);
  if (!session) return { success: false, reason: "not-found" };
  const records = loaded.records.filter((record) => record.id !== sessionId);
  if (!writeStudyRecords(records)) return { success: false, reason: "storage-unavailable" };
  return { success: true, session, records };
}

/** Remove only the Study key after the caller has explicitly confirmed recovery. */
export function clearStudySessions() {
  return removeStorage(STUDY_STORAGE_KEY);
}
