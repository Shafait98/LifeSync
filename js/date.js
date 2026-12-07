export function displayCurrentDate() {
  const dateElement = document.querySelector("#current-date");

  if (!dateElement) {
    return;
  }

  const today = new Date();
  const readableDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(today);

  dateElement.textContent = readableDate;
}

/** Return a local calendar date key without converting the date to UTC. */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Check that a YYYY-MM-DD string represents a real calendar date. */
export function isValidDateKey(dateKey) {
  const match = typeof dateKey === "string" ? dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (!match) return false;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (year < 2000 || month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Format a date key in the user's locale while keeping it on its local day. */
export function formatDateKey(dateKey, options = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) {
  if (!isValidDateKey(dateKey)) return dateKey;

  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(undefined, options).format(date);
}
