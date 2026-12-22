import { formatDateKey, getLocalDateKey, isValidDateKey } from "./date.js";
import {
  clearStudySessions,
  createStudySession,
  deleteStudySession,
  loadStudySessions,
  updateStudySession,
} from "./study-data.js";
import { isValidStudyDate, validateStudySession } from "./study-validation.js";
import { renderStudyHistory } from "./study-history.js";
import {
  calculateDailyStudyProgress,
  calculateSubjectStudyBreakdown,
  calculateWeeklyStudySummary,
  formatStudyDuration,
} from "./study-progress.js";
import { refreshStudyDashboard } from "./study-dashboard.js";

const EARLIEST_STUDY_DATE = "2000-01-01";

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateToKey(date) {
  return getLocalDateKey(date);
}

function renderStudyAnalytics(records, selectedDate, storageIsInvalid) {
  const dailyTime = document.getElementById("study-total-time");
  const dailySessions = document.getElementById("study-session-count");
  const dailySubjects = document.getElementById("study-subject-count");
  const dailyCaption = document.getElementById("study-overview-caption");
  const subjectList = document.getElementById("study-subject-list");
  const subjectEmpty = document.getElementById("study-subject-empty");
  const weekRange = document.getElementById("study-week-range");
  const weekTime = document.getElementById("study-week-total");
  const weekSessions = document.getElementById("study-week-sessions");
  const weekDays = document.getElementById("study-week-days");
  const weekDistribution = document.getElementById("study-week-distribution");

  if (storageIsInvalid) {
    if (dailyTime) dailyTime.textContent = "Unavailable";
    if (dailySessions) dailySessions.textContent = "Unavailable";
    if (dailySubjects) dailySubjects.textContent = "Unavailable";
    if (dailyCaption) dailyCaption.textContent = "Saved Study data needs recovery.";
    if (subjectList) subjectList.replaceChildren();
    if (subjectList) subjectList.hidden = true;
    if (subjectEmpty) {
      subjectEmpty.textContent = "Subject totals are unavailable until the saved Study data is recovered.";
      subjectEmpty.hidden = false;
    }
    if (weekRange) weekRange.textContent = "Weekly totals unavailable";
    if (weekTime) weekTime.textContent = "Unavailable";
    if (weekSessions) weekSessions.textContent = "Unavailable";
    if (weekDays) weekDays.textContent = "Unavailable";
    if (weekDistribution) weekDistribution.replaceChildren();
    return;
  }

  const today = getLocalDateKey();
  const daily = calculateDailyStudyProgress(records, selectedDate, today);
  const subjects = calculateSubjectStudyBreakdown(records, selectedDate, today);
  const weekly = calculateWeeklyStudySummary(records, selectedDate, today);
  if (dailyTime) dailyTime.textContent = daily.formattedDuration;
  if (dailySessions) dailySessions.textContent = String(daily.sessionCount);
  if (dailySubjects) dailySubjects.textContent = String(daily.distinctSubjectCount);
  if (dailyCaption) dailyCaption.textContent = `For ${formatDateKey(selectedDate)}.`;

  if (subjectList) {
    subjectList.replaceChildren(...subjects.map((subject) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = subject.subject;
      const details = document.createElement("strong");
      details.textContent = `${formatStudyDuration(subject.totalMinutes)} · ${subject.sessionCount} ${subject.sessionCount === 1 ? "session" : "sessions"}`;
      item.append(name, details);
      return item;
    }));
    subjectList.hidden = subjects.length === 0;
  }
  if (subjectEmpty) {
    subjectEmpty.textContent = "No subjects studied on this date yet.";
    subjectEmpty.hidden = subjects.length > 0;
  }

  if (weekRange) {
    const dateOptions = { month: "short", day: "numeric", year: "numeric" };
    weekRange.textContent = `${formatDateKey(weekly.weekStart, dateOptions)} – ${formatDateKey(weekly.weekEnd, dateOptions)}`;
  }
  if (weekTime) weekTime.textContent = formatStudyDuration(weekly.totalMinutes);
  if (weekSessions) weekSessions.textContent = String(weekly.sessionCount);
  if (weekDays) weekDays.textContent = String(weekly.daysStudied);
  if (weekDistribution) {
    const largestDay = Math.max(0, ...weekly.dailyTotals.map((day) => day.totalMinutes));
    weekDistribution.replaceChildren(...weekly.dailyTotals.map((day) => {
      const item = document.createElement("li");
      const [year, month, dateNumber] = day.date.split("-").map(Number);
      const date = new Date(year, month - 1, dateNumber, 12);
      const dayName = new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date);
      const label = document.createElement("span");
      label.className = "study-week-day-name";
      label.textContent = dayName;
      const bar = document.createElement("span");
      bar.className = "study-week-bar";
      bar.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.style.width = largestDay > 0 ? `${(day.totalMinutes / largestDay) * 100}%` : "0%";
      bar.append(fill);
      const duration = document.createElement("span");
      duration.className = "study-week-day-duration";
      duration.textContent = formatStudyDuration(day.totalMinutes);
      item.append(label, bar, duration);
      return item;
    }));
  }
}

export function initializeStudyForm() {
  const page = document.getElementById("study");
  const form = document.getElementById("study-session-form");
  const panel = document.getElementById("study-form-panel");
  const addButton = document.getElementById("study-add-toggle");
  const closeButton = document.getElementById("study-form-close");
  const cancelButton = document.getElementById("study-form-cancel");
  const selectedDateInput = document.getElementById("study-selected-date");
  const sessionDateInput = document.getElementById("study-session-date");
  const subjectInput = document.getElementById("study-subject");
  const durationInput = document.getElementById("study-duration");
  const notesInput = document.getElementById("study-notes");
  const submitButton = document.getElementById("study-form-submit");
  const previousDayButton = document.getElementById("study-previous-day");
  const nextDayButton = document.getElementById("study-next-day");
  const sessionList = document.getElementById("study-session-list");
  const formHeading = document.getElementById("study-form-title");
  const pageStatus = document.getElementById("study-interaction-status");
  const formStatus = document.getElementById("study-form-status");
  const recoveryButton = document.getElementById("study-recovery-button");

  if (
    !page || !form || !panel || !addButton || !selectedDateInput || !sessionDateInput || !subjectInput ||
    !durationInput || !notesInput || !submitButton || !sessionList || !formHeading
  ) return;
  if (page.dataset.studyFormInitialized === "true") return;
  page.dataset.studyFormInitialized = "true";

  const today = getLocalDateKey();
  selectedDateInput.min = EARLIEST_STUDY_DATE;
  selectedDateInput.max = today;
  sessionDateInput.min = EARLIEST_STUDY_DATE;
  sessionDateInput.max = today;
  selectedDateInput.value = today;
  sessionDateInput.value = today;

  const fields = {
    subject: subjectInput,
    date: sessionDateInput,
    duration: durationInput,
    notes: notesInput,
  };
  const errors = {
    subject: document.getElementById("study-subject-error"),
    date: document.getElementById("study-session-date-error"),
    duration: document.getElementById("study-duration-error"),
    notes: document.getElementById("study-notes-error"),
  };

  let selectedDate = today;
  let sessions = [];
  let storageIsInvalid = false;
  let editingSessionId = null;
  let isSaving = false;

  function setStatus(element, message, state = "") {
    if (!element) return;
    element.textContent = message;
    if (state) element.dataset.state = state;
    else delete element.dataset.state;
  }

  function setFieldError(name, message = "") {
    const input = fields[name];
    const error = errors[name];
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
      subject: subjectInput.value,
      date: sessionDateInput.value,
      durationMinutes: durationInput.value,
      notes: notesInput.value,
    };
  }

  function updateDateControls() {
    const dateLabel = formatDateKey(selectedDate);
    const selectedDateLabel = document.getElementById("study-selected-date-label");
    if (selectedDateLabel) selectedDateLabel.textContent = dateLabel;
    selectedDateInput.value = selectedDate;
    previousDayButton && (previousDayButton.disabled = selectedDate <= EARLIEST_STUDY_DATE);
    nextDayButton && (nextDayButton.disabled = selectedDate >= today);
  }

  function renderSessions() {
    const loaded = loadStudySessions();
    sessions = loaded.records;
    storageIsInvalid = loaded.status === "invalid";
    const selectedRecords = sessions.filter((session) => session.date === selectedDate);
    renderStudyHistory(selectedRecords, selectedDate, { status: storageIsInvalid ? "invalid" : loaded.status });
    renderStudyAnalytics(sessions, selectedDate, storageIsInvalid);
    if (recoveryButton) recoveryButton.hidden = !storageIsInvalid;
    submitButton.disabled = storageIsInvalid || isSaving;
  }

  function refreshSessions(message = "", state = "") {
    renderSessions();

    if (storageIsInvalid) {
      setStatus(pageStatus, "Saved Study data is unreadable and has not been changed. Use the recovery button to remove only the damaged Study data.", "error");
      setStatus(formStatus, "Saving is blocked until the damaged Study data is recovered.", "error");
    } else if (message) {
      setStatus(pageStatus, message, state);
    }
  }

  function setFormOpen(isOpen, restoreFocus = false) {
    panel.hidden = !isOpen;
    addButton.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) subjectInput.focus();
    else if (restoreFocus) addButton.focus();
  }

  function resetForm() {
    editingSessionId = null;
    form.reset();
    sessionDateInput.value = selectedDate;
    formHeading.textContent = "Add a study session";
    submitButton.textContent = "Save Session";
    clearFieldErrors();
    submitButton.disabled = storageIsInvalid || isSaving;
    setStatus(formStatus, storageIsInvalid
      ? "Saving is blocked until the damaged Study data is recovered."
      : "Sessions are saved in this browser only.", storageIsInvalid ? "error" : "");
  }

  function openNewSessionForm() {
    resetForm();
    setFormOpen(true);
  }

  function openEditSessionForm(session) {
    editingSessionId = session.id;
    subjectInput.value = session.subject;
    sessionDateInput.value = session.date;
    durationInput.value = String(session.durationMinutes);
    notesInput.value = session.notes;
    formHeading.textContent = "Edit study session";
    submitButton.textContent = "Save changes";
    clearFieldErrors();
    setStatus(formStatus, `Editing the ${session.subject} session from ${formatDateKey(session.date)}.`);
    setFormOpen(true);
  }

  function validateForm(showErrors = false) {
    const result = validateStudySession(currentFormValues(), today);
    if (showErrors) {
      Object.keys(fields).forEach((name) => setFieldError(name, result.errors[name] ?? ""));
    }
    return result;
  }

  function handleOperationFailure(result) {
    if (result.reason === "invalid-data") {
      refreshSessions();
      return;
    }
    if (result.reason === "invalid-session") {
      Object.keys(fields).forEach((name) => setFieldError(name, result.errors?.[name] ?? ""));
      setStatus(formStatus, "Review the highlighted fields and try again.", "error");
      return;
    }
    if (result.reason === "not-found") {
      refreshSessions("That study session is no longer available. The history has been refreshed.", "error");
      return;
    }
    setStatus(formStatus, "The study session could not be saved. Check browser storage and try again.", "error");
  }

  function setSelectedDate(date, announce = true) {
    if (!isValidStudyDate(date, today)) {
      selectedDateInput.value = selectedDate;
      setStatus(pageStatus, "Choose a real date from January 1, 2000 through today.", "error");
      return;
    }

    selectedDate = date;
    updateDateControls();
    renderSessions();
    if (announce) setStatus(pageStatus, `Showing study sessions for ${formatDateKey(selectedDate)}.`);
  }

  selectedDateInput.addEventListener("change", () => setSelectedDate(selectedDateInput.value));
  previousDayButton?.addEventListener("click", () => {
    const previousDay = dateFromKey(selectedDate);
    previousDay.setDate(previousDay.getDate() - 1);
    setSelectedDate(dateToKey(previousDay));
  });
  nextDayButton?.addEventListener("click", () => {
    if (selectedDate >= today) return;
    const nextDay = dateFromKey(selectedDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setSelectedDate(dateToKey(nextDay));
  });

  addButton.addEventListener("click", openNewSessionForm);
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

  form.addEventListener("input", () => {
    if (!storageIsInvalid) validateForm(true);
  });
  form.addEventListener("change", () => {
    if (!storageIsInvalid) validateForm(true);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isSaving) return;
    if (storageIsInvalid) {
      setStatus(formStatus, "Recover the damaged Study data before saving a session.", "error");
      return;
    }

    const validation = validateForm(true);
    if (!validation.isValid) {
      const firstInvalid = Object.keys(fields).find((name) => validation.errors[name]);
      if (firstInvalid) fields[firstInvalid].focus();
      setStatus(formStatus, "Fix the highlighted fields before saving.", "error");
      return;
    }

    isSaving = true;
    submitButton.disabled = true;
    const wasEditing = Boolean(editingSessionId);
    const result = wasEditing
      ? updateStudySession(editingSessionId, validation.session, today)
      : createStudySession(validation.session, today);
    isSaving = false;
    if (!result.success) {
      submitButton.disabled = storageIsInvalid;
      handleOperationFailure(result);
      return;
    }

    const savedSession = result.record;
    selectedDate = savedSession.date;
    updateDateControls();
    sessions = result.records;
    storageIsInvalid = false;
    resetForm();
    renderSessions();
    refreshStudyDashboard();
    setFormOpen(false, true);
    setStatus(pageStatus, `${wasEditing ? "Updated" : "Saved"} the ${savedSession.subject} study session for ${formatDateKey(savedSession.date)}.`, "success");
  });

  sessionList.addEventListener("click", (event) => {
    const actionButton = event.target.closest("button[data-study-action]");
    if (!actionButton || storageIsInvalid) return;
    const session = sessions.find((record) => record.id === actionButton.dataset.sessionId);
    if (!session) return;

    if (actionButton.dataset.studyAction === "edit") {
      openEditSessionForm(session);
      return;
    }

    if (actionButton.dataset.studyAction === "delete") {
      if (!window.confirm(`Delete the ${session.subject} study session from ${formatDateKey(session.date)}?`)) return;
      const result = deleteStudySession(session.id);
      if (!result.success) {
        handleOperationFailure(result);
        return;
      }
      sessions = result.records;
      if (editingSessionId === session.id) {
        resetForm();
        setFormOpen(false);
      }
      renderSessions();
      refreshStudyDashboard();
      setStatus(pageStatus, `Deleted the ${session.subject} study session from ${formatDateKey(session.date)}.`, "success");
      addButton.focus();
    }
  });

  recoveryButton?.addEventListener("click", () => {
    if (!storageIsInvalid) return;
    if (!window.confirm("Clear the unreadable Study data? This removes only the Study Tracker data and leaves all other LifeSync data unchanged.")) return;
    if (!clearStudySessions()) {
      setStatus(pageStatus, "Study data could not be cleared. Check browser storage and try again.", "error");
      return;
    }

    sessions = [];
    storageIsInvalid = false;
    renderSessions();
    refreshStudyDashboard();
    resetForm();
    setStatus(pageStatus, "Damaged Study data was cleared. Other LifeSync data was left unchanged.", "success");
  });

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#study") refreshSessions();
  });
  window.addEventListener("focus", () => refreshSessions());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshSessions();
  });

  panel.hidden = true;
  addButton.setAttribute("aria-expanded", "false");
  updateDateControls();
  refreshSessions();
}
