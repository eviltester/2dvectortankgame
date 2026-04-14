/**
 * Practice Arcade — Level Definitions
 * =====================================
 * Each entry in PRACTICE_ARCADE_LEVELS describes one playable level.
 * Levels are played in order; completing the last level ends the run.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LEVEL SCHEMA
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * {
 *   level        {number}  Level number (1-based, informational only).
 *
 *   // ── World size ──────────────────────────────────────────────────────────
 *   sectorCols   {number}  Width of the play area in sectors (each sector = 2000 units).
 *   sectorRows   {number}  Height of the play area in sectors (each sector = 2000 units).
 *                          World width  = sectorCols × 2000
 *                          World height = sectorRows × 2000
 *
 *   // ── Player ──────────────────────────────────────────────────────────────
 *   playerStartX {number}  X position where the player spawns at level start (world units).
 *   playerStartY {number}  Y position where the player spawns at level start.
 *   respawnX     {number}  X position where the player respawns after dying.
 *                          Defaults to playerStartX if omitted.
 *   respawnY     {number}  Y position where the player respawns after dying.
 *                          Defaults to playerStartY if omitted.
 *
 *   // ── Enemy bases ─────────────────────────────────────────────────────────
 *   bunkers      {Array}   One or more enemy spawning bases. Each entry:
 *     {
 *       x            {number}  World X position of the bunker centre.
 *       y            {number}  World Y position of the bunker centre.
 *       secCol       {number}  Section column the bunker belongs to (0-based).
 *       secRow       {number}  Section row the bunker belongs to (0-based).
 *       maxTanks     {number}  Total tanks this bunker will ever spawn.
 *       spawnRules   {Array}   Ordered list of rules that trigger a spawn.
 *                              The first matching rule fires each frame.
 *         Rule types:
 *           { type: 'interval', intervalMs: N }
 *               Spawns one batch every N milliseconds automatically.
 *           { type: 'alert' }
 *               Spawns when the player fires in this bunker's section.
 *           { type: 'sector_low', threshold: N }
 *               Spawns when live enemies in this section fall below N.
 *       spawnCount   {number}  Tanks spawned per trigger (default 1).
 *       spawnDelayMs {number}  Delay in ms after trigger before tanks appear (default 0).
 *       destructible {boolean} If false the bunker cannot be destroyed by the player.
 *     }
 *
 *   // ── Pre-placed enemies ──────────────────────────────────────────────────
 *   preplacedEnemies {Array}  Enemies that exist at level start (not spawned by base).
 *     {
 *       type      {string}  Tank class to instantiate. One of:
 *                             'enemy'          — standard tank (balanced speed/firepower)
 *                             'scout'          — fast, lightly armoured, short-range patrol
 *                             'heavy'          — slow, high-health tank with heavy firepower
 *                             'stealth'        — low-visibility tank; hard to detect on radar
 *                             'rotatingturret' — stationary turret with 360° rotating barrel
 *                             'tactical'       — smart tank; uses cover and flanking manoeuvres
 *                             'boss'           — large, heavily armoured boss unit
 *       sectorCol {number}  Column of the sector to place the enemy in.
 *     }
 *
 *   // ── Mines ───────────────────────────────────────────────────────────────
 *   minesPerSector {number}  Number of mines randomly placed in each sector column.
 *                            Total mines = minesPerSector × sectorCols.
 *
 *   // ── Obstacles ───────────────────────────────────────────────────────────
 *   obstacles {Array}  Randomly placed scenery. Each entry:
 *     {
 *       type  {string}  'pyramid' | 'pillar' | 'rock'
 *       count {number}  How many of this type to place.
 *     }
 *
 *   // ── Power-ups ───────────────────────────────────────────────────────────
 *   powerups {Array}  Power-ups present at level start. Each entry:
 *     {
 *       type {string}  One of: 'shield' | 'rapid' | 'speed' | 'ricochet' | 'nuke' | 'radar'
 *       x    {number}  Optional. Fixed world X position. Omit for random placement.
 *       y    {number}  Optional. Fixed world Y position. Omit for random placement.
 *     }
 * }
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WORLD LAYOUT
 * ─────────────────────────────────────────────────────────────────────────────
 * Sectors are columns of the section grid:
 *   Sector 0 (left)  : x ∈ [0,       2000)  — enemy territory
 *   Sector 1 (middle): x ∈ [2000,    4000)  — contested
 *   Sector 2 (right) : x ∈ [4000,    6000)  — player start
 *
 * Enemies patrol within their assigned sector. Once alerted they can cross
 * sector boundaries freely (AI_ENGAGE state has no sector bounds).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LEVEL CLEAR CONDITION
 * ─────────────────────────────────────────────────────────────────────────────
 * A level is cleared when ALL of the following are true:
 *   • All alive enemies are destroyed.
 *   • All bunkers have exhausted their spawn quota (canSpawnMore() === false).
 *     Indestructible bunkers still exhaust once tanksSpawned >= maxTanks.
 */

export const PRACTICE_ARCADE_LEVELS = [
  // ───────────────────────────────────────────────────────────────────────────
  // LEVEL 1 — Introduction
  // 3×1 world. One indestructible base, slow trickle of normal tanks, 9 mines.
  // ───────────────────────────────────────────────────────────────────────────
  {
    level: 1,
    sectorCols: 3,
    sectorRows: 1,
    playerStartX: 5000,
    playerStartY: 1000,
    respawnX: 5000,
    respawnY: 1000,
    bunkers: [
      {
        x: 1000,
        y: 1000,
        secCol: 0,
        secRow: 0,
        maxTanks: 5,
        spawnRules: [{ type: 'interval', intervalMs: 10000 }],
        spawnCount: 1,
        spawnDelayMs: 0,
        destructible: false,
      },
    ],
    preplacedEnemies: [
      { type: 'scout', sectorCol: 0 },
      { type: 'scout', sectorCol: 1 },
    ],
    minesPerSector: 3,
    obstacles: [],
    powerups: [],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // LEVEL 2 — Escalation
  // 3×1 world. Faster spawning base + 2 scouts already patrolling.
  // Cross-sector pursuit once alerted. Obstacles and mines added.
  // ───────────────────────────────────────────────────────────────────────────
  {
    level: 2,
    sectorCols: 3,
    sectorRows: 1,
    playerStartX: 5000,
    playerStartY: 1000,
    respawnX: 5000,
    respawnY: 1000,
    bunkers: [
      {
        x: 1000,
        y: 1000,
        secCol: 0,
        secRow: 0,
        maxTanks: 3,
        spawnRules: [{ type: 'interval', intervalMs: 3000 }],
        spawnCount: 1,
        spawnDelayMs: 0,
        destructible: false,
      },
    ],
    preplacedEnemies: [
      { type: 'scout', sectorCol: 0 },
      { type: 'scout', sectorCol: 1 },
    ],
    minesPerSector: 3,
    obstacles: [
      { type: 'pyramid', count: 2 },
      { type: 'pillar', count: 2 },
      { type: 'rock', count: 2 },
    ],
    powerups: [],
  },
];
