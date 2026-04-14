// Mutable world configuration — set at game-mode init time.
// Both game.js and classes.js import this same object; mutations are shared
// across ES module boundaries (singleton semantics).
//
// Only worldH and sectionRows change between modes:
//   Waves:          worldH=6000  sectionRows=3  radarH=105
//   Practice Arcade: worldH=2000  sectionRows=1  radarH=35
//
// worldW, sectionCols, sectionW, sectionH and RADAR_SCALE_Y are all invariant.
export const worldConfig = {
  worldH: 6000,
  sectionRows: 3,
  // radarH scales the radar box to match world aspect ratio.
  // RADAR_SCALE_Y = radarH / worldH = 105/6000 = 0.0175 in both modes.
  get radarH() {
    return Math.round(105 * (this.worldH / 6000));
  },
};
