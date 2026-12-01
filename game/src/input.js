// Keyboard and mouse, nothing else. WASD or arrows to walk, Shift to sprint,
// click to gather or strike, number keys to build and craft, F to eat, M to mute.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas) {
  const keys = new Set();
  const state = { x: 0, y: 0, sprint: false, clicked: null, confirm: false, pause: false };

  function key(e) {
    return e.key.toLowerCase();
  }

  function onKeyDown(e) {
    const k = key(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'enter' || k === ' ') state.confirm = true;
    if (k === 'escape' || k === 'p') state.pause = true;
    keys.add(k);
    refresh();
  }

  function onKeyUp(e) {
    keys.delete(key(e));
    refresh();
  }

  function refresh() {
    const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    state.x = x;
    state.y = y;
    state.sprint = keys.has('shift');
  }

  function onMouse(e) {
    const rect = canvas.getBoundingClientRect();
    state.clicked = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function pressed(k) {
    return keys.has(k);
  }

  function takeClick() {
    const c = state.clicked;
    state.clicked = null;
    return c;
  }

  function takeConfirm() {
    const c = state.confirm;
    state.confirm = false;
    return c;
  }

  function takePause() {
    const c = state.pause;
    state.pause = false;
    return c;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouse);

  return { state, pressed, takeClick, takeConfirm, takePause };
}
