// Keyboard and pointer input. Held keys are not used here: every press is a one-shot
// action (a letter to catch, cast the word, clear the net, pause), queued as flags and
// taken once by the loop, so a press between two frames is never lost and never counted
// twice. Pointer presses carry their position, so the loop can tell a tile catch from a
// button press.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CAST = 4;
export const ACTION_CLEAR = 8;
export const ACTION_BACKSPACE = 16;

const CONFIRM = new Set(['Space', 'Enter']);
// Note: Space is the confirm key (start / restart / resume) and never casts a word,
// so a stray Space mid-game cannot throw a half-built word away; Enter casts.
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let actions = 0;
  /** Letters typed since the last take, in order. */
  let letters = '';
  /** Pointer presses since the last take, as {x, y} in client pixels. */
  const presses = [];

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (CONFIRM.has(event.code)) {
      // Enter casts the word; Space confirms on the title and game-over screens and
      // casts while playing — the loop decides which by the screen it is on.
      if (!event.repeat) actions |= event.code === 'Enter' ? ACTION_CAST : ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (/^Key[A-Z]$/.test(event.code) && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) {
      letters += event.code.slice(3);
    } else {
      return;
    }
    event.preventDefault();
  });

  target.addEventListener('pointerdown', (event) => {
    presses.push({ x: event.clientX, y: event.clientY });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Letters typed since the last call, in the order they were pressed. */
    takeLetters() {
      const taken = letters;
      letters = '';
      return taken;
    },
    /** Pointer presses since the last call, as client-pixel {x, y} pairs. */
    takePresses() {
      const taken = presses.splice(0, presses.length);
      return taken;
    },
  };
}
