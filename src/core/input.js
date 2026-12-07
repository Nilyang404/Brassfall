// Keyboard + mouse state. `pressed` holds keys that went down since the last endFrame().
export const input = {
  keys: new Set(),
  pressed: new Set(),
  mouse: { x: 0, y: 0, lmb: false, rmb: false },
};

const GAME_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'r', 't', ' ', '1', '2', 'f', 'tab']); // t: detonate mines

export function initInput(canvas) {
  window.addEventListener('keydown', ev => {
    const tag = ev.target && ev.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    const k = ev.key.toLowerCase();
    if (GAME_KEYS.has(k)) ev.preventDefault();
    if (!ev.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', ev => input.keys.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false; });
  window.addEventListener('mousemove', ev => { input.mouse.x = ev.clientX; input.mouse.y = ev.clientY; });
  canvas.addEventListener('mousedown', ev => {
    if (ev.button === 0) { input.mouse.lmb = true; input.pressed.add('lmb'); }
    if (ev.button === 2) { input.mouse.rmb = true; input.pressed.add('rmb'); }
  });
  window.addEventListener('mouseup', ev => {
    if (ev.button === 0) input.mouse.lmb = false;
    if (ev.button === 2) input.mouse.rmb = false;
  });
  window.addEventListener('contextmenu', ev => ev.preventDefault());
}

export const endFrame = () => input.pressed.clear();

export function slotDown(slot) {
  if (slot === 'lmb') return input.mouse.lmb;
  if (slot === 'rmb') return input.mouse.rmb;
  return input.keys.has(slot);
}
