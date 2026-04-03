import p5 from 'p5';
import { setup, draw, keyPressed, keyReleased, mousePressed, windowResized } from './game.js';

// Register p5 lifecycle callbacks in global scope (required for p5 global mode).
// p5 global mode attaches push/pop/fill/stroke/etc. to window after new p5() is called,
// and looks for window.setup / window.draw to drive the sketch loop.
window.setup = setup;
window.draw = draw;
window.keyPressed = keyPressed;
window.keyReleased = keyReleased;
window.mousePressed = mousePressed;
window.windowResized = windowResized;

// Tear down the previous p5 instance on HMR updates so only one instance
// is ever running. Without this, each hot reload stacks a new draw loop and
// keyboard handler on top of the last, causing duplicate input and rendering.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window._p5instance?.remove();
  });
}

window._p5instance = new p5();
