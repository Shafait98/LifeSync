import {
  clearActivityHistory,
  deleteActivityRecord,
  loadActivityRecords,
  saveDailyActivity,
} from "./activity-data.js";
import { formatDateKey, getLocalDateKey } from "./date.js";
import { metersToDistance, convertWalkingDistance } from "./goal-units.js";
import { validateActivity } from "./activity-validation.js";
import { renderActivityHistory, renderDailyActivityRecord } from "./activity-history.js";
import { refreshActivitySummaries } from "./activity-dashboard.js";

const HISTORY_EMPTY_MESSAGE = "Saved daily activity will appear here.";

function initializeActivityForm() {
  const form = document.getElementById("activity-form");
  if (!form || form.dataset.initialized === "true") return;
  form.dataset.initialized = "true";

  const dateInput = document.getElementById("activity-date");
  const stepsInput = document.getElementById("activity-steps");
  const distanceInput = document.getElementById("activity-distance");
  const unitInput = document.getElementById("activity-distance-unit");
  const saveButton = document.getElementById("save-activity-button");
  const clearButton = document.getElementById("clear-activity-history-button");
  const status = document.getElementById("activity-form-status");
  const historyList = document.getElementById("activity-history-list");
  if (!dateInput || !stepsInput || !distanceInput || !unitInput || !saveButton || !status || !historyList) return;

  const today = getLocalDateKey();
  dateInput.max = today;
  dateInput.value = today;
  let selectedUnit = unitInput.value;
  let hasUnreadableData = false;
  let records = [];

  function setStatus(message, state = "") {
    status.textContent = message;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }

  function fieldError(name) {
    const errors = {
      date: document.getElementById("activity-date-error"),
      steps: document.getElementById("activity-steps-error"),
      distance: document.getElementById("activity-distance-error"),
      measurements: document.getElementById("activity-measurements-error"),
    };
    return errors[name];
  }

  function showValidationErrors(errors = {}) {
    const fields = {
      date: dateInput,
      steps: stepsInput,
      distance: distanceInput,
    };
    Object.entries(fields).forEach(([name, input]) => {
      const error = fieldError(name);
      const message = errors[name] ?? "";
      const wrapper = input.closest(".form-field");
      input.setAttribute("aria-invalid", String(Boolean(message)));
      wrapper?.classList.toggle("is-invalid", Boolean(message));
      if (error) {
        error.textContent = message;
        error.hidden = !message;
      }
    });

    const measurementError = fieldError("measurements");
    if (measurementError) {
      measurementError.textContent = errors.measurements ?? "";
      measurementError.hidden = !errors.measurements;
    }
  }

  function activityForDate(date) {
    return records.find((record) => record.date === date) ?? null;
  }

  function renderAll(emptyMessage = HISTORY_EMPTY_MESSAGE) {
    renderDailyActivityRecord(
      activityForDate(dateInput.value),
      dateInput.value,
      hasUnreadableData ? "Saved activity data could not be read. Clear activity history to recover it." : "No activity has been recorded for this date.",
    );
    renderActivityHistory(records, dateInput.value, emptyMessage);
    if (clearButton) clearButton.disabled = records.length === 0 && !hasUnreadableData;
    refreshActivitySummaries(dateInput.value);
  }

  function fillForm(record) {
    stepsInput.value = record?.steps ?? "";
    if (record?.distanceMeters !== null && record?.distanceMeters !== undefined) {
      const unit = record.distanceUnit ?? "km";
      unitInput.value = unit;
      selectedUnit = unit;
      distanceInput.value = String(metersToDistance(record.distanceMeters, unit));
    } else {
      distanceInput.value = "";
      selectedUnit = unitInput.value;
    }
    saveButton.textContent = record ? "Update activity" : "Save activity";
    showValidationErrors({});
    updateSaveAvailability();
  }

  function refreshRecords(message) {
    const loaded = loadActivityRecords();
    hasUnreadableData = loaded.status === "invalid";
    records = loaded.records;
    renderAll(hasUnreadableData
      ? "Activity storage could not be read. Clear activity history to recover and start fresh."
      : HISTORY_EMPTY_MESSAGE);
    if (message) setStatus(message, hasUnreadableData ? "error" : "");
  }

  function currentValues() {
    return {
      date: dateInput.value,
      steps: stepsInput.value,
      distance: distanceInput.value,
      distanceUnit: unitInput.value,
    };
  }

  function updateSaveAvailability() {
    const result = validateActivity(currentValues(), today);
    showValidationErrors(result.errors);
    saveButton.disabled = hasUnreadableData || !result.isValid;
    return result;
  }

  function selectDate(date, message = "") {
    dateInput.value = date;
    fillForm(activityForDate(date));
    renderAll();
    setStatus(message || (activityForDate(date)
      ? "Existing activity loaded. Save changes to update this date."
      : "Choose steps, distance, or both for this date."));
  }

  dateInput.addEventListener("change", () => selectDate(dateInput.value));
  [stepsInput, distanceInput].forEach((input) => input.addEventListener("input", () => {
    updateSaveAvailability();
    setStatus("Review the fields, then save the activity.");
  }));
  unitInput.addEventListener("change", () => {
    if (distanceInput.value !== "") {
      const amount = Number(distanceInput.value);
      const converted = convertWalkingDistance(amount, selectedUnit, unitInput.value);
      if (Number.isFinite(converted)) distanceInput.value = String(converted);
    }
    selectedUnit = unitInput.value;
    updateSaveAvailability();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (hasUnreadableData) {
      setStatus("Clear the unreadable activity history before saving new records.", "error");
      return;
    }
    const result = updateSaveAvailability();
    if (!result.isValid) {
      setStatus("Fix the highlighted fields before saving.", "error");
      const firstInvalid = dateInput.getAttribute("aria-invalid") === "true"
        ? dateInput
        : stepsInput.getAttribute("aria-invalid") === "true" ? stepsInput
          : distanceInput.getAttribute("aria-invalid") === "true" ? distanceInput
            : stepsInput;
      firstInvalid.focus();
      return;
    }

    const saved = saveDailyActivity(result.activity);
    if (!saved.success) {
      if (saved.reason === "invalid-data") {
        refreshRecords("Activity storage is invalid. Clear history to recover before saving.");
      } else {
        setStatus("Activity could not be saved. Check browser storage availability and try again.", "error");
      }
      return;
    }
    records = saved.records;
    hasUnreadableData = false;
    renderAll();
    fillForm(saved.record);
    setStatus(`Activity for ${formatDateKey(saved.record.date)} saved.`, "success");
  });

  historyList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-activity-action]");
    if (!button) return;
    const record = records.find((item) => item.id === button.dataset.recordId);
    if (!record) return;

    if (button.dataset.activityAction === "edit") {
      selectDate(record.date, `Editing activity for ${formatDateKey(record.date)}.`);
      dateInput.focus();
      return;
    }

    if (button.dataset.activityAction === "delete"
      && window.confirm(`Delete the activity record for ${formatDateKey(record.date)}?`)) {
      const result = deleteActivityRecord(record.id);
      if (!result.success) {
        setStatus("The activity record could not be deleted. Please try again.", "error");
        return;
      }
      records = result.records;
      if (dateInput.value === record.date) fillForm(null);
      renderAll();
      setStatus(`Activity for ${formatDateKey(record.date)} deleted.`, "success");
    }
  });

  clearButton?.addEventListener("click", () => {
    if (!window.confirm("Clear all saved activity history? This removes activity records only.")) return;
    if (!clearActivityHistory()) {
      setStatus("Activity history could not be cleared. Please try again.", "error");
      return;
    }
    records = [];
    hasUnreadableData = false;
    fillForm(null);
    renderAll();
    setStatus("Activity history cleared.", "success");
  });

  refreshRecords();
  fillForm(activityForDate(today));
  renderAll();
  setStatus(hasUnreadableData
    ? "Stored activity data could not be read. Clear history to recover."
    : activityForDate(today)
      ? "Today's saved activity is ready to edit."
      : "Choose a date and enter steps, distance, or both.");
}

export { initializeActivityForm };
