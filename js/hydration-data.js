import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";
import { isValidHydrationDate, normalizeHydrationRecord } from "./hydration-validation.js";

export const HYDRATION_STORAGE_KEY = "lifesync:hydration:v1";

function sortRecords(records) {
  return [...records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function normalizeCollection(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(value.records)) return null;
  const records = value.records.map(normalizeHydrationRecord);
  if (records.some((record) => record === null)) return null;
  if (records.some((record) => !isValidHydrationDate(record.date))) return null;
  if (new Set(records.map((record) => record.id)).size !== records.length) return null;
  return sortRecords(records);
}

function createRecordId(existingIds) {
  let id;
  do {
    id = globalThis.crypto?.randomUUID?.()
      ?? `hydration-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  } while (existingIds.has(id));
  return id;
}

export function loadHydrationRecords() {
  if (!hasStorageKey(HYDRATION_STORAGE_KEY)) return { records: [], status: "empty" };
  const records = normalizeCollection(readStorage(HYDRATION_STORAGE_KEY));
  if (!records) return { records: [], status: "invalid" };
  return { records, status: records.length ? "saved" : "empty" };
}

export function saveHydrationRecord(intake, recordId = null) {
  const loaded = loadHydrationRecords();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };
  if (!intake || !isValidHydrationDate(intake.date)) return { success: false, reason: "invalid-record" };

  const existing = recordId ? loaded.records.find((record) => record.id === recordId) : null;
  if (recordId && !existing) return { success: false, reason: "not-found" };

  const now = new Date().toISOString();
  const record = normalizeHydrationRecord({
    ...intake,
    id: existing?.id ?? createRecordId(new Set(loaded.records.map((item) => item.id))),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
  if (!record) return { success: false, reason: "invalid-record" };

  const records = sortRecords(existing
    ? loaded.records.map((item) => item.id === existing.id ? record : item)
    : [...loaded.records, record]);
  if (!writeStorage(HYDRATION_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, record, records };
}

export function deleteHydrationRecord(recordId) {
  const loaded = loadHydrationRecords();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };
  const record = loaded.records.find((item) => item.id === recordId);
  if (!record) return { success: false, reason: "not-found" };
  const records = loaded.records.filter((item) => item.id !== recordId);
  const saved = records.length
    ? writeStorage(HYDRATION_STORAGE_KEY, { records })
    : removeStorage(HYDRATION_STORAGE_KEY);
  if (!saved) return { success: false, reason: "storage-unavailable" };
  return { success: true, record, records };
}

/** Explicit recovery only: remove the hydration key and preserve every other setting. */
export function clearHydrationHistory() {
  return removeStorage(HYDRATION_STORAGE_KEY);
}
