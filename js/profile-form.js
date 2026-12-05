import { clearProfile, createDefaultProfile, loadProfile, saveProfile } from "./profile-data.js";
import { validateProfile } from "./profile-validation.js";

const ERROR_FIELDS = {
  displayName: { input: "#display-name", message: "#display-name-error" },
  age: { input: "#profile-age", message: "#profile-age-error" },
  height: { input: "#profile-height", message: "#profile-height-error" },
  weight: { input: "#profile-weight", message: "#profile-weight-error" },
  activityLevel: { input: "#profile-activity-level", message: "#profile-activity-error" },
};

function readOptionalNumber(input) {
  const value = input.value.trim();
  return value === "" ? null : Number(value);
}

function setFormValues(form, profile) {
  form.elements.namedItem("displayName").value = profile.displayName;
  form.elements.namedItem("age").value = profile.age ?? "";
  form.elements.namedItem("height").value = profile.height.value ?? "";
  form.elements.namedItem("heightUnit").value = profile.height.unit;
  form.elements.namedItem("weight").value = profile.weight.value ?? "";
  form.elements.namedItem("weightUnit").value = profile.weight.unit;
  form.elements.namedItem("activityLevel").value = profile.activityLevel;
}

function readFormValues(form) {
  return {
    displayName: form.elements.namedItem("displayName").value.trim(),
    age: readOptionalNumber(form.elements.namedItem("age")),
    height: {
      value: readOptionalNumber(form.elements.namedItem("height")),
      unit: form.elements.namedItem("heightUnit").value,
    },
    weight: {
      value: readOptionalNumber(form.elements.namedItem("weight")),
      unit: form.elements.namedItem("weightUnit").value,
    },
    activityLevel: form.elements.namedItem("activityLevel").value,
  };
}

function clearFieldError(fieldName) {
  const field = ERROR_FIELDS[fieldName];
  if (!field) {
    return;
  }

  const input = document.querySelector(field.input);
  const message = document.querySelector(field.message);
  input.removeAttribute("aria-invalid");
  input.closest(".form-field").classList.remove("is-invalid");
  message.textContent = "";
  message.hidden = true;
}

function clearAllFieldErrors() {
  Object.keys(ERROR_FIELDS).forEach(clearFieldError);
}

function showFieldErrors(errors) {
  clearAllFieldErrors();

  Object.entries(errors).forEach(([fieldName, messageText]) => {
    const field = ERROR_FIELDS[fieldName];
    if (!field) {
      return;
    }

    const input = document.querySelector(field.input);
    const message = document.querySelector(field.message);
    input.setAttribute("aria-invalid", "true");
    input.closest(".form-field").classList.add("is-invalid");
    message.textContent = messageText;
    message.hidden = false;
  });
}

function setStatus(statusElement, message, state = "") {
  statusElement.textContent = message;
  if (state) {
    statusElement.dataset.state = state;
  } else {
    delete statusElement.dataset.state;
  }
}

export function initializeProfileForm() {
  const form = document.querySelector("#profile-form");
  const statusElement = document.querySelector("#profile-form-status");
  const saveButton = document.querySelector("#save-profile-button");
  const resetButton = document.querySelector("#reset-profile-button");

  if (!form || !statusElement || !saveButton || !resetButton) {
    return;
  }

  if (form.dataset.profileInitialized === "true") {
    return;
  }
  form.dataset.profileInitialized = "true";

  const loadedProfile = loadProfile();
  let hasSavedProfile = loadedProfile.status === "saved";
  let hasUnreadableSavedData = loadedProfile.status === "invalid";
  setFormValues(form, loadedProfile.profile);
  resetButton.disabled = !hasSavedProfile && loadedProfile.status !== "invalid";

  if (loadedProfile.status === "saved") {
    setStatus(statusElement, "Profile loaded from this device. You can edit the fields and save again.");
  } else if (loadedProfile.status === "invalid") {
    saveButton.disabled = true;
    resetButton.disabled = false;
    setStatus(statusElement, "Saved profile data could not be read and has not been changed. Reset the saved profile before creating a new one.", "error");
  } else {
    setStatus(statusElement, "Add a display name to save your profile. Other personal details are optional.");
  }

  form.addEventListener("input", (event) => {
    const changedName = event.target.name;
    const fieldName = changedName === "heightUnit" ? "height" : changedName === "weightUnit" ? "weight" : changedName;
    clearFieldError(fieldName);

    if (!hasUnreadableSavedData) {
      setStatus(statusElement, "Your changes are not saved yet.");
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (hasUnreadableSavedData) {
      setStatus(statusElement, "Reset the unreadable saved profile before saving new information.", "error");
      return;
    }

    const profile = readFormValues(form);
    const validation = validateProfile(profile);

    if (!validation.isValid) {
      showFieldErrors(validation.errors);
      const firstInvalidField = Object.keys(validation.errors)[0];
      document.querySelector(ERROR_FIELDS[firstInvalidField].input).focus();
      setStatus(statusElement, "Check the highlighted fields and try again.", "error");
      return;
    }

    if (!saveProfile(profile)) {
      setStatus(statusElement, "LifeSync could not save your profile in this browser. Check your browser storage settings and try again.", "error");
      return;
    }

    hasSavedProfile = true;
    resetButton.disabled = false;
    clearAllFieldErrors();
    setStatus(statusElement, "Profile saved on this device.", "success");
  });

  resetButton.addEventListener("click", () => {
    const shouldClear = window.confirm("Clear the saved profile information from this device? Other LifeSync data and settings will remain.");
    if (!shouldClear) {
      return;
    }

    if (!clearProfile()) {
      setStatus(statusElement, "LifeSync could not clear the profile in this browser. Check your browser storage settings and try again.", "error");
      return;
    }

    const emptyProfile = createDefaultProfile();
    setFormValues(form, emptyProfile);
    clearAllFieldErrors();
    hasSavedProfile = false;
    hasUnreadableSavedData = false;
    saveButton.disabled = false;
    resetButton.disabled = true;
    setStatus(statusElement, "Profile cleared from this device. Other LifeSync data and settings were kept.", "success");
  });
}
