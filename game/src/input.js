// Starlight Cartographer — keyboard and pointer input. Held keys give a thrust
// direction; one-shot presses (launch or restart, pause, mute) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost
// and never counted twice. Clicking the sector sets a nav course the skiff
// flies by itself; the course clears when the skiff arrives or the pilot
// thrusts by hand.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const THRUST_KEYS = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};
const SCAN_KEYS = new Set(['KeyE']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let scanning = false;
  let actions = 0;
  let target = null;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code in THRUST_KEYS) {
      held.add(event.code);
    } else if (SCAN_KEYS.has(event.code)) {
      scanning = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code in THRUST_KEYS) held.delete(event.code);
    else if (SCAN_KEYS.has(event.code)) scanning = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
    scanning = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    if (point.x >= 0 && point.x <= FIELD.width && point.y >= 0 && point.y <= FIELD.height) {
      target = point;
    }
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Thrust direction from the held keys, -1..1 each way. */
    thrust() {
      let tx = 0;
      let ty = 0;
      for (const code of held) {
        const [dx, dy] = THRUST_KEYS[code];
        tx += dx;
        ty += dy;
      }
      return { tx: Math.max(-1, Math.min(1, tx)), ty: Math.max(-1, Math.min(1, ty)) };
    },
    scanning() {
      return scanning;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The clicked nav course, or null; cleared on arrival or by hand thrust. */
    navTarget() {
      return target;
    },
    clearNavTarget() {
      target = null;
    },
  };
}
