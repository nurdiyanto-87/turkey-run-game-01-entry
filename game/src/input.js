// Keyboard and mouse input, read once per frame. Keys held down give a
// direction; presses (jump, dash, confirm, pause, mute, restart) are queued as
// one-shot actions the loop consumes. Mouse clicks jump in play and press the
// on-screen buttons on the menus.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clickX = -1;
  let clickY = -1;
  let hasClick = false;

  function codeToAction(code) {
    if (code === 'Space' || code === 'Enter') return ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') return ACTION_PAUSE;
    if (code === 'KeyM') return ACTION_MUTE;
    if (code === 'KeyR') return ACTION_RESTART;
    if (code === 'ShiftLeft' || code === 'ShiftRight') return ACTION_DASH;
    return 0;
  }

  function isJumpCode(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (isJumpCode(event.code)) actions |= ACTION_JUMP;
    actions |= codeToAction(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    hasClick = true;
    actions |= ACTION_JUMP;
  });

  function held(codeA, codeB) {
    return keys.has(codeA) || keys.has(codeB);
  }

  return {
    /** -1 left, +1 right, 0 still. */
    direction() {
      const left = held('ArrowLeft', 'KeyA') ? -1 : 0;
      const right = held('ArrowRight', 'KeyD') ? 1 : 0;
      return left + right;
    },
    sliding() {
      return held('ArrowDown', 'KeyS');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      if (!hasClick) return null;
      hasClick = false;
      return { x: clickX, y: clickY };
    },
    consumeJump() {
      const jump = (actions & ACTION_JUMP) !== 0;
      actions &= ~ACTION_JUMP;
      return jump;
    },
  };
}
