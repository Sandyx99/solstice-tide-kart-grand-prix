// Keyboard, mouse and touch input. Menus register clickable rects each frame;
// this module just tracks raw state and one-shot presses.

export const keys = {};
export const pressed = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false };
export const touch = { left: false, right: false, gas: false, brake: false, drift: false, item: false };

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight',
]);

export function initInput(canvas, viewW, viewH, onFirstGesture) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys[e.code] = true;
    if (onFirstGesture) onFirstGesture();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  const toView = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * viewW;
    mouse.y = ((e.clientY - rect.top) / rect.height) * viewH;
  };
  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (e) => {
    toView(e);
    mouse.down = true;
    mouse.clicked = true;
    if (onFirstGesture) onFirstGesture();
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  // Touch buttons are drawn by the HUD; here we only map touches to zones
  // in the bottom corners so phones can steer without a keyboard.
  const updateTouch = (e) => {
    e.preventDefault();
    touch.left = touch.right = touch.gas = touch.brake = touch.drift = touch.item = false;
    const rect = canvas.getBoundingClientRect();
    for (const t of e.touches) {
      const x = ((t.clientX - rect.left) / rect.width) * viewW;
      const y = ((t.clientY - rect.top) / rect.height) * viewH;
      if (y < viewH * 0.55) { mouse.x = x; mouse.y = y; mouse.clicked = true; continue; }
      if (x < viewW * 0.16) touch.left = true;
      else if (x < viewW * 0.32) touch.right = true;
      else if (x > viewW * 0.86) touch.gas = true;
      else if (x > viewW * 0.72) touch.drift = true;
      else if (x > viewW * 0.58) touch.item = true;
      else touch.brake = true;
    }
    if (onFirstGesture) onFirstGesture();
  };
  canvas.addEventListener('touchstart', updateTouch, { passive: false });
  canvas.addEventListener('touchmove', updateTouch, { passive: false });
  canvas.addEventListener('touchend', updateTouch, { passive: false });
}

export function endFrameInput() {
  pressed.clear();
  mouse.clicked = false;
}

export function driveInput() {
  return {
    up: !!(keys.ArrowUp || keys.KeyW || touch.gas),
    down: !!(keys.ArrowDown || keys.KeyS || touch.brake),
    left: !!(keys.ArrowLeft || keys.KeyA || touch.left),
    right: !!(keys.ArrowRight || keys.KeyD || touch.right),
    drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.Space || touch.drift),
    item: pressed.has('KeyE') || pressed.has('Enter') || pressed.has('ControlLeft') || touch.item,
    lookBack: !!keys.KeyC,
  };
}

export function wasPressed(code) {
  return pressed.has(code);
}
