import { getLocalDateKey, isValidDateKey } from "./date.js";
import { normalizeStudyRecord } from "./study-validation.js";

function getValidSessions(records, today = null) {
  if (!Array.isArray(records)) return [];

  const seenIds = new Set();
  return records.flatMap((record) => {
    const recordDate = record?.date;
    const validationDate = isValidDateKey(today) ? today : recordDate;
    const normalizedInput = typeof record?.subject === "string"
      ? { ...record, subject: record.subject.trim() }
      : record;
    const session = normalizeStudyRecord(normalizedInput, validationDate);
    if (!session || (isValidDateKey(today) && session.date > today) || seenIds.has(session.id)) return [];
    seenIds.add(session.id);
    return [session];
  });
}

function localDateFromKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function shiftLocalDate(date, numberOfDays) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + numberOfDays);
  return getLocalDateKey(shifted);
}

function groupSubjects(sessions) {
  const groups = new Map();

  for (const session of sessions) {
    const subject = session.subject.trim();
    const key = subject.toLowerCase();
    const group = groups.get(key) ?? {
      subject,
      totalMinutes: 0,
      sessionCount: 0,
    };
    group.totalMinutes += session.durationMinutes;
    group.sessionCount += 1;
    groups.set(key, group);
  }

  return [...groups.values()].sort((first, second) => {
    if (second.totalMinutes !== first.totalMinutes) return second.totalMinutes - first.totalMinutes;
    const firstKey = first.subject.toLowerCase();
    const secondKey = second.subject.toLowerCase();
    if (firstKey < secondKey) return -1;
    if (firstKey > secondKey) return 1;
    return first.subject < second.subject ? -1 : first.subject > second.subject ? 1 : 0;
  });
}

/** Format whole minutes without converting totals to decimal hours. */
export function formatStudyDuration(totalMinutes) {
  if (!Number.isSafeInteger(totalMinutes) || totalMinutes < 0) return "0 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hourLabel = `${hours} hr${hours === 1 ? "" : "s"}`;
  return minutes === 0 ? hourLabel : `${hourLabel} ${minutes} min`;
}

/** Calculate date-scoped study totals from validated session records. */
export function calculateDailyStudyProgress(records, selectedDate, today = null) {
  const sessions = isValidDateKey(selectedDate)
    ? getValidSessions(records, today).filter((session) => session.date === selectedDate)
    : [];
  const totalMinutes = sessions.reduce((total, session) => total + session.durationMinutes, 0);

  return {
    date: selectedDate,
    totalMinutes,
    formattedDuration: formatStudyDuration(totalMinutes),
    sessionCount: sessions.length,
    distinctSubjectCount: groupSubjects(sessions).length,
  };
}

/** Group one selected date's records by trimmed, case-insensitive subject name. */
export function calculateSubjectStudyBreakdown(records, selectedDate, today = null) {
  if (!isValidDateKey(selectedDate)) return [];
  const sessions = getValidSessions(records, today).filter((session) => session.date === selectedDate);
  return groupSubjects(sessions);
}

/** Calculate a local Monday–Sunday summary with one total for every weekday. */
export function calculateWeeklyStudySummary(records, selectedDate, today = null) {
  if (!isValidDateKey(selectedDate)) {
    return {
      weekStart: null,
      weekEnd: null,
      totalMinutes: 0,
      sessionCount: 0,
      daysStudied: 0,
      dailyTotals: [],
    };
  }

  const selectedDay = localDateFromKey(selectedDate);
  const daysSinceMonday = (selectedDay.getDay() + 6) % 7;
  const weekStart = shiftLocalDate(selectedDay, -daysSinceMonday);
  const weekEnd = shiftLocalDate(localDateFromKey(weekStart), 6);
  const sessions = getValidSessions(records, today).filter((session) => (
    session.date >= weekStart && session.date <= weekEnd
  ));
  const totalsByDate = new Map();

  for (const session of sessions) {
    totalsByDate.set(session.date, (totalsByDate.get(session.date) ?? 0) + session.durationMinutes);
  }

  const dailyTotals = Array.from({ length: 7 }, (_, index) => {
    const date = shiftLocalDate(localDateFromKey(weekStart), index);
    return { date, totalMinutes: totalsByDate.get(date) ?? 0 };
  });

  return {
    weekStart,
    weekEnd,
    totalMinutes: dailyTotals.reduce((total, day) => total + day.totalMinutes, 0),
    sessionCount: sessions.length,
    daysStudied: dailyTotals.filter((day) => day.totalMinutes > 0).length,
    dailyTotals,
  };
}
