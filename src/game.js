import { worldConfig } from './worldConfig.js';
import { PRACTICE_ARCADE_LEVELS } from './modes/index.js';
import {
  WORLD_W,
  VIEWPORT_W,
  VIEWPORT_H,
  SECTION_W,
  SECTION_H,
  SECTION_COLS,
  CLR_BG,
  CLR_PRIMARY,
  CLR_ENEMY,
  PLAYER_FIRE_RATE_MS,
  SHOP_UPGRADES,
  BULLET_SPEED,
  CLR_OBSTACLE,
  CLR_GRID,
  CLR_SECTION,
  CLR_CRATER,
  GRID_SIZE,
  OBSTACLE_COUNT,
  OBSTACLE_MIN_SIZE,
  OBSTACLE_MAX_SIZE,
  OBSTACLE_TIER_SIZES,
  OBSTACLE_TYPES,
  OBSTACLE_SPAWN_MARGIN,
  OBSTACLE_MIN_PLAYER_DIST,
  EXPLOSION_COUNT,
  WAVE_BASE_ENEMIES,
  WAVE_ENEMY_INCREMENT,
  WAVE_CLEAR_DELAY,
  ENEMY_SCORE_VALUE,
  ENEMY_SHOT_HEARING_RANGE,
  STATE_TITLE,
  STATE_PLAYING,
  STATE_WAVECLEAR,
  STATE_DEAD,
  STATE_GAMEOVER,
  STATE_CONTROLS,
  STATE_LEVELCLEAR,
  GAMEMODE_WAVES,
  GAMEMODE_PRACTICE,
  LEVEL_CLEAR_DELAY,
  MINE_COUNT,
  MINE_SIZE,
  MINE_PROXIMITY_R,
  SENSOR_COUNT,
  SENSOR_SIZE,
  SENSOR_DETECT_RANGE,
  TURRET_SIZE,
  MINE_BLAST_R,
  CLR_MINE,
  CLR_SENSOR,
  BOSS_WAVE_INTERVAL,
  BOSS_SIZE,
  ENEMY_SIZE,
  CLR_BOSS,
  TURRET_COUNT,
  CLR_TURRET,
  PU_SHIELD,
  PU_RAPID,
  PU_SPEED,
  PU_RICOCHET,
  PU_NUKE,
  PU_RADAR,
  PU_COUNT,
  PU_SIZE,
  CLR_PU_RADAR,
  FUEL_DEPOT_COUNT,
  FUEL_DEPOT_SIZE,
  FUEL_DEPOT_SIPHON_R,
  FUEL_DEPOT_SIPHON_RATE,
  FUEL_DEPOT_SCORE_PER_UNIT,
  FUEL_DEPOT_MAX_FUEL,
  FUEL_DEPOT_BLAST_MIN_R,
  FUEL_DEPOT_BLAST_MAX_R,
} from './constants.js';
import {
  Camera,
  Player,
  Enemy,
  Scout,
  HeavyTank,
  Boss,
  Turret,
  PowerUp,
  Bunker,
  Obstacle,
  Particle,
  Crater,
  Radar,
  HUD,
  Mine,
  Shockwave,
  MuzzleFlash,
  FuelDepot,
  StealthTank,
  RotatingTurretTank,
  TacticalTank,
  Sensor,
} from './classes.js';
import {
  circlesOverlap,
  pushApart,
  pushCircleOutOfSquare,
  separateSolidCircles,
  isTankNearMine,
  isTankContactMine,
  isTankInBlast,
  insertHighScore,
  isHighScore,
  pickEnemyType,
  sectionAt,
  isNearAnyCircle,
} from './utils.js';
import {
  enemyShotSoundTypeForShooter,
  isEnemyShotAudible,
  proximityWarningIntervalMs,
} from './audio-utils.js';
import * as sound from './sound.js';

// ═══════════════════════════════════════════════════════════════════════════
// GLOBALS
// ═══════════════════════════════════════════════════════════════════════════
let player, camera, radar, hud;
let enemies = [];
let turrets = [];
let powerups = [];
let playerBullets = [];
let enemyBullets = [];
let obstacles = [];
let bunkers = [];
let mines = [];
let sensors = [];
let craters = [];
let fuelDepots = [];
let particles = [];
let wave = 1;
let gameState = STATE_TITLE;
let _waveConfig = { enemyBulletsDestroyScenery: false };
let waveClearTimer = 0;
let deadTimer = 0;

const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  fire: false,
  turretLeft: false,
  turretRight: false,
  turretReset: false,
};

// ── Control mode ──────────────────────────────────────────────────────────────
const CTRL_FIXED = 'fixed';
const CTRL_ROTATING = 'rotating';
let controlMode = CTRL_ROTATING; // active scheme; set from controls screen
// -1 = ATTRACT PANEL, 0 = START GAME, 1 = START ON WAVE, 2 = GAME MODE, 3 = CONTROL MODE, 4 = FULL SCREEN
let _titleCursor = 0;
let _controlCursor = 1; // 0 = FIXED TURRET, 1 = ROTATING TURRET (controls screen)
let _startWave = 1; // wave number selected on title screen (1–10)
let gameMode = GAMEMODE_WAVES; // active game mode — set from title screen
let _paLevel = 1; // current Practice Arcade level (1-based)
let levelClearTimer = 0; // countdown before space input accepted on level-clear screen

// Tracks previous gamepad fire state for edge-detection (start/restart).
let _prevGamepadFire = false;
// Rate-limit mine proximity beep (ms timestamp of last beep)
let _lastMineBeepMs = 0;
let _lastPowerupBeepMs = 0;
let _lastSiphonBeepMs = 0;
let _siphonScoreAccum = 0; // fractional score accumulator for fuel siphoning
let _pickupMsg = ''; // powerup pickup notification text
let _pickupMsgUntil = 0; // millis() timestamp when notification expires
// Cap enemy fire sounds to avoid cacophony when many enemies shoot at once
let _enemySoundsThisFrame = 0;
let _prevDpadUp = false;
let _prevDpadDown = false;
let _prevDpadLeft = false;
let _prevDpadRight = false;
let _prevStickUp = false;
let _prevStickDown = false;
let _prevStickLeft = false;
let _prevStickRight = false;
let _shiftWLastMs = 0; // timestamp of last Shift+W press (double-tap turret reset)
let _prevLB = false; // gamepad left bumper (zoom out)
let _prevRB = false; // gamepad right bumper (zoom in)

// ── Zoom ──────────────────────────────────────────────────────────────────────
// Covers the same 0.4–2.0× range as the mouse wheel in discrete steps
const _ZOOM_LEVELS = [0.6, 0.8, 1.0, 1.2, 1.4];
let _zoomLevelIdx = 2; // index into _ZOOM_LEVELS; default 1.0×

// ── Cursor hide ───────────────────────────────────────────────────────────────
let _lastMouseMoveMs = 0;
const CURSOR_HIDE_DELAY_MS = 3000; // hide after 3s of no movement on menus

// ── Attract mode ──────────────────────────────────────────────────────────────
let _attractIdx = 0;
let _attractTimer = 0; // frames elapsed on current item
let _attractEntity = null; // current dummy entity instance
const ATTRACT_DURATION = 300; // 5 s at 60 fps

// ── Danger alert messages ─────────────────────────────────────────────────
const DANGER_MESSAGES = [
  '! ALERT !',
  '!! RED ALERT !!',
  '!! INTRUDER ALERT !!',
  '! HOSTILE DETECTED !',
  '!! COMBAT ALERT !!',
  '! THREAT DETECTED !',
  '!! UNDER ATTACK !!',
  '! ENEMY CONTACT !',
];
let _dangerMsg = DANGER_MESSAGES[0];
let _wasDanger = false;

// ── Upgrade shop state ────────────────────────────────────────────────────
const upgrades = {}; // e.g. { armour: 1, engine: 2, ... }
for (const u of SHOP_UPGRADES) upgrades[u.id] = 0;

let _shopCursor = 0; // currently highlighted row
let _shopMsg = ''; // feedback message (e.g. "PURCHASED" / "NOT ENOUGH SCORE")
let _shopMsgTimer = 0; // millis until _shopMsg clears
let _waveClearShopReady = false; // false during 3-s countdown, true when shop is active

// ── Active power-up state ─────────────────────────────────────────────────
const pu = {
  shield: false, // boolean — consumed on next hit
  rapidUntil: 0, // millis timestamp
  speedUntil: 0, // millis timestamp
  ricochetUntil: 0, // millis timestamp
  radarUntil: 0, // millis timestamp — reveals hidden radar items
};

function puActive(type) {
  switch (type) {
    case PU_RAPID:
      return millis() < pu.rapidUntil;
    case PU_SPEED:
      return millis() < pu.speedUntil;
    case PU_RICOCHET:
      return millis() < pu.ricochetUntil;
    case PU_RADAR:
      return millis() < pu.radarUntil;
    default:
      return false;
  }
}

// ── High scores ───────────────────────────────────────────────────────────
const HS_KEY = 'zob2d_hiscores';

function loadHighScores() {
  try {
    return JSON.parse(localStorage.getItem(HS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHighScore(score, waveNum) {
  const updated = insertHighScore(loadHighScores(), { score, wave: waveNum });
  localStorage.setItem(HS_KEY, JSON.stringify(updated));
  return updated;
}

let _highScores = loadHighScores(); // cached; refreshed after each game over
let _lastScoreIsHigh = false; // true when the just-ended game made the table
let _canvasEl = null;

function _fitCanvasToWindow() {
  // Canvas scaling is handled entirely by CSS (min(100vw, 100vh) in index.html).
  // No JS pixel-size manipulation needed — the pixel buffer stays at VIEWPORT_W×H
  // so background() always clears the full buffer without resize artifacts.
}

function _isFullscreen() {
  return !!document.fullscreenElement;
}

function _setFullscreen(enabled) {
  if (enabled) {
    if (!_isFullscreen() && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
    return;
  }
  if (_isFullscreen() && document.exitFullscreen) {
    void document.exitFullscreen().catch(() => {});
  }
}

function _toggleFullscreen() {
  _setFullscreen(!_isFullscreen());
}

function _titleAdjust(dir) {
  if (_titleCursor === 0) {
    // Toggle game mode and clamp _startWave to the new mode's level count
    gameMode = gameMode === GAMEMODE_WAVES ? GAMEMODE_PRACTICE : GAMEMODE_WAVES;
    const maxLevel = gameMode === GAMEMODE_WAVES ? 10 : PRACTICE_ARCADE_LEVELS.length;
    _startWave = Math.max(1, Math.min(maxLevel, _startWave));
  }
  if (_titleCursor === 1) {
    const maxLevel = gameMode === GAMEMODE_WAVES ? 10 : PRACTICE_ARCADE_LEVELS.length;
    _startWave = Math.max(1, Math.min(maxLevel, _startWave + dir));
  }
  if (_titleCursor === 3) _setFullscreen(dir > 0);
}

// Title screen navigation helpers — handle 6-position cycle: -1 (attract), 0–4 (menu)
function _titleNavUp() {
  if (_titleCursor === 0) _titleCursor = -1;
  else if (_titleCursor === -1) _titleCursor = 4;
  else _titleCursor--;
  sound.menuMove();
}
function _titleNavDown() {
  if (_titleCursor === 4) _titleCursor = -1;
  else if (_titleCursor === -1) _titleCursor = 0;
  else _titleCursor++;
  sound.menuMove();
}
function _titleNavLeft() {
  if (_titleCursor === -1) {
    _attractIdx = (_attractIdx - 1 + _ATTRACT_ITEMS.length) % _ATTRACT_ITEMS.length;
    _attractTimer = 0;
    _attractEntity = null;
    sound.menuMove();
  } else {
    _titleAdjust(-1);
  }
}
function _titleNavRight() {
  if (_titleCursor === -1) {
    _attractIdx = (_attractIdx + 1) % _ATTRACT_ITEMS.length;
    _attractTimer = 0;
    _attractEntity = null;
    sound.menuMove();
  } else {
    _titleAdjust(+1);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// p5 SETUP
// ═══════════════════════════════════════════════════════════════════════════
function setup() {
  // Fix pixel buffer to exactly VIEWPORT dimensions — prevents HiDPI/Retina
  // from creating a 2× buffer that can cause mismatched clears on resize.
  pixelDensity(1);
  _canvasEl = createCanvas(VIEWPORT_W, VIEWPORT_H);
  _fitCanvasToWindow();
  camera = new Camera();
  radar = new Radar();
  hud = new HUD();
  textFont('monospace');

  // Reset fire key when the window/iframe loses focus.
  window.addEventListener('blur', () => {
    keys.fire = false;
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// p5 DRAW  (main loop)
// ═══════════════════════════════════════════════════════════════════════════
function draw() {
  background(CLR_BG);

  // Hide cursor during gameplay always; hide on menus after 3s of no movement
  if (gameState === STATE_PLAYING || millis() - _lastMouseMoveMs > CURSOR_HIDE_DELAY_MS) {
    noCursor();
  } else {
    cursor();
  }

  // Rebuild movement keys fresh every frame from p5's internal key map.
  // This avoids stuck-key bugs caused by keyReleased not firing reliably in
  // iframe/preview environments. keyIsDown() is focus-aware and maintained by p5.
  keys.fire = keyIsDown(32); // SPACE — polled so it can't get stuck across state transitions
  // In ROTATING TURRET mode, Shift+A/D rotates the turret; W/S movement still works.
  // turretReset is a one-shot flag set by double-tap Shift+W in keyPressed() — never polled.
  const _shiftHeld = controlMode === CTRL_ROTATING && keyIsDown(SHIFT);
  if (_shiftHeld) {
    keys.up = keyIsDown(UP_ARROW) || keyIsDown(87); // movement still active
    keys.down = keyIsDown(DOWN_ARROW) || keyIsDown(83);
    keys.left = false; // hull rotation suppressed while turret keys active
    keys.right = false;
    keys.turretLeft = keyIsDown(LEFT_ARROW) || keyIsDown(65);
    keys.turretRight = keyIsDown(RIGHT_ARROW) || keyIsDown(68);
    // turretReset: leave as-is — set by double-tap in keyPressed(), cleared when Shift released
  } else {
    keys.up = keyIsDown(UP_ARROW) || keyIsDown(87); // UP or W
    keys.down = keyIsDown(DOWN_ARROW) || keyIsDown(83); // DOWN or S
    keys.left = keyIsDown(LEFT_ARROW) || keyIsDown(65); // LEFT or A
    keys.right = keyIsDown(RIGHT_ARROW) || keyIsDown(68); // RIGHT or D
    keys.turretLeft = false;
    keys.turretRight = false;
    keys.turretReset = false;
  }

  pollGamepad();

  switch (gameState) {
    case STATE_TITLE:
      drawTitle();
      break;
    case STATE_CONTROLS:
      drawControls();
      break;
    case STATE_PLAYING:
      drawPlaying();
      break;
    case STATE_WAVECLEAR:
      drawWaveClear();
      break;
    case STATE_LEVELCLEAR:
      drawLevelClear();
      break;
    case STATE_DEAD:
      drawDead();
      break;
    case STATE_GAMEOVER:
      drawGameOver();
      break;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TITLE SCREEN
// ═══════════════════════════════════════════════════════════════════════════
function drawTitle() {
  push();
  noStroke();
  textFont('monospace');

  // Title
  fill(CLR_PRIMARY);
  textAlign(CENTER, CENTER);
  textSize(58);
  text('ZONE OF BATTLE 2D', VIEWPORT_W / 2, VIEWPORT_H * 0.22);

  textSize(14);
  fill('#55AA55');
  textAlign(CENTER, CENTER);
  text('─────────────────────────────────', VIEWPORT_W / 2, VIEWPORT_H * 0.29);

  // Main menu — all items sit below the attract panel (bottom ~y430)
  // cursor: 0=GAME MODE  1=START ON WAVE/LEVEL  2=CONTROL MODE  3=FULL SCREEN  4=START GAME
  const cx = VIEWPORT_W * 0.2;
  textAlign(LEFT, CENTER);
  const ctrlLabel = controlMode === CTRL_ROTATING ? 'ROTATING TURRET' : 'FIXED TURRET';
  const maxLevel = gameMode === GAMEMODE_WAVES ? 10 : PRACTICE_ARCADE_LEVELS.length;
  const waveLabel = _titleCursor === 1 ? `\u25c4 ${_startWave} \u25ba` : String(_startWave);
  const waveLine =
    gameMode === GAMEMODE_WAVES ? `START ON WAVE  ${waveLabel}` : `START ON LEVEL  ${waveLabel}`;
  const fullScreenLabel = _isFullscreen() ? 'YES' : 'NO';
  const gameModeLabel = gameMode === GAMEMODE_WAVES ? 'WAVES' : 'PRACTICE ARCADE';
  const gameModeArrows = _titleCursor === 0 ? `\u25c4 ${gameModeLabel} \u25ba` : gameModeLabel;
  const items = [
    `GAME MODE  \u2013  ${gameModeArrows}`,
    waveLine,
    `CONTROL MODE  \u2013  ${ctrlLabel}`,
    `FULL SCREEN  \u2013  ${fullScreenLabel}`,
    'START GAME',
  ];
  const itemY = [
    VIEWPORT_H * 0.565,
    VIEWPORT_H * 0.635,
    VIEWPORT_H * 0.705,
    VIEWPORT_H * 0.775,
    VIEWPORT_H * 0.845,
  ];

  for (let i = 0; i < items.length; i++) {
    const sel = i === _titleCursor;
    fill(sel ? CLR_PRIMARY : '#55AA55');
    textSize(21);
    text(`${sel ? '>' : ' '}  ${items[i]}`, cx, itemY[i]);
  }

  // Description / hint shown just below the selected item
  if (_titleCursor === 0) {
    const desc =
      gameMode === GAMEMODE_WAVES
        ? 'Increasing enemy waves \u2014 earn upgrades between waves'
        : 'Structured levels \u2014 face fixed formations across 3 sectors';
    fill('#55AA55');
    textSize(12);
    textAlign(LEFT, CENTER);
    text(`\u2190 \u2192  ${desc}`, cx + 20, VIEWPORT_H * 0.598);
  }
  if (_titleCursor === 1) {
    const unit = gameMode === GAMEMODE_WAVES ? 'WAVE' : 'LEVEL';
    fill('#55AA55');
    textSize(12);
    textAlign(LEFT, CENTER);
    text(`\u2190 \u2192  SELECT START ${unit}   (1\u2013${maxLevel})`, cx + 20, VIEWPORT_H * 0.668);
  }
  if (_titleCursor === 3) {
    fill('#55AA55');
    textSize(12);
    textAlign(LEFT, CENTER);
    text('\u2190 NO   \u2192 YES   SPACE TOGGLE', cx + 20, VIEWPORT_H * 0.808);
  }

  textSize(13);
  fill('#55AA55');
  textAlign(CENTER, CENTER);
  text(
    'UP/DOWN SELECT   \u2190\u2192 ADJUST VALUE   SPACE/A/RT/RB ACTION',
    VIEWPORT_W * 0.37,
    VIEWPORT_H * 0.92,
  );

  pop();

  // High score table — right column
  _drawHighScoreTable();

  // Attract mode panel — bottom centre
  _drawAttractMode();
}

function drawControls() {
  push();
  noStroke();
  textFont('monospace');

  // Title
  fill(CLR_PRIMARY);
  textAlign(CENTER, CENTER);
  textSize(40);
  text('CONTROL MODE', VIEWPORT_W / 2, VIEWPORT_H * 0.16);

  textSize(14);
  fill('#55AA55');
  textAlign(CENTER, CENTER);
  text('─────────────────────────────────', VIEWPORT_W / 2, VIEWPORT_H * 0.25);

  // Options
  const cx = VIEWPORT_W * 0.25;
  textAlign(LEFT, CENTER);
  const opts = ['FIXED TURRET', 'ROTATING TURRET'];
  const optY = [VIEWPORT_H * 0.34, VIEWPORT_H * 0.43];

  for (let i = 0; i < opts.length; i++) {
    const sel = i === _controlCursor;
    fill(sel ? CLR_PRIMARY : '#55AA55');
    textSize(24);
    text(`${sel ? '>' : ' '}  ${opts[i]}`, cx, optY[i]);
  }

  // Mode hints
  textSize(14);
  fill('#55AA55');
  if (_controlCursor === 0) {
    const y0 = VIEWPORT_H * 0.56;
    const dy = VIEWPORT_H * 0.057;
    text('W / UP             MOVE FORWARD', cx, y0);
    text('S / DOWN           MOVE BACKWARD', cx, y0 + dy * 1);
    text('A / D              ROTATE TANK', cx, y0 + dy * 2);
    text('SPACE              FIRE', cx, y0 + dy * 3);
    text('GAMEPAD: LS MOVE/ROTATE   A/RT/RB FIRE', cx, y0 + dy * 4);
  } else {
    const y0 = VIEWPORT_H * 0.53;
    const dy = VIEWPORT_H * 0.052; // tighter line spacing
    text('W / UP             MOVE FORWARD', cx, y0);
    text('S / DOWN           MOVE BACKWARD', cx, y0 + dy * 1);
    text('A / D              ROTATE TANK', cx, y0 + dy * 2);
    text('SHIFT + A / D      ROTATE TURRET', cx, y0 + dy * 3);
    text('SHIFT+W x2         RESET TURRET TO FRONT', cx, y0 + dy * 4);
    text('SPACE              FIRE', cx, y0 + dy * 5);
    text('GAMEPAD: LS HULL  RSX TURRET  LT RESET  RT/RB FIRE', cx, y0 + dy * 6);
  }

  fill('#55AA55');
  textSize(13);
  textAlign(CENTER, CENTER);
  text(
    'UP / DOWN SELECT   SPACE CONFIRM   GAMEPAD DPAD SELECT + A/RT/RB CONFIRM',
    VIEWPORT_W / 2,
    VIEWPORT_H * 0.95,
  );

  pop();
}

function _drawHighScoreTable() {
  const scores = _highScores;
  push();
  noStroke();
  textFont('monospace');
  textAlign(RIGHT, CENTER);

  const rx = VIEWPORT_W * 0.96; // right edge of table
  let ry = VIEWPORT_H * 0.38;
  const rowH = VIEWPORT_H * 0.045;

  textSize(11);
  fill('#55AA55');
  text('HIGH SCORES', rx, ry);
  ry += rowH * 0.85;

  textSize(11);
  fill('#55AA55');
  text('#   SCORE     WAVE', rx, ry);
  ry += rowH * 0.75;

  if (scores.length === 0) {
    textSize(11);
    fill('#55AA55');
    text('  no scores yet', rx, ry);
  } else {
    for (let i = 0; i < scores.length; i++) {
      const entry = scores[i];
      const rank = String(i + 1).padStart(2, ' ');
      const sc = String(entry.score).padStart(7, '0');
      const wv = String(entry.wave).padStart(4, ' ');
      textSize(11);
      fill(i === 0 ? '#FFFF44' : CLR_PRIMARY);
      text(`${rank}  ${sc}   ${wv}`, rx, ry);
      ry += rowH;
    }
  }
  pop();
}

// ── Attract mode ─────────────────────────────────────────────────────────────

const _ATTRACT_ITEMS = [
  {
    key: 'player',
    title: 'YOUR TANK',
    desc1: "That's you. Three lives to complete",
    desc2: 'the mission. Do not get hit.',
    create: (cx, cy) => new Player(cx, cy),
  },
  {
    key: 'enemy',
    title: 'ENEMY TANK',
    desc1: 'Standard combat tank.',
    desc2: 'Patrols its section and hunts intruders.',
    create: (cx, cy) => new Enemy(cx, cy, 0, 0),
  },
  {
    key: 'scout',
    title: 'SCOUT TANK',
    desc1: 'Fast, lightly armoured.',
    desc2: 'Patrols with a wide vision cone.',
    create: (cx, cy) => new Scout(cx, cy, 0, 0),
  },
  {
    key: 'heavy',
    title: 'HEAVY TANK',
    desc1: 'Thick-plated. Takes 3 hits to destroy.',
    desc2: 'Fires slowly.',
    create: (cx, cy) => {
      const t = new HeavyTank(cx, cy, 0, 0);
      t.hp = 3;
      return t;
    },
  },
  {
    key: 'boss',
    title: 'BOSS TANK',
    desc1: 'Appears every 5th wave. Five hit points.',
    desc2: 'Highly dangerous.',
    create: (cx, cy) => {
      const b = new Boss(cx, cy);
      b._glowPhase = 0;
      return b;
    },
  },
  {
    key: 'turret',
    title: 'GUN TURRET',
    desc1: 'Stationary but accurate.',
    desc2: 'Tracks and fires in all directions.',
    create: (cx, cy) => new Turret(cx, cy),
  },
  {
    key: 'bunker',
    title: 'BUNKER',
    desc1: 'Spawns enemy tanks.',
    desc2: 'Destroy it to stop reinforcements.',
    create: (cx, cy) => new Bunker(cx, cy, 0, 0, { size: 30 }),
  },
  {
    key: 'mine',
    title: 'MINE',
    desc1: 'Explodes on contact.',
    desc2: 'Pulses orange when you get close.',
    create: (cx, cy) => new Mine(cx, cy),
  },
  {
    key: 'sensor',
    title: 'BURIED SENSOR',
    desc1: 'Hidden underground. Get too close and',
    desc2: 'it sounds the alarm — alerting nearby enemies.',
    create: (cx, cy) => {
      const s = new Sensor(cx, cy, 0, 0);
      s.triggered = true; // show active state in attract mode
      return s;
    },
  },
  {
    key: 'shield',
    title: 'SHIELD',
    desc1: 'Absorbs one bullet hit completely.',
    desc2: '',
    create: (cx, cy) => new PowerUp(cx, cy, PU_SHIELD),
  },
  {
    key: 'rapid',
    title: 'RAPID FIRE',
    desc1: 'Triples fire rate for 10 seconds.',
    desc2: '',
    create: (cx, cy) => new PowerUp(cx, cy, PU_RAPID),
  },
  {
    key: 'speed',
    title: 'SPEED BOOST',
    desc1: 'Increases movement speed 50%',
    desc2: 'for 8 seconds.',
    create: (cx, cy) => new PowerUp(cx, cy, PU_SPEED),
  },
  {
    key: 'ricochet',
    title: 'RICOCHET',
    desc1: 'Bullets bounce off walls once',
    desc2: 'for 15 seconds.',
    create: (cx, cy) => new PowerUp(cx, cy, PU_RICOCHET),
  },
  {
    key: 'nuke',
    title: 'NUKE',
    desc1: 'Destroys all enemies in your',
    desc2: 'current section instantly.',
    create: (cx, cy) => new PowerUp(cx, cy, PU_NUKE),
  },
  {
    key: 'pyramid',
    title: 'PYRAMID',
    desc1: 'Blocks movement and bullets.',
    desc2: 'Bigger = more hits to destroy  (1–5).',
    create: (cx, cy) => new Obstacle(cx, cy, 'pyramid', 30),
  },
  {
    key: 'pillar',
    title: 'PILLAR',
    desc1: 'Blocks movement and bullets.',
    desc2: 'Bigger = more hits to destroy  (1–5).',
    create: (cx, cy) => new Obstacle(cx, cy, 'pillar', 30),
  },
  {
    key: 'rock',
    title: 'ROCK OUTCROP',
    desc1: 'Blocks movement and bullets.',
    desc2: 'Three hits to destroy.',
    create: (cx, cy) => new Obstacle(cx, cy, 'rock', 28),
  },
  {
    key: 'crater',
    title: 'CRATER',
    desc1: 'Left by destroyed obstacles.',
    desc2: 'Does not block bullets.',
    create: (cx, cy) => new Crater(cx, cy),
  },
  {
    key: 'fueldepot',
    title: 'FUEL DEPOT',
    desc1: 'Stand next to it to siphon fuel for score.',
    desc2: 'Shoot it to explode — bigger blast when full.',
    create: (cx, cy) => new FuelDepot(cx, cy),
  },
  {
    key: 'zoom',
    title: 'ZOOM VIEW',
    desc1: 'Mouse Wheel  or  LB / RB shoulder buttons',
    desc2: 'to zoom the view in and out  ( 0.6\u00d7 \u2013 1.4\u00d7 ).',
    // Returns a plain object whose draw() renders a magnifying-glass icon
    create: (cx, cy) => ({
      _cx: cx,
      _cy: cy,
      _phase: 0,
      draw() {
        this._phase += 0.04;
        const t = this._phase;
        // Animated zoom pulse — lens scale oscillates between 0.7× and 1.6×
        const pulse = 1.0 + 0.45 * Math.sin(t);

        push();
        translate(this._cx, this._cy - 8);

        // ── Concentric rings to suggest changing zoom level ──────────────
        noFill();
        strokeWeight(1);
        for (let i = 1; i <= 3; i++) {
          const r = i * 18 * pulse;
          const alpha = Math.max(0, 255 - i * 55);
          stroke(0, alpha, 0);
          ellipse(0, 0, r * 2, r * 2);
        }

        // ── Magnifying glass lens ────────────────────────────────────────
        const lensR = 22 * pulse;
        stroke(CLR_PRIMARY);
        strokeWeight(2);
        noFill();
        ellipse(0, 0, lensR * 2, lensR * 2);

        // Cross-hairs inside lens
        strokeWeight(1);
        stroke('#55AA55');
        const ch = lensR * 0.55;
        line(-ch, 0, ch, 0);
        line(0, -ch, 0, ch);

        // Handle — bottom-right
        const ha = Math.PI * 0.78;
        const hx1 = Math.cos(ha) * lensR;
        const hy1 = Math.sin(ha) * lensR;
        stroke(CLR_PRIMARY);
        strokeWeight(3);
        line(hx1, hy1, hx1 + 14, hy1 + 14);

        // ── +/- labels left and right of lens ───────────────────────────
        noStroke();
        fill(CLR_PRIMARY);
        textFont('monospace');
        textAlign(CENTER, CENTER);
        textSize(13);
        text('\u2212', -50, 0); // minus sign
        text('+', 50, 0);

        pop();
      },
    }),
  },
  {
    key: 'stealth',
    title: 'STEALTH TANK',
    desc1: 'Not shown on radar. Stops to aim its turret,',
    desc2: 'then fires. Collect RADAR SWEEP to detect it.',
    create: (cx, cy) => {
      const t = new StealthTank(cx, cy, 0, 0);
      t._stealthState = 'aim'; // demo it in aiming pose
      t._phase = 0;
      return t;
    },
  },
  {
    key: 'rotturret',
    title: 'ROTATING TURRET TANK',
    desc1: 'Keeps moving while its turret tracks you.',
    desc2: 'Fires when the barrel finds its mark.',
    create: (cx, cy) => {
      const t = new RotatingTurretTank(cx, cy, 0, 0);
      t.alertedUntil = Infinity;
      return t;
    },
  },
  {
    key: 'tactical',
    title: 'TACTICAL TANK',
    desc1: 'Moves OR aims — never both.',
    desc2: 'Stops dead to fire, then repositions instantly.',
    create: (cx, cy) => {
      const t = new TacticalTank(cx, cy, 0, 0);
      t.alertedUntil = Infinity;
      t._tacMode = 'aim'; // demo it in aiming pose
      t.turretAngle = Math.PI / 4;
      return t;
    },
  },
  {
    key: 'radarpu',
    title: 'RADAR SWEEP',
    desc1: 'Reveals all hidden items on the radar',
    desc2: 'including stealth tanks and power-ups.',
    create: (cx, cy) => new PowerUp(cx, cy, PU_RADAR),
  },
];

function _drawAttractMode() {
  const isSelected = _titleCursor === -1;

  // Auto-advance only when not manually controlled
  if (!isSelected) {
    _attractTimer++;
    if (_attractTimer >= ATTRACT_DURATION) {
      _attractTimer = 0;
      _attractIdx = (_attractIdx + 1) % _ATTRACT_ITEMS.length;
      _attractEntity = null;
    }
  }

  const item = _ATTRACT_ITEMS[_attractIdx];
  const cx = 400;
  const cy = 302;

  // Instantiate entity on first frame of this slot
  if (_attractEntity === null) {
    _attractEntity = item.create(cx, cy);
  }

  // Per-frame animation increments
  const key = item.key;
  if (key === 'boss')
    _attractEntity._glowPhase = (_attractEntity._glowPhase + 0.05) % (Math.PI * 2);
  if (key === 'turret') _attractEntity.angle += 0.012;
  if (key === 'player' || key === 'enemy' || key === 'scout' || key === 'heavy')
    _attractEntity.angle += 0.008;
  if (key === 'stealth')
    _attractEntity.turretAngle = (_attractEntity.turretAngle + 0.022) % (Math.PI * 2);
  if (key === 'rotturret') {
    _attractEntity.angle += 0.008;
    _attractEntity.turretAngle = (_attractEntity.turretAngle + 0.025) % (Math.PI * 2);
  }
  if (key === 'tactical') {
    // Body slowly rotates; turret sweeps independently (demonstrating the two distinct axes)
    _attractEntity.angle += 0.006;
    _attractEntity.turretAngle = (_attractEntity.turretAngle + 0.018) % (Math.PI * 2);
  }

  // Panel geometry
  const px = 220;
  const py = 240;
  const pw = 360;
  const ph = 190;

  push();

  // Black background rect
  noStroke();
  fill(0);
  rect(px, py, pw, ph);

  // Border — bright when selected, dim otherwise
  noFill();
  stroke(isSelected ? CLR_PRIMARY : '#224422');
  strokeWeight(isSelected ? 1.5 : 1);
  rect(px, py, pw, ph);

  // Selection arrow on left edge (mirrors menu item style)
  if (isSelected) {
    noStroke();
    fill(CLR_PRIMARY);
    textFont('monospace');
    textAlign(RIGHT, CENTER);
    textSize(21);
    text('>', px - 6, py + ph / 2);
  }

  // Clip to panel so large entities don't overflow
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(px + 1, py + 1, pw - 2, ph - 2);
  drawingContext.clip();

  // Draw entity at panel centre
  _attractEntity.draw();

  drawingContext.restore();

  // Entity name
  noStroke();
  fill(CLR_PRIMARY);
  textFont('monospace');
  textAlign(CENTER, CENTER);
  textSize(14);
  text(item.title, cx, 355);

  // Description lines
  fill('#55AA55');
  textSize(11);
  text(item.desc1, cx, 373);
  text(item.desc2, cx, 388);

  // Progress dots — active dot always bright; selected state makes others slightly brighter
  const dotCount = _ATTRACT_ITEMS.length;
  const dotSpacing = 14;
  const dotsW = (dotCount - 1) * dotSpacing;
  const dotStartX = cx - dotsW / 2;
  for (let i = 0; i < dotCount; i++) {
    fill(i === _attractIdx ? CLR_PRIMARY : isSelected ? '#336633' : '#224422');
    noStroke();
    ellipse(dotStartX + i * dotSpacing, 408, 5, 5);
  }

  // Navigation hint when selected
  if (isSelected) {
    fill('#55AA55');
    textSize(11);
    textAlign(CENTER, CENTER);
    text('\u25c4 \u25ba  BROWSE   UP/DOWN SELECT', cx, 422);
  }

  pop();
}

// ═══════════════════════════════════════════════════════════════════════════
// PLAYING STATE
// ═══════════════════════════════════════════════════════════════════════════
function drawPlaying() {
  _enemySoundsThisFrame = 0; // reset per-frame enemy sound cap
  // ── UPDATE ────────────────────────────────────────────────────────────────
  // Apply active power-up + upgrade modifiers each frame before input
  const baseFireRate = Math.max(400, PLAYER_FIRE_RATE_MS - upgrades.reload * 300);
  player.fireRateMs = puActive(PU_RAPID) ? baseFireRate / 3 : baseFireRate;

  const shotFired = player.handleInput(
    keys,
    playerBullets,
    puActive(PU_SPEED),
    puActive(PU_RICOCHET),
    player._speedBonus ?? 0,
    BULLET_SPEED + (player._bulletSpeedBonus ?? 0),
  );
  if (shotFired) {
    alertEnemiesInSection(player.x, player.y);
    particles.push(new MuzzleFlash(player.x, player.y, player.firingAngle, player.size));
    sound.playerShoot();
  }
  player.update();
  camera.follow(player.x, player.y);

  for (const e of enemies) {
    e._mines = mines;
    e._mineAvoidChance = _waveConfig.mineAvoidChance;
    e._zoomFactor = camera.zoom;
    const fired = e.update(player, enemyBullets);
    if (fired) {
      alertEnemiesInSection(e.x, e.y);
      particles.push(new MuzzleFlash(e.x, e.y, e.angle, e.size));
      if (
        _enemySoundsThisFrame < 2 &&
        isEnemyShotAudible(player.x, player.y, e.x, e.y, ENEMY_SHOT_HEARING_RANGE)
      ) {
        sound.enemyShoot(enemyShotSoundTypeForShooter(e));
        _enemySoundsThisFrame++;
      }
    }
  }
  for (const b of bunkers) b.update(enemies);
  for (const t of turrets) {
    if (t.alive) {
      const fired = t.update(player, enemyBullets);
      if (fired) {
        particles.push(new MuzzleFlash(t.x, t.y, t.angle, t.size));
        if (
          _enemySoundsThisFrame < 2 &&
          isEnemyShotAudible(player.x, player.y, t.x, t.y, ENEMY_SHOT_HEARING_RANGE)
        ) {
          sound.enemyShoot(enemyShotSoundTypeForShooter(t));
          _enemySoundsThisFrame++;
        }
      }
    }
  }
  for (const b of playerBullets) b.update();
  for (const b of enemyBullets) b.update();
  for (const particle of particles) particle.update();

  // ── COLLISIONS ───────────────────────────────────────────────────────────
  handleCollisions();

  // ── CULL DEAD ─────────────────────────────────────────────────────────────
  playerBullets = playerBullets.filter((b) => b.alive);
  enemyBullets = enemyBullets.filter((b) => b.alive);
  particles = particles.filter((particle) => particle.alive);
  mines = mines.filter((mine) => mine.alive);
  sensors = sensors.filter((s) => s.alive);
  powerups = powerups.filter((p) => p.alive);

  // ── DRAW WORLD ────────────────────────────────────────────────────────────
  camera.begin();

  drawGroundGrid();

  // Craters (drawn on the ground before obstacles and tanks)
  for (const c of craters) {
    if (camera.isVisible(c.x, c.y, c.radius)) c.draw();
  }

  // Bunkers (above ground, below obstacles so they frame correctly)
  for (const b of bunkers) {
    if (camera.isVisible(b.x, b.y, b.size * 1.5)) b.draw();
  }

  // Obstacles (frustum culled)
  for (const o of obstacles) {
    if (camera.isVisible(o.x, o.y, o.size)) o.draw();
  }

  // Mines (frustum culled)
  for (const mine of mines) {
    if (camera.isVisible(mine.x, mine.y, mine.size * 2)) mine.draw();
  }

  // Sensors (frustum culled; triggered sensors show detection ring)
  for (const sensor of sensors) {
    if (camera.isVisible(sensor.x, sensor.y, SENSOR_DETECT_RANGE)) sensor.draw();
  }

  // Fuel depots (frustum culled)
  for (const depot of fuelDepots) {
    if (depot.alive && camera.isVisible(depot.x, depot.y, depot.size * 3)) depot.draw();
  }

  // Turrets
  for (const t of turrets) {
    if (t.alive && camera.isVisible(t.x, t.y, t.size * 2)) t.draw();
  }

  // Power-ups
  for (const p of powerups) {
    if (p.alive && camera.isVisible(p.x, p.y, p.size * 2)) p.draw();
  }

  // Particles (explosions)
  for (const particle of particles) particle.draw();

  // Enemy tanks
  for (const e of enemies) {
    if (e.alive && camera.isVisible(e.x, e.y, e.size * 2)) e.draw();
  }

  // Bullets
  for (const b of playerBullets) b.draw();
  for (const b of enemyBullets) b.draw();

  // Player
  player.draw();

  camera.end();

  // ── HUD / RADAR (screen space) ────────────────────────────────────────────
  const aliveEnemies = enemies.filter((e) => e.alive);
  hud.draw(player, wave, aliveEnemies.length);
  radar.draw(
    player,
    enemies,
    obstacles,
    bunkers,
    mines,
    turrets,
    fuelDepots,
    powerups,
    sensors,
    _waveConfig.radarConfig,
    puActive(PU_RADAR),
  );

  // Power-up pickup notification — fades out over 1.8 s
  if (_pickupMsg && millis() < _pickupMsgUntil) {
    const frac = (_pickupMsgUntil - millis()) / 1800; // 1.0→0.0
    const alpha = Math.floor(frac * 255);
    push();
    noStroke();
    // Drop shadow
    fill(0, 0, 0, alpha);
    textFont('monospace');
    textAlign(CENTER, CENTER);
    textSize(22);
    text(_pickupMsg, VIEWPORT_W / 2 + 1, VIEWPORT_H * 0.38 + 1);
    // Main text in powerup cyan/green
    fill(0, 255, 200, alpha);
    text(_pickupMsg, VIEWPORT_W / 2, VIEWPORT_H * 0.38);
    pop();
  }

  // Zoom indicator — shown only when not at default 1.0×
  if (Math.abs(camera.zoom - 1.0) > 0.01) {
    push();
    noStroke();
    fill('#55AA55');
    textFont('monospace');
    textAlign(LEFT, BOTTOM);
    textSize(11);
    text(`ZOOM ${camera.zoom.toFixed(1)}\u00d7`, 8, VIEWPORT_H - 8);
    pop();
  }

  // Power-up status bar
  _drawPowerupHUD();

  // Danger indicator when at least one enemy is actively hunting the player
  const danger = enemies.some((e) => e.alive && e.isAlerted());
  if (danger && !_wasDanger) {
    _dangerMsg = DANGER_MESSAGES[Math.floor(Math.random() * DANGER_MESSAGES.length)];
  }
  _wasDanger = danger;
  if (danger) hud.drawDanger(_dangerMsg);

  // ── STATE TRANSITIONS ─────────────────────────────────────────────────────
  // Note: player death → STATE_DEAD / STATE_GAMEOVER is handled in handleCollisions()

  const canSpawnMore = bunkers.some((b) => b.canSpawnMore());
  if (aliveEnemies.length === 0 && !canSpawnMore) {
    if (gameMode === GAMEMODE_PRACTICE) {
      levelClearTimer = LEVEL_CLEAR_DELAY;
      gameState = STATE_LEVELCLEAR;
      sound.waveClear();
    } else {
      wave++;
      waveClearTimer = WAVE_CLEAR_DELAY;
      _waveClearShopReady = false;
      _shopCursor = 0;
      gameState = STATE_WAVECLEAR;
      sound.waveClear();
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// WAVE CLEAR
// ═══════════════════════════════════════════════════════════════════════════
function drawWaveClear() {
  if (!_waveClearShopReady) {
    // Phase 1: 3-second countdown — world visible with completion message
    camera.begin();
    drawGroundGrid();
    for (const c of craters) {
      if (camera.isVisible(c.x, c.y, c.radius)) c.draw();
    }
    for (const b of bunkers) {
      if (camera.isVisible(b.x, b.y, b.size * 1.5)) b.draw();
    }
    for (const o of obstacles) {
      if (camera.isVisible(o.x, o.y, o.size)) o.draw();
    }
    for (const mine of mines) {
      if (camera.isVisible(mine.x, mine.y, mine.size * 2)) mine.draw();
    }
    for (const sensor of sensors) {
      if (camera.isVisible(sensor.x, sensor.y, SENSOR_DETECT_RANGE)) sensor.draw();
    }
    for (const t of turrets) {
      if (t.alive && camera.isVisible(t.x, t.y, t.size * 2)) t.draw();
    }
    camera.end();

    radar.draw(
      player,
      [],
      obstacles,
      bunkers,
      mines,
      turrets,
      fuelDepots,
      powerups,
      sensors,
      _waveConfig.radarConfig,
      puActive(PU_RADAR),
    );
    hud.draw(player, wave - 1, 0);

    hud.drawCentreMessage('SECTOR CLEAR', 36, 0.32);
    hud.drawSmallCentreMessage(`WAVE ${wave - 1} COMPLETE`, 18, 0.42);

    const nextIsBoss = wave % BOSS_WAVE_INTERVAL === 0;
    if (nextIsBoss && frameCount % 40 < 24) {
      hud.drawSmallCentreMessage('\u26a0  BOSS  INCOMING  \u26a0', 16, 0.6);
    }

    waveClearTimer--;
    if (waveClearTimer <= 0) {
      _waveClearShopReady = true;
    }
  } else {
    // Phase 2: shop — clear background, player selects upgrades then starts next wave
    background(0);
    hud.draw(player, wave - 1, 0);
    hud.drawSmallCentreMessage(`WAVE ${wave - 1} COMPLETE  \u2014  UPGRADE YOUR TANK`, 14, 0.12);
    _drawShop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// LEVEL CLEAR  (Practice Arcade only)
// ═══════════════════════════════════════════════════════════════════════════
function drawLevelClear() {
  camera.begin();
  drawGroundGrid();
  for (const c of craters) {
    if (camera.isVisible(c.x, c.y, c.radius)) c.draw();
  }
  for (const b of bunkers) {
    if (camera.isVisible(b.x, b.y, b.size * 1.5)) b.draw();
  }
  for (const o of obstacles) {
    if (camera.isVisible(o.x, o.y, o.size)) o.draw();
  }
  for (const mine of mines) {
    if (camera.isVisible(mine.x, mine.y, mine.size * 2)) mine.draw();
  }
  camera.end();

  hud.draw(player, _paLevel, 0);

  push();
  noStroke();
  textFont('monospace');
  textAlign(CENTER, CENTER);
  fill(CLR_PRIMARY);
  textSize(36);
  text('LEVEL CLEAR', VIEWPORT_W / 2, VIEWPORT_H * 0.32);
  fill('#55AA55');
  textSize(18);
  text(`LEVEL ${_paLevel} COMPLETE`, VIEWPORT_W / 2, VIEWPORT_H * 0.42);

  const nextLevel = _paLevel + 1;
  if (levelClearTimer <= 0 && frameCount % 50 < 32) {
    textSize(14);
    if (nextLevel <= PRACTICE_ARCADE_LEVELS.length) {
      text('PRESS  SPACE  FOR  NEXT  LEVEL', VIEWPORT_W / 2, VIEWPORT_H * 0.58);
    } else {
      text('ALL LEVELS COMPLETE  \u2013  PRESS SPACE', VIEWPORT_W / 2, VIEWPORT_H * 0.58);
    }
  }
  pop();

  if (levelClearTimer > 0) levelClearTimer--;
}

// ═══════════════════════════════════════════════════════════════════════════
// DEAD STATE  (player still has lives — brief pause then respawn)
// ═══════════════════════════════════════════════════════════════════════════
function drawDead() {
  // World keeps updating so the scene stays alive during the death pause
  for (const e of enemies) {
    e._mines = mines;
    e._mineAvoidChance = _waveConfig.mineAvoidChance;
    e._zoomFactor = camera.zoom;
    const fired = e.update(player, enemyBullets);
    if (fired) alertEnemiesInSection(e.x, e.y);
  }
  for (const b of bunkers) b.update(enemies);
  for (const b of playerBullets) b.update();
  for (const b of enemyBullets) b.update();
  for (const particle of particles) particle.update();

  playerBullets = playerBullets.filter((b) => b.alive);
  enemyBullets = enemyBullets.filter((b) => b.alive);
  particles = particles.filter((particle) => particle.alive);

  // Camera pinned to death position (player.x/y unchanged — respawn not called yet)
  camera.follow(player.x, player.y);

  // Draw world
  camera.begin();
  drawGroundGrid();
  for (const c of craters) {
    if (camera.isVisible(c.x, c.y, c.radius)) c.draw();
  }
  for (const b of bunkers) {
    if (camera.isVisible(b.x, b.y, b.size * 1.5)) b.draw();
  }
  for (const o of obstacles) {
    if (camera.isVisible(o.x, o.y, o.size)) o.draw();
  }
  for (const mine of mines) {
    if (camera.isVisible(mine.x, mine.y, mine.size * 2)) mine.draw();
  }
  for (const sensor of sensors) {
    if (camera.isVisible(sensor.x, sensor.y, SENSOR_DETECT_RANGE)) sensor.draw();
  }
  for (const t of turrets) {
    if (t.alive && camera.isVisible(t.x, t.y, t.size * 2)) t.draw();
  }
  for (const particle of particles) particle.draw();
  for (const e of enemies) {
    if (e.alive && camera.isVisible(e.x, e.y, e.size * 2)) e.draw();
  }
  for (const b of playerBullets) b.draw();
  for (const b of enemyBullets) b.draw();
  // Player is not drawn — they are dead
  camera.end();

  const aliveEnemies = enemies.filter((e) => e.alive);
  hud.draw(player, wave, aliveEnemies.length);
  radar.draw(
    player,
    enemies,
    obstacles,
    bunkers,
    mines,
    turrets,
    fuelDepots,
    powerups,
    sensors,
    _waveConfig.radarConfig,
    puActive(PU_RADAR),
  );

  hud.drawCentreMessage('TANK DESTROYED', 30, 0.45);
  const secsLeft = Math.ceil((deadTimer - millis()) / 1000);
  if (secsLeft > 0) {
    hud.drawSmallCentreMessage(`RESPAWNING IN ${secsLeft}...`, 16, 0.57);
  }

  if (millis() >= deadTimer) {
    player.respawn();
    _reapplyUpgrades(); // restore purchased stats after respawn resets them
    gameState = STATE_PLAYING;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// GAME OVER
// ═══════════════════════════════════════════════════════════════════════════
function drawGameOver() {
  _enemySoundsThisFrame = 0;
  // World keeps updating in the background — enemies patrol while overlay is shown
  for (const e of enemies) {
    e._mines = mines;
    e._mineAvoidChance = _waveConfig.mineAvoidChance;
    e._zoomFactor = camera.zoom;
    const fired = e.update(player, enemyBullets);
    if (fired) {
      if (
        _enemySoundsThisFrame < 2 &&
        isEnemyShotAudible(player.x, player.y, e.x, e.y, ENEMY_SHOT_HEARING_RANGE)
      ) {
        sound.enemyShoot(enemyShotSoundTypeForShooter(e));
        _enemySoundsThisFrame++;
      }
    }
  }
  for (const b of bunkers) b.update(enemies);
  for (const b of enemyBullets) b.update();
  for (const particle of particles) particle.update();

  enemyBullets = enemyBullets.filter((b) => b.alive);
  particles = particles.filter((particle) => particle.alive);

  camera.follow(player.x, player.y);

  camera.begin();
  drawGroundGrid();
  for (const c of craters) {
    if (camera.isVisible(c.x, c.y, c.radius)) c.draw();
  }
  for (const b of bunkers) {
    if (camera.isVisible(b.x, b.y, b.size * 1.5)) b.draw();
  }
  for (const o of obstacles) {
    if (camera.isVisible(o.x, o.y, o.size)) o.draw();
  }
  for (const mine of mines) {
    if (camera.isVisible(mine.x, mine.y, mine.size * 2)) mine.draw();
  }
  for (const sensor of sensors) {
    if (camera.isVisible(sensor.x, sensor.y, SENSOR_DETECT_RANGE)) sensor.draw();
  }
  for (const t of turrets) {
    if (t.alive && camera.isVisible(t.x, t.y, t.size * 2)) t.draw();
  }
  for (const particle of particles) particle.draw();
  for (const e of enemies) {
    if (e.alive && camera.isVisible(e.x, e.y, e.size * 2)) e.draw();
  }
  for (const b of enemyBullets) b.draw();
  camera.end();

  // Semi-transparent dark overlay so the text is readable over the live world
  push();
  noStroke();
  fill(0, 0, 0, 160);
  rect(0, 0, VIEWPORT_W, VIEWPORT_H);
  pop();

  hud.drawCentreMessage('GAME  OVER', 42, 0.2);
  hud.drawSmallCentreMessage(`FINAL SCORE: ${String(player.score).padStart(7, '0')}`, 18, 0.32);
  hud.drawSmallCentreMessage(`WAVE REACHED: ${wave}`, 14, 0.4);

  if (_lastScoreIsHigh && frameCount % 40 < 28) {
    hud.drawSmallCentreMessage('★  NEW  HIGH  SCORE  ★', 16, 0.5);
  }

  // Mini high-score table
  push();
  noStroke();
  textFont('monospace');
  textAlign(CENTER, CENTER);
  textSize(11);
  fill('#336633');
  text('── TOP SCORES ──', VIEWPORT_W / 2, VIEWPORT_H * 0.59);

  for (let i = 0; i < Math.min(_highScores.length, 5); i++) {
    const entry = _highScores[i];
    const rank = String(i + 1).padStart(2, ' ');
    const sc = String(entry.score).padStart(7, '0');
    const wv = String(entry.wave).padStart(3, ' ');
    const isNew = _lastScoreIsHigh && entry.score === player.score && i === 0;
    fill(isNew ? '#FFFF44' : CLR_PRIMARY);
    textSize(11);
    text(`${rank}  ${sc}   W${wv}`, VIEWPORT_W / 2, VIEWPORT_H * (0.65 + i * 0.063));
  }
  pop();

  if (frameCount % 60 < 42) {
    hud.drawSmallCentreMessage('PRESS  SPACE  TO  RETURN  TO  MENU', 14, 0.94);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// GROUND GRID
// ═══════════════════════════════════════════════════════════════════════════
function drawGroundGrid() {
  stroke(CLR_GRID[0], CLR_GRID[1], CLR_GRID[2]);
  strokeWeight(0.5);

  // Visible world range grows when zoomed out, shrinks when zoomed in
  const halfW = VIEWPORT_W / 2 / camera.zoom;
  const halfH = VIEWPORT_H / 2 / camera.zoom;
  const startX = Math.floor((camera.x - halfW) / GRID_SIZE) * GRID_SIZE;
  const startY = Math.floor((camera.y - halfH) / GRID_SIZE) * GRID_SIZE;
  const endX = startX + halfW * 2 + GRID_SIZE * 2;
  const endY = startY + halfH * 2 + GRID_SIZE * 2;

  for (let gx = startX; gx <= endX; gx += GRID_SIZE) {
    const clampedX = Math.max(0, Math.min(worldConfig.worldW, gx));
    line(clampedX, 0, clampedX, worldConfig.worldH);
  }
  for (let gy = startY; gy <= endY; gy += GRID_SIZE) {
    const clampedY = Math.max(0, Math.min(worldConfig.worldH, gy));
    line(0, clampedY, worldConfig.worldW, clampedY);
  }

  // Section boundaries (slightly brighter than the sub-grid)
  stroke(CLR_SECTION[0], CLR_SECTION[1], CLR_SECTION[2]);
  strokeWeight(1.2);
  for (let col = 0; col <= worldConfig.sectionCols; col++) {
    line(col * SECTION_W, 0, col * SECTION_W, worldConfig.worldH);
  }
  for (let row = 0; row <= worldConfig.sectionRows; row++) {
    line(0, row * SECTION_H, worldConfig.worldW, row * SECTION_H);
  }

  // World border (brightest)
  stroke(0, 160, 0);
  strokeWeight(2);
  noFill();
  rect(0, 0, worldConfig.worldW, worldConfig.worldH);
}

// ═══════════════════════════════════════════════════════════════════════════
// COLLISION DETECTION
// ═══════════════════════════════════════════════════════════════════════════
function handleCollisions() {
  // 1. Player bullets vs enemies (including Boss)
  for (const b of playerBullets) {
    if (!b.alive) continue;
    for (const e of enemies) {
      if (!e.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, e.x, e.y, e.radius)) {
        b.alive = false;
        // Boss uses multi-hit; regular enemies die immediately
        const killed = typeof e.hit === 'function' ? e.hit() : ((e.alive = false), true);
        if (killed) {
          player.score += e.value;
          const col = e instanceof Boss ? CLR_BOSS : CLR_ENEMY;
          spawnExplosion(e.x, e.y, col, e instanceof Boss ? 10 : 4);
        } else {
          // Boss took a hit but survived — spawn a spark to give feedback
          spawnSpark(b.x, b.y);
        }
        break;
      }
    }
  }

  // 1b. Player bullets vs turrets
  for (const b of playerBullets) {
    if (!b.alive) continue;
    for (const t of turrets) {
      if (!t.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, t.x, t.y, t.radius)) {
        b.alive = false;
        const killed = t.hit();
        if (killed) {
          player.score += t.value;
          spawnExplosion(t.x, t.y, CLR_TURRET, 5);
        } else {
          spawnSpark(b.x, b.y);
        }
        break;
      }
    }
  }

  // 1c. Player bullets vs sensors — one hit destroys; awards score
  for (const b of playerBullets) {
    if (!b.alive) continue;
    for (const sensor of sensors) {
      if (!sensor.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, sensor.x, sensor.y, sensor.radius)) {
        b.alive = false;
        sensor.hit();
        player.score += sensor.value;
        spawnExplosion(sensor.x, sensor.y, CLR_SENSOR, 3);
        break;
      }
    }
  }

  // 2. Enemy bullets vs player
  for (const b of enemyBullets) {
    if (!b.alive || !player.alive) continue;
    if (circlesOverlap(b.x, b.y, 4, player.x, player.y, player.radius)) {
      b.alive = false;
      // Shield absorbs one hit
      if (pu.shield) {
        pu.shield = false;
        spawnSpark(player.x, player.y); // visual feedback
        sound.playerHit();
        continue;
      }
      const deathX = player.x;
      const deathY = player.y;
      const killed = player.hit();
      sound.playerHit();
      if (killed) {
        spawnExplosion(deathX, deathY, CLR_PRIMARY, 7);
        deadTimer = millis() + 2000;
        gameState = player.lives > 0 ? STATE_DEAD : triggerGameOver();
      }
    }
  }

  // 3a. Player bullets vs obstacles — damage and potentially destroy.
  // Ricochet-capable bullets that haven't bounced yet are skipped here and
  // handled by section 11b so they reflect off the surface instead.
  for (const b of playerBullets) {
    if (!b.alive) continue;
    if (b.canBounce && !b.bounced) continue; // ricochet handles this
    for (const o of obstacles) {
      if (!o.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, o.x, o.y, o.radius)) {
        b.alive = false;
        spawnSpark(b.x, b.y);
        if (o.hit()) {
          // Obstacle destroyed — shatter into particles and leave a crater
          spawnExplosion(o.x, o.y, CLR_OBSTACLE, 3);
          _tryDropPowerup(o);
        } else {
          sound.obstacleHit();
        }
        break;
      }
    }
  }
  // Remove destroyed obstacles so they no longer block movement or bullets.
  obstacles = obstacles.filter((o) => o.alive);

  // 3b. Enemy bullets vs obstacles — bullets die; obstacles take damage when configured.
  for (const b of enemyBullets) {
    if (!b.alive) continue;
    for (const o of obstacles) {
      if (!o.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, o.x, o.y, o.radius)) {
        b.alive = false;
        spawnSpark(b.x, b.y);
        if (_waveConfig.enemyBulletsDestroyScenery) {
          if (o.hit()) {
            spawnExplosion(o.x, o.y, CLR_OBSTACLE, 3);
            _tryDropPowerup(o);
          } else {
            sound.obstacleHit();
          }
        }
        break;
      }
    }
  }
  if (_waveConfig.enemyBulletsDestroyScenery) {
    obstacles = obstacles.filter((o) => o.alive);
  }

  // 4. Player vs obstacles + craters + fuel depots (push apart)
  for (const o of obstacles) pushApart(player, o);
  for (const c of craters) pushApart(player, c);
  for (const d of fuelDepots) {
    if (d.alive) pushApart(player, d);
  }

  // 5. Enemies vs obstacles + craters + fuel depots (push apart)
  for (const e of enemies) {
    if (!e.alive) continue;
    for (const o of obstacles) pushApart(e, o);
    for (const c of craters) pushApart(e, c);
    for (const d of fuelDepots) {
      if (d.alive) pushApart(e, d);
    }
  }

  // 5b. Solid tanks — player/enemies and enemy/enemy cannot overlap
  for (const e of enemies) {
    if (!e.alive || !player.alive) continue;
    separateSolidCircles(player, e);
  }
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      if (!b.alive) continue;
      separateSolidCircles(a, b);
    }
  }

  // 6. Player bullets vs bunkers
  for (const b of playerBullets) {
    if (!b.alive) continue;
    for (const bunk of bunkers) {
      if (!bunk.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, bunk.x, bunk.y, bunk.radius)) {
        b.alive = false;
        const destroyed = bunk.hit();
        if (destroyed) spawnExplosion(bunk.x, bunk.y, CLR_ENEMY);
        else spawnSpark(b.x, b.y);
        break;
      }
    }
  }

  // 7. Enemy bullets vs bunkers (blocked, no damage — own structure)
  for (const b of enemyBullets) {
    if (!b.alive) continue;
    for (const bunk of bunkers) {
      if (!bunk.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, bunk.x, bunk.y, bunk.radius)) {
        b.alive = false;
        spawnSpark(b.x, b.y);
        break;
      }
    }
  }

  // 8. Player vs bunkers (push apart)
  for (const bunk of bunkers) {
    if (!bunk.alive) continue;
    pushCircleOutOfSquare(player, bunk);
  }

  // 9. Enemies vs bunkers (push apart)
  for (const e of enemies) {
    if (!e.alive) continue;
    for (const bunk of bunkers) {
      if (!bunk.alive) continue;
      pushCircleOutOfSquare(e, bunk);
    }
  }

  // 9b. Player & enemies vs turrets (push apart — turrets are solid)
  for (const t of turrets) {
    if (!t.alive) continue;
    pushApart(player, t);
    for (const e of enemies) {
      if (e.alive) pushApart(e, t);
    }
  }

  // 10a. Sensors — detect player proximity, periodic alarm, push-apart
  for (const sensor of sensors) {
    if (!sensor.alive) continue;
    // Only the player triggers a sensor; enemies pass through conceptually but are blocked physically
    const shouldAlarm = player.alive ? sensor.update(player.x, player.y) : false;
    if (shouldAlarm) {
      alertSectionsOverlappingCircle(sensor.x, sensor.y, SENSOR_DETECT_RANGE);
      sound.sensorAlarm();
    }
    // Solid obstacle — push player and all enemies away
    pushApart(player, sensor);
    for (const e of enemies) {
      if (e.alive) pushApart(e, sensor);
    }
  }

  // 10. Mines — proximity flash + contact explosion
  for (const mine of mines) {
    if (!mine.alive) continue;
    mine.near = false; // reset each frame before proximity checks

    const liveTanks = [...(player.alive ? [player] : []), ...enemies.filter((e) => e.alive)];

    for (const tank of liveTanks) {
      // Proximity: flash warning when tank centre is within MINE_PROXIMITY_R
      if (isTankNearMine(tank.x, tank.y, mine.x, mine.y, MINE_PROXIMITY_R)) {
        mine.near = true;
        // Rapid beep for player — interval shrinks linearly with proximity (600→80 ms)
        if (tank === player) {
          const dx = player.x - mine.x;
          const dy = player.y - mine.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const t = Math.max(0, Math.min(1, dist / MINE_PROXIMITY_R)); // 0=close, 1=far
          const interval = 80 + t * 520; // 80 ms when close, 600 ms when at edge
          if (millis() - _lastMineBeepMs > interval) {
            sound.mineWarning();
            _lastMineBeepMs = millis();
          }
        }
      }

      // Contact: explode when tank edge touches mine
      if (isTankContactMine(tank.x, tank.y, tank.radius, mine.x, mine.y, mine.radius)) {
        mine.alive = false;
        // Shockwave expanding-ring animation
        particles.push(new Shockwave(mine.x, mine.y));
        spawnExplosion(mine.x, mine.y, CLR_MINE, 10);

        // Blast: damage all tanks within MINE_BLAST_R of the mine centre
        if (player.alive && isTankInBlast(player.x, player.y, mine.x, mine.y, MINE_BLAST_R)) {
          if (pu.shield) {
            pu.shield = false;
            spawnSpark(player.x, player.y);
          } else {
            const killed = player.hit();
            if (killed) {
              spawnExplosion(player.x, player.y, CLR_PRIMARY, 7);
              deadTimer = millis() + 2000;
              gameState = player.lives > 0 ? STATE_DEAD : triggerGameOver();
            }
          }
        }
        for (const e of enemies) {
          if (!e.alive) continue;
          if (isTankInBlast(e.x, e.y, mine.x, mine.y, MINE_BLAST_R)) {
            e.alive = false;
            player.score += e.value;
            spawnExplosion(e.x, e.y, CLR_ENEMY);
          }
        }
        break; // mine is gone, no need to check remaining tanks
      }
    }
  }

  // 11. Player picks up power-ups — only player can collect; enemies pass through
  if (player.alive) {
    let nearestDist = Infinity;
    for (const p of powerups) {
      if (!p.alive) continue;
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= ENEMY_SHOT_HEARING_RANGE && dist < nearestDist) nearestDist = dist;
    }
    if (Number.isFinite(nearestDist)) {
      const interval = proximityWarningIntervalMs(nearestDist, ENEMY_SHOT_HEARING_RANGE, 95, 640);
      if (millis() - _lastPowerupBeepMs > interval) {
        sound.powerupWarning();
        _lastPowerupBeepMs = millis();
      }
    }
  }

  for (const p of powerups) {
    if (!p.alive) continue;
    if (!player.alive) continue;
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    if (dx * dx + dy * dy < (player.radius + p.radius) ** 2) {
      p.alive = false;
      _activatePowerup(p.type);
    }
  }

  // 11c. Fuel depots — bullets damage, player proximity siphons fuel
  for (const depot of fuelDepots) {
    if (!depot.alive) continue;

    // Player and enemy bullets hit depot
    for (const b of [...playerBullets, ...enemyBullets]) {
      if (!b.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, depot.x, depot.y, depot.radius)) {
        b.alive = false;
        spawnSpark(b.x, b.y);
        const explodes = depot.hit();
        if (explodes) {
          const blastR =
            FUEL_DEPOT_BLAST_MIN_R +
            (depot.fuel / FUEL_DEPOT_MAX_FUEL) * (FUEL_DEPOT_BLAST_MAX_R - FUEL_DEPOT_BLAST_MIN_R);
          spawnExplosion(depot.x, depot.y, '#FF8800', 18);
          sound.explosion(true);
          // Damage player if in blast
          if (player.alive && (player.x - depot.x) ** 2 + (player.y - depot.y) ** 2 < blastR ** 2) {
            if (pu.shield) {
              pu.shield = false;
              spawnSpark(player.x, player.y);
            } else {
              const killed = player.hit();
              if (killed) {
                spawnExplosion(player.x, player.y, CLR_PRIMARY, 7);
                deadTimer = millis() + 2000;
                gameState = player.lives > 0 ? STATE_DEAD : triggerGameOver();
              }
            }
          }
          // Damage enemies in blast
          for (const e of enemies) {
            if (!e.alive) continue;
            if ((e.x - depot.x) ** 2 + (e.y - depot.y) ** 2 < blastR ** 2) {
              e.alive = false;
              player.score += e.value;
              spawnExplosion(e.x, e.y, CLR_ENEMY);
            }
          }
        }
        break;
      }
    }

    if (!depot.alive) continue;

    // Player proximity → siphon fuel gradually
    if (player.alive) {
      const dx = player.x - depot.x;
      const dy = player.y - depot.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < FUEL_DEPOT_SIPHON_R) {
        const drainPerFrame = FUEL_DEPOT_SIPHON_RATE / 60;
        const drained = depot.drain(drainPerFrame);
        _siphonScoreAccum += drained * FUEL_DEPOT_SCORE_PER_UNIT;
        const wholePoints = Math.floor(_siphonScoreAccum);
        if (wholePoints > 0) {
          player.score += wholePoints;
          _siphonScoreAccum -= wholePoints;
        }
        // Burbling siphon sound every ~200ms
        if (drained > 0 && millis() - _lastSiphonBeepMs > 200) {
          sound.fuelSiphon();
          _lastSiphonBeepMs = millis();
        }
      }
    }
  }
  fuelDepots = fuelDepots.filter((d) => d.alive);

  // 11b. Ricochet — bounce player bullets off obstacles once; also damages obstacle
  if (puActive(PU_RICOCHET)) {
    for (const b of playerBullets) {
      if (!b.alive || b.bounced) continue;
      for (const o of obstacles) {
        if (!o.alive) continue;
        if (!circlesOverlap(b.x, b.y, 4, o.x, o.y, o.radius)) continue;
        // Reflect velocity off the normal from obstacle centre to bullet
        const nx = b.x - o.x;
        const ny = b.y - o.y;
        const len = Math.sqrt(nx * nx + ny * ny) || 1;
        const dot = b.vx * (nx / len) + b.vy * (ny / len);
        b.vx -= 2 * dot * (nx / len);
        b.vy -= 2 * dot * (ny / len);
        b.bounced = true;
        // Damage the obstacle (but don't kill the bullet — it bounced)
        if (o.hit()) {
          spawnExplosion(o.x, o.y, CLR_OBSTACLE, 3);
        }
        break;
      }
    }
  }
  // Remove any obstacles destroyed by ricochet bounces
  obstacles = obstacles.filter((o) => o.alive);
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPLOSIONS / SPARKS
// ═══════════════════════════════════════════════════════════════════════════
function _drawPowerupHUD() {
  const active = [];
  if (pu.shield) active.push({ label: 'SHIELD', col: '#00FFFF' });
  if (puActive(PU_RAPID)) {
    const secs = Math.ceil((pu.rapidUntil - millis()) / 1000);
    active.push({ label: `RAPID ${secs}s`, col: '#FF8800' });
  }
  if (puActive(PU_SPEED)) {
    const secs = Math.ceil((pu.speedUntil - millis()) / 1000);
    active.push({ label: `SPEED ${secs}s`, col: '#FFFF00' });
  }
  if (puActive(PU_RICOCHET)) {
    const secs = Math.ceil((pu.ricochetUntil - millis()) / 1000);
    active.push({ label: `RICOCHET ${secs}s`, col: '#FF44FF' });
  }
  if (puActive(PU_RADAR)) {
    const secs = Math.ceil((pu.radarUntil - millis()) / 1000);
    active.push({ label: `RADAR ${secs}s`, col: CLR_PU_RADAR });
  }
  if (active.length === 0) return;

  push();
  noStroke();
  textFont('monospace');
  textSize(11);
  textAlign(LEFT, BOTTOM);
  let bx = 8;
  for (const item of active) {
    fill(item.col);
    text(`[${item.label}]`, bx, VIEWPORT_H - 28);
    bx += item.label.length * 7.5 + 20;
  }
  pop();
}

// ── Shop helpers ──────────────────────────────────────────────────────────
function _shopBuy(idx) {
  const upg = SHOP_UPGRADES[idx];
  if (!upg) return;
  if (upgrades[upg.id] >= upg.cap) {
    _shopMsg = 'MAX LEVEL';
    _shopMsgTimer = millis() + 1500;
    return;
  }
  if (player.score < upg.cost) {
    _shopMsg = 'NOT ENOUGH SCORE';
    _shopMsgTimer = millis() + 1500;
    return;
  }
  player.score -= upg.cost;
  upgrades[upg.id]++;
  _applyUpgrade(upg.id);
  _shopMsg = 'PURCHASED';
  _shopMsgTimer = millis() + 1200;
}

function _applyUpgrade(id) {
  switch (id) {
    case 'armour':
      player.maxHp = (player.maxHp ?? 1) + 1;
      break;
    case 'engine':
      player._speedBonus = (player._speedBonus ?? 0) + 0.8;
      break;
    case 'reload':
      player.fireRateMs = Math.max(400, player.fireRateMs - 300);
      break;
    case 'velocity':
      player._bulletSpeedBonus = (player._bulletSpeedBonus ?? 0) + 3;
      break;
    case 'extralife':
      player.lives = Math.min(5, player.lives + 1);
      break;
  }
}

function _reapplyUpgrades() {
  // Called on respawn to reapply persistent stats (fireRate, speed etc are reset by respawn)
  for (const id of Object.keys(upgrades)) {
    for (let i = 0; i < upgrades[id]; i++) _applyUpgrade(id);
  }
}

function _drawShop() {
  push();
  noStroke();
  textFont('monospace');
  textAlign(LEFT, CENTER);

  const sx = VIEWPORT_W * 0.14;
  let sy = VIEWPORT_H * 0.28;
  const rowH = VIEWPORT_H * 0.1;

  textSize(20);
  fill(CLR_PRIMARY);
  textAlign(CENTER, CENTER);
  text('\u2500\u2500 UPGRADE SHOP \u2500\u2500', VIEWPORT_W / 2, sy - rowH * 0.6);

  textSize(15);
  fill('#55AA55');
  textAlign(CENTER, CENTER);
  text(`SCORE: ${String(player.score).padStart(7, '0')}`, VIEWPORT_W / 2, sy - rowH * 0.15);

  for (let i = 0; i < SHOP_UPGRADES.length; i++) {
    const upg = SHOP_UPGRADES[i];
    const owned = upgrades[upg.id];
    const maxed = owned >= upg.cap;
    const affordable = player.score >= upg.cost;
    const selected = i === _shopCursor;

    // Colour scheme: maxed = dim green, unaffordable = dim red, selected = white, normal = green
    const col = maxed ? '#336633' : affordable ? (selected ? '#FFFFFF' : CLR_PRIMARY) : '#553333';

    noStroke();
    textAlign(LEFT, CENTER);
    fill(col);
    textSize(15);
    text(`${selected ? '> ' : '  '}${upg.label}`, sx + 4, sy);
    textSize(12);
    fill(maxed ? '#336633' : selected ? '#AAAAAA' : '#666666');
    text(upg.desc, sx + 4, sy + rowH * 0.32);
    textAlign(RIGHT, CENTER);
    fill(col);
    textSize(13);
    text(maxed ? 'MAX' : `${upg.cost}pts  [${owned}/${upg.cap}]`, VIEWPORT_W * 0.86, sy);

    sy += rowH;
  }

  // START NEXT WAVE row
  {
    const selected = _shopCursor === SHOP_UPGRADES.length;
    const col = selected ? '#FFFFFF' : CLR_PRIMARY;
    noStroke();
    textAlign(CENTER, CENTER);
    fill(col);
    textSize(16);
    text(`${selected ? '> ' : '  '}START NEXT WAVE`, VIEWPORT_W / 2, sy + rowH * 0.2);
  }

  if (_shopMsg && millis() < _shopMsgTimer) {
    textAlign(CENTER, CENTER);
    fill('#FFFF44');
    textSize(14);
    text(_shopMsg, VIEWPORT_W / 2, VIEWPORT_H * 0.87);
  }

  textAlign(CENTER, CENTER);
  fill('#55AA55');
  textSize(12);
  text('W/S NAVIGATE   SPACE BUY / START WAVE', VIEWPORT_W / 2, VIEWPORT_H * 0.93);

  pop();
}

function _activatePowerup(type) {
  sound.powerup();
  const labels = {
    [PU_SHIELD]: 'SHIELD ACTIVE',
    [PU_RAPID]: 'RAPID FIRE',
    [PU_SPEED]: 'SPEED BOOST',
    [PU_RICOCHET]: 'RICOCHET',
    [PU_NUKE]: 'NUKE!',
    [PU_RADAR]: 'RADAR SWEEP',
  };
  _pickupMsg = labels[type] ?? 'POWER-UP';
  _pickupMsgUntil = millis() + 1800;
  switch (type) {
    case PU_SHIELD:
      pu.shield = true;
      break;
    case PU_RAPID:
      pu.rapidUntil = millis() + random(worldConfig.puDurationMin, worldConfig.puDurationMax + 1);
      break;
    case PU_SPEED:
      pu.speedUntil = millis() + random(worldConfig.puDurationMin, worldConfig.puDurationMax + 1);
      break;
    case PU_RICOCHET:
      pu.ricochetUntil =
        millis() + random(worldConfig.puDurationMin, worldConfig.puDurationMax + 1);
      break;
    case PU_NUKE:
      // Kill all alive enemies and turrets in the player's current section.
      {
        const playerSec = sectionAt(
          player.x,
          player.y,
          SECTION_W,
          SECTION_H,
          SECTION_COLS,
          worldConfig.sectionRows,
        );
        const inPlayerSection = (obj) => {
          const sec = sectionAt(
            obj.x,
            obj.y,
            SECTION_W,
            SECTION_H,
            SECTION_COLS,
            worldConfig.sectionRows,
          );
          return sec.col === playerSec.col && sec.row === playerSec.row;
        };

        for (const e of enemies) {
          if (!e.alive || !inPlayerSection(e)) continue;
          e.alive = false;
          player.score += e.value;
          spawnExplosion(e.x, e.y, CLR_ENEMY, 3);
        }
        for (const t of turrets) {
          if (!t.alive || !inPlayerSection(t)) continue;
          t.alive = false;
          player.score += t.value;
          spawnExplosion(t.x, t.y, CLR_TURRET, 3);
        }
      }

      _spawnNukeShockwaves(player.x, player.y);
      camera.shake(12, 24);
      break;
    case PU_RADAR:
      pu.radarUntil = millis() + random(20000, 60001);
      break;
  }
}

function _spawnNukeShockwaves(x, y) {
  const maxR = Math.hypot(VIEWPORT_W, VIEWPORT_H) * 0.8;
  const rings = 5;
  for (let i = 0; i < rings; i++) {
    particles.push(
      new Shockwave(x, y, {
        maxR,
        frames: 30 + i * 3,
        delayFrames: i * 4,
        outerCol: [255, 110, 110],
        innerCol: [255, 255, 255],
        outerWeight: 2.2,
        innerWeight: 1,
        innerScale: 0.7,
      }),
    );
  }
}

function spawnExplosion(x, y, col = CLR_CRATER, shakeStr = 4) {
  for (let i = 0; i < EXPLOSION_COUNT; i++) {
    particles.push(new Particle(x, y));
  }
  craters.push(new Crater(x, y, col));
  camera.shake(shakeStr, Math.round(shakeStr * 2));
  sound.explosion(shakeStr >= 7); // large = player death / boss
}

function spawnSpark(x, y) {
  for (let i = 0; i < 4; i++) {
    const spark = new Particle(x, y);
    spark.speed *= 0.5;
    spark.len *= 0.5;
    spark.decay *= 2;
    particles.push(spark);
  }
}

// When a pyramid is destroyed, roll maxHp-in-25 chance to drop a random power-up.
// Searches up to 20 random positions in a ring around the crater for a clear spot.
function _tryDropPowerup(obstacle) {
  if (obstacle.type === 'pyramid') {
    if (random() >= obstacle.maxHp / 25) return;
  } else if (obstacle.type === 'pillar') {
    if (random() >= obstacle.maxHp / 50) return;
  } else {
    return;
  }

  const r = PU_SIZE;
  for (let attempt = 0; attempt < 20; attempt++) {
    const a = random(TWO_PI);
    const d = random(50, 150); // ring: inside avoids new crater; outside avoids obstacle overlap
    const x = obstacle.x + Math.cos(a) * d;
    const y = obstacle.y + Math.sin(a) * d;
    // Stay within world bounds
    if (x < 0 || x > WORLD_W || y < 0 || y > worldConfig.worldH) continue;
    const clear =
      !craters.some((c) => circlesOverlap(x, y, r, c.x, c.y, c.radius)) &&
      !obstacles.some((o) => o.alive && circlesOverlap(x, y, r, o.x, o.y, o.radius)) &&
      !mines.some((m) => m.alive && circlesOverlap(x, y, r, m.x, m.y, m.radius)) &&
      !turrets.some((t) => t.alive && circlesOverlap(x, y, r, t.x, t.y, t.radius)) &&
      !sensors.some((s) => s.alive && circlesOverlap(x, y, r, s.x, s.y, s.radius)) &&
      !powerups.some((p) => p.alive && circlesOverlap(x, y, r, p.x, p.y, p.radius));
    if (clear) {
      const types = [PU_SHIELD, PU_RAPID, PU_SPEED, PU_RICOCHET, PU_NUKE, PU_RADAR];
      powerups.push(new PowerUp(x, y, random(types)));
      return;
    }
  }
  // No clear position found — drop skipped
}

// ═══════════════════════════════════════════════════════════════════════════
// BUNKER GENERATION
// ═══════════════════════════════════════════════════════════════════════════
function generateBunkers() {
  // Single bunker placed at the centre of section (2,0) — top-right, away from player start (1,1)
  const secCol = 2;
  const secRow = 0;
  const x = secCol * SECTION_W + SECTION_W / 2;
  const y = secRow * SECTION_H + SECTION_H / 2;
  return [
    new Bunker(x, y, secCol, secRow, {
      maxTanks: 10,
      spawnRules: [{ type: 'alert' }],
      spawnCount: 1,
      spawnDelayMs: 2000,
      destructible: true,
      shotsToDestroy: 4,
    }),
  ];
}

// ═══════════════════════════════════════════════════════════════════════════
// OBSTACLE GENERATION
// ═══════════════════════════════════════════════════════════════════════════
function generateObstacles() {
  const obs = [];
  const margin = OBSTACLE_SPAWN_MARGIN;
  const BUNKER_CLEARANCE = OBSTACLE_MAX_SIZE + 14;
  let attempts = 0;

  while (obs.length < OBSTACLE_COUNT && attempts < OBSTACLE_COUNT * 12) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Keep base footprints clear of landscape features.
    if (isNearAnyCircle(x, y, bunkers, BUNKER_CLEARANCE)) continue;

    // Avoid stacking
    const tooClose = obs.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE * 2.8) ** 2;
    });
    if (tooClose) continue;

    const type = random(OBSTACLE_TYPES);
    // Pyramid and pillar use 5 discrete tier sizes (HP = tier); rock uses a random size.
    const size =
      type === 'pyramid' || type === 'pillar'
        ? random(OBSTACLE_TIER_SIZES)
        : random(OBSTACLE_MIN_SIZE, OBSTACLE_MAX_SIZE);
    obs.push(new Obstacle(x, y, type, size));
  }
  return obs;
}

// ═══════════════════════════════════════════════════════════════════════════
// SECTION HELPERS
// ═══════════════════════════════════════════════════════════════════════════
function getSectionCoords(x, y) {
  return {
    col: Math.min(Math.floor(x / SECTION_W), worldConfig.sectionCols - 1),
    row: Math.min(Math.floor(y / SECTION_H), worldConfig.sectionRows - 1),
  };
}

function alertEnemiesInSection(x, y) {
  const { col, row } = getSectionCoords(x, y);
  for (const e of enemies) {
    // Alert based on where the enemy currently is, not its home section.
    const eSec = getSectionCoords(e.x, e.y);
    if (e.alive && eSec.col === col && eSec.row === row) {
      e.alert(x, y);
    }
  }
  for (const b of bunkers) {
    if (b.alive && b.section.col === col && b.section.row === row) {
      b.triggerAlert();
    }
  }
}

// Alert every section whose rectangle overlaps the given circle (for sensor alarms).
function alertSectionsOverlappingCircle(cx, cy, r) {
  for (let col = 0; col < worldConfig.sectionCols; col++) {
    for (let row = 0; row < worldConfig.sectionRows; row++) {
      const rx1 = col * SECTION_W;
      const ry1 = row * SECTION_H;
      const rx2 = rx1 + SECTION_W;
      const ry2 = ry1 + SECTION_H;
      // Closest point on section rectangle to circle centre
      const closestX = Math.max(rx1, Math.min(cx, rx2));
      const closestY = Math.max(ry1, Math.min(cy, ry2));
      const dx = cx - closestX;
      const dy = cy - closestY;
      if (dx * dx + dy * dy <= r * r) {
        for (const e of enemies) {
          // Alert based on where the enemy currently is, not its home section.
          const eSec = getSectionCoords(e.x, e.y);
          if (e.alive && eSec.col === col && eSec.row === row) e.alert(cx, cy);
        }
        for (const b of bunkers) {
          if (b.alive && b.section.col === col && b.section.row === row) b.triggerAlert();
        }
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// WAVE / ENEMY SPAWNING
// ═══════════════════════════════════════════════════════════════════════════
function _getWaveConfig(waveNum) {
  // Per-wave feature flags. Add wave-specific overrides here as needed.
  void waveNum; // reserved for future per-wave overrides
  return {
    enemyBulletsDestroyScenery: true,
    // Probability an alerted tank still avoids mines (0 = always reckless, 1 = always cautious).
    mineAvoidChance: 0.5,
    // Radar visibility config — which categories appear on the minimap.
    // powerups and stealthTanks are hidden by default; collect RADAR SWEEP to reveal.
    radarConfig: {
      enemies: true,
      obstacles: true,
      bunkers: true,
      mines: true,
      turrets: true,
      fuelDepots: true,
      powerups: false, // hidden — use RADAR SWEEP power-up to reveal
      stealthTanks: false, // hidden — revealed only by RADAR SWEEP
    },
  };
}

function spawnWave(waveNum) {
  _waveConfig = _getWaveConfig(waveNum);
  const count = WAVE_BASE_ENEMIES + (waveNum - 1) * WAVE_ENEMY_INCREMENT;
  enemies = [];
  craters = [];
  playerBullets = [];
  enemyBullets = [];
  powerups = spawnPowerups();

  // Reset bunker spawn counters for the new wave (bunkers persist; only their state resets)
  for (const b of bunkers) {
    b.tanksSpawned = 0;
    b._pendingSpawnAt = null;
    b._alertTriggered = false;
  }

  const isBossWave = waveNum % BOSS_WAVE_INTERVAL === 0;
  const playerSec = getSectionCoords(player.x, player.y);

  // Spawn regular enemies (fewer on boss waves)
  const regularCount = isBossWave ? Math.max(1, Math.floor(count / 2)) : count;
  for (let i = 0; i < regularCount; i++) {
    let secCol, secRow;
    let attempts = 0;
    do {
      secCol = Math.floor(random(SECTION_COLS));
      secRow = Math.floor(random(worldConfig.sectionRows));
      attempts++;
    } while (secCol === playerSec.col && secRow === playerSec.row && attempts < 20);

    const spawnMargin = 120;
    // Find a position clear of mines (instant death) and solid fuel depots
    const MINE_SAFE = MINE_SIZE + ENEMY_SIZE + 20;
    const DEPOT_SAFE = FUEL_DEPOT_SIZE + ENEMY_SIZE + 10;
    let ex, ey;
    let posAttempts = 0;
    do {
      ex = secCol * SECTION_W + random(spawnMargin, SECTION_W - spawnMargin);
      ey = secRow * SECTION_H + random(spawnMargin, SECTION_H - spawnMargin);
      posAttempts++;
      const onMine = mines.some((m) => (ex - m.x) ** 2 + (ey - m.y) ** 2 < MINE_SAFE ** 2);
      const onDepot = fuelDepots.some(
        (d) => d.alive && (ex - d.x) ** 2 + (ey - d.y) ** 2 < DEPOT_SAFE ** 2,
      );
      if (!onMine && !onDepot) break;
    } while (posAttempts < 20);

    const etype = pickEnemyType(waveNum, Math.random());
    let e;
    if (etype === 'scout') {
      e = new Scout(ex, ey, secCol, secRow);
    } else if (etype === 'heavy') {
      e = new HeavyTank(ex, ey, secCol, secRow);
    } else if (etype === 'stealth') {
      e = new StealthTank(ex, ey, secCol, secRow);
    } else if (etype === 'rotturret') {
      e = new RotatingTurretTank(ex, ey, secCol, secRow);
    } else if (etype === 'tactical') {
      e = new TacticalTank(ex, ey, secCol, secRow);
    } else {
      e = new Enemy(ex, ey, secCol, secRow);
      if (waveNum > 3) {
        e.value = ENEMY_SCORE_VALUE + (waveNum - 3) * 50;
      }
    }
    enemies.push(e);
  }

  // Spawn the boss in a section opposite the player
  if (isBossWave) {
    const bossSecCol = (playerSec.col + Math.floor(SECTION_COLS / 2) + 1) % SECTION_COLS;
    const bossSecRow =
      (playerSec.row + Math.floor(worldConfig.sectionRows / 2) + 1) % worldConfig.sectionRows;
    const bossMargin = 200;
    let bx, by;
    let bossAttempts = 0;
    const BOSS_MINE_SAFE = MINE_SIZE + BOSS_SIZE + 20;
    const BOSS_DEPOT_SAFE = FUEL_DEPOT_SIZE + BOSS_SIZE + 10;
    do {
      bx = bossSecCol * SECTION_W + bossMargin + Math.random() * (SECTION_W - bossMargin * 2);
      by = bossSecRow * SECTION_H + bossMargin + Math.random() * (SECTION_H - bossMargin * 2);
      bossAttempts++;
      const onMine = mines.some((m) => (bx - m.x) ** 2 + (by - m.y) ** 2 < BOSS_MINE_SAFE ** 2);
      const onDepot = fuelDepots.some(
        (d) => d.alive && (bx - d.x) ** 2 + (by - d.y) ** 2 < BOSS_DEPOT_SAFE ** 2,
      );
      if (!onMine && !onDepot) break;
    } while (bossAttempts < 20);
    enemies.push(new Boss(bx, by));
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POWER-UP GENERATION  (spawned fresh each wave)
// ═══════════════════════════════════════════════════════════════════════════
function spawnPowerups() {
  const types = [PU_SHIELD, PU_RAPID, PU_SPEED, PU_RICOCHET, PU_NUKE, PU_RADAR];
  const arr = [];
  const margin = 200;
  const CLEARANCE_OBSTACLE = (OBSTACLE_MAX_SIZE + PU_SIZE) * 2; // clear of obstacles
  const CLEARANCE_DEPOT = FUEL_DEPOT_SIZE + PU_SIZE + 20; // clear of solid fuel depots
  const CLEARANCE_SELF = PU_SIZE * 6; // powerups spaced apart from each other
  let attempts = 0;
  while (arr.length < PU_COUNT && attempts < PU_COUNT * 60) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep clear of player start
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < 300 * 300) continue;

    // Keep clear of obstacles (powerup must be reachable by the player)
    const nearObstacle = obstacles.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < CLEARANCE_OBSTACLE * CLEARANCE_OBSTACLE;
    });
    if (nearObstacle) continue;

    // Keep clear of fuel depots (solid — player can't enter)
    const nearDepot = fuelDepots.some((d) => {
      const dx = x - d.x;
      const dy = y - d.y;
      return dx * dx + dy * dy < CLEARANCE_DEPOT * CLEARANCE_DEPOT;
    });
    if (nearDepot) continue;

    // Keep clear of bunkers
    if (isNearAnyCircle(x, y, bunkers, 100)) continue;

    // Keep clear of turrets (powerup under a turret base is inaccessible)
    const nearTurret = turrets.some((t) => {
      const dx = x - t.x;
      const dy = y - t.y;
      return dx * dx + dy * dy < (TURRET_SIZE + PU_SIZE + 10) ** 2;
    });
    if (nearTurret) continue;

    // Keep clear of mines (separate proximity warnings)
    const nearMine = mines.some((m) => {
      const dx = x - m.x;
      const dy = y - m.y;
      return dx * dx + dy * dy < (MINE_SIZE + PU_SIZE + 15) ** 2;
    });
    if (nearMine) continue;

    // Keep powerups spaced apart from each other
    const nearSelf = arr.some((p) => {
      const dx = x - p.x;
      const dy = y - p.y;
      return dx * dx + dy * dy < CLEARANCE_SELF * CLEARANCE_SELF;
    });
    if (nearSelf) continue;

    const type = types[Math.floor(random(types.length))];
    arr.push(new PowerUp(x, y, type));
  }
  return arr;
}

// ═══════════════════════════════════════════════════════════════════════════
// TURRET GENERATION
// ═══════════════════════════════════════════════════════════════════════════
function generateTurrets() {
  const arr = [];
  const margin = OBSTACLE_SPAWN_MARGIN + 60;
  const BUNKER_CLEARANCE = 70;
  let attempts = 0;
  while (arr.length < TURRET_COUNT && attempts < TURRET_COUNT * 30) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < 350 * 350) continue;

    // Don't stack on obstacles or other turrets
    const tooClose =
      obstacles.some((o) => {
        const dx = x - o.x;
        const dy = y - o.y;
        return dx * dx + dy * dy < 100 * 100;
      }) ||
      isNearAnyCircle(x, y, bunkers, BUNKER_CLEARANCE) ||
      arr.some((t) => {
        const dx = x - t.x;
        const dy = y - t.y;
        return dx * dx + dy * dy < 300 * 300;
      });
    if (tooClose) continue;

    arr.push(new Turret(x, y));
  }
  return arr;
}

// ═══════════════════════════════════════════════════════════════════════════
// MINE GENERATION
// ═══════════════════════════════════════════════════════════════════════════
function generateMines() {
  const arr = [];
  const margin = OBSTACLE_SPAWN_MARGIN;
  const BUNKER_CLEARANCE = 60;
  const TURRET_CLEARANCE = TURRET_SIZE + MINE_SIZE + 10; // no mine under a turret base
  const SELF_CLEARANCE = MINE_SIZE * 5; // prevent clustering
  let attempts = 0;
  while (arr.length < MINE_COUNT && attempts < MINE_COUNT * 30) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Keep clear of bunkers
    if (isNearAnyCircle(x, y, bunkers, BUNKER_CLEARANCE)) continue;

    // Keep clear of obstacles
    const nearObstacle = obstacles.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE * 2) ** 2;
    });
    if (nearObstacle) continue;

    // Keep clear of turrets (turrets generated before mines)
    const nearTurret = turrets.some((t) => {
      const dx = x - t.x;
      const dy = y - t.y;
      return dx * dx + dy * dy < TURRET_CLEARANCE * TURRET_CLEARANCE;
    });
    if (nearTurret) continue;

    // Keep mines spaced apart from each other
    const nearSelf = arr.some((m) => {
      const dx = x - m.x;
      const dy = y - m.y;
      return dx * dx + dy * dy < SELF_CLEARANCE * SELF_CLEARANCE;
    });
    if (nearSelf) continue;

    arr.push(new Mine(x, y));
  }
  return arr;
}

function generateSensors() {
  const arr = [];
  const margin = OBSTACLE_SPAWN_MARGIN;
  const SELF_CLEARANCE = SENSOR_DETECT_RANGE * 1.5; // keep sensors spread apart
  const MINE_CLEARANCE = MINE_SIZE + SENSOR_SIZE + 20;
  const TURRET_CLEARANCE = TURRET_SIZE + SENSOR_SIZE + 20;
  let attempts = 0;
  while (arr.length < SENSOR_COUNT && attempts < SENSOR_COUNT * 40) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Keep clear of bunkers
    if (isNearAnyCircle(x, y, bunkers, 80)) continue;

    // Keep clear of obstacles
    const nearObstacle = obstacles.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE + SENSOR_SIZE) ** 2;
    });
    if (nearObstacle) continue;

    // Keep clear of turrets
    const nearTurret = turrets.some((t) => {
      const dx = x - t.x;
      const dy = y - t.y;
      return dx * dx + dy * dy < TURRET_CLEARANCE * TURRET_CLEARANCE;
    });
    if (nearTurret) continue;

    // Keep clear of mines
    const nearMine = mines.some((m) => {
      const dx = x - m.x;
      const dy = y - m.y;
      return dx * dx + dy * dy < MINE_CLEARANCE * MINE_CLEARANCE;
    });
    if (nearMine) continue;

    // Keep sensors spread apart
    const nearSelf = arr.some((s) => {
      const dx = x - s.x;
      const dy = y - s.y;
      return dx * dx + dy * dy < SELF_CLEARANCE * SELF_CLEARANCE;
    });
    if (nearSelf) continue;

    const secCol = Math.floor((x / WORLD_W) * SECTION_COLS);
    const secRow = Math.floor((y / worldConfig.worldH) * worldConfig.sectionRows);
    arr.push(new Sensor(x, y, secCol, secRow));
  }
  return arr;
}

function generateFuelDepots() {
  const arr = [];
  const margin = OBSTACLE_SPAWN_MARGIN + 100;
  const TURRET_CLEARANCE = TURRET_SIZE + FUEL_DEPOT_SIZE + 20;
  const MINE_CLEARANCE = MINE_SIZE + FUEL_DEPOT_SIZE + 20;
  const SELF_CLEARANCE = FUEL_DEPOT_SIZE * 3;
  let attempts = 0;
  while (arr.length < FUEL_DEPOT_COUNT && attempts < FUEL_DEPOT_COUNT * 50) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, worldConfig.worldH - margin);

    // Keep clear of player start
    const dxC = x - WORLD_W / 2;
    const dyC = y - worldConfig.worldH / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Keep clear of bunkers
    if (isNearAnyCircle(x, y, bunkers, 150)) continue;

    // Keep clear of obstacles
    const nearObstacle = obstacles.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE * 3) ** 2;
    });
    if (nearObstacle) continue;

    // Keep clear of turrets (generated before fuel depots)
    const nearTurret = turrets.some((t) => {
      const dx = x - t.x;
      const dy = y - t.y;
      return dx * dx + dy * dy < TURRET_CLEARANCE * TURRET_CLEARANCE;
    });
    if (nearTurret) continue;

    // Keep clear of mines (generated before fuel depots)
    const nearMine = mines.some((m) => {
      const dx = x - m.x;
      const dy = y - m.y;
      return dx * dx + dy * dy < MINE_CLEARANCE * MINE_CLEARANCE;
    });
    if (nearMine) continue;

    // Keep fuel depots spaced apart from each other
    const nearSelf = arr.some((d) => {
      const dx = x - d.x;
      const dy = y - d.y;
      return dx * dx + dy * dy < SELF_CLEARANCE * SELF_CLEARANCE;
    });
    if (nearSelf) continue;

    arr.push(new FuelDepot(x, y));
  }
  return arr;
}

// ═══════════════════════════════════════════════════════════════════════════
// GAME OVER TRIGGER  – saves score and returns STATE_GAMEOVER
// ═══════════════════════════════════════════════════════════════════════════
function triggerGameOver() {
  _lastScoreIsHigh = isHighScore(loadHighScores(), player.score);
  _highScores = saveHighScore(player.score, wave);
  return STATE_GAMEOVER;
}

// ═══════════════════════════════════════════════════════════════════════════
// INIT GAME
// ═══════════════════════════════════════════════════════════════════════════
function initGame(startWave = 1) {
  // Waves mode: full 3×3 world, default speed and powerup durations
  worldConfig.worldH = 6000;
  worldConfig.sectionRows = 3;
  worldConfig.speedMult = 1.0;
  worldConfig.puDurationMin = 20000;
  worldConfig.puDurationMax = 60000;
  wave = startWave;
  particles = [];
  _waveClearShopReady = false;
  _shopCursor = 0;
  _startWave = 1;
  _highScores = loadHighScores(); // refresh cache on each new game
  _lastScoreIsHigh = false;
  player = new Player(WORLD_W / 2, worldConfig.worldH / 2);
  if (startWave > 1) player.score = startWave * 150;
  bunkers = generateBunkers();
  obstacles = generateObstacles();
  turrets = generateTurrets(); // called after obstacles so placement can avoid them
  mines = generateMines(); // called after obstacles so placement can avoid them
  sensors = generateSensors(); // placed after mines
  fuelDepots = generateFuelDepots(); // placed after obstacles
  camera.follow(player.x, player.y);
  camera.zoom = 1.0;
  _zoomLevelIdx = 2;
  _siphonScoreAccum = 0;
  _pickupMsg = '';
  _pickupMsgUntil = 0;
  spawnWave(wave);
  gameState = STATE_PLAYING;
}

// ═══════════════════════════════════════════════════════════════════════════
// PRACTICE ARCADE — level generation helpers
// ═══════════════════════════════════════════════════════════════════════════
// PRACTICE ARCADE — level generation helpers
// ═══════════════════════════════════════════════════════════════════════════

// Maps level-config powerup type strings to PU_* constants.
const _PA_PU_TYPE = {
  shield: PU_SHIELD,
  rapid: PU_RAPID,
  speed: PU_SPEED,
  ricochet: PU_RICOCHET,
  nuke: PU_NUKE,
  radar: PU_RADAR,
};

function _generatePABunkers(levelCfg) {
  return levelCfg.bunkers.map(
    (bc) =>
      new Bunker(bc.x, bc.y, bc.secCol, bc.secRow, {
        maxTanks: bc.maxTanks,
        spawnRules: bc.spawnRules,
        spawnCount: bc.spawnCount,
        spawnDelayMs: bc.spawnDelayMs,
        destructible: bc.destructible,
      }),
  );
}

function _generatePAMines(levelCfg) {
  const arr = [];
  const margin = 80;
  const px = levelCfg.playerStartX;
  const py = levelCfg.playerStartY;
  const PLAYER_SAFE_R = 300;
  // Build per-sector mine counts: start from minesPerSector default,
  // then apply any minesForSector overrides.
  const sectorCounts = Array.from(
    { length: worldConfig.sectionCols },
    () => levelCfg.minesPerSector ?? 0,
  );
  for (const override of levelCfg.minesForSector ?? []) {
    if (override.sector >= 0 && override.sector < sectorCounts.length) {
      sectorCounts[override.sector] = override.mines;
    }
  }

  for (let col = 0; col < worldConfig.sectionCols; col++) {
    const count = sectorCounts[col];
    if (!count) continue;
    const xMin = col * SECTION_W + margin;
    const xMax = (col + 1) * SECTION_W - margin;
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 40) {
      attempts++;
      const x = random(xMin, xMax);
      const y = random(margin, worldConfig.worldH - margin);
      if ((x - px) ** 2 + (y - py) ** 2 < PLAYER_SAFE_R ** 2) continue;
      if (bunkers.some((b) => (x - b.x) ** 2 + (y - b.y) ** 2 < 80 ** 2)) continue;
      if (arr.some((m) => (x - m.x) ** 2 + (y - m.y) ** 2 < (MINE_SIZE * 5) ** 2)) continue;
      arr.push(new Mine(x, y));
      placed++;
    }
  }
  return arr;
}

function _generatePAObstacles(levelCfg) {
  const arr = [];
  const margin = 80;
  const px = levelCfg.playerStartX;
  const py = levelCfg.playerStartY;

  // Helper that places obstacles for one spec entry, optionally clamped to a sector column.
  const _placeObstacleSpec = (spec, sectorCol) => {
    const xMin = sectorCol !== undefined ? sectorCol * SECTION_W + margin : margin;
    const xMax =
      sectorCol !== undefined ? (sectorCol + 1) * SECTION_W - margin : worldConfig.worldW - margin;
    let placed = 0;
    let attempts = 0;
    while (placed < spec.count && attempts < spec.count * 40) {
      attempts++;
      const x = random(xMin, xMax);
      const y = random(margin, worldConfig.worldH - margin);
      if ((x - px) ** 2 + (y - py) ** 2 < 200 ** 2) continue;
      if (bunkers.some((b) => (x - b.x) ** 2 + (y - b.y) ** 2 < 100 ** 2)) continue;
      if (arr.some((o) => (x - o.x) ** 2 + (y - o.y) ** 2 < (OBSTACLE_MAX_SIZE * 2.8) ** 2))
        continue;
      const size =
        spec.type === 'rock'
          ? random(OBSTACLE_MIN_SIZE, OBSTACLE_MAX_SIZE)
          : OBSTACLE_TIER_SIZES[Math.floor(random(OBSTACLE_TIER_SIZES.length))];
      arr.push(new Obstacle(x, y, spec.type, size));
      placed++;
    }
  };

  // World-wide obstacles from `obstacles` array.
  for (const spec of levelCfg.obstacles ?? []) {
    _placeObstacleSpec(spec, undefined);
  }
  // Per-sector obstacles from `obstaclesForSector` array.
  for (const spec of levelCfg.obstaclesForSector ?? []) {
    _placeObstacleSpec(spec, spec.sector);
  }
  return arr;
}

function _generatePAPowerups(levelCfg) {
  const arr = [];
  const px = levelCfg.playerStartX;
  const py = levelCfg.playerStartY;
  const margin = 200;

  for (const spec of levelCfg.powerups ?? []) {
    const puType = _PA_PU_TYPE[spec.type];
    if (puType === undefined) continue;

    if (spec.x !== undefined && spec.y !== undefined) {
      // Fixed position — place directly.
      arr.push(new PowerUp(spec.x, spec.y, puType));
    } else {
      // Random placement with basic clearance checks.
      let placed = false;
      for (let attempt = 0; attempt < 80 && !placed; attempt++) {
        const x = random(margin, worldConfig.worldW - margin);
        const y = random(margin, worldConfig.worldH - margin);
        if ((x - px) ** 2 + (y - py) ** 2 < 300 ** 2) continue;
        if (bunkers.some((b) => (x - b.x) ** 2 + (y - b.y) ** 2 < 100 ** 2)) continue;
        if (arr.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < (PU_SIZE * 6) ** 2)) continue;
        arr.push(new PowerUp(x, y, puType));
        placed = true;
      }
    }
  }
  return arr;
}

function _spawnPAPatrolEnemies(levelCfg) {
  const arr = [];
  for (const spec of levelCfg.preplacedEnemies) {
    // If sectorsToPatrol is defined use its first entry as the spawn column,
    // otherwise fall back to sectorCol.
    const patrolSectors = spec.sectorsToPatrol ?? null;
    const col = patrolSectors ? patrolSectors[0] : (spec.sectorCol ?? 0);
    const row = 0; // always row 0 — PA world has only 1 row
    const x = col * SECTION_W + random(200, SECTION_W - 200);
    const y = random(200, worldConfig.worldH - 200);
    let e;
    switch (spec.type) {
      case 'scout':
        e = new Scout(x, y, col, row);
        break;
      case 'heavy':
        e = new HeavyTank(x, y, col, row);
        break;
      case 'stealth':
        e = new StealthTank(x, y, col, row);
        break;
      case 'rotatingturret':
        e = new RotatingTurretTank(x, y, col, row);
        break;
      case 'tactical':
        e = new TacticalTank(x, y, col, row);
        break;
      case 'boss':
        e = new Boss(x, y);
        break;
      default:
        e = new Enemy(x, y, col, row);
        break;
    }
    // Expand patrol range across multiple sector columns when specified.
    if (patrolSectors && e.setPatrolSectors) e.setPatrolSectors(patrolSectors);
    arr.push(e);
  }
  return arr;
}

// ═══════════════════════════════════════════════════════════════════════════
// INIT PRACTICE ARCADE LEVEL
// ═══════════════════════════════════════════════════════════════════════════
function initPracticeArcadeLevel(levelNum) {
  _paLevel = levelNum;
  const levelCfg = PRACTICE_ARCADE_LEVELS[levelNum - 1];
  if (!levelCfg) {
    gameState = STATE_GAMEOVER;
    return;
  }

  // Apply level-defined world dimensions and difficulty modifiers.
  worldConfig.sectionCols = levelCfg.sectorCols;
  worldConfig.sectionRows = levelCfg.sectorRows;
  worldConfig.worldW = levelCfg.sectorCols * SECTION_W;
  worldConfig.worldH = levelCfg.sectorRows * SECTION_H;
  worldConfig.speedMult = levelCfg.speedIncrement ?? 1.0;
  worldConfig.puDurationMin = (levelCfg.powerupDurationFrom ?? 20) * 1000;
  worldConfig.puDurationMax = (levelCfg.powerupDurationTo ?? 60) * 1000;

  wave = levelNum; // reuse wave as level number for HUD display
  particles = [];
  craters = [];
  enemies = [];
  playerBullets = [];
  enemyBullets = [];
  powerups = [];
  _waveClearShopReady = false;
  _shopCursor = 0;
  _highScores = loadHighScores();
  _lastScoreIsHigh = false;
  _pickupMsg = '';
  _pickupMsgUntil = 0;
  _siphonScoreAccum = 0;

  // Player — respawnX/Y default to playerStart if not specified.
  player = new Player(levelCfg.playerStartX, levelCfg.playerStartY);
  player.respawnX = levelCfg.respawnX ?? levelCfg.playerStartX;
  player.respawnY = levelCfg.respawnY ?? levelCfg.playerStartY;

  bunkers = _generatePABunkers(levelCfg);
  obstacles = _generatePAObstacles(levelCfg);
  turrets = [];
  mines = _generatePAMines(levelCfg);
  sensors = [];
  fuelDepots = [];
  powerups = _generatePAPowerups(levelCfg);
  enemies = _spawnPAPatrolEnemies(levelCfg);

  camera.follow(player.x, player.y);
  camera.zoom = 1.0;
  _zoomLevelIdx = 2;

  _waveConfig = _getWaveConfig(levelNum);

  gameState = STATE_PLAYING;
}

// ═══════════════════════════════════════════════════════════════════════════
// GAMEPAD
// ═══════════════════════════════════════════════════════════════════════════
function pollGamepad() {
  // Gamepad API requires polling each frame – getGamepads() returns a live list.
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const pad of pads) {
    if (pad && pad.connected) {
      gp = pad;
      break;
    }
  }
  if (!gp) return;

  // Unlock / recover audio for gamepad-only players. Uses userActivation to
  // detect prior page focus so the context can be created safely without a
  // keyboard or mouse event in the call stack.
  sound.resumeFromGamepad();

  const DEADZONE = 0.2;
  const ax = gp.axes[0] ?? 0; // left stick horizontal
  const ay = gp.axes[1] ?? 0; // left stick vertical
  const rx = gp.axes[2] ?? 0; // right stick horizontal
  const ry = gp.axes[3] ?? 0; // right stick vertical

  // OR fresh gamepad state on top of the keyboard state already set by keyIsDown() in draw().
  if (controlMode === CTRL_ROTATING) {
    // Hull: left stick + D-pad only (right stick reserved for turret)
    if (ax < -DEADZONE || !!gp.buttons[14]?.pressed) keys.left = true;
    if (ax > DEADZONE || !!gp.buttons[15]?.pressed) keys.right = true;
    if (ay < -DEADZONE || !!gp.buttons[12]?.pressed) keys.up = true;
    if (ay > DEADZONE || !!gp.buttons[13]?.pressed) keys.down = true;
    // Turret: right stick X (standard) or face buttons 3/1 (generic controller)
    if (rx < -DEADZONE || !!gp.buttons[3]?.pressed) keys.turretLeft = true;
    if (rx > DEADZONE || !!gp.buttons[1]?.pressed) keys.turretRight = true;
    if (gp.buttons[6]?.pressed) keys.turretReset = true; // left trigger
  } else {
    // Fixed mode — right stick also drives hull (original behaviour)
    if (ax < -DEADZONE || rx < -DEADZONE || !!gp.buttons[14]?.pressed) keys.left = true;
    if (ax > DEADZONE || rx > DEADZONE || !!gp.buttons[15]?.pressed) keys.right = true;
    if (ay < -DEADZONE || ry < -DEADZONE || !!gp.buttons[12]?.pressed) keys.up = true;
    if (ay > DEADZONE || ry > DEADZONE || !!gp.buttons[13]?.pressed) keys.down = true;
  }

  // Fire: right trigger (7) only; A/Cross (0) in fixed mode only.
  // RB (5) is now used for zoom-in so removed from fire.
  const fireNow =
    !!gp.buttons[7]?.pressed || (controlMode !== CTRL_ROTATING && !!gp.buttons[0]?.pressed);
  keys.fire = keys.fire || fireNow;

  // Zoom — LB (4) zooms out, RB (5) zooms in; rising edge; gameplay only
  const lb = !!gp.buttons[4]?.pressed;
  const rb = !!gp.buttons[5]?.pressed;
  if (gameState === STATE_PLAYING) {
    if (lb && !_prevLB) {
      _zoomLevelIdx = Math.max(0, _zoomLevelIdx - 1);
      camera.zoom = _ZOOM_LEVELS[_zoomLevelIdx];
    }
    if (rb && !_prevRB) {
      _zoomLevelIdx = Math.min(_ZOOM_LEVELS.length - 1, _zoomLevelIdx + 1);
      camera.zoom = _ZOOM_LEVELS[_zoomLevelIdx];
    }
  }
  _prevLB = lb;
  _prevRB = rb;

  // Start / restart on title and game-over screens (rising edge only)
  if (fireNow && !_prevGamepadFire) {
    if (gameState === STATE_TITLE) {
      if (_titleCursor === -1) {
        _titleNavRight();
      } else if (_titleCursor === 0) {
        _titleAdjust(+1); // toggle game mode
      } else if (_titleCursor === 1) {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(_startWave);
        else initGame(_startWave);
      } else if (_titleCursor === 2) {
        gameState = STATE_CONTROLS;
      } else if (_titleCursor === 3) {
        _toggleFullscreen();
      } else {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(1);
        else initGame(1);
      }
    } else if (gameState === STATE_CONTROLS) {
      gameState = STATE_TITLE;
    } else if (gameState === STATE_GAMEOVER) {
      gameState = STATE_TITLE;
    } else if (gameState === STATE_LEVELCLEAR && levelClearTimer <= 0) {
      const nextLevel = _paLevel + 1;
      if (nextLevel <= PRACTICE_ARCADE_LEVELS.length) initPracticeArcadeLevel(nextLevel);
      else gameState = STATE_GAMEOVER;
    }
  }
  // D-pad navigation — support both button (standard mapping) and axes[6]/[7] (some controllers)
  const dpadAxisX = gp.axes[6] ?? 0;
  const dpadAxisY = gp.axes[7] ?? 0;
  const dpadUp = !!gp.buttons[12]?.pressed || dpadAxisY < -0.5;
  const dpadDown = !!gp.buttons[13]?.pressed || dpadAxisY > 0.5;
  const dpadLeft = !!gp.buttons[14]?.pressed || dpadAxisX < -0.5;
  const dpadRight = !!gp.buttons[15]?.pressed || dpadAxisX > 0.5;

  // Left stick navigation (rising-edge, for menus)
  const stickUp = ay < -DEADZONE;
  const stickDown = ay > DEADZONE;
  const stickLeft = ax < -DEADZONE;
  const stickRight = ax > DEADZONE;

  if (gameState === STATE_TITLE) {
    if ((dpadUp && !_prevDpadUp) || (stickUp && !_prevStickUp)) _titleNavUp();
    if ((dpadDown && !_prevDpadDown) || (stickDown && !_prevStickDown)) _titleNavDown();
    if ((dpadLeft && !_prevDpadLeft) || (stickLeft && !_prevStickLeft)) _titleNavLeft();
    if ((dpadRight && !_prevDpadRight) || (stickRight && !_prevStickRight)) _titleNavRight();
  }
  if (gameState === STATE_CONTROLS) {
    if ((dpadUp && !_prevDpadUp) || (stickUp && !_prevStickUp)) {
      _controlCursor = (_controlCursor - 1 + 2) % 2;
      controlMode = _controlCursor === 0 ? CTRL_FIXED : CTRL_ROTATING;
      sound.menuMove();
    }
    if ((dpadDown && !_prevDpadDown) || (stickDown && !_prevStickDown)) {
      _controlCursor = (_controlCursor + 1) % 2;
      controlMode = _controlCursor === 0 ? CTRL_FIXED : CTRL_ROTATING;
      sound.menuMove();
    }
  }
  _prevDpadUp = dpadUp;
  _prevDpadDown = dpadDown;
  _prevDpadLeft = dpadLeft;
  _prevDpadRight = dpadRight;
  _prevStickUp = stickUp;
  _prevStickDown = stickDown;
  _prevStickLeft = stickLeft;
  _prevStickRight = stickRight;
  _prevGamepadFire = fireNow;
}

// ═══════════════════════════════════════════════════════════════════════════
// INPUT
// ═══════════════════════════════════════════════════════════════════════════
function keyPressed() {
  sound.resume(); // unlock AudioContext on first gesture

  // Rotating Turret: double-tap Shift+W resets turret to face front
  if (
    controlMode === CTRL_ROTATING &&
    keyIsDown(SHIFT) &&
    (keyCode === UP_ARROW || keyCode === 87)
  ) {
    const now = millis();
    if (now - _shiftWLastMs < 400) {
      keys.turretReset = true; // consumed by Player.handleInput() this frame
    }
    _shiftWLastMs = now;
  }

  // All key state (including fire) is polled via keyIsDown() in draw().
  // keyPressed is only needed for one-shot navigation/action events.

  // Title screen — cycle main menu cursor and adjust wave
  if (gameState === STATE_TITLE) {
    if (keyCode === UP_ARROW || keyCode === 87) _titleNavUp();
    if (keyCode === DOWN_ARROW || keyCode === 83) _titleNavDown();
    if (keyCode === LEFT_ARROW) _titleNavLeft();
    if (keyCode === RIGHT_ARROW) _titleNavRight();
  }

  // Controls screen — cycle option cursor and update mode immediately
  if (gameState === STATE_CONTROLS) {
    if (keyCode === UP_ARROW || keyCode === 87) {
      _controlCursor = (_controlCursor - 1 + 2) % 2;
      sound.menuMove();
    }
    if (keyCode === DOWN_ARROW || keyCode === 83) {
      _controlCursor = (_controlCursor + 1) % 2;
      sound.menuMove();
    }
    controlMode = _controlCursor === 0 ? CTRL_FIXED : CTRL_ROTATING;
  }

  // Space / fire — context-sensitive action
  if (key === ' ') {
    if (gameState === STATE_TITLE) {
      if (_titleCursor === -1) {
        // attract panel selected — space browses to next item
        _titleNavRight();
      } else if (_titleCursor === 0) {
        _titleAdjust(+1); // toggle game mode
      } else if (_titleCursor === 1) {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(_startWave);
        else initGame(_startWave);
      } else if (_titleCursor === 2) {
        gameState = STATE_CONTROLS;
      } else if (_titleCursor === 3) {
        _toggleFullscreen();
      } else {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(1);
        else initGame(1);
      }
    } else if (gameState === STATE_CONTROLS) {
      gameState = STATE_TITLE; // confirm and return
    } else if (gameState === STATE_GAMEOVER) {
      gameState = STATE_TITLE;
    } else if (gameState === STATE_LEVELCLEAR && levelClearTimer <= 0) {
      const nextLevel = _paLevel + 1;
      if (nextLevel <= PRACTICE_ARCADE_LEVELS.length) {
        initPracticeArcadeLevel(nextLevel);
      } else {
        gameState = STATE_GAMEOVER;
      }
    } else if (gameState === STATE_WAVECLEAR && _waveClearShopReady) {
      if (_shopCursor === SHOP_UPGRADES.length) {
        spawnWave(wave);
        gameState = STATE_PLAYING;
      } else {
        _shopBuy(_shopCursor);
      }
    }
  }

  if (gameState === STATE_WAVECLEAR && _waveClearShopReady) {
    const total = SHOP_UPGRADES.length + 1; // upgrades + START NEXT WAVE
    if (keyCode === UP_ARROW || keyCode === 87) {
      _shopCursor = (_shopCursor - 1 + total) % total;
    }
    if (keyCode === DOWN_ARROW || keyCode === 83) {
      _shopCursor = (_shopCursor + 1) % total;
    }
  }
  // Prevent page scroll on arrow/space keys
  if ([32, 37, 38, 39, 40].includes(keyCode)) return false;
}

function keyReleased() {
  // No manual key state to clear — all keys polled via keyIsDown() in draw().
}

function windowResized() {
  _fitCanvasToWindow();
}

function mousePressed() {
  sound.resume(); // unlock AudioContext on first gesture
  if (gameState === STATE_TITLE) {
    const cx = VIEWPORT_W * 0.2;
    const cw = VIEWPORT_W * 0.6;
    const item0y = VIEWPORT_H * 0.565;
    const item1y = VIEWPORT_H * 0.635;
    const item2y = VIEWPORT_H * 0.705;
    const item3y = VIEWPORT_H * 0.775;
    const item4y = VIEWPORT_H * 0.845;
    const hitH = 16;
    if (mouseX >= cx && mouseX <= cx + cw) {
      if (Math.abs(mouseY - item0y) < hitH) {
        _titleAdjust(+1); // toggle game mode
      } else if (Math.abs(mouseY - item1y) < hitH) {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(_startWave);
        else initGame(_startWave);
      } else if (Math.abs(mouseY - item2y) < hitH) {
        gameState = STATE_CONTROLS;
      } else if (Math.abs(mouseY - item3y) < hitH) {
        _toggleFullscreen();
      } else if (Math.abs(mouseY - item4y) < hitH) {
        if (gameMode === GAMEMODE_PRACTICE) initPracticeArcadeLevel(1);
        else initGame(1);
      }
    }
  } else if (gameState === STATE_CONTROLS) {
    const cx = VIEWPORT_W * 0.25;
    const cw = VIEWPORT_W * 0.5;
    const opt0y = VIEWPORT_H * 0.44;
    const opt1y = VIEWPORT_H * 0.55;
    const hitH = 16;
    if (mouseX >= cx && mouseX <= cx + cw) {
      if (Math.abs(mouseY - opt0y) < hitH) {
        _controlCursor = 0;
        controlMode = CTRL_FIXED;
        gameState = STATE_TITLE;
      } else if (Math.abs(mouseY - opt1y) < hitH) {
        _controlCursor = 1;
        controlMode = CTRL_ROTATING;
        gameState = STATE_TITLE;
      }
    }
  }
}

function mouseMoved() {
  _lastMouseMoveMs = millis();
}

function mouseWheel(event) {
  if (gameState === STATE_PLAYING) {
    const factor = event.delta > 0 ? 0.9 : 1.1;
    camera.zoom = Math.max(0.6, Math.min(1.4, camera.zoom * factor));
    // Keep gamepad preset index synced to nearest discrete level
    _zoomLevelIdx = _ZOOM_LEVELS.reduce(
      (best, z, i) =>
        Math.abs(z - camera.zoom) < Math.abs(_ZOOM_LEVELS[best] - camera.zoom) ? i : best,
      1,
    );
  }
  return false; // prevent page scroll
}

export {
  setup,
  draw,
  keyPressed,
  keyReleased,
  mousePressed,
  mouseMoved,
  mouseWheel,
  windowResized,
};
