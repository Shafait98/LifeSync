import { formatDateKey } from "./date.js";
import { metersToDistance } from "./goal-units.js";

const numberFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function formatSteps(steps) {
  return steps === null ? "" : `${numberFormatter.format(steps)} steps`;
}

function formatDistance(record) {
  if (record.distanceMeters === null) return "";
  const unit = record.distanceUnit ?? "km";
  const distance = metersToDistance(record.distanceMeters, unit);
  return `${numberFormatter.format(distance)} ${unit}`;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

export function renderDailyActivityRecord(record, selectedDate, emptyMessage = "No activity has been recorded for this date.") {
  const dateLabel = document.getElementById("daily-activity-date");
  const emptyState = document.getElementById("daily-activity-empty");
  const results = document.getElementById("daily-activity-results");

  if (dateLabel) dateLabel.textContent = selectedDate ? formatDateKey(selectedDate) : "Choose a date to review activity.";
  if (emptyState) {
    emptyState.hidden = Boolean(record);
    emptyState.textContent = emptyMessage;
  }
  if (results) results.hidden = !record;
  if (!record) return;

  setText("daily-steps-result", record.steps === null ? "—" : numberFormatter.format(record.steps));
  setText("daily-distance-result", record.distanceMeters === null ? "—" : formatDistance(record));
}

function createHistoryItem(record, selectedDate) {
  const item = document.createElement("li");
  item.className = "activity-history-item";
  if (record.date === selectedDate) item.classList.add("is-selected");

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "activity-history-edit";
  editButton.dataset.activityAction = "edit";
  editButton.dataset.recordId = record.id;
  editButton.setAttribute("aria-label", `Edit activity for ${formatDateKey(record.date)}`);

  const date = document.createElement("span");
  date.className = "activity-history-date";
  date.textContent = formatDateKey(record.date);
  const summary = document.createElement("span");
  summary.className = "activity-history-summary";
  summary.textContent = [formatSteps(record.steps), formatDistance(record)].filter(Boolean).join(" · ");
  editButton.append(date, summary);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "button button-secondary activity-history-delete";
  deleteButton.dataset.activityAction = "delete";
  deleteButton.dataset.recordId = record.id;
  deleteButton.textContent = "Delete";
  deleteButton.setAttribute("aria-label", `Delete activity for ${formatDateKey(record.date)}`);

  const actions = document.createElement("div");
  actions.className = "activity-history-actions";
  actions.append(deleteButton);
  item.append(editButton, actions);
  return item;
}

export function renderActivityHistory(records, selectedDate, emptyMessage = "Saved daily activity will appear here.") {
  const list = document.getElementById("activity-history-list");
  const emptyState = document.getElementById("activity-history-empty");
  if (!list || !emptyState) return;

  list.replaceChildren(...records.map((record) => createHistoryItem(record, selectedDate)));
  list.hidden = records.length === 0;
  emptyState.hidden = records.length > 0;
  emptyState.textContent = emptyMessage;
}
