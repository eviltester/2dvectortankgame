import {
  WORLD_W,
  WORLD_H,
  VIEWPORT_W,
  VIEWPORT_H,
  SECTION_W,
  SECTION_H,
  SECTION_COLS,
  SECTION_ROWS,
  CLR_BG,
  CLR_PRIMARY,
  CLR_ENEMY,
  CLR_OBSTACLE,
  CLR_GRID,
  CLR_SECTION,
  CLR_CRATER,
  GRID_SIZE,
  OBSTACLE_COUNT,
  OBSTACLE_MIN_SIZE,
  OBSTACLE_MAX_SIZE,
  OBSTACLE_TYPES,
  OBSTACLE_SPAWN_MARGIN,
  OBSTACLE_MIN_PLAYER_DIST,
  EXPLOSION_COUNT,
  WAVE_BASE_ENEMIES,
  WAVE_ENEMY_INCREMENT,
  WAVE_CLEAR_DELAY,
  ENEMY_SCORE_VALUE,
  STATE_TITLE,
  STATE_PLAYING,
  STATE_WAVECLEAR,
  STATE_DEAD,
  STATE_GAMEOVER,
  MINE_COUNT,
  MINE_PROXIMITY_R,
  MINE_BLAST_R,
  CLR_MINE,
} from './constants.js';
import {
  Camera,
  Player,
  Enemy,
  Bunker,
  Obstacle,
  Particle,
  Crater,
  Radar,
  HUD,
  Mine,
  Shockwave,
} from './classes.js';
import { circlesOverlap, pushApart } from './utils.js';

// ═══════════════════════════════════════════════════════════════════════════
// GLOBALS
// ═══════════════════════════════════════════════════════════════════════════
let player, camera, radar, hud;
let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let obstacles = [];
let bunkers = [];
let mines = [];
let craters = [];
let particles = [];
let wave = 1;
let gameState = STATE_TITLE;
let waveClearTimer = 0;
let deadTimer = 0;

const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  fire: false,
};

// Tracks previous gamepad fire state for edge-detection (start/restart).
let _prevGamepadFire = false;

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

// ═══════════════════════════════════════════════════════════════════════════
// p5 SETUP
// ═══════════════════════════════════════════════════════════════════════════
function setup() {
  createCanvas(VIEWPORT_W, VIEWPORT_H);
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

  // Rebuild movement keys fresh every frame from p5's internal key map.
  // This avoids stuck-key bugs caused by keyReleased not firing reliably in
  // iframe/preview environments. keyIsDown() is focus-aware and maintained by p5.
  keys.up = keyIsDown(UP_ARROW) || keyIsDown(87); // UP or W
  keys.down = keyIsDown(DOWN_ARROW) || keyIsDown(83); // DOWN or S
  keys.left = keyIsDown(LEFT_ARROW) || keyIsDown(65); // LEFT or A
  keys.right = keyIsDown(RIGHT_ARROW) || keyIsDown(68); // RIGHT or D
  keys.fire = keyIsDown(32); // SPACE — polled so it can't get stuck across state transitions

  pollGamepad();

  switch (gameState) {
    case STATE_TITLE:
      drawTitle();
      break;
    case STATE_PLAYING:
      drawPlaying();
      break;
    case STATE_WAVECLEAR:
      drawWaveClear();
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
  // Decorative obstacles
  _drawTitleDeco();

  // Title text
  push();
  fill(CLR_PRIMARY);
  noStroke();
  textFont('monospace');
  textAlign(CENTER, CENTER);

  textSize(52);
  text('ZONE OF BATTLE 2D', VIEWPORT_W / 2, VIEWPORT_H * 0.22);

  textSize(12);
  fill('#336633');
  text('─────────────────────────────────', VIEWPORT_W / 2, VIEWPORT_H * 0.44);

  textSize(13);
  fill(CLR_PRIMARY);
  text('W / UP       MOVE FORWARD', VIEWPORT_W / 2, VIEWPORT_H * 0.52);
  text('S / DOWN     MOVE BACKWARD', VIEWPORT_W / 2, VIEWPORT_H * 0.59);
  text('A / LEFT     ROTATE LEFT', VIEWPORT_W / 2, VIEWPORT_H * 0.66);
  text('D / RIGHT    ROTATE RIGHT', VIEWPORT_W / 2, VIEWPORT_H * 0.73);
  text('SPACE        FIRE', VIEWPORT_W / 2, VIEWPORT_H * 0.8);

  if (frameCount % 60 < 42) {
    textSize(16);
    fill(CLR_PRIMARY);
    text('PRESS  SPACE  TO  START', VIEWPORT_W / 2, VIEWPORT_H * 0.91);
  }
  pop();
}

function _drawTitleDeco() {
  // Static pyramid and pillar decorations
  push();
  stroke(CLR_OBSTACLE);
  strokeWeight(1.5);
  noFill();

  // Left pyramid
  translate(120, VIEWPORT_H * 0.22);
  triangle(-28, 18, 28, 18, 0, -28);
  line(-28, 18, 0, 2);
  line(28, 18, 0, 2);
  line(0, -28, 0, 2);
  triangle(-13, 8, 13, 8, 0, -13);
  pop();

  push();
  stroke(CLR_OBSTACLE);
  strokeWeight(1.5);
  noFill();
  // Right pillar
  translate(VIEWPORT_W - 120, VIEWPORT_H * 0.22);
  rect(-20, -20, 40, 40);
  rect(-10, -10, 20, 20);
  line(-20, -20, -10, -10);
  line(20, -20, 10, -10);
  line(-20, 20, -10, 10);
  line(20, 20, 10, 10);
  pop();
}

// ═══════════════════════════════════════════════════════════════════════════
// PLAYING STATE
// ═══════════════════════════════════════════════════════════════════════════
function drawPlaying() {
  // ── UPDATE ────────────────────────────────────────────────────────────────
  const shotFired = player.handleInput(keys, playerBullets);
  if (shotFired) alertEnemiesInSection(player.x, player.y);
  player.update();
  camera.follow(player.x, player.y);

  for (const e of enemies) {
    const fired = e.update(player, enemyBullets);
    if (fired) alertEnemiesInSection(e.x, e.y);
  }
  for (const b of bunkers) b.update(enemies);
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
  radar.draw(player, enemies, obstacles, bunkers, mines);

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
    wave++;
    waveClearTimer = WAVE_CLEAR_DELAY;
    gameState = STATE_WAVECLEAR;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// WAVE CLEAR
// ═══════════════════════════════════════════════════════════════════════════
function drawWaveClear() {
  // Keep world visible behind the message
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

  radar.draw(player, [], obstacles, bunkers, mines);
  hud.draw(player, wave - 1, 0);

  hud.drawCentreMessage('SECTOR CLEAR', 36, 0.38);
  hud.drawSmallCentreMessage(`WAVE ${wave - 1} COMPLETE`, 18, 0.5);
  hud.drawSmallCentreMessage(`SCORE: ${String(player.score).padStart(7, '0')}`, 14, 0.6);

  if (frameCount % 50 < 32) {
    hud.drawSmallCentreMessage(`PREPARING WAVE ${wave}...`, 14, 0.7);
  }

  waveClearTimer--;
  if (waveClearTimer <= 0) {
    spawnWave(wave);
    gameState = STATE_PLAYING;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// DEAD STATE  (player still has lives — brief pause then respawn)
// ═══════════════════════════════════════════════════════════════════════════
function drawDead() {
  // World keeps updating so the scene stays alive during the death pause
  for (const e of enemies) {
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
  radar.draw(player, enemies, obstacles, bunkers, mines);

  hud.drawCentreMessage('TANK DESTROYED', 30, 0.45);
  const secsLeft = Math.ceil((deadTimer - millis()) / 1000);
  if (secsLeft > 0) {
    hud.drawSmallCentreMessage(`RESPAWNING IN ${secsLeft}...`, 16, 0.57);
  }

  if (millis() >= deadTimer) {
    player.respawn();
    gameState = STATE_PLAYING;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// GAME OVER
// ═══════════════════════════════════════════════════════════════════════════
function drawGameOver() {
  hud.drawCentreMessage('GAME  OVER', 42, 0.32);
  hud.drawSmallCentreMessage(`FINAL SCORE: ${String(player.score).padStart(7, '0')}`, 18, 0.46);
  hud.drawSmallCentreMessage(`WAVE REACHED: ${wave}`, 14, 0.56);

  if (frameCount % 60 < 42) {
    hud.drawSmallCentreMessage('PRESS  SPACE  TO  RESTART', 14, 0.7);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// GROUND GRID
// ═══════════════════════════════════════════════════════════════════════════
function drawGroundGrid() {
  stroke(CLR_GRID[0], CLR_GRID[1], CLR_GRID[2]);
  strokeWeight(0.5);

  const startX = Math.floor((camera.x - VIEWPORT_W / 2) / GRID_SIZE) * GRID_SIZE;
  const startY = Math.floor((camera.y - VIEWPORT_H / 2) / GRID_SIZE) * GRID_SIZE;
  const endX = startX + VIEWPORT_W + GRID_SIZE * 2;
  const endY = startY + VIEWPORT_H + GRID_SIZE * 2;

  for (let gx = startX; gx <= endX; gx += GRID_SIZE) {
    const clampedX = Math.max(0, Math.min(WORLD_W, gx));
    line(clampedX, 0, clampedX, WORLD_H);
  }
  for (let gy = startY; gy <= endY; gy += GRID_SIZE) {
    const clampedY = Math.max(0, Math.min(WORLD_H, gy));
    line(0, clampedY, WORLD_W, clampedY);
  }

  // Section boundaries (slightly brighter than the sub-grid)
  stroke(CLR_SECTION[0], CLR_SECTION[1], CLR_SECTION[2]);
  strokeWeight(1.2);
  for (let col = 0; col <= SECTION_COLS; col++) {
    line(col * SECTION_W, 0, col * SECTION_W, WORLD_H);
  }
  for (let row = 0; row <= SECTION_ROWS; row++) {
    line(0, row * SECTION_H, WORLD_W, row * SECTION_H);
  }

  // World border (brightest)
  stroke(0, 160, 0);
  strokeWeight(2);
  noFill();
  rect(0, 0, WORLD_W, WORLD_H);
}

// ═══════════════════════════════════════════════════════════════════════════
// COLLISION DETECTION
// ═══════════════════════════════════════════════════════════════════════════
function handleCollisions() {
  // 1. Player bullets vs enemies
  for (const b of playerBullets) {
    if (!b.alive) continue;
    for (const e of enemies) {
      if (!e.alive) continue;
      if (circlesOverlap(b.x, b.y, 4, e.x, e.y, e.radius)) {
        b.alive = false;
        e.alive = false;
        player.score += e.value;
        spawnExplosion(e.x, e.y, CLR_ENEMY);
        break;
      }
    }
  }

  // 2. Enemy bullets vs player
  for (const b of enemyBullets) {
    if (!b.alive || !player.alive) continue; // !player.alive guards against double-hit same frame
    if (circlesOverlap(b.x, b.y, 4, player.x, player.y, player.radius)) {
      b.alive = false;
      const deathX = player.x;
      const deathY = player.y;
      const killed = player.hit();
      if (killed) {
        spawnExplosion(deathX, deathY, CLR_PRIMARY);
        deadTimer = millis() + 2000;
        gameState = player.lives > 0 ? STATE_DEAD : STATE_GAMEOVER;
      }
    }
  }

  // 3. All bullets vs obstacles
  const allBullets = [...playerBullets, ...enemyBullets];
  for (const b of allBullets) {
    if (!b.alive) continue;
    for (const o of obstacles) {
      if (circlesOverlap(b.x, b.y, 4, o.x, o.y, o.radius)) {
        b.alive = false;
        // Small spark at impact
        spawnSpark(b.x, b.y);
        break;
      }
    }
  }

  // 4. Player vs obstacles + craters (push apart)
  for (const o of obstacles) pushApart(player, o);
  for (const c of craters) pushApart(player, c);

  // 5. Enemies vs obstacles + craters (push apart)
  for (const e of enemies) {
    if (!e.alive) continue;
    for (const o of obstacles) pushApart(e, o);
    for (const c of craters) pushApart(e, c);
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
    pushApart(player, bunk);
  }

  // 9. Enemies vs bunkers (push apart)
  for (const e of enemies) {
    if (!e.alive) continue;
    for (const bunk of bunkers) {
      if (!bunk.alive) continue;
      pushApart(e, bunk);
    }
  }

  // 10. Mines — proximity flash + contact explosion
  for (const mine of mines) {
    if (!mine.alive) continue;
    mine.near = false; // reset each frame before proximity checks

    const liveTanks = [...(player.alive ? [player] : []), ...enemies.filter((e) => e.alive)];

    for (const tank of liveTanks) {
      const dx = tank.x - mine.x;
      const dy = tank.y - mine.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Proximity: flash warning when tank centre is within MINE_PROXIMITY_R
      if (dist < MINE_PROXIMITY_R) mine.near = true;

      // Contact: explode when tank edge touches mine
      if (dist < mine.radius + tank.radius) {
        mine.alive = false;
        // Shockwave expanding-ring animation
        particles.push(new Shockwave(mine.x, mine.y));
        spawnExplosion(mine.x, mine.y, CLR_MINE);

        // Blast: damage all tanks within MINE_BLAST_R of the mine centre
        if (player.alive) {
          const pdx = player.x - mine.x;
          const pdy = player.y - mine.y;
          if (pdx * pdx + pdy * pdy < MINE_BLAST_R * MINE_BLAST_R) {
            const killed = player.hit();
            if (killed) {
              spawnExplosion(player.x, player.y, CLR_PRIMARY);
              deadTimer = millis() + 2000;
              gameState = player.lives > 0 ? STATE_DEAD : STATE_GAMEOVER;
            }
          }
        }
        for (const e of enemies) {
          if (!e.alive) continue;
          const edx = e.x - mine.x;
          const edy = e.y - mine.y;
          if (edx * edx + edy * edy < MINE_BLAST_R * MINE_BLAST_R) {
            e.alive = false;
            player.score += e.value;
            spawnExplosion(e.x, e.y, CLR_ENEMY);
          }
        }
        break; // mine is gone, no need to check remaining tanks
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPLOSIONS / SPARKS
// ═══════════════════════════════════════════════════════════════════════════
function spawnExplosion(x, y, col = CLR_CRATER) {
  for (let i = 0; i < EXPLOSION_COUNT; i++) {
    particles.push(new Particle(x, y));
  }
  craters.push(new Crater(x, y, col));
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
  let attempts = 0;

  while (obs.length < OBSTACLE_COUNT && attempts < OBSTACLE_COUNT * 12) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, WORLD_H - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - WORLD_H / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Avoid stacking
    const tooClose = obs.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE * 2.8) ** 2;
    });
    if (tooClose) continue;

    const type = random(OBSTACLE_TYPES);
    const size = random(OBSTACLE_MIN_SIZE, OBSTACLE_MAX_SIZE);
    obs.push(new Obstacle(x, y, type, size));
  }
  return obs;
}

// ═══════════════════════════════════════════════════════════════════════════
// SECTION HELPERS
// ═══════════════════════════════════════════════════════════════════════════
function getSectionCoords(x, y) {
  return {
    col: Math.min(Math.floor(x / SECTION_W), SECTION_COLS - 1),
    row: Math.min(Math.floor(y / SECTION_H), SECTION_ROWS - 1),
  };
}

function alertEnemiesInSection(x, y) {
  const { col, row } = getSectionCoords(x, y);
  for (const e of enemies) {
    if (e.alive && e.section.col === col && e.section.row === row) {
      e.alert();
    }
  }
  for (const b of bunkers) {
    if (b.alive && b.section.col === col && b.section.row === row) {
      b.triggerAlert();
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// WAVE / ENEMY SPAWNING
// ═══════════════════════════════════════════════════════════════════════════
function spawnWave(waveNum) {
  const count = WAVE_BASE_ENEMIES + (waveNum - 1) * WAVE_ENEMY_INCREMENT;
  enemies = [];
  craters = [];
  playerBullets = [];
  enemyBullets = [];

  // Reset bunker spawn counters for the new wave (bunkers persist; only their state resets)
  for (const b of bunkers) {
    b.tanksSpawned = 0;
    b._pendingSpawnAt = null;
    b._alertTriggered = false;
  }

  const playerSec = getSectionCoords(player.x, player.y);

  for (let i = 0; i < count; i++) {
    // Pick a section, avoiding the player's current one
    let secCol, secRow;
    let attempts = 0;
    do {
      secCol = Math.floor(random(SECTION_COLS));
      secRow = Math.floor(random(SECTION_ROWS));
      attempts++;
    } while (secCol === playerSec.col && secRow === playerSec.row && attempts < 20);

    // Random spawn position inside that section
    const spawnMargin = 120;
    const ex = secCol * SECTION_W + random(spawnMargin, SECTION_W - spawnMargin);
    const ey = secRow * SECTION_H + random(spawnMargin, SECTION_H - spawnMargin);

    const e = new Enemy(ex, ey, secCol, secRow);
    if (waveNum > 3) {
      e.value = ENEMY_SCORE_VALUE + (waveNum - 3) * 50;
    }
    enemies.push(e);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// MINE GENERATION
// ═══════════════════════════════════════════════════════════════════════════
function generateMines() {
  const arr = [];
  const margin = OBSTACLE_SPAWN_MARGIN;
  let attempts = 0;
  while (arr.length < MINE_COUNT && attempts < MINE_COUNT * 20) {
    attempts++;
    const x = random(margin, WORLD_W - margin);
    const y = random(margin, WORLD_H - margin);

    // Keep player start zone clear
    const dxC = x - WORLD_W / 2;
    const dyC = y - WORLD_H / 2;
    if (dxC * dxC + dyC * dyC < OBSTACLE_MIN_PLAYER_DIST * OBSTACLE_MIN_PLAYER_DIST) continue;

    // Don't place on top of existing obstacles
    const tooClose = obstacles.some((o) => {
      const dx = x - o.x;
      const dy = y - o.y;
      return dx * dx + dy * dy < (OBSTACLE_MAX_SIZE * 2) ** 2;
    });
    if (tooClose) continue;

    arr.push(new Mine(x, y));
  }
  return arr;
}

// ═══════════════════════════════════════════════════════════════════════════
// INIT GAME
// ═══════════════════════════════════════════════════════════════════════════
function initGame() {
  wave = 1;
  particles = [];
  player = new Player(WORLD_W / 2, WORLD_H / 2);
  obstacles = generateObstacles();
  bunkers = generateBunkers();
  mines = generateMines(); // called after obstacles so placement can avoid them
  camera.follow(player.x, player.y);
  spawnWave(wave);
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

  const DEADZONE = 0.2;
  const ax = gp.axes[0] ?? 0; // left stick horizontal
  const ay = gp.axes[1] ?? 0; // left stick vertical
  const rx = gp.axes[2] ?? 0; // right stick horizontal
  const ry = gp.axes[3] ?? 0; // right stick vertical

  // OR fresh gamepad state on top of the keyboard state already set by keyIsDown() in draw().
  if (ax < -DEADZONE || rx < -DEADZONE || !!gp.buttons[14]?.pressed) keys.left = true;
  if (ax > DEADZONE || rx > DEADZONE || !!gp.buttons[15]?.pressed) keys.right = true;
  if (ay < -DEADZONE || ry < -DEADZONE || !!gp.buttons[12]?.pressed) keys.up = true;
  if (ay > DEADZONE || ry > DEADZONE || !!gp.buttons[13]?.pressed) keys.down = true;

  // Fire: A/Cross (0), right trigger (7), or right bumper (5)
  const fireNow = !!(gp.buttons[0]?.pressed || gp.buttons[7]?.pressed || gp.buttons[5]?.pressed);
  keys.fire = keys.fire || fireNow;

  // Start / restart on title and game-over screens (rising edge only)
  if (fireNow && !_prevGamepadFire) {
    if (gameState === STATE_TITLE || gameState === STATE_GAMEOVER) {
      initGame();
    }
  }
  _prevGamepadFire = fireNow;
}

// ═══════════════════════════════════════════════════════════════════════════
// INPUT
// ═══════════════════════════════════════════════════════════════════════════
function keyPressed() {
  // All key state (including fire) is polled via keyIsDown() in draw().
  // keyPressed is only needed for one-shot game-start/restart actions.
  if (key === ' ') {
    if (gameState === STATE_TITLE || gameState === STATE_GAMEOVER) {
      initGame();
    }
  }
  // Prevent page scroll on arrow/space keys
  if ([32, 37, 38, 39, 40].includes(keyCode)) return false;
}

function keyReleased() {
  // No manual key state to clear — all keys polled via keyIsDown() in draw().
}

export { setup, draw, keyPressed, keyReleased };
