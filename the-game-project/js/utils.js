export function qs(selector, parent = document) {
  return parent.querySelector(selector);
}

export function getLocalStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    console.error(`Could not read "${key}" from localStorage:`, error);
    return undefined;
  }
}

export function setLocalStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Could not save "${key}" to localStorage:`, error);
    return false;
  }
}

export function getParam(param) {
  const params = new URLSearchParams(window.location.search);
  return params.get(param);
}