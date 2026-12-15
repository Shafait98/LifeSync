import { isValidDateKey } from "./date.js";
import { normalizeTaskRecord } from "./task-validation.js";

/** Calculate daily task counts without changing the provided records. */
export function calculateTaskProgress(records, selectedDate) {
  const emptyResult = {
    date: selectedDate,
    total: 0,
    completed: 0,
    pending: 0,
    percentage: null,
    progressValue: 0,
  };

  if (!isValidDateKey(selectedDate)) return { ...emptyResult, status: "invalid-date" };
  if (!Array.isArray(records)) return { ...emptyResult, status: "invalid-records" };

  const seenIds = new Set();
  const dailyTasks = [];
  for (const record of records) {
    const validTask = normalizeTaskRecord(record);
    if (!validTask || seenIds.has(validTask.id)) continue;
    seenIds.add(validTask.id);
    if (validTask.dueDate === selectedDate) dailyTasks.push(validTask);
  }

  const total = dailyTasks.length;
  const completed = dailyTasks.filter((task) => task.completed).length;
  const pending = total - completed;
  if (total === 0) {
    return { ...emptyResult, status: "empty" };
  }

  const percentage = (completed / total) * 100;
  return {
    date: selectedDate,
    total,
    completed,
    pending,
    percentage,
    progressValue: Math.min(100, percentage),
    status: "ready",
  };
}
