// Keeps the last errors in memory for the debug panel. Nothing is sent anywhere.
const MAX_ERRORS = 5;
export const errors = [];

export function logError(message) {
  const text = String(message);
  if (errors[errors.length - 1] === text) return;
  errors.push(text);
  if (errors.length > MAX_ERRORS) errors.shift();
}

export function catchErrors() {
  addEventListener('error', (e) => logError(e.message || `Could not load ${e.target?.src ?? 'a file'}`));
  addEventListener('unhandledrejection', (e) => logError(e.reason?.message ?? e.reason));
}
