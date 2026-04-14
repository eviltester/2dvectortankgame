/**
 * Waves Mode — Configuration
 * ===========================
 * The Waves mode is procedurally generated. Enemy counts, types, and boss
 * waves are all computed from formulas in game.js / utils.js. This file
 * describes the mode's metadata and tunable parameters for reference.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * OVERVIEW
 * ─────────────────────────────────────────────────────────────────────────────
 * • Full 3×3 world (6000×6000 units, nine 2000×2000 sections).
 * • Player starts and respawns at world centre (3000, 3000).
 * • Enemies spawn randomly across all nine sections each wave.
 * • A single destructible bunker at section (2,0) spawns alert-triggered
 *   reinforcements throughout the run.
 * • Between waves the player visits an upgrade shop (permanent per run).
 * • Boss waves occur every BOSS_WAVE_INTERVAL waves (default: every 5th).
 * • The game continues indefinitely — there is no final wave.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ENEMY COUNT FORMULA
 * ─────────────────────────────────────────────────────────────────────────────
 *   regularCount = WAVE_BASE_ENEMIES + (waveNum - 1) × WAVE_ENEMY_INCREMENT
 *   Boss waves:  regularCount halved, plus one Boss entity.
 *
 *   Defaults (constants.js):
 *     WAVE_BASE_ENEMIES     = 5
 *     WAVE_ENEMY_INCREMENT  = 2
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ENEMY TYPE DISTRIBUTION  (pickEnemyType in utils.js)
 * ─────────────────────────────────────────────────────────────────────────────
 *   Wave 1–2  : All normal Enemy tanks.
 *   Wave 3    : 25% Scout, 75% Enemy.
 *   Wave 4    : 15% Scout, 10% Stealth, 20% Tactical, 55% Enemy.
 *   Wave 5+   : 20% Scout, 15% Heavy, 15% Stealth, 15% RotatingTurret,
 *               15% Tactical, 20% Enemy.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * UPGRADES (SHOP_UPGRADES in constants.js)
 * ─────────────────────────────────────────────────────────────────────────────
 *   HULL ARMOUR     +1 max HP per life (cap 2 purchases)
 *   ENGINE BOOST    +0.8 u/f top speed (cap 3)
 *   QUICK RELOAD    fire rate 900→600→400 ms (cap 2)
 *   BULLET VELOCITY +3 u/f bullet speed (cap 3)
 *   EXTRA LIFE      +1 life (cap 2)
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WORLD LAYOUT
 * ─────────────────────────────────────────────────────────────────────────────
 *   sectorCols : 3   (world width  = 6000 units)
 *   sectorRows : 3   (world height = 6000 units)
 *
 *   Static world objects generated once per run:
 *     Obstacles  : 120 (pyramids / pillars / rocks)
 *     Turrets    : 6
 *     Mines      : 10
 *     Sensors    : 6
 *     Fuel depots: 4
 *     Bunker     : 1 (destructible, alert-triggered)
 */

export const WAVES_MODE = {
  id: 'waves',
  label: 'WAVES',
  description: 'Increasing enemy waves \u2014 earn upgrades between waves',
  maxStartWave: 10,
  sectorCols: 3,
  sectorRows: 3,
  playerStartX: 3000,
  playerStartY: 3000,
};
