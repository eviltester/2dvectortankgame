// ── Viewport / World ────────────────────────────────────────────────────────
export const WORLD_W = 6000;
export const WORLD_H = 6000;
export const VIEWPORT_W = 800;
export const VIEWPORT_H = 600;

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

// ── Player ───────────────────────────────────────────────────────────────────
export const PLAYER_SPEED = 3.5;
export const PLAYER_REVERSE_SPEED = 1.8;
export const PLAYER_ROT_SPEED = 0.045; // radians/frame
export const PLAYER_SIZE = 18; // half-length of body
export const PLAYER_LIVES = 3;
export const PLAYER_FIRE_RATE_MS = 900; // milliseconds between shots
export const PLAYER_INVINCIBLE = 180; // frames after respawn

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

// ── Enemy AI states ───────────────────────────────────────────────────────────
export const AI_PATROL = 'patrol'; // waypoint patrol within section
export const AI_ENGAGE = 'engage'; // hunting/engaging the player

// ── Mines ─────────────────────────────────────────────────────────────────────
export const MINE_COUNT = 10;
export const MINE_SIZE = 8; // radius used for contact + drawing
export const MINE_PROXIMITY_R = MINE_SIZE * 10; // 80 – flash warning distance from tank centre
export const MINE_BLAST_R = PLAYER_SIZE * 3; // 54 – explosion damage radius (tank size × 3)
export const CLR_MINE = '#FFFF00'; // yellow
