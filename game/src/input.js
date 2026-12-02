// Keyboard + mouse + touch input. The ship follows the mouse when it moves and answers
// the arrow keys / WASD when they are held; Space, Enter or a click confirms (start,
// restart), P or Escape pauses. Actions are consumed once per frame by takeActions().
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_DIRECTIONS = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = null;
  let mouseFresh = false;

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    }
    if (KEY_DIRECTIONS[event.code]) {
      keys.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = toGame(event.clientX, event.clientY);
    mouseFresh = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = toGame(event.clientX, event.clientY);
    mouseFresh = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    // A unit vector from the held keys, or null when none are held.
    keyVector() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = KEY_DIRECTIONS[code];
        if (dir) {
          x += dir[0];
          y += dir[1];
        }
      }
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    // The mouse position in game coordinates, only while it was moved recently.
    mouseTarget() {
      if (!mouseFresh) return null;
      mouseFresh = false;
      return mouse;
    },
    hasMouse() {
      return mouse !== null;
    },
  };
}
