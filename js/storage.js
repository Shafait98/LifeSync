const isStorageAvailable = () => typeof window !== "undefined" && "localStorage" in window;

/** Read and parse one JSON value, returning the fallback for missing or invalid data. */
export function readStorage(key, fallbackValue = null) {
  if (!isStorageAvailable()) {
    return fallbackValue;
  }

  try {
    const storedValue = window.localStorage.getItem(key);
    return storedValue === null ? fallbackValue : JSON.parse(storedValue);
  } catch (error) {
    return fallbackValue;
  }
}

/** Serialize and save one JSON value. Returns false when browser storage is unavailable. */
export function writeStorage(key, value) {
  if (!isStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

/** Remove one saved value without allowing storage errors to break the app. */
export function removeStorage(key) {
  if (!isStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    return false;
  }
}

/** Check whether one key exists without reading or changing unrelated values. */
export function hasStorageKey(key) {
  if (!isStorageAvailable()) {
    return false;
  }

  try {
    return window.localStorage.getItem(key) !== null;
  } catch (error) {
    return false;
  }
}
