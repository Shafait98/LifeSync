import { formatDateKey, getLocalDateKey, isValidDateKey } from "./date.js";

/** Initialize only the Stage 2 Tasks page presentation controls. */
export function initializeTaskInterface() {
  const page = document.getElementById("tasks");
  const addButton = document.getElementById("task-add-toggle");
  const panel = document.getElementById("task-form-panel");
  const titleInput = document.getElementById("task-title");
  const closeButton = document.getElementById("task-form-close");
  const cancelButton = document.getElementById("task-form-cancel");
  const selectedDateInput = document.getElementById("task-selected-date");
  const dueDateInput = document.getElementById("task-due-date");
  const selectedDateLabel = document.getElementById("task-selected-date-label");
  const listDate = document.getElementById("task-list-date");

  if (!page || !addButton || !panel || !titleInput || !selectedDateInput || !dueDateInput) return;
  if (page.dataset.taskInterfaceInitialized === "true") return;
  page.dataset.taskInterfaceInitialized = "true";

  selectedDateInput.value = getLocalDateKey();
  dueDateInput.value = selectedDateInput.value;
  let dueDateWasEdited = false;

  function updateDisplayedDate() {
    const selectedDate = selectedDateInput.value;
    if (!isValidDateKey(selectedDate)) return;

    if (selectedDateLabel) selectedDateLabel.textContent = formatDateKey(selectedDate);
    if (listDate) {
      listDate.dateTime = selectedDate;
      listDate.textContent = formatDateKey(selectedDate, { month: "long", day: "numeric", year: "numeric" });
    }
    if (!dueDateWasEdited) dueDateInput.value = selectedDate;
  }

  function updateExampleDueDates() {
    const today = getLocalDateKey();
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = getLocalDateKey(tomorrowDate);
    const examples = document.querySelectorAll?.("[data-task-example-due]") ?? [];

    examples.forEach((example) => {
      const date = example.dataset.taskExampleDue === "tomorrow" ? tomorrow : today;
      example.dateTime = date;
      example.textContent = `Example due ${formatDateKey(date, { month: "short", day: "numeric", year: "numeric" })}`;
    });
  }

  function setFormOpen(isOpen, restoreFocus = false) {
    panel.hidden = !isOpen;
    addButton.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      dueDateWasEdited = false;
      dueDateInput.value = selectedDateInput.value;
      titleInput.focus();
    } else {
      dueDateWasEdited = false;
      if (restoreFocus) addButton.focus();
    }
  }

  panel.hidden = true;
  addButton.setAttribute("aria-expanded", "false");
  updateDisplayedDate();
  updateExampleDueDates();

  addButton.addEventListener("click", () => setFormOpen(panel.hidden));
  closeButton?.addEventListener("click", () => setFormOpen(false, true));
  cancelButton?.addEventListener("click", () => setFormOpen(false, true));
  selectedDateInput.addEventListener("change", updateDisplayedDate);
  dueDateInput.addEventListener("input", () => { dueDateWasEdited = true; });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden && panel.contains(document.activeElement)) {
      setFormOpen(false, true);
    }
  });
}
