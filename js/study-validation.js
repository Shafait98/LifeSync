import { getLocalDateKey, isValidDateKey } from "./date.js";

export const MIN_STUDY_DURATION_MINUTES = 1;
export const MAX_STUDY_DURATION_MINUTES = 1440;
export const MAX_STUDY_SUBJECT_LENGTH = 100;
export const MAX_STUDY_NOTES_LENGTH = 2000;
export const MAX_STUDY_ID_LENGTH = 100;

const STUDY_RECORD_FIELDS = [
  "id",
  "subject",
  "date",
  "durationMinutes",
  "notes",
  "createdAt",
  "updatedAt",
];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidTimestamp(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return false;

  try {
    return new Date(value).toISOString() === value;
  } catch (error) {
    return false;
  }
}

/** Check a real supported local date that is not later than today. */
export function isValidStudyDate(date, today = getLocalDateKey()) {
  return isValidDateKey(date) && isValidDateKey(today) && date <= today;
}

/** Validate form values and return trimmed values ready for a stored record. */
export function validateStudySession(values, today = getLocalDateKey()) {
  const source = isPlainObject(values) ? values : {};
  const errors = {};
  const subjectValue = typeof source.subject === "string" ? source.subject : "";
  const subject = subjectValue.trim();
  const date = typeof source.date === "string" ? source.date.trim() : "";
  const durationText = typeof source.durationMinutes === "number"
    ? String(source.durationMinutes)
    : typeof source.durationMinutes === "string" ? source.durationMinutes.trim() : "";
  const durationMinutes = Number(durationText);
  const notesValue = source.notes == null ? "" : source.notes;
  const notes = typeof notesValue === "string" ? notesValue.trim() : "";

  if (!subject) {
    errors.subject = "Enter a subject or learning topic.";
  } else if (subject.length > MAX_STUDY_SUBJECT_LENGTH) {
    errors.subject = "Keep the subject to 100 characters or fewer.";
  }

  if (!date) {
    errors.date = "Choose a study date.";
  } else if (!isValidDateKey(date)) {
    errors.date = "Choose a real calendar date from January 1, 2000 onward.";
  } else if (date > today) {
    errors.date = "A study session cannot be dated in the future.";
  }

  if (!durationText) {
    errors.duration = "Enter the study duration in whole minutes.";
  } else if (
    !/^\d+$/.test(durationText) ||
    !Number.isSafeInteger(durationMinutes) ||
    durationMinutes < MIN_STUDY_DURATION_MINUTES ||
    durationMinutes > MAX_STUDY_DURATION_MINUTES
  ) {
    errors.duration = "Enter a whole number of minutes from 1 to 1,440.";
  }

  if (typeof notesValue !== "string") {
    errors.notes = "Enter notes as text or leave the field empty.";
  } else if (notes.length > MAX_STUDY_NOTES_LENGTH) {
    errors.notes = "Keep notes to 2,000 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    errors,
    session: { subject, date, durationMinutes, notes },
  };
}

/** Validate a complete stored study session without repairing or dropping fields. */
export function normalizeStudyRecord(value) {
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== STUDY_RECORD_FIELDS.length || keys.some((key) => !STUDY_RECORD_FIELDS.includes(key))) {
    return null;
  }

  if (
    typeof value.id !== "string" ||
    value.id.trim() !== value.id ||
    value.id.length < 1 ||
    value.id.length > MAX_STUDY_ID_LENGTH ||
    typeof value.subject !== "string" ||
    value.subject.trim() !== value.subject ||
    value.subject.length < 1 ||
    value.subject.length > MAX_STUDY_SUBJECT_LENGTH ||
    !isValidStudyDate(value.date) ||
    !Number.isInteger(value.durationMinutes) ||
    value.durationMinutes < MIN_STUDY_DURATION_MINUTES ||
    value.durationMinutes > MAX_STUDY_DURATION_MINUTES ||
    typeof value.notes !== "string" ||
    value.notes.trim() !== value.notes ||
    value.notes.length > MAX_STUDY_NOTES_LENGTH ||
    !isValidTimestamp(value.createdAt) ||
    !isValidTimestamp(value.updatedAt) ||
    Date.parse(value.updatedAt) < Date.parse(value.createdAt)
  ) {
    return null;
  }

  return {
    id: value.id,
    subject: value.subject,
    date: value.date,
    durationMinutes: value.durationMinutes,
    notes: value.notes,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}
