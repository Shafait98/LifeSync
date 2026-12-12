import { formatDateKey } from "./date.js";
import { convertHydrationAmount } from "./goal-units.js";

const amountFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function createHistoryItem(record, selectedDate) {
  const item = document.createElement("li");
  item.className = "hydration-history-item";
  if (record.date === selectedDate) item.classList.add("is-selected");

  const details = document.createElement("div");
  details.className = "hydration-history-details";
  const amount = document.createElement("strong");
  const displayAmount = convertHydrationAmount(record.amountMl, "ml", record.displayUnit);
  const unitLabel = record.displayUnit === "l" ? "L" : "mL";
  amount.textContent = `${amountFormatter.format(displayAmount)} ${unitLabel}`;
  const meta = document.createElement("span");
  const localTime = timeFormatter.format(new Date(record.createdAt));
  meta.textContent = `${formatDateKey(record.date)} · Logged at ${localTime}`;
  details.append(amount, meta);

  const actions = document.createElement("div");
  actions.className = "hydration-history-actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "button button-secondary";
  edit.dataset.hydrationAction = "edit";
  edit.dataset.recordId = record.id;
  edit.textContent = "Edit";
  edit.setAttribute("aria-label", `Edit ${amount.textContent} intake from ${formatDateKey(record.date)}`);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "button button-secondary";
  remove.dataset.hydrationAction = "delete";
  remove.dataset.recordId = record.id;
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", `Delete ${amount.textContent} intake from ${formatDateKey(record.date)}`);
  actions.append(edit, remove);
  item.append(details, actions);
  return item;
}

export function renderHydrationHistory(records, selectedDate, options = {}) {
  const list = document.getElementById("hydration-history-list");
  const empty = document.getElementById("hydration-history-empty");
  const emptyTitle = document.getElementById("hydration-history-empty-title");
  const emptyMessage = document.getElementById("hydration-history-empty-message");
  if (!list || !empty) return;

  const visibleRecords = records.filter((record) => record.date === selectedDate);
  list.replaceChildren(...visibleRecords.map((record) => createHistoryItem(record, selectedDate)));
  list.hidden = visibleRecords.length === 0;
  empty.hidden = visibleRecords.length > 0;
  if (emptyTitle) emptyTitle.textContent = options.invalid ? "Hydration history needs recovery" : "No water intake recorded";
  if (emptyMessage) emptyMessage.textContent = options.invalid
    ? "Saved hydration data is unreadable. Use Clear hydration history to remove only the damaged hydration data."
    : "Intake records for this day will appear here.";
}
