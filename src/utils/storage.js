// Safe wrappers: localStorage can throw (private mode, quota full) or hold bad data.

export const readString = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};

export const readJSON = (key, fallback, validate = () => true) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return validate(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export const writeString = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch (err) {
    console.error(`Could not save "${key}":`, err);
  }
};

export const writeJSON = (key, value) => writeString(key, JSON.stringify(value));
