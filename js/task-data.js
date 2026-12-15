import { hasStorageKey, readStorage, removeStorage, writeStorage } from "./storage.js";
import { isValidDateKey } from "./date.js";
import { normalizeTaskRecord, validateTaskInput } from "./task-validation.js";

export const TASK_STORAGE_KEY = "lifesync:tasks:v1";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeTaskCollection(value) {
  if (!isPlainObject(value) || Object.keys(value).length !== 1 || !Array.isArray(value.records)) return null;

  const records = value.records.map(normalizeTaskRecord);
  if (records.some((record) => record === null)) return null;
  if (new Set(records.map((record) => record.id)).size !== records.length) return null;
  return records;
}

function createTaskId(existingIds) {
  let id;
  do {
    id = globalThis.crypto?.randomUUID?.()
      ?? `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  } while (existingIds.has(id));
  return id;
}

function nextUpdatedTimestamp(previousTimestamp) {
  const previousTime = Date.parse(previousTimestamp);
  return new Date(Math.max(Date.now(), previousTime + 1)).toISOString();
}

function saveRecords(records) {
  if (!records.length) return removeStorage(TASK_STORAGE_KEY);
  return writeStorage(TASK_STORAGE_KEY, { records });
}

/** Load every validated task while preserving a damaged stored payload. */
export function loadTasks() {
  if (!hasStorageKey(TASK_STORAGE_KEY)) return { records: [], status: "empty" };

  const records = normalizeTaskCollection(readStorage(TASK_STORAGE_KEY));
  if (!records) return { records: [], status: "invalid" };
  return { records, status: records.length ? "saved" : "empty" };
}

/** Return tasks whose local due-date key exactly matches the requested date. */
export function getTasksForDate(dueDate) {
  if (!isValidDateKey(dueDate)) return { records: [], status: "invalid-date" };
  const loaded = loadTasks();
  return { ...loaded, records: loaded.records.filter((record) => record.dueDate === dueDate) };
}

/** Create a task with generated identity and timestamps. */
export function createTask(values) {
  const loaded = loadTasks();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const validation = validateTaskInput(values);
  if (!validation.isValid) return { success: false, reason: "invalid-task", errors: validation.errors };

  const now = new Date().toISOString();
  const candidate = normalizeTaskRecord({
    ...validation.task,
    id: createTaskId(new Set(loaded.records.map((task) => task.id))),
    completed: false,
    createdAt: now,
    updatedAt: now,
  });
  if (!candidate) return { success: false, reason: "invalid-task" };

  const records = [...loaded.records, candidate];
  if (!writeStorage(TASK_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, task: candidate, records };
}

/** Update one task by stable ID while keeping its original creation timestamp. */
export function updateTask(taskId, values) {
  const loaded = loadTasks();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const existing = loaded.records.find((task) => task.id === taskId);
  if (!existing) return { success: false, reason: "not-found" };
  const validation = validateTaskInput(values);
  if (!validation.isValid) return { success: false, reason: "invalid-task", errors: validation.errors };

  const task = normalizeTaskRecord({
    ...validation.task,
    id: existing.id,
    completed: existing.completed,
    createdAt: existing.createdAt,
    updatedAt: nextUpdatedTimestamp(existing.updatedAt),
  });
  if (!task) return { success: false, reason: "invalid-task" };

  const records = loaded.records.map((record) => record.id === existing.id ? task : record);
  if (!writeStorage(TASK_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, task, records };
}

/** Change only one task's completion state and update its timestamp. */
export function setTaskCompleted(taskId, completed) {
  const loaded = loadTasks();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };
  if (typeof completed !== "boolean") return { success: false, reason: "invalid-task" };

  const existing = loaded.records.find((task) => task.id === taskId);
  if (!existing) return { success: false, reason: "not-found" };
  if (existing.completed === completed) return { success: true, task: existing, records: loaded.records };

  const task = { ...existing, completed, updatedAt: nextUpdatedTimestamp(existing.updatedAt) };
  const records = loaded.records.map((record) => record.id === existing.id ? task : record);
  if (!writeStorage(TASK_STORAGE_KEY, { records })) return { success: false, reason: "storage-unavailable" };
  return { success: true, task, records };
}

/** Delete exactly one task by ID; leave every other task unchanged. */
export function deleteTask(taskId) {
  const loaded = loadTasks();
  if (loaded.status === "invalid") return { success: false, reason: "invalid-data" };

  const task = loaded.records.find((record) => record.id === taskId);
  if (!task) return { success: false, reason: "not-found" };
  const records = loaded.records.filter((record) => record.id !== taskId);
  if (!saveRecords(records)) return { success: false, reason: "storage-unavailable" };
  return { success: true, task, records };
}

/** Explicit recovery action; callers must confirm before invoking it. */
export function clearTaskData() {
  return removeStorage(TASK_STORAGE_KEY);
}
