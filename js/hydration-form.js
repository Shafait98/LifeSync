import { formatDateKey, getLocalDateKey } from "./date.js";
import { convertHydrationAmount } from "./goal-units.js";

const AMOUNT_RULES = {
  ml: {
    minimum: "1",
    maximum: "5000",
    step: "1",
    inputMode: "numeric",
    helperText: "Enter 1–5,000 whole mL, or choose L for 0.001 L increments.",
  },
  l: {
    minimum: "0.001",
    maximum: "5",
    step: "0.001",
    inputMode: "decimal",
    helperText: "Enter 0.001–5 L in 0.001 L increments. Amounts are converted to whole mL.",
  },
};

/** Set up date and unit presentation without saving or loading hydration data. */
export function initializeHydrationForm() {
  const form = document.getElementById("hydration-intake-form");
  const dateInput = document.getElementById("hydration-date");
  const dateLabel = document.getElementById("hydration-selected-date");
  const summaryDate = document.getElementById("hydration-summary-date");
  const amountInput = document.getElementById("hydration-amount");
  const unitInput = document.getElementById("hydration-unit");
  const amountHelp = document.getElementById("hydration-amount-help");
  const formStatus = document.getElementById("hydration-form-status");

  if (!form || !dateInput || !dateLabel || !summaryDate || !amountInput || !unitInput || !amountHelp || !formStatus) return;
  if (form.dataset.hydrationInitialized === "true") return;
  form.dataset.hydrationInitialized = "true";

  const today = getLocalDateKey();
  dateInput.min = "2000-01-01";
  dateInput.max = today;
  dateInput.value = today;

  function updateSelectedDate() {
    const readableDate = dateInput.value
      ? formatDateKey(dateInput.value)
      : "Choose a date to preview.";
    dateLabel.textContent = readableDate;
    summaryDate.textContent = dateInput.value ? readableDate : "—";
  }

  function applyUnitRules() {
    const rules = AMOUNT_RULES[unitInput.value] ?? AMOUNT_RULES.ml;
    amountInput.min = rules.minimum;
    amountInput.max = rules.maximum;
    amountInput.step = rules.step;
    amountInput.inputMode = rules.inputMode;
    amountHelp.textContent = rules.helperText;
  }

  let selectedUnit = unitInput.value;
  updateSelectedDate();
  applyUnitRules();

  dateInput.addEventListener("change", updateSelectedDate);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    formStatus.textContent = "Saving intake is not available in this interface stage. No hydration data was saved.";
  });

  unitInput.addEventListener("change", () => {
    if (amountInput.value !== "") {
      const amount = Number(amountInput.value);
      const converted = convertHydrationAmount(amount, selectedUnit, unitInput.value);
      if (Number.isFinite(converted)) {
        const digits = unitInput.value === "l" ? 3 : 0;
        amountInput.value = String(Number(converted.toFixed(digits)));
      }
    }

    selectedUnit = unitInput.value;
    applyUnitRules();
  });
}
