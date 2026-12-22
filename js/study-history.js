import { formatDateKey } from "./date.js";

function createStudySessionItem(session) {
  const item = document.createElement("li");
  item.className = "study-session-card";
  item.dataset.sessionId = session.id;

  const content = document.createElement("div");
  content.className = "study-session-content";

  const title = document.createElement("div");
  title.className = "study-session-title";
  const subject = document.createElement("h4");
  subject.textContent = session.subject;
  const duration = document.createElement("strong");
  duration.textContent = `${session.durationMinutes} min`;
  title.append(subject, duration);
  content.append(title);

  if (session.notes) {
    const notes = document.createElement("p");
    notes.className = "study-session-notes";
    notes.textContent = session.notes;
    content.append(notes);
  }

  const date = document.createElement("time");
  date.className = "study-session-date";
  date.dateTime = session.date;
  date.textContent = formatDateKey(session.date);
  content.append(date);

  const actions = document.createElement("div");
  actions.className = "study-session-actions";
  for (const action of ["edit", "delete"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-secondary";
    button.dataset.studyAction = action;
    button.dataset.sessionId = session.id;
    button.textContent = action === "edit" ? "Edit" : "Delete";
    button.setAttribute(
      "aria-label",
      `${action === "edit" ? "Edit" : "Delete"} ${session.subject} session from ${formatDateKey(session.date)}`,
    );
    actions.append(button);
  }

  item.append(content, actions);
  return item;
}

/** Render saved sessions for the selected date or a clear empty/recovery state. */
export function renderStudyHistory(records, selectedDate, options = {}) {
  const list = document.getElementById("study-session-list");
  const emptyMessage = document.getElementById("study-history-empty");
  const dateLabel = document.getElementById("study-history-date");
  const recoveryButton = document.getElementById("study-recovery-button");
  if (!list || !emptyMessage) return;

  const selectedDateLabel = formatDateKey(selectedDate);
  if (dateLabel) dateLabel.textContent = selectedDateLabel;
  const isInvalid = options.status === "invalid";
  const visibleRecords = isInvalid ? [] : records.filter((session) => session.date === selectedDate);
  list.replaceChildren(...visibleRecords.map(createStudySessionItem));
  list.hidden = visibleRecords.length === 0;
  emptyMessage.hidden = visibleRecords.length > 0;
  if (recoveryButton) recoveryButton.hidden = !isInvalid;

  if (isInvalid) {
    emptyMessage.textContent = "Saved study data could not be read. The original data has been preserved. Use the recovery button to remove only the damaged Study data.";
  } else if (visibleRecords.length === 0) {
    emptyMessage.textContent = `No study sessions are recorded for ${selectedDateLabel}. Add a session to get started.`;
  }
}
