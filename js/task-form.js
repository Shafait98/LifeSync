import {
  clearTaskData,
  createTask,
  deleteTask,
  loadTasks,
  setTaskCompleted,
  updateTask,
} from "./task-data.js";
import { formatDateKey, getLocalDateKey, isValidDateKey } from "./date.js";
import { validateTaskInput } from "./task-validation.js";
import { renderTaskList } from "./task-list.js";
import { calculateTaskProgress } from "./task-progress.js";
import { refreshTaskDashboard } from "./task-dashboard.js";

export function initializeTaskForm() {
  const page = document.getElementById("tasks");
  const form = document.getElementById("task-form");
  const panel = document.getElementById("task-form-panel");
  const addButton = document.getElementById("task-add-toggle");
  const closeButton = document.getElementById("task-form-close");
  const cancelButton = document.getElementById("task-form-cancel");
  const titleInput = document.getElementById("task-title");
  const descriptionInput = document.getElementById("task-description");
  const dueDateInput = document.getElementById("task-due-date");
  const priorityInput = document.getElementById("task-priority");
  const categoryInput = document.getElementById("task-category");
  const saveButton = document.getElementById("task-form-save");
  const formHeading = document.getElementById("task-form-title");
  const selectedDateInput = document.getElementById("task-selected-date");
  const selectedDateLabel = document.getElementById("task-selected-date-label");
  const listDate = document.getElementById("task-list-date");
  const searchInput = document.getElementById("task-search");
  const filterGroup = document.querySelector(".task-filter-group");
  const taskList = document.getElementById("task-list");
  const emptyState = document.getElementById("task-list-empty");
  const pageStatus = document.getElementById("task-page-status");
  const formStatus = document.getElementById("task-form-status");
  const recoveryButton = document.getElementById("task-recovery-button");
  const overviewMessage = document.getElementById("task-overview-message");
  const overviewProgress = document.getElementById("task-overview-progress");
  const overviewProgressFill = document.getElementById("task-overview-progress-fill");
  const overviewCountIds = {
    total: "task-overview-total",
    completed: "task-overview-completed",
    pending: "task-overview-pending",
    percentage: "task-overview-percentage",
  };

  if (
    !page || !form || !panel || !addButton || !titleInput || !descriptionInput || !dueDateInput ||
    !priorityInput || !categoryInput || !saveButton || !selectedDateInput || !searchInput || !taskList
  ) return;
  if (page.dataset.taskFormInitialized === "true") return;
  page.dataset.taskFormInitialized = "true";

  const fieldErrors = {
    title: document.getElementById("task-title-error"),
    description: document.getElementById("task-description-error"),
    dueDate: document.getElementById("task-due-date-error"),
    priority: document.getElementById("task-priority-error"),
    category: document.getElementById("task-category-error"),
  };
  const fields = {
    title: titleInput,
    description: descriptionInput,
    dueDate: dueDateInput,
    priority: priorityInput,
    category: categoryInput,
  };

  let records = [];
  let storageIsInvalid = false;
  let editingTaskId = null;
  let selectedFilter = "all";
  let dueDateWasEdited = false;

  function setStatus(element, message, state = "") {
    if (!element) return;
    element.textContent = message;
    if (state) element.dataset.state = state;
    else delete element.dataset.state;
  }

  function setFieldError(name, message = "") {
    const input = fields[name];
    const error = fieldErrors[name];
    input.setAttribute("aria-invalid", String(Boolean(message)));
    input.closest(".form-field")?.classList.toggle("is-invalid", Boolean(message));
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  }

  function clearFieldErrors() {
    Object.keys(fields).forEach((name) => setFieldError(name));
  }

  function currentFormValues() {
    return {
      title: titleInput.value,
      description: descriptionInput.value,
      dueDate: dueDateInput.value,
      priority: priorityInput.value,
      category: categoryInput.value,
    };
  }

  function validateForm(showErrors = false) {
    const result = validateTaskInput(currentFormValues());
    if (showErrors) {
      Object.keys(fields).forEach((name) => setFieldError(name, result.errors[name] ?? ""));
    }
    saveButton.disabled = storageIsInvalid || !result.isValid;
    return result;
  }

  function updateDisplayedDate() {
    const selectedDate = selectedDateInput.value;
    if (!isValidDateKey(selectedDate)) {
      setStatus(pageStatus, "Choose a real date to view tasks.", "error");
      return;
    }

    if (selectedDateLabel) selectedDateLabel.textContent = formatDateKey(selectedDate);
    if (listDate) {
      listDate.dateTime = selectedDate;
      listDate.textContent = formatDateKey(selectedDate, { month: "long", day: "numeric", year: "numeric" });
    }
    if (!editingTaskId && !dueDateWasEdited) {
      dueDateInput.value = selectedDate;
      validateForm(false);
    }
  }

  function renderList() {
    renderTaskList(records, selectedDateInput.value, {
      filter: selectedFilter,
      search: searchInput.value,
      invalid: storageIsInvalid,
    });
    if (recoveryButton) recoveryButton.hidden = !storageIsInvalid;
  }

  function renderOverview() {
    const selectedDate = selectedDateInput.value;
    const dateLabel = isValidDateKey(selectedDate) ? formatDateKey(selectedDate) : "the selected date";
    const progress = calculateTaskProgress(records, selectedDate);
    const isUnavailable = storageIsInvalid || progress.status === "invalid-date" || progress.status === "invalid-records";

    for (const [key, id] of Object.entries(overviewCountIds)) {
      const value = key === "percentage" ? progress.percentage === null ? "—" : `${Math.round(progress.percentage)}%` : progress[key];
      const element = document.getElementById(id);
      if (element) element.textContent = isUnavailable ? "—" : value;
    }

    const canShowProgress = !isUnavailable && progress.status === "ready";
    if (overviewProgress) {
      overviewProgress.hidden = !canShowProgress;
      overviewProgress.setAttribute("aria-valuemin", "0");
      overviewProgress.setAttribute("aria-valuemax", "100");
      overviewProgress.setAttribute("aria-valuenow", canShowProgress ? String(progress.progressValue) : "0");
      if (canShowProgress) {
        overviewProgress.setAttribute("aria-valuetext", `${Math.round(progress.percentage)}% complete; ${progress.completed} of ${progress.total} tasks for ${dateLabel}.`);
      } else {
        overviewProgress.removeAttribute("aria-valuetext");
      }
    }
    if (overviewProgressFill) overviewProgressFill.style.width = `${canShowProgress ? progress.progressValue : 0}%`;

    if (isUnavailable) {
      if (overviewMessage) overviewMessage.textContent = storageIsInvalid
        ? "Task progress is unavailable because saved task data could not be read."
        : "Choose a valid date to view task progress.";
    } else if (progress.status === "empty") {
      if (overviewMessage) overviewMessage.textContent = `No tasks due on ${dateLabel}.`;
    } else if (overviewMessage) {
      overviewMessage.textContent = `${progress.completed} of ${progress.total} tasks completed for ${dateLabel}.`;
    }
  }

  function renderTaskViews() {
    renderList();
    renderOverview();
    refreshTaskDashboard();
  }

  function refreshRecords(message = "") {
    const loaded = loadTasks();
    records = loaded.records;
    storageIsInvalid = loaded.status === "invalid";
    renderTaskViews();
    validateForm(false);

    if (storageIsInvalid) {
      setStatus(pageStatus, "Saved task data could not be read. It has not been changed. Use the recovery button to remove only task data.", "error");
      setStatus(formStatus, "Task saving is blocked until damaged task data is explicitly cleared.", "error");
    } else if (message) {
      setStatus(pageStatus, message, "success");
    }
  }

  function setFormOpen(isOpen, restoreFocus = false) {
    panel.hidden = !isOpen;
    addButton.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) titleInput.focus();
    else if (restoreFocus) addButton.focus();
  }

  function resetForm() {
    editingTaskId = null;
    dueDateWasEdited = false;
    titleInput.value = "";
    descriptionInput.value = "";
    dueDateInput.value = selectedDateInput.value;
    priorityInput.value = "medium";
    categoryInput.value = "personal";
    formHeading.textContent = "Add a task";
    saveButton.textContent = "Save task";
    clearFieldErrors();
    setStatus(formStatus, storageIsInvalid
      ? "Task saving is blocked until damaged task data is explicitly cleared."
      : "Tasks are saved only in this browser.", storageIsInvalid ? "error" : "");
    validateForm(false);
  }

  function openNewTaskForm() {
    resetForm();
    setFormOpen(true);
  }

  function openEditTaskForm(task) {
    editingTaskId = task.id;
    dueDateWasEdited = true;
    titleInput.value = task.title;
    descriptionInput.value = task.description;
    dueDateInput.value = task.dueDate;
    priorityInput.value = task.priority;
    categoryInput.value = task.category;
    formHeading.textContent = "Edit task";
    saveButton.textContent = "Save changes";
    clearFieldErrors();
    setStatus(formStatus, `Editing task: ${task.title}.`);
    validateForm(false);
    setFormOpen(true);
  }

  function handleStorageError(result) {
    if (result.reason === "invalid-data") {
      refreshRecords();
      return true;
    }
    if (result.reason === "invalid-task") {
      Object.keys(fields).forEach((name) => setFieldError(name, result.errors?.[name] ?? ""));
      setStatus(formStatus, "Review the highlighted fields and try again.", "error");
      return true;
    }
    if (result.reason === "not-found") {
      refreshRecords("That task is no longer available. The task list has been refreshed.");
      return true;
    }
    setStatus(formStatus, "The task could not be saved. Check browser storage and try again.", "error");
    return true;
  }

  selectedDateInput.value = getLocalDateKey();
  dueDateInput.value = selectedDateInput.value;
  panel.hidden = true;
  addButton.setAttribute("aria-expanded", "false");
  updateDisplayedDate();
  resetForm();
  refreshRecords();

  addButton.addEventListener("click", openNewTaskForm);
  closeButton?.addEventListener("click", () => {
    resetForm();
    setFormOpen(false, true);
  });
  cancelButton?.addEventListener("click", () => {
    resetForm();
    setFormOpen(false, true);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden && panel.contains(document.activeElement)) {
      resetForm();
      setFormOpen(false, true);
    }
  });

  selectedDateInput.addEventListener("change", () => {
    updateDisplayedDate();
    refreshRecords();
  });

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#tasks") refreshRecords();
  });
  window.addEventListener("focus", () => refreshRecords());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshRecords();
  });

  dueDateInput.addEventListener("input", () => {
    dueDateWasEdited = true;
    validateForm(true);
  });
  form.addEventListener("input", (event) => {
    if (event.target !== dueDateInput) validateForm(true);
  });
  form.addEventListener("change", (event) => {
    if (event.target === priorityInput || event.target === categoryInput) validateForm(true);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (storageIsInvalid) {
      setStatus(formStatus, "Clear the unreadable task data before saving.", "error");
      return;
    }

    const validation = validateForm(true);
    if (!validation.isValid) {
      const firstInvalidName = Object.keys(fields).find((name) => validation.errors[name]);
      if (firstInvalidName) fields[firstInvalidName].focus();
      setStatus(formStatus, "Fix the highlighted fields before saving.", "error");
      return;
    }

    const wasEditing = Boolean(editingTaskId);
    const result = wasEditing
      ? updateTask(editingTaskId, validation.task)
      : createTask(validation.task);
    if (!result.success) {
      handleStorageError(result);
      return;
    }

    records = result.records;
    const savedTask = result.task;
    resetForm();
    setFormOpen(false, true);
    renderTaskViews();
    setStatus(pageStatus, `${wasEditing ? "Task updated" : "Task added"}: ${savedTask.title} (${formatDateKey(savedTask.dueDate)}).`, "success");
  });

  filterGroup?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-task-filter]");
    if (!button) return;
    selectedFilter = button.dataset.taskFilter;
    filterGroup.querySelectorAll("button[data-task-filter]").forEach((filterButton) => {
      const isSelected = filterButton === button;
      filterButton.classList.toggle("is-selected", isSelected);
      filterButton.setAttribute("aria-pressed", String(isSelected));
    });
    renderList();
  });

  searchInput.addEventListener("input", renderList);

  taskList.addEventListener("change", (event) => {
    const checkbox = event.target.closest('input[data-task-action="toggle"]');
    if (!checkbox) return;
    if (storageIsInvalid) {
      refreshRecords();
      return;
    }

    const result = setTaskCompleted(checkbox.dataset.taskId, checkbox.checked);
    if (!result.success) {
      handleStorageError(result);
      return;
    }

    records = result.records;
    renderTaskViews();
    const updatedCheckbox = [...taskList.querySelectorAll('input[data-task-action="toggle"]')]
      .find((input) => input.dataset.taskId === result.task.id);
    updatedCheckbox?.focus();
    setStatus(pageStatus, `Marked ${result.task.title} ${result.task.completed ? "completed" : "pending"}.`, "success");
  });

  taskList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-task-action]");
    if (!button) return;
    const task = records.find((record) => record.id === button.dataset.taskId);
    if (!task) return;

    if (button.dataset.taskAction === "edit") {
      openEditTaskForm(task);
      return;
    }

    if (button.dataset.taskAction === "delete") {
      if (!window.confirm(`Delete task: ${task.title}?`)) return;
      const result = deleteTask(task.id);
      if (!result.success) {
        handleStorageError(result);
        return;
      }

      records = result.records;
      if (editingTaskId === task.id) {
        resetForm();
        setFormOpen(false);
      }
      renderTaskViews();
      addButton.focus();
      setStatus(pageStatus, `Deleted task: ${task.title}.`, "success");
    }
  });

  recoveryButton?.addEventListener("click", () => {
    if (!storageIsInvalid) return;
    if (!window.confirm("Remove the unreadable task data? Profile, goals, activity, hydration, and theme data will remain.")) return;
    if (!clearTaskData()) {
      setStatus(pageStatus, "Task data could not be cleared. Check browser storage and try again.", "error");
      return;
    }

    records = [];
    storageIsInvalid = false;
    recoveryButton.hidden = true;
    resetForm();
    renderTaskViews();
    setStatus(pageStatus, "Damaged task data was cleared. Other LifeSync data was left unchanged.", "success");
  });
}
