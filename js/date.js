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
