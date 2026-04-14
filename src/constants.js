// ── Viewport / World ────────────────────────────────────────────────────────
export const WORLD_W = 6000;
export const WORLD_H = 6000;
export const VIEWPORT_W = 800;
export const VIEWPORT_H = 800;

// ── World sections (3×3 grid, enemies patrol their own section) ──────────────
export const SECTION_COLS = 3;
export const SECTION_ROWS = 3;
export const SECTION_W = WORLD_W / SECTION_COLS; // 2000
export const SECTION_H = WORLD_H / SECTION_ROWS; // 2000

// ── Colors ───────────────────────────────────────────────────────────────────
export const CLR_BG = '#000000';
export const CLR_PRIMARY = '#00FF41'; // bright green – player, HUD
export const CLR_ENEMY = '#FF4444'; // red – enemy tanks
export const CLR_ENEMY_ALERT = '#FF8800'; // orange – enemy tanks when alerted
export const CLR_OBSTACLE = '#00AA2A'; // dim green – obstacles
export const CLR_BULLET_PLR = '#00FF41'; // green – player bullets (star)
export const CLR_BULLET_ENE = '#FF4444'; // red – enemy bullets (star)
export const CLR_RADAR_BG = '#001100'; // very dark green – radar fill
export const CLR_HUD = '#00FF41';
export const CLR_GRID = [8, 60, 8]; // subtle grid RGB
export const CLR_SECTION = [0, 100, 0]; // section boundary lines RGB
export const CLR_CRATER = '#5A3800'; // dark scorched amber

// ── Stroke weights ────────────────────────────────────────────────────────────
export const SW_TANK = 2;
export const SW_BULLET = 1.5;
export const SW_OBSTACLE = 1.5;
export const SW_RADAR = 1;

// ── Movement modes ────────────────────────────────────────────────────────────
export const MOVE_MODE_SMOOTHED = 'smoothed';
export const MOVE_MODE_INSTANT = 'instant';

// ── Player ───────────────────────────────────────────────────────────────────
export const PLAYER_SPEED = 3.5;
export const PLAYER_REVERSE_SPEED = 1.8;
export const PLAYER_ROT_SPEED = 0.045; // radians/frame
export const PLAYER_TURRET_ROT_SPEED = 0.055; // radians/frame — independent turret rotation
export const PLAYER_SIZE = 18; // half-length of body
export const PLAYER_LIVES = 3;
export const PLAYER_FIRE_RATE_MS = 900; // milliseconds between shots
export const PLAYER_INVINCIBLE = 180; // frames after respawn
export const PLAYER_MOVE_MODE = MOVE_MODE_SMOOTHED;
export const PLAYER_ACCEL = 0.28; // units/frame^2
export const PLAYER_DECEL = 0.42; // quick braking feel

// ── Enemy ─────────────────────────────────────────────────────────────────────
export const ENEMY_SIZE = 16;
export const ENEMY_SPEED = 2.2;
export const ENEMY_ROT_SPEED = 0.055;
export const ENEMY_FIRE_RANGE = 320; // switch to engage within this distance
export const ENEMY_FIRE_RATE_MS = 2400; // milliseconds between shots
export const ENEMY_BULLET_SPEED = 6;
export const ENEMY_SCORE_VALUE = 100;
export const ENEMY_FIRE_ARC = 0.18; // radians – must be this close to aimed before firing
export const ENEMY_ALERT_DURATION_MS = 10000; // 10 s of hunting after player fires in section
export const ENEMY_SHOT_HEARING_RANGE = 550; // world units — enemy fire audible radius around player
export const ENEMY_ALERT_TRACK_LAST_SEEN = 'last_seen';
export const ENEMY_ALERT_TRACK_OMNISCIENT = 'omniscient';
export const ENEMY_ALERT_TRACK_MODE = ENEMY_ALERT_TRACK_LAST_SEEN;
export const ENEMY_MOVE_MODE = MOVE_MODE_SMOOTHED;
export const ENEMY_ACCEL = 0.2; // lower than player
export const ENEMY_DECEL = 0.28;
// Field-of-view detection (defaults; can be overridden per enemy instance)
export const ENEMY_FOV_ANGLE = Math.PI / 3; // half-angle of cone = 60°, so 120° total
export const ENEMY_FOV_RANGE = 300; // how far the enemy can see (world units)

// ── Bunker ────────────────────────────────────────────────────────────────────
export const BUNKER_SIZE = ENEMY_SIZE * 4; // half-side-length = 64 → 128×128 unit square

// ── Bullets ───────────────────────────────────────────────────────────────────
export const BULLET_SPEED = 9;
export const BULLET_LIFETIME = 85;
export const BULLET_OUTER_R = 7; // star outer radius
export const BULLET_INNER_R = 3; // star inner radius
export const BULLET_SPIN = 0.22; // base radians/frame spin speed

// ── Obstacles ─────────────────────────────────────────────────────────────────
export const OBSTACLE_COUNT = 120;
export const OBSTACLE_MIN_SIZE = 15;
export const OBSTACLE_MAX_SIZE = 45;
export const OBSTACLE_TYPES = ['pyramid', 'pillar', 'rock'];
export const OBSTACLE_SPAWN_MARGIN = 80;
export const OBSTACLE_MIN_PLAYER_DIST = 200;
export const OBSTACLE_HP = 3; // hits to destroy rocks (fixed); also fallback
// Pyramid & pillar: 5 discrete sizes, tier index + 1 = HP (smallest=1, largest=5)
export const OBSTACLE_TIER_SIZES = [15, 23, 30, 38, 45];

// ── Radar ─────────────────────────────────────────────────────────────────────
export const RADAR_X = VIEWPORT_W - 115;
export const RADAR_Y = 10;
export const RADAR_W = 105;
export const RADAR_H = 105;
export const RADAR_SCALE_X = RADAR_W / WORLD_W;
export const RADAR_SCALE_Y = RADAR_H / WORLD_H;

// ── Waves ─────────────────────────────────────────────────────────────────────
export const WAVE_BASE_ENEMIES = 5;
export const WAVE_ENEMY_INCREMENT = 2;
export const WAVE_CLEAR_DELAY = 200;

// ── Particles ─────────────────────────────────────────────────────────────────
export const EXPLOSION_COUNT = 12;

// ── Ground grid ───────────────────────────────────────────────────────────────
export const GRID_SIZE = 200;

// ── Game states ───────────────────────────────────────────────────────────────
export const STATE_TITLE = 'title';
export const STATE_PLAYING = 'playing';
export const STATE_WAVECLEAR = 'waveclear';
export const STATE_DEAD = 'dead';
export const STATE_GAMEOVER = 'gameover';
export const STATE_CONTROLS = 'controls'; // control mode selection screen
export const STATE_LEVELCLEAR = 'levelclear'; // Practice Arcade level complete

// ── Game modes ────────────────────────────────────────────────────────────────
export const GAMEMODE_WAVES = 'waves';
export const GAMEMODE_PRACTICE = 'practice';

// ── Practice Arcade ───────────────────────────────────────────────────────────
export const LEVEL_CLEAR_DELAY = 180; // frames (~3 s at 60 fps)

// World for Practice Arcade: 6000×2000 (3 sectors wide × 1 sector tall).
// Player starts at right sector centre (5000, 1000); base at left sector centre (1000, 1000).
export const PRACTICE_ARCADE_LEVELS = [
  {
    level: 1,
    playerStartX: 5000,
    playerStartY: 1000,
    bunker: {
      x: 1000,
      y: 1000,
      secCol: 0,
      secRow: 0,
      maxTanks: 5,
      spawnRules: [{ type: 'interval', intervalMs: 30000 }],
      spawnCount: 1,
      spawnDelayMs: 0,
      destructible: false,
    },
    preplacedEnemies: [],
    minesPerSector: 3,
    obstacles: [],
  },
  {
    level: 2,
    playerStartX: 5000,
    playerStartY: 1000,
    bunker: {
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
  },
];

// ── Enemy mine awareness ──────────────────────────────────────────────────────
export const ENEMY_MINE_AWARE = true; // intelligent mine avoidance (default on)
export const ENEMY_MINE_AVOID_R = 120; // lookahead radius for mine detection (world units)

// ── Enemy AI states ───────────────────────────────────────────────────────────
export const AI_PATROL = 'patrol'; // waypoint patrol within section
export const AI_ENGAGE = 'engage'; // hunting/engaging the player

// ── Boss ──────────────────────────────────────────────────────────────────────
export const BOSS_SIZE = 36; // half-length — double a regular enemy
export const BOSS_SPEED = 1.6; // slower but menacing
export const BOSS_ROT_SPEED = 0.035;
export const BOSS_HP = 5; // hits to kill
export const BOSS_FIRE_RATE_MS = 700; // fast single shots in phase 1
export const BOSS_FIRE_RATE_P2_MS = 500; // even faster in phase 2
export const BOSS_SCORE_VALUE = 1000;
export const BOSS_WAVE_INTERVAL = 5; // spawn on wave 5, 10, 15 …
export const CLR_BOSS = '#FF8800'; // orange — distinct from regular red enemies
export const BOSS_MOVE_MODE = MOVE_MODE_SMOOTHED;
export const BOSS_ACCEL = 0.15;
export const BOSS_DECEL = 0.22;

// ── Upgrade Shop ──────────────────────────────────────────────────────────────
export const SHOP_UPGRADES = [
  { id: 'armour', label: 'HULL ARMOUR', desc: '+1 max HP per life (cap 3)', cost: 500, cap: 2 },
  { id: 'engine', label: 'ENGINE BOOST', desc: '+0.8 u/f top speed', cost: 400, cap: 3 },
  { id: 'reload', label: 'QUICK RELOAD', desc: 'Fire rate 900→600→400 ms', cost: 600, cap: 2 },
  { id: 'velocity', label: 'BULLET VELOCITY', desc: '+3 u/f bullet speed', cost: 350, cap: 3 },
  { id: 'extralife', label: 'EXTRA LIFE', desc: '+1 life (cap 5)', cost: 1000, cap: 2 },
];

// ── Turret ────────────────────────────────────────────────────────────────────
export const TURRET_SIZE = 20; // radius of the base
export const TURRET_ROT_SPEED = 0.025; // radians/frame — slow steady sweep
export const TURRET_FIRE_RATE_MS = 2400; // slower than enemy but 360° threat
export const TURRET_HP = 3; // hits to destroy
export const TURRET_SCORE_VALUE = 250;
export const TURRET_COUNT = 6; // placed per game alongside obstacles
export const CLR_TURRET = '#FF4444'; // same red family as enemies

// ── Power-ups ─────────────────────────────────────────────────────────────────
export const PU_SHIELD = 'shield'; // absorbs one bullet hit
export const PU_RAPID = 'rapid'; // fire rate ×3
export const PU_SPEED = 'speed'; // speed ×1.5
export const PU_RICOCHET = 'ricochet'; // bullets bounce once
export const PU_NUKE = 'nuke'; // destroys enemies/turrets in player's current section
export const PU_RADAR = 'radar'; // reveals all hidden items on radar
export const PU_DURATION_MIN = 20000; // ms — shortest possible power-up effect
export const PU_DURATION_MAX = 60000; // ms — longest possible power-up effect
export const PU_SIZE = 12; // radius for pickup and drawing
export const PU_COUNT = 3; // spawned per wave
export const CLR_PU_SHIELD = '#00FFFF'; // cyan
export const CLR_PU_RAPID = '#FF8800'; // orange
export const CLR_PU_SPEED = '#FFFF00'; // yellow
export const CLR_PU_RICOCHET = '#FF44FF'; // magenta
export const CLR_PU_NUKE = '#FF4444'; // red
export const CLR_PU_RADAR = '#00FF88'; // bright teal-green

// ── Scout ─────────────────────────────────────────────────────────────────────
export const SCOUT_SIZE = 10; // half-length — smaller and nimbler than standard
export const SCOUT_SPEED = 3.5; // matches player top speed
export const SCOUT_ROT_SPEED = 0.065; // snappy turning
export const SCOUT_FIRE_RATE_MS = 1800; // faster than standard enemy
export const SCOUT_SCORE_VALUE = 50; // low value — hard to hit
export const SCOUT_FOV_ANGLE = Math.PI / 2.5; // wide cone ≈ 72° half-angle
export const SCOUT_FOV_RANGE = 240; // shorter sight distance
export const CLR_SCOUT = '#FF6666'; // lighter red
export const SCOUT_MOVE_MODE = MOVE_MODE_SMOOTHED;
export const SCOUT_ACCEL = 0.24;
export const SCOUT_DECEL = 0.3;

// ── Heavy Tank ────────────────────────────────────────────────────────────────
export const HEAVY_SIZE = 22; // half-length — larger hitbox
export const HEAVY_SPEED = 1.5; // slow but menacing
export const HEAVY_ROT_SPEED = 0.03; // sluggish rotation
export const HEAVY_FIRE_RATE_MS = 3000; // slow but fires spread
export const HEAVY_HP = 3; // takes 3 hits to kill
export const HEAVY_SCORE_VALUE = 300; // high value kill
export const HEAVY_SPREAD_ANGLE = 0.26; // ±~15° spread offset (radians)
export const CLR_HEAVY = '#CC2222'; // darker red
export const HEAVY_MOVE_MODE = MOVE_MODE_SMOOTHED;
export const HEAVY_ACCEL = 0.09; // lumbers into motion
export const HEAVY_DECEL = 0.12; // and slows down gradually

// ── Fuel Depots ───────────────────────────────────────────────────────────────
export const FUEL_DEPOT_COUNT = 4; // placed per game
export const FUEL_DEPOT_SIZE = 22; // collision radius
export const FUEL_DEPOT_SIPHON_R = 60; // proximity range to start siphoning
export const FUEL_DEPOT_SIPHON_RATE = 8; // fuel units drained per second
export const FUEL_DEPOT_SCORE_PER_UNIT = 2; // score gained per fuel unit siphoned
export const FUEL_DEPOT_MAX_FUEL = 100; // starting fuel level
export const FUEL_DEPOT_BLAST_MIN_R = 40; // blast radius when empty
export const FUEL_DEPOT_BLAST_MAX_R = 160; // blast radius when full
export const FUEL_DEPOT_HITS_TO_EXPLODE = 4; // shots needed to trigger explosion
export const CLR_FUEL = '#FF8800'; // orange

// ── Stealth Tank ──────────────────────────────────────────────────────────────
export const STEALTH_SIZE = 16; // same collision radius as standard enemy
export const STEALTH_SPEED = 2.0; // slightly slower — hunts in bursts
export const STEALTH_ROT_SPEED = 0.04; // body rotation while moving
export const STEALTH_TURRET_ROT_SPEED = 0.04; // independent turret rotation while aiming
export const STEALTH_FIRE_RATE_MS = 2200; // similar to standard enemy
export const STEALTH_HP = 2; // two hits to kill
export const STEALTH_SCORE_VALUE = 400; // high value — hard to detect
export const STEALTH_FIRE_RANGE = Math.round(ENEMY_FIRE_RANGE * 1.4); // 448 — starts aiming at 1.4× normal enemy range
export const STEALTH_FOV_RANGE = STEALTH_FIRE_RANGE + 150; // 598 — detection wider than fire range
export const STEALTH_BULLET_SPEED = BULLET_SPEED * 1.4; // ~12.6 — bullets travel 1.4× player range
export const STEALTH_COOLDOWN_MS = 1800; // pause after firing before moving again
export const CLR_STEALTH = '#2A5530'; // very dark forest green
export const STEALTH_ACCEL = 0.18;
export const STEALTH_DECEL = 0.25;

// ── Rotating Turret Tank ──────────────────────────────────────────────────────
export const ROTTURRET_SIZE = 16;
export const ROTTURRET_SPEED = 2.8;
export const ROTTURRET_ROT_SPEED = 0.05;
export const ROTTURRET_TURRET_ROT_SPEED = 0.045;
export const ROTTURRET_FIRE_RANGE = 612;
export const ROTTURRET_FIRE_RATE_MS = 2000;
export const ROTTURRET_BULLET_SPEED = 7;
export const ROTTURRET_SCORE = 200;
export const ROTTURRET_ACCEL = 0.22;
export const ROTTURRET_DECEL = 0.3;
export const CLR_ROTTURRET = '#00CCCC';

// ── Tactical Tank ─────────────────────────────────────────────────────────────
// Moves OR rotates turret — never both. No cooldown between switching.
// Matches player speed and bullet range.
export const TACTICAL_SIZE = 16;
export const TACTICAL_SPEED = 3.5; // matches PLAYER_SPEED
export const TACTICAL_ROT_SPEED = 0.055;
export const TACTICAL_TURRET_ROT_SPEED = 0.055; // matches PLAYER_TURRET_ROT_SPEED
export const TACTICAL_FIRE_RANGE = 765; // BULLET_SPEED(9) × BULLET_LIFETIME(85)
export const TACTICAL_FIRE_RATE_MS = 1500;
export const TACTICAL_BULLET_SPEED = 9; // matches BULLET_SPEED — same range as player
export const TACTICAL_SCORE = 150;
export const TACTICAL_ACCEL = 0.28;
export const TACTICAL_DECEL = 0.35;
export const CLR_TACTICAL = '#BB44FF'; // purple — distinct from all existing colors

// ── Buried Sensor ─────────────────────────────────────────────────────────────
// Invisible until triggered. Detects player proximity, sounds the alarm,
// alerts all section enemies. One bullet hit to destroy.
export const SENSOR_COUNT = 6; // sensors placed per world (like mines)
export const SENSOR_SIZE = 10; // collision radius
export const SENSOR_DETECT_RANGE = 270; // player proximity that triggers alarm (1.5× original 180)
export const SENSOR_SCORE = 75; // points for destroying one
export const CLR_SENSOR = '#FF6600'; // orange — used once triggered/visible

// ── Mines ─────────────────────────────────────────────────────────────────────
export const MINE_COUNT = 10;
export const MINE_SIZE = 8; // radius used for contact + drawing
export const MINE_PROXIMITY_R = MINE_SIZE * 10; // 80 – flash warning distance from tank centre
export const MINE_BLAST_R = PLAYER_SIZE * 3; // 54 – explosion damage radius (tank size × 3)
export const CLR_MINE = '#FFFF00'; // yellow
