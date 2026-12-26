// The game must also work when saving fails, for example in a private tab.
const KEY = 'chaos-city-save';

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

const data = read();

export function getSaved(name, fallback = null) {
  return data[name] ?? fallback;
}

export function save(name, value) {
  data[name] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Kept in memory until the page closes.
  }
}
