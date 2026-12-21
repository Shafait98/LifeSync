import { formatDateKey, getLocalDateKey, isValidDateKey } from "./date.js";

const EARLIEST_STUDY_DATE = "2000-01-01";
const SAMPLE_TOTALS = {
  day: { minutes: "195 min", sessions: "4", subjects: "3" },
  week: { minutes: "405 min", sessions: "8", days: "4" },
};

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateToKey(date) {
  return getLocalDateKey(date);
}

function getMondayKey(dateKey) {
  const monday = dateFromKey(dateKey);
  const daysAfterMonday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - daysAfterMonday);
  return dateToKey(monday);
}
//sdsds
function getWeekRangeLabel(dateKey) {
  const monday = dateFromKey(getMondayKey(dateKey));
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  const options = { month: "short", day: "numeric" };
  return `${formatDateKey(dateToKey(monday), options)} – ${formatDateKey(dateToKey(sunday), options)}`;
}

function setVisibleSampleValue(element, value, hasSample) {
  if (element) element.textContent = hasSample ? value : "—";
}

export function initializeStudyInterface() {
  const page = document.getElementById("study");
  if (!page || page.dataset.interfaceInitialized === "true") return;

  const today = getLocalDateKey();
  const selectedDateInput = document.getElementById("study-selected-date");
  const sessionDateInput = document.getElementById("study-session-date");
  const previousDayButton = document.getElementById("study-previous-day");
  const nextDayButton = document.getElementById("study-next-day");
  const selectedDateLabel = document.getElementById("study-selected-date-label");
  const historyDateLabel = document.getElementById("study-history-date");
  const weekRangeLabel = document.getElementById("study-week-range");
  const sampleList = document.getElementById("study-session-list");
  const historyEmpty = document.getElementById("study-history-empty");
  const subjectList = document.getElementById("study-subject-list");
  const subjectEmpty = document.getElementById("study-subject-empty");
  const panel = document.getElementById("study-form-panel");
  const addButton = document.getElementById("study-add-toggle");
  const closeButton = document.getElementById("study-form-close");
  const cancelButton = document.getElementById("study-form-cancel");
  const form = document.getElementById("study-session-form");
  const subjectInput = document.getElementById("study-subject");
  const durationInput = document.getElementById("study-duration");
  const notesInput = document.getElementById("study-notes");
  const submitButton = document.getElementById("study-form-submit");
  const formStatus = document.getElementById("study-form-status");
  const interactionStatus = document.getElementById("study-interaction-status");
  const overviewCaption = document.getElementById("study-overview-caption");
  const daySampleValues = {
    total: document.getElementById("study-sample-total"),
    sessions: document.getElementById("study-sample-sessions"),
    subjects: document.getElementById("study-sample-subjects"),
  };
  const weekSampleValues = {
    total: document.getElementById("study-week-total"),
    sessions: document.getElementById("study-week-sessions"),
    days: document.getElementById("study-week-days"),
  };

  if (
    !selectedDateInput || !sessionDateInput || !previousDayButton || !nextDayButton || !panel || !addButton ||
    !form || !subjectInput || !durationInput || !notesInput || !submitButton || !sampleList || !historyEmpty
  ) return;

  page.dataset.interfaceInitialized = "true";
  selectedDateInput.min = EARLIEST_STUDY_DATE;
  selectedDateInput.max = today;
  sessionDateInput.min = EARLIEST_STUDY_DATE;
  sessionDateInput.max = today;
  selectedDateInput.value = today;
  sessionDateInput.value = today;

  let selectedDate = today;
  let demoSubmissionTimer = null;
  let demoSubmissionPending = false;

  const fields = {
    subject: subjectInput,
    date: sessionDateInput,
    duration: durationInput,
    notes: notesInput,
  };
  const fieldErrors = {
    subject: document.getElementById("study-subject-error"),
    date: document.getElementById("study-session-date-error"),
    duration: document.getElementById("study-duration-error"),
    notes: document.getElementById("study-notes-error"),
  };

  function setStatus(element, message, state = "") {
    if (!element) return;
    element.textContent = message;
    if (state) element.dataset.state = state;
    else delete element.dataset.state;
  }

  function setFieldError(name, message = "") {
    const input = fields[name];
    const error = fieldErrors[name];
    if (!input) return;

    input.setAttribute("aria-invalid", String(Boolean(message)));
    input.closest(".form-field")?.classList.toggle("is-invalid", Boolean(message));
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  }

  function validateForm() {
    const errors = {};
    const subject = subjectInput.value.trim();
    const date = sessionDateInput.value;
    const durationText = durationInput.value.trim();
    const duration = Number(durationText);
    const notes = notesInput.value;

    if (!subject) errors.subject = "Enter a subject or learning topic.";
    else if (subject.length > 100) errors.subject = "Keep the subject to 100 characters or fewer.";

    if (!isValidDateKey(date)) errors.date = "Choose a real study date.";
    else if (date > today) errors.date = "A study session cannot be dated in the future.";

    if (!durationText) errors.duration = "Enter the study duration in whole minutes.";
    else if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
      errors.duration = "Enter a whole number of minutes from 1 to 1,440.";
    }

    if (notes.length > 2000) errors.notes = "Keep notes to 2,000 characters or fewer.";

    Object.keys(fields).forEach((name) => setFieldError(name, errors[name] ?? ""));
    return { isValid: Object.keys(errors).length === 0, firstInvalid: Object.keys(fields).find((name) => errors[name]) };
  }

  function renderSelectedDate() {
    const dateLabel = formatDateKey(selectedDate, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    if (selectedDateLabel) selectedDateLabel.textContent = dateLabel;
    if (historyDateLabel) historyDateLabel.textContent = `Illustrative view for ${dateLabel}`;
    if (weekRangeLabel) weekRangeLabel.textContent = getWeekRangeLabel(selectedDate);

    const hasDailySample = selectedDate === today;
    const hasWeeklySample = getMondayKey(selectedDate) === getMondayKey(today);
    setVisibleSampleValue(daySampleValues.total, SAMPLE_TOTALS.day.minutes, hasDailySample);
    setVisibleSampleValue(daySampleValues.sessions, SAMPLE_TOTALS.day.sessions, hasDailySample);
    setVisibleSampleValue(daySampleValues.subjects, SAMPLE_TOTALS.day.subjects, hasDailySample);
    setVisibleSampleValue(weekSampleValues.total, SAMPLE_TOTALS.week.minutes, hasWeeklySample);
    setVisibleSampleValue(weekSampleValues.sessions, SAMPLE_TOTALS.week.sessions, hasWeeklySample);
    setVisibleSampleValue(weekSampleValues.days, SAMPLE_TOTALS.week.days, hasWeeklySample);

    if (overviewCaption) {
      overviewCaption.textContent = hasDailySample
        ? "Illustrative sample values for today"
        : "No sample values are shown for this date";
    }
    sampleList.hidden = !hasDailySample;
    if (historyEmpty) historyEmpty.hidden = hasDailySample;
    if (subjectList) subjectList.hidden = !hasDailySample;
    if (subjectEmpty) subjectEmpty.hidden = hasDailySample;
    previousDayButton.disabled = selectedDate <= EARLIEST_STUDY_DATE;
    nextDayButton.disabled = selectedDate >= today;

    document.querySelectorAll("[data-study-sample-date]").forEach((timeElement) => {
      timeElement.dateTime = selectedDate;
      timeElement.textContent = dateLabel;
    });
  }

  function setSelectedDate(nextDate) {
    if (!isValidDateKey(nextDate) || nextDate > today) {
      setStatus(interactionStatus, "Choose a real date from January 1, 2000 through today.", "error");
      selectedDateInput.value = selectedDate;
      return;
    }

    selectedDate = nextDate;
    selectedDateInput.value = selectedDate;
    sessionDateInput.value = selectedDate;
    setFieldError("date");
    renderSelectedDate();
    setStatus(interactionStatus, "The preview date changed. Sample values are not saved records.");
  }

  function setFormOpen(isOpen, restoreFocus = false) {
    panel.hidden = !isOpen;
    addButton.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) subjectInput.focus();
    else if (restoreFocus) addButton.focus();
  }

  function resetForm() {
    form.reset();
    sessionDateInput.value = selectedDate;
    Object.keys(fields).forEach((name) => setFieldError(name));
    setStatus(formStatus, "Preview only. No session will be saved in this stage.");
    submitButton.disabled = false;
    submitButton.textContent = "Save Session";
    demoSubmissionPending = false;
    if (demoSubmissionTimer) window.clearTimeout(demoSubmissionTimer);
  }

  function openForm() {
    resetForm();
    setFormOpen(true);
  }

  function closeForm() {
    resetForm();
    setFormOpen(false, true);
  }

  selectedDateInput.addEventListener("change", () => setSelectedDate(selectedDateInput.value));
  previousDayButton.addEventListener("click", () => {
    const previousDay = dateFromKey(selectedDate);
    previousDay.setDate(previousDay.getDate() - 1);
    setSelectedDate(dateToKey(previousDay));
  });
  nextDayButton.addEventListener("click", () => {
    if (selectedDate >= today) return;
    const nextDay = dateFromKey(selectedDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setSelectedDate(dateToKey(nextDay));
  });

  addButton.addEventListener("click", openForm);
  closeButton?.addEventListener("click", closeForm);
  cancelButton?.addEventListener("click", closeForm);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden && panel.contains(document.activeElement)) closeForm();
  });

  form.addEventListener("input", () => {
    if (!demoSubmissionPending) validateForm();
  });
  form.addEventListener("change", () => {
    if (!demoSubmissionPending) validateForm();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (demoSubmissionPending) return;

    const result = validateForm();
    if (!result.isValid) {
      const invalidInput = fields[result.firstInvalid];
      setStatus(formStatus, "Review the highlighted fields before continuing.", "error");
      invalidInput?.focus();
      return;
    }

    demoSubmissionPending = true;
    submitButton.disabled = true;
    submitButton.textContent = "Preview complete";
    setStatus(formStatus, "Demo only: the form is valid, but no study session was saved.");
    demoSubmissionTimer = window.setTimeout(() => {
      demoSubmissionPending = false;
      submitButton.disabled = false;
      submitButton.textContent = "Save Session";
    }, 1400);
  });

  sampleList.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-study-demo-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.studyDemoAction;
    const subject = actionButton.dataset.studySubject;
    const actionLabel = action === "edit" ? "edit" : "delete";
    setStatus(interactionStatus, `Demo only: ${subject} is a sample session. It was not changed or deleted.`);
    actionButton.setAttribute("aria-label", `${actionLabel === "edit" ? "Edit" : "Delete"} sample ${subject} session (demo only)`);
  });

  panel.hidden = true;
  addButton.setAttribute("aria-expanded", "false");
  renderSelectedDate();
}
