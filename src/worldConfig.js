// Mutable world configuration — set at game-mode / level init time.
// Both game.js and classes.js import this same object; mutations are shared
// across ES module boundaries (singleton semantics).
//
// All dimensions are in world units. One sector = 2000 × 2000 units.
//
//   Waves mode          : worldW=6000  worldH=6000  sectionCols=3  sectionRows=3
//   Practice Arcade 3×1 : worldW=6000  worldH=2000  sectionCols=3  sectionRows=1
//
// radarW / radarH scale the radar overlay to match the world aspect ratio.
// The base radar box is 105×105 px for a square 6000×6000 world.
//   RADAR_SCALE_X = radarW / worldW  (always  105/6000 = 0.0175)
//   RADAR_SCALE_Y = radarH / worldH  (always  105/6000 = 0.0175)
export const worldConfig = {
  worldW: 6000,
  worldH: 6000,
  sectionCols: 3,
  sectionRows: 3,
  // Speed multiplier applied to all enemy tank movement. 1.0 = default speed.
  // Set per Practice Arcade level via levelCfg.speedIncrement.
  speedMult: 1.0,
  // Power-up duration range (ms). Overridable per Practice Arcade level.
  puDurationMin: 20000,
  puDurationMax: 60000,
  get radarW() {
    return Math.round(105 * (this.worldW / 6000));
  },
  get radarH() {
    return Math.round(105 * (this.worldH / 6000));
  },
};
