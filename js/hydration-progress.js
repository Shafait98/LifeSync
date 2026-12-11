import { isValidDateKey } from "./date.js";

const MAX_ENTRY_MILLILITRES = 5000;

/** Add only valid canonical mL records from the requested local calendar date. */
export function calculateDailyHydrationTotal(records, selectedDate) {
  if (!Array.isArray(records) || !isValidDateKey(selectedDate)) return 0;

  return records.reduce((total, record) => {
    const amount = record?.amountMl;
    const isValidAmount = Number.isInteger(amount)
      && amount >= 1
      && amount <= MAX_ENTRY_MILLILITRES;

    return record?.date === selectedDate && isValidAmount ? total + amount : total;
  }, 0);
}

/** Calculate display and visual progress without changing the recorded total. */
export function calculateHydrationProgress(records, selectedDate, hydrationGoal) {
  const totalMl = calculateDailyHydrationTotal(records, selectedDate);
  const hasIntake = Array.isArray(records) && records.some((record) => (
    record !== null
    && typeof record === "object"
    && record.date === selectedDate
    && Number.isInteger(record.amountMl)
    && record.amountMl >= 1
    && record.amountMl <= MAX_ENTRY_MILLILITRES
  ));

  const result = {
    date: selectedDate,
    totalMl,
    hasIntake,
    hasGoal: false,
    goalMl: null,
    remainingMl: null,
    percentage: null,
    progressValue: 0,
  };

  if (!isValidDateKey(selectedDate)) return { ...result, status: "invalid-date" };
  if (hydrationGoal === null || hydrationGoal === undefined) return { ...result, status: "no-goal" };

  const goalMl = hydrationGoal.targetMillilitres;
  const validGoal = Number.isFinite(goalMl)
    && goalMl > 0
    && ["ml", "l"].includes(hydrationGoal.displayUnit);
  if (!validGoal) return { ...result, status: "invalid-goal" };

  const rawPercentage = (totalMl / goalMl) * 100;
  const percentage = Math.round(rawPercentage * 10) / 10;
  return {
    ...result,
    status: "ready",
    hasGoal: true,
    goalMl,
    remainingMl: Math.max(0, goalMl - totalMl),
    percentage,
    progressValue: Math.min(100, percentage),
    displayUnit: hydrationGoal.displayUnit,
  };
}
