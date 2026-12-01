// Keyboard and mouse, read every frame. The mouse steers the shepherd by
// position; WASD or the arrow keys steer by direction and take over while held.
// Space or a click fires the flare; Enter or a click confirms; P pauses; R restarts.
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_FLARE = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;

const KEY_DIRS = {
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
  const actions = { bits: 0 };
  let mouse = { x: VIEW.width / 2, y: VIEW.height / 2, seen: false };
  let mouseDown = false;

  function toCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'NumpadEnter') actions.bits |= ACTION_CONFIRM;
    if (event.code === 'Space') {
      actions.bits |= ACTION_FLARE | ACTION_CONFIRM;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions.bits |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions.bits |= ACTION_RESTART;
    if (event.code === 'KeyM') actions.bits |= 16;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...toCanvas(event.clientX, event.clientY), seen: true };
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = { ...toCanvas(event.clientX, event.clientY), seen: true };
    mouseDown = true;
    actions.bits |= ACTION_CONFIRM | ACTION_FLARE;
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** One-shot actions since the last read; reading clears them. */
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
    /** Steering for this frame: keys win while held, else chase the mouse. */
    steer(shepherd) {
      let dx = 0;
      let dy = 0;
      for (const code of keys) {
        const dir = KEY_DIRS[code];
        if (dir) {
          dx += dir[0];
          dy += dir[1];
        }
      }
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        return { mx: dx / len, my: dy / len, mouse: false };
      }
      if (!mouse.seen) return { mx: 0, my: 0, mouse: false };
      const tx = mouse.x - shepherd.x;
      const ty = mouse.y - shepherd.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 6) return { mx: 0, my: 0, mouse: true };
      return { mx: tx / dist, my: ty / dist, mouse: true, dist };
    },
    mouseDown() {
      return mouseDown;
    },
  };
}
