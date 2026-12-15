import { isValidDateKey } from "./date.js";

export const TASK_PRIORITIES = ["low", "medium", "high"];
export const TASK_CATEGORIES = ["personal", "work", "study", "health", "other"];
const TASK_FIELDS = [
  "id",
  "title",
  "description",
  "dueDate",
  "priority",
  "category",
  "completed",
  "createdAt",
  "updatedAt",
];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidTimestamp(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString() === value;
}

/** Validate editable form fields and return their trimmed storage values. */
export function validateTaskInput(values) {
  const errors = {};
  const source = isPlainObject(values) ? values : {};
  const titleInput = typeof source.title === "string" ? source.title : "";
  const descriptionInput = source.description == null
    ? ""
    : typeof source.description === "string" ? source.description : null;
  const dueDate = typeof source.dueDate === "string" ? source.dueDate.trim() : "";
  const title = titleInput.trim();
  const description = descriptionInput?.trim() ?? "";

  if (!title) errors.title = "Enter a task title.";
  else if (title.length > 120) errors.title = "Keep the task title to 120 characters or fewer.";

  if (descriptionInput === null) errors.description = "Enter the description as text.";
  else if (description.length > 1000) errors.description = "Keep the description to 1,000 characters or fewer.";

  if (!isValidDateKey(dueDate)) errors.dueDate = "Choose a real due date.";
  if (!TASK_PRIORITIES.includes(source.priority)) errors.priority = "Choose Low, Medium, or High priority.";
  if (!TASK_CATEGORIES.includes(source.category)) errors.category = "Choose a task category.";

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    errors,
    task: { title, description, dueDate, priority: source.priority, category: source.category },
  };
}

/** Validate a complete stored task without repairing or dropping invalid values. */
export function normalizeTaskRecord(value) {
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== TASK_FIELDS.length || keys.some((key) => !TASK_FIELDS.includes(key))) return null;

  if (
    typeof value.id !== "string" || value.id.trim() !== value.id || value.id.length === 0 || value.id.length > 100 ||
    typeof value.title !== "string" || value.title.trim() !== value.title || value.title.length < 1 || value.title.length > 120 ||
    typeof value.description !== "string" || value.description.trim() !== value.description || value.description.length > 1000 ||
    !isValidDateKey(value.dueDate) ||
    !TASK_PRIORITIES.includes(value.priority) ||
    !TASK_CATEGORIES.includes(value.category) ||
    typeof value.completed !== "boolean" ||
    !isValidTimestamp(value.createdAt) ||
    !isValidTimestamp(value.updatedAt)
  ) return null;

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    dueDate: value.dueDate,
    priority: value.priority,
    category: value.category,
    completed: value.completed,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}
