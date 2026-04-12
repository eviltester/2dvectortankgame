import p5 from 'p5';
import {
  setup,
  draw,
  keyPressed,
  keyReleased,
  mousePressed,
  mouseMoved,
  mouseWheel,
  windowResized,
} from './game.js';

// p5's _globalInit() always fires after our new p5() call sets window._setupDone,
// and it logs "imported multiple times" because of this race. Suppress only that
// specific message — it's a false positive when using p5 global mode with Vite.
const _origWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('imported multiple times')) return;
  _origWarn.apply(console, args);
};

// Disable p5's friendly error system (FES) — not needed in production and it
// adds per-call overhead. Remove this line to re-enable FES during debugging.
p5.disableFriendlyErrors = true;

// Register p5 lifecycle callbacks in global scope (required for p5 global mode).
// p5 global mode attaches push/pop/fill/stroke/etc. to window after new p5() is called,
// and looks for window.setup / window.draw to drive the sketch loop.
window.setup = setup;
window.draw = draw;
window.keyPressed = keyPressed;
window.keyReleased = keyReleased;
window.mousePressed = mousePressed;
window.mouseMoved = mouseMoved;
window.mouseWheel = mouseWheel;
window.windowResized = windowResized;

// Tear down the previous p5 instance on HMR updates so only one instance
// is ever running. Without this, each hot reload stacks a new draw loop and
// keyboard handler on top of the last, causing duplicate input and rendering.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window._p5instance?.remove();
    delete window._setupDone;
  });
}

window._p5instance = new p5();
