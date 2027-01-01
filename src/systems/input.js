export function createInput({ onKey, isRunning }) {
  const keys = {};

  function clear() {
    for (const k in keys) keys[k] = false;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && isRunning()) e.preventDefault();
    keys[e.code] = true;
    if (onKey) onKey(e);
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  window.addEventListener('blur', clear);

  return { keys, clear };
}
