import { renderDashboardGoals } from "./dashboard-goals.js";
import { convertHydrationAmount, convertWalkingDistance, toDisplayedHydrationTarget, toDisplayedWalkingTarget, toStoredHydrationGoal, toStoredWalkingGoal } from "./goal-units.js";
import { clearGoals, createEmptyGoals, loadGoals, saveGoals } from "./goals-data.js";
import { validateHydrationGoal, validateWalkingGoal } from "./goals-validation.js";
import { loadProfile } from "./profile-data.js";
import { refreshActivitySummaries } from "./activity-dashboard.js";
import { refreshHydrationViews } from "./hydration-dashboard.js";

const GOAL_FIELDS = {
  walking: { input: "#walking-goal", error: "#walking-goal-error", status: "#walking-goal-status" },
  hydration: { input: "#hydration-goal", error: "#hydration-goal-error", status: "#hydration-goal-status" },
};

function setStatus(element, message, state = "") {
  element.textContent = message;
  if (state) element.dataset.state = state;
  else delete element.dataset.state;
}

function showGoalError(goalType, messageText) {
  const field = GOAL_FIELDS[goalType];
  const input = document.querySelector(field.input);
  const message = document.querySelector(field.error);
  input.setAttribute("aria-invalid", "true");
  input.closest(".form-field").classList.add("is-invalid");
  message.textContent = messageText;
  message.hidden = false;
}

function clearGoalError(goalType) {
  const field = GOAL_FIELDS[goalType];
  const input = document.querySelector(field.input);
  const message = document.querySelector(field.error);
  input.removeAttribute("aria-invalid");
  input.closest(".form-field").classList.remove("is-invalid");
  message.textContent = "";
  message.hidden = true;
}

function setWalkingInputRules(type, unit) {
  const targetInput = document.querySelector("#walking-goal");
  const stepUnit = document.querySelector("#walking-steps-unit");
  const distanceUnit = document.querySelector("#walking-distance-unit");
  const isDistance = type === "distance";

  stepUnit.hidden = isDistance;
  distanceUnit.hidden = !isDistance;
  distanceUnit.disabled = !isDistance;

  if (isDistance) {
    const maximum = unit === "mi" ? 621.371 : 1000;
    targetInput.min = "0.1";
    targetInput.max = String(maximum);
    targetInput.step = "0.1";
    targetInput.inputMode = "decimal";
  } else {
    targetInput.min = "1";
    targetInput.max = "100000";
    targetInput.step = "1";
    targetInput.inputMode = "numeric";
  }
}

function setHydrationInputRules(unit) {
  const targetInput = document.querySelector("#hydration-goal");
  targetInput.min = unit === "l" ? "0.1" : "1";
  targetInput.max = unit === "l" ? "10" : "10000";
  targetInput.step = unit === "l" ? "0.1" : "1";
  targetInput.inputMode = "decimal";
}

function displayWalkingGoal(goal, preferredDistanceUnit) {
  const typeInput = document.querySelector("#walking-goal-type");
  const targetInput = document.querySelector("#walking-goal");
  const distanceUnit = document.querySelector("#walking-distance-unit");

  if (!goal) {
    typeInput.value = "steps";
    targetInput.value = "";
    distanceUnit.value = preferredDistanceUnit;
  } else if (goal.type === "steps") {
    typeInput.value = "steps";
    targetInput.value = String(toDisplayedWalkingTarget(goal));
  } else {
    typeInput.value = "distance";
    distanceUnit.value = goal.displayUnit;
    targetInput.value = String(toDisplayedWalkingTarget(goal));
  }

  setWalkingInputRules(typeInput.value, distanceUnit.value);
}

function displayHydrationGoal(goal, preferredHydrationUnit) {
  const targetInput = document.querySelector("#hydration-goal");
  const unitInput = document.querySelector("#hydration-goal-unit");
  unitInput.value = goal?.displayUnit ?? preferredHydrationUnit;
  targetInput.value = goal ? String(toDisplayedHydrationTarget(goal)) : "";
  setHydrationInputRules(unitInput.value);
}

function displaySavedGoalStatus(goalType, goal) {
  const statusElement = document.querySelector(GOAL_FIELDS[goalType].status);
  if (goal) {
    setStatus(statusElement, "Saved on this device.", "success");
  } else {
    setStatus(statusElement, `No ${goalType} goal saved yet.`);
  }
}

function clearAllGoalErrors() {
  clearGoalError("walking");
  clearGoalError("hydration");
}

function updateGoalSummary(goals, goalType) {
  displaySavedGoalStatus(goalType, goals[goalType]);
  renderDashboardGoals(goals);
}

function getPreferredGoalUnits() {
  const { profile, status } = loadProfile();
  const usesImperialUnits = status === "saved" && profile.height.unit === "in" && profile.weight.unit === "lb";

  return usesImperialUnits
    ? { distance: "mi", hydration: "l" }
    : { distance: "km", hydration: "ml" };
}

function resetGoalInputs(preferredUnits) {
  displayWalkingGoal(null, preferredUnits.distance);
  displayHydrationGoal(null, preferredUnits.hydration);
}

export function initializeGoalsForm() {
  const form = document.querySelector("#goals-form");
  const formStatus = document.querySelector("#goals-form-status");
  const resetButton = document.querySelector("#reset-goals-button");

  if (!form || !formStatus || !resetButton) return;
  if (form.dataset.goalsInitialized === "true") return;
  form.dataset.goalsInitialized = "true";

  const saveButtons = form.querySelectorAll("[data-goal-submit]");
  const loadedGoals = loadGoals();
  const preferredUnits = getPreferredGoalUnits();
  let goals = loadedGoals.goals;
  let hasUnreadableData = loadedGoals.status === "invalid";

  displayWalkingGoal(goals.walking, preferredUnits.distance);
  displayHydrationGoal(goals.hydration, preferredUnits.hydration);
  displaySavedGoalStatus("walking", goals.walking);
  displaySavedGoalStatus("hydration", goals.hydration);
  resetButton.disabled = loadedGoals.status === "empty";

  if (hasUnreadableData) {
    saveButtons.forEach((button) => { button.disabled = true; });
    resetButton.disabled = false;
    setStatus(formStatus, "Saved goal data could not be read and has not been changed. Reset goals before saving new values.", "error");
  } else if (loadedGoals.status === "empty") {
    setStatus(formStatus, "Set either goal or both. Each goal can be saved independently.");
  } else {
    setStatus(formStatus, "Saved goals loaded from this device. You can edit either goal.");
  }

  renderDashboardGoals(goals, loadedGoals.status);

  form.addEventListener("input", (event) => {
    if (event.target.id === "walking-goal") {
      clearGoalError("walking");
      if (goals.walking) setStatus(document.querySelector(GOAL_FIELDS.walking.status), "Unsaved changes.");
    } else if (event.target.id === "hydration-goal") {
      clearGoalError("hydration");
      if (goals.hydration) setStatus(document.querySelector(GOAL_FIELDS.hydration.status), "Unsaved changes.");
    }

    if (!hasUnreadableData) setStatus(formStatus, "Your changes are not saved yet.");
  });

  form.addEventListener("change", (event) => {
    const walkingType = document.querySelector("#walking-goal-type");
    const walkingTarget = document.querySelector("#walking-goal");
    const distanceUnit = document.querySelector("#walking-distance-unit");
    const hydrationTarget = document.querySelector("#hydration-goal");
    const hydrationUnit = document.querySelector("#hydration-goal-unit");

    if (event.target === walkingType) {
      walkingTarget.value = "";
      setWalkingInputRules(walkingType.value, distanceUnit.value);
      clearGoalError("walking");
      setStatus(document.querySelector(GOAL_FIELDS.walking.status), "Enter a target for this goal type.");
    } else if (event.target === distanceUnit) {
      const previousUnit = distanceUnit.dataset.previousUnit ?? (distanceUnit.value === "km" ? "mi" : "km");
      if (walkingTarget.value !== "" && previousUnit !== distanceUnit.value) {
        walkingTarget.value = String(convertWalkingDistance(Number(walkingTarget.value), previousUnit, distanceUnit.value));
      }
      distanceUnit.dataset.previousUnit = distanceUnit.value;
      setWalkingInputRules("distance", distanceUnit.value);
      clearGoalError("walking");
    } else if (event.target === hydrationUnit) {
      const previousUnit = hydrationUnit.dataset.previousUnit ?? (hydrationUnit.value === "ml" ? "l" : "ml");
      if (hydrationTarget.value !== "" && previousUnit !== hydrationUnit.value) {
        hydrationTarget.value = String(convertHydrationAmount(Number(hydrationTarget.value), previousUnit, hydrationUnit.value));
      }
      hydrationUnit.dataset.previousUnit = hydrationUnit.value;
      setHydrationInputRules(hydrationUnit.value);
      clearGoalError("hydration");
    }

    if (!hasUnreadableData) setStatus(formStatus, "Your changes are not saved yet.");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const goalType = event.submitter?.dataset.goalSubmit;

    if (goalType !== "walking" && goalType !== "hydration") return;
    if (hasUnreadableData) {
      setStatus(formStatus, "Reset the unreadable saved goals before saving new values.", "error");
      return;
    }

    let updatedGoal;
    if (goalType === "walking") {
      const walkingType = document.querySelector("#walking-goal-type").value;
      const distanceUnit = document.querySelector("#walking-distance-unit").value;
      const validation = validateWalkingGoal(walkingType, document.querySelector("#walking-goal").value, distanceUnit);

      if (!validation.isValid) {
        showGoalError("walking", validation.error);
        document.querySelector(GOAL_FIELDS.walking.input).focus();
        setStatus(document.querySelector(GOAL_FIELDS.walking.status), "Check the target and try again.", "error");
        setStatus(formStatus, "The walking goal was not saved.", "error");
        return;
      }

      updatedGoal = toStoredWalkingGoal(walkingType, validation.target, distanceUnit);
    } else {
      const hydrationUnit = document.querySelector("#hydration-goal-unit").value;
      const validation = validateHydrationGoal(document.querySelector("#hydration-goal").value, hydrationUnit);

      if (!validation.isValid) {
        showGoalError("hydration", validation.error);
        document.querySelector(GOAL_FIELDS.hydration.input).focus();
        setStatus(document.querySelector(GOAL_FIELDS.hydration.status), "Check the target and try again.", "error");
        setStatus(formStatus, "The hydration goal was not saved.", "error");
        return;
      }

      updatedGoal = toStoredHydrationGoal(validation.target, hydrationUnit);
    }

    const updatedGoals = { ...goals, [goalType]: updatedGoal };
    if (!saveGoals(updatedGoals)) {
      setStatus(document.querySelector(GOAL_FIELDS[goalType].status), "LifeSync could not save this goal in the browser.", "error");
      setStatus(formStatus, "Check your browser storage settings and try again.", "error");
      return;
    }

    goals = updatedGoals;
    resetButton.disabled = false;
    clearGoalError(goalType);
    setStatus(document.querySelector(GOAL_FIELDS[goalType].status), "Goal saved on this device.", "success");
    setStatus(formStatus, "Goals are saved separately from your profile and theme settings.", "success");
    renderDashboardGoals(goals);
    refreshActivitySummaries();
    if (goalType === "hydration") refreshHydrationViews();
  });

  resetButton.addEventListener("click", () => {
    const shouldClear = window.confirm("Reset walking and hydration goals? Your profile and theme settings will remain.");
    if (!shouldClear) return;

    if (!clearGoals()) {
      setStatus(formStatus, "LifeSync could not reset goals in this browser. Check your storage settings and try again.", "error");
      return;
    }

    goals = createEmptyGoals();
    hasUnreadableData = false;
    resetButton.disabled = true;
    saveButtons.forEach((button) => { button.disabled = false; });
    resetGoalInputs(preferredUnits);
    clearAllGoalErrors();
    displaySavedGoalStatus("walking", null);
    displaySavedGoalStatus("hydration", null);
    setStatus(formStatus, "Wellness goals cleared. Your profile and theme settings were kept.", "success");
    renderDashboardGoals(goals, "empty");
    refreshActivitySummaries();
    refreshHydrationViews();
  });
}
