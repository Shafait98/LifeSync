import {
  clearHydrationHistory,
  deleteHydrationRecord,
  loadHydrationRecords,
  saveHydrationRecord,
} from "./hydration-data.js";
import { formatDateKey, getLocalDateKey } from "./date.js";
import { convertHydrationAmount } from "./goal-units.js";
import { renderHydrationHistory } from "./hydration-history.js";
import { validateHydrationInput } from "./hydration-validation.js";
import { refreshHydrationViews } from "./hydration-dashboard.js";

const UNIT_RULES = {
  ml: { min: "1", max: "5000", step: "1", inputMode: "numeric", help: "Enter 1–5,000 whole mL." },
  l: { min: "0.001", max: "5", step: "0.001", inputMode: "decimal", help: "Enter 0.001–5 L in 0.001 L increments." },
};

export function initializeHydrationForm() {
  const form = document.getElementById("hydration-intake-form");
  const dateInput = document.getElementById("hydration-date");
  const amountInput = document.getElementById("hydration-amount");
  const unitInput = document.getElementById("hydration-unit");
  const saveButton = document.getElementById("add-hydration-button");
  const clearButton = document.getElementById("clear-hydration-history-button");
  const status = document.getElementById("hydration-form-status");
  const amountError = document.getElementById("hydration-amount-error");
  const dateError = document.getElementById("hydration-date-error");
  const dateLabel = document.getElementById("hydration-selected-date");
  const summaryDate = document.getElementById("hydration-summary-date");
  const historyList = document.getElementById("hydration-history-list");
  if (!form || !dateInput || !amountInput || !unitInput || !saveButton || !status || !historyList) return;
  if (form.dataset.hydrationInitialized === "true") return;
  form.dataset.hydrationInitialized = "true";

  const today = getLocalDateKey();
  dateInput.min = "2000-01-01";
  dateInput.max = today;
  dateInput.value = today;
  let records = [];
  let storageIsInvalid = false;
  let editingRecordId = null;
  let lastUnit = unitInput.value;

  function setStatus(message, state = "") {
    status.textContent = message;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }

  function setFieldError(input, errorElement, message) {
    input.setAttribute("aria-invalid", String(Boolean(message)));
    input.closest(".form-field")?.classList.toggle("is-invalid", Boolean(message));
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.hidden = !message;
    }
  }

  function updateDateLabels() {
    const label = dateInput.value ? formatDateKey(dateInput.value) : "Choose a valid date.";
    if (dateLabel) dateLabel.textContent = label;
    if (summaryDate) summaryDate.textContent = label;
  }

  function updateUnitRules() {
    const rules = UNIT_RULES[unitInput.value] ?? UNIT_RULES.ml;
    amountInput.min = rules.min;
    amountInput.max = rules.max;
    amountInput.step = rules.step;
    amountInput.inputMode = rules.inputMode;
    const helper = document.getElementById("hydration-amount-help");
    if (helper) helper.textContent = `${rules.help} Each entry can be at most 5,000 mL.`;
  }

  function refreshHistory(message = "") {
    const loaded = loadHydrationRecords();
    records = loaded.records;
    storageIsInvalid = loaded.status === "invalid";
    renderHydrationHistory(records, dateInput.value, { invalid: storageIsInvalid });
    if (clearButton) {
      clearButton.hidden = records.length === 0 && !storageIsInvalid;
      clearButton.textContent = storageIsInvalid ? "Clear damaged hydration data" : "Clear hydration history";
    }
    saveButton.disabled = storageIsInvalid;
    if (storageIsInvalid) setStatus("Hydration data could not be read. Clear hydration history to recover before saving.", "error");
    else if (message) setStatus(message, "success");
  }

  function currentInputValues() {
    return { date: dateInput.value, amount: amountInput.value, unit: unitInput.value };
  }

  function validateForm() {
    const result = validateHydrationInput(currentInputValues(), today);
    setFieldError(dateInput, dateError, result.errors.date ?? "");
    setFieldError(amountInput, amountError, result.errors.amount ?? result.errors.unit ?? "");
    saveButton.disabled = storageIsInvalid || !result.isValid;
    return result;
  }

  function clearEditingState() {
    editingRecordId = null;
    amountInput.value = "";
    saveButton.textContent = "Add intake";
    setFieldError(amountInput, amountError, "");
    validateForm();
  }

  function selectRecordForEditing(record) {
    editingRecordId = record.id;
    dateInput.value = record.date;
    const unit = record.displayUnit;
    unitInput.value = unit;
    lastUnit = unit;
    amountInput.value = String(convertHydrationAmount(record.amountMl, "ml", unit));
    updateUnitRules();
    updateDateLabels();
    saveButton.textContent = "Save changes";
    validateForm();
    setStatus(`Editing intake recorded ${formatDateKey(record.date)}.`, "");
    amountInput.focus();
  }

  dateInput.addEventListener("change", () => {
    if (editingRecordId) clearEditingState();
    updateDateLabels();
    renderHydrationHistory(records, dateInput.value, { invalid: storageIsInvalid });
    validateForm();
    setStatus("Selected day changed. Add a new intake or edit a saved record.");
    refreshHydrationViews(dateInput.value);
  });

  amountInput.addEventListener("input", validateForm);
  unitInput.addEventListener("change", () => {
    if (amountInput.value !== "") {
      const converted = convertHydrationAmount(Number(amountInput.value), lastUnit, unitInput.value);
      if (Number.isFinite(converted)) {
        amountInput.value = String(Number(converted.toFixed(unitInput.value === "l" ? 3 : 0)));
      }
    }
    lastUnit = unitInput.value;
    updateUnitRules();
    validateForm();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (storageIsInvalid) {
      setStatus("Clear the unreadable hydration data before saving.", "error");
      return;
    }
    const result = validateForm();
    if (!result.isValid) {
      setStatus("Fix the highlighted fields before saving.", "error");
      (result.errors.date ? dateInput : amountInput).focus();
      return;
    }

    const saved = saveHydrationRecord(result.intake, editingRecordId);
    if (!saved.success) {
      if (saved.reason === "invalid-data") {
        refreshHistory();
        refreshHydrationViews(dateInput.value);
      }
      else setStatus("Intake could not be saved. Check browser storage and try again.", "error");
      return;
    }

    const wasEditing = Boolean(editingRecordId);
    editingRecordId = null;
    amountInput.value = "";
    saveButton.textContent = "Add intake";
    refreshHistory(`${wasEditing ? "Intake updated" : "Intake added"}: ${saved.record.amountMl.toLocaleString()} mL for ${formatDateKey(saved.record.date)}.`);
    validateForm();
    refreshHydrationViews(dateInput.value);
  });

  historyList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-hydration-action]");
    if (!button) return;
    const record = records.find((item) => item.id === button.dataset.recordId);
    if (!record) return;

    if (button.dataset.hydrationAction === "edit") {
      selectRecordForEditing(record);
      return;
    }
    if (button.dataset.hydrationAction === "delete"
      && window.confirm(`Delete the ${record.amountMl.toLocaleString()} mL intake from ${formatDateKey(record.date)}?`)) {
      const deleted = deleteHydrationRecord(record.id);
      if (!deleted.success) {
        if (deleted.reason === "invalid-data") {
          refreshHistory();
          refreshHydrationViews(dateInput.value);
        }
        else setStatus("Intake could not be deleted. Please try again.", "error");
        return;
      }
      if (editingRecordId === record.id) clearEditingState();
      refreshHistory(`Intake from ${formatDateKey(record.date)} deleted.`);
      refreshHydrationViews(dateInput.value);
    }
  });

  clearButton?.addEventListener("click", () => {
    const prompt = storageIsInvalid
      ? "Remove the unreadable hydration history? Other LifeSync data will remain untouched."
      : "Clear all hydration history? This removes hydration records only.";
    if (!window.confirm(prompt)) return;
    if (!clearHydrationHistory()) {
      setStatus("Hydration history could not be cleared. Check browser storage and try again.", "error");
      return;
    }
    records = [];
    storageIsInvalid = false;
    editingRecordId = null;
    amountInput.value = "";
    saveButton.textContent = "Add intake";
    renderHydrationHistory(records, dateInput.value);
    clearButton.hidden = true;
    validateForm();
    setStatus("Hydration history cleared. Other LifeSync data was left unchanged.", "success");
    refreshHydrationViews(dateInput.value);
  });

  updateDateLabels();
  updateUnitRules();
  refreshHistory();
  validateForm();
  setStatus(storageIsInvalid
    ? "Hydration data could not be read. Clear history to recover."
    : "Add an intake for the selected day. Each entry is saved separately.");
}
