// ── Viewport / World ────────────────────────────────────────────────────────
const WORLD_W = 6000;
const WORLD_H = 6000;
const VIEWPORT_W = 800;
const VIEWPORT_H = 600;

// ── World sections (3×3 grid, enemies patrol their own section) ──────────────
const SECTION_COLS = 3;
const SECTION_ROWS = 3;
const SECTION_W = WORLD_W / SECTION_COLS; // 2000
const SECTION_H = WORLD_H / SECTION_ROWS; // 2000

// ── Colors ───────────────────────────────────────────────────────────────────
const CLR_BG         = '#000000';
const CLR_PRIMARY    = '#00FF41'; // bright green – player, HUD
const CLR_ENEMY      = '#FF4444'; // red – enemy tanks
const CLR_ENEMY_ALERT = '#FF8800'; // orange – enemy tanks when alerted
const CLR_OBSTACLE   = '#00AA2A'; // dim green – obstacles
const CLR_BULLET_PLR = '#00FF41'; // green – player bullets (star)
const CLR_BULLET_ENE = '#FF4444'; // red – enemy bullets (star)
const CLR_RADAR_BG   = '#001100'; // very dark green – radar fill
const CLR_HUD        = '#00FF41';
const CLR_GRID       = [8, 60, 8];       // subtle grid RGB
const CLR_SECTION    = [0, 100, 0];      // section boundary lines RGB
const CLR_CRATER     = '#5A3800';        // dark scorched amber

// ── Stroke weights ────────────────────────────────────────────────────────────
const SW_TANK     = 2;
const SW_BULLET   = 1.5;
const SW_OBSTACLE = 1.5;
const SW_RADAR    = 1;

// ── Player ───────────────────────────────────────────────────────────────────
const PLAYER_SPEED         = 3.5;
const PLAYER_REVERSE_SPEED = 1.8;
const PLAYER_ROT_SPEED     = 0.045;  // radians/frame
const PLAYER_SIZE          = 18;     // half-length of body
const PLAYER_LIVES         = 3;
const PLAYER_FIRE_RATE_MS  = 900;    // milliseconds between shots
const PLAYER_INVINCIBLE    = 180;    // frames after respawn

// ── Enemy ─────────────────────────────────────────────────────────────────────
const ENEMY_SIZE              = 16;
const ENEMY_SPEED             = 2.2;
const ENEMY_ROT_SPEED         = 0.055;
const ENEMY_FIRE_RANGE        = 320;   // switch to engage within this distance
const ENEMY_FIRE_RATE_MS      = 2400;  // milliseconds between shots
const ENEMY_BULLET_SPEED      = 6;
const ENEMY_SCORE_VALUE       = 100;
const ENEMY_FIRE_ARC          = 0.18;  // radians – must be this close to aimed before firing
const ENEMY_ALERT_DURATION_MS = 10000; // 10 s of hunting after player fires in section
// Field-of-view detection (defaults; can be overridden per enemy instance)
const ENEMY_FOV_ANGLE         = Math.PI / 3; // half-angle of cone = 60°, so 120° total
const ENEMY_FOV_RANGE         = 300;         // how far the enemy can see (world units)

// ── Bunker ────────────────────────────────────────────────────────────────────
const BUNKER_SIZE = ENEMY_SIZE * 4; // half-side-length = 64 → 128×128 unit square

// ── Bullets ───────────────────────────────────────────────────────────────────
const BULLET_SPEED    = 9;
const BULLET_LIFETIME = 85;
const BULLET_OUTER_R  = 7;   // star outer radius
const BULLET_INNER_R  = 3;   // star inner radius
const BULLET_SPIN     = 0.22; // base radians/frame spin speed

// ── Obstacles ─────────────────────────────────────────────────────────────────
const OBSTACLE_COUNT           = 120;
const OBSTACLE_MIN_SIZE        = 15;
const OBSTACLE_MAX_SIZE        = 45;
const OBSTACLE_TYPES           = ['pyramid', 'pillar', 'rock'];
const OBSTACLE_SPAWN_MARGIN    = 80;
const OBSTACLE_MIN_PLAYER_DIST = 200;

// ── Radar ─────────────────────────────────────────────────────────────────────
const RADAR_X  = VIEWPORT_W - 115;
const RADAR_Y  = 10;
const RADAR_W  = 105;
const RADAR_H  = 105;
const RADAR_SCALE_X = RADAR_W / WORLD_W;
const RADAR_SCALE_Y = RADAR_H / WORLD_H;

// ── Waves ─────────────────────────────────────────────────────────────────────
const WAVE_BASE_ENEMIES    = 5;
const WAVE_ENEMY_INCREMENT = 2;
const WAVE_CLEAR_DELAY     = 200;

// ── Particles ─────────────────────────────────────────────────────────────────
const EXPLOSION_COUNT = 12;

// ── Ground grid ───────────────────────────────────────────────────────────────
const GRID_SIZE = 200;

// ── Game states ───────────────────────────────────────────────────────────────
const STATE_TITLE     = 'title';
const STATE_PLAYING   = 'playing';
const STATE_WAVECLEAR = 'waveclear';
const STATE_DEAD      = 'dead';
const STATE_GAMEOVER  = 'gameover';

// ── Enemy AI states ───────────────────────────────────────────────────────────
const AI_PATROL = 'patrol'; // waypoint patrol within section
const AI_ENGAGE = 'engage'; // hunting/engaging the player
