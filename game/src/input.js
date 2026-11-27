// Gobble Dash — keyboard, mouse and touch input, reduced to one queue of
// game actions. The world consumes actions once per step, so holding a key
// never repeats a jump and a click on a menu button never also jumps.

export const ACTION_JUMP = 'jump';
export const ACTION_SLIDE = 'slide';
export const ACTION_DASH = 'dash';
export const ACTION_START = 'start';
export const ACTION_RESTART = 'restart';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyX: ACTION_DASH,
  Enter: ACTION_START,
  KeyR: ACTION_RESTART,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export class Input {
  constructor(canvas, onFirstGesture) {
    this.queue = [];
    this.slideHeld = false;
    this.onFirstGesture = onFirstGesture;
    this.gestureSeen = false;
    this.pointer = { x: 0, y: 0, clicked: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.noteGesture();
      const action = KEY_ACTIONS[event.code];
      if (!action) return;
      event.preventDefault();
      if (action === ACTION_SLIDE) this.slideHeld = true;
      this.queue.push(action);
    });
    window.addEventListener('keyup', (event) => {
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.slideHeld = false;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.noteGesture();
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.pointer.clicked = true;
      this.queue.push(ACTION_JUMP);
    });
    window.addEventListener('blur', () => {
      this.slideHeld = false;
    });
  }

  noteGesture() {
    if (this.gestureSeen) return;
    this.gestureSeen = true;
    if (this.onFirstGesture) this.onFirstGesture();
  }

  // Take every action queued since the last step, in order.
  drain() {
    const actions = this.queue;
    this.queue = [];
    return actions;
  }

  takeClick() {
    const clicked = this.pointer.clicked;
    this.pointer.clicked = false;
    return clicked ? { x: this.pointer.x, y: this.pointer.y } : null;
  }

  isSliding() {
    return this.slideHeld;
  }
}
