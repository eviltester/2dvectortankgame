import { muzzlePosition, obstacleOpacity, normaliseAngle, stepMovementSpeed } from './utils.js';
import { worldConfig } from './worldConfig.js';
import {
  WORLD_W,
  VIEWPORT_W,
  VIEWPORT_H,
  SECTION_W,
  SECTION_H,
  SECTION_COLS,
  CLR_PRIMARY,
  CLR_ENEMY,
  CLR_ENEMY_ALERT,
  CLR_OBSTACLE,
  CLR_BULLET_PLR,
  CLR_BULLET_ENE,
  CLR_HUD,
  CLR_SECTION,
  CLR_CRATER,
  SW_TANK,
  SW_BULLET,
  SW_OBSTACLE,
  SW_RADAR,
  PLAYER_SIZE,
  PLAYER_LIVES,
  PLAYER_FIRE_RATE_MS,
  PLAYER_SPEED,
  PLAYER_REVERSE_SPEED,
  PLAYER_ROT_SPEED,
  PLAYER_TURRET_ROT_SPEED,
  PLAYER_INVINCIBLE,
  PLAYER_MOVE_MODE,
  PLAYER_ACCEL,
  PLAYER_DECEL,
  ENEMY_SIZE,
  ENEMY_SPEED,
  ENEMY_ROT_SPEED,
  ENEMY_FIRE_RANGE,
  ENEMY_FIRE_RATE_MS,
  ENEMY_BULLET_SPEED,
  ENEMY_SCORE_VALUE,
  ENEMY_FIRE_ARC,
  ENEMY_ALERT_DURATION_MS,
  ENEMY_ALERT_TRACK_MODE,
  ENEMY_ALERT_TRACK_OMNISCIENT,
  ENEMY_MINE_AWARE,
  ENEMY_MINE_AVOID_R,
  ENEMY_MOVE_MODE,
  ENEMY_ACCEL,
  ENEMY_DECEL,
  ENEMY_FOV_ANGLE,
  ENEMY_FOV_RANGE,
  BUNKER_SIZE,
  BULLET_SPEED,
  BULLET_LIFETIME,
  BULLET_OUTER_R,
  BULLET_INNER_R,
  BULLET_SPIN,
  RADAR_X,
  RADAR_Y,
  RADAR_SCALE_X,
  RADAR_SCALE_Y,
  AI_PATROL,
  AI_ENGAGE,
  MINE_SIZE,
  MINE_BLAST_R,
  CLR_MINE,
  BOSS_SIZE,
  BOSS_SPEED,
  BOSS_ROT_SPEED,
  BOSS_HP,
  BOSS_FIRE_RATE_MS,
  BOSS_FIRE_RATE_P2_MS,
  BOSS_SCORE_VALUE,
  CLR_BOSS,
  BOSS_MOVE_MODE,
  BOSS_ACCEL,
  BOSS_DECEL,
  TURRET_SIZE,
  TURRET_ROT_SPEED,
  TURRET_FIRE_RATE_MS,
  TURRET_HP,
  TURRET_SCORE_VALUE,
  CLR_TURRET,
  PU_SHIELD,
  PU_RAPID,
  PU_SPEED,
  PU_RICOCHET,
  PU_NUKE,
  PU_RADAR,
  PU_SIZE,
  CLR_PU_SHIELD,
  CLR_PU_RAPID,
  CLR_PU_SPEED,
  CLR_PU_RICOCHET,
  CLR_PU_NUKE,
  CLR_PU_RADAR,
  SCOUT_SIZE,
  SCOUT_SPEED,
  SCOUT_ROT_SPEED,
  SCOUT_FIRE_RATE_MS,
  SCOUT_SCORE_VALUE,
  SCOUT_FOV_ANGLE,
  SCOUT_FOV_RANGE,
  CLR_SCOUT,
  SCOUT_MOVE_MODE,
  SCOUT_ACCEL,
  SCOUT_DECEL,
  HEAVY_SIZE,
  HEAVY_SPEED,
  HEAVY_ROT_SPEED,
  HEAVY_FIRE_RATE_MS,
  HEAVY_HP,
  HEAVY_SCORE_VALUE,
  HEAVY_SPREAD_ANGLE,
  CLR_HEAVY,
  HEAVY_MOVE_MODE,
  HEAVY_ACCEL,
  HEAVY_DECEL,
  OBSTACLE_HP,
  OBSTACLE_TIER_SIZES,
  FUEL_DEPOT_SIZE,
  FUEL_DEPOT_MAX_FUEL,
  FUEL_DEPOT_HITS_TO_EXPLODE,
  CLR_FUEL,
  STEALTH_SIZE,
  STEALTH_SPEED,
  STEALTH_ROT_SPEED,
  STEALTH_TURRET_ROT_SPEED,
  STEALTH_FIRE_RATE_MS,
  STEALTH_HP,
  STEALTH_SCORE_VALUE,
  STEALTH_FIRE_RANGE,
  STEALTH_FOV_RANGE,
  STEALTH_BULLET_SPEED,
  STEALTH_COOLDOWN_MS,
  CLR_STEALTH,
  STEALTH_ACCEL,
  STEALTH_DECEL,
  ROTTURRET_SIZE,
  ROTTURRET_SPEED,
  ROTTURRET_ROT_SPEED,
  ROTTURRET_TURRET_ROT_SPEED,
  ROTTURRET_FIRE_RANGE,
  ROTTURRET_FIRE_RATE_MS,
  ROTTURRET_BULLET_SPEED,
  ROTTURRET_SCORE,
  ROTTURRET_ACCEL,
  ROTTURRET_DECEL,
  CLR_ROTTURRET,
  TACTICAL_SIZE,
  TACTICAL_SPEED,
  TACTICAL_ROT_SPEED,
  TACTICAL_TURRET_ROT_SPEED,
  TACTICAL_FIRE_RANGE,
  TACTICAL_FIRE_RATE_MS,
  TACTICAL_BULLET_SPEED,
  TACTICAL_SCORE,
  TACTICAL_ACCEL,
  TACTICAL_DECEL,
  CLR_TACTICAL,
  SENSOR_SIZE,
  SENSOR_DETECT_RANGE,
  SENSOR_SCORE,
  MOVE_MODE_SMOOTHED,
} from './constants.js';

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA
// ═══════════════════════════════════════════════════════════════════════════
class Camera {
  constructor() {
    this.x = WORLD_W / 2;
    this.y = worldConfig.worldH / 2;
    this._shakeAmt = 0;
    this._shakeDur = 0;
    this.zoom = 1.0; // 1.0 = normal; < 1 zoomed out; > 1 zoomed in
  }

  follow(tx, ty) {
    this.x = tx;
    this.y = ty;
  }

  // Trigger screen shake. Only upgrades if new shake is stronger than current.
  shake(amount, frames) {
    if (amount > this._shakeAmt) {
      this._shakeAmt = amount;
      this._shakeDur = frames;
    }
  }

  begin() {
    push();
    let ox = 0;
    let oy = 0;
    if (this._shakeDur > 0) {
      ox = (Math.random() * 2 - 1) * this._shakeAmt;
      oy = (Math.random() * 2 - 1) * this._shakeAmt;
      this._shakeDur--;
      this._shakeAmt *= 0.85; // decay each frame
    }
    // Three-step transform: move to screen centre → apply zoom → shift by world pos.
    // Shake is applied in screen space (before scale) so its magnitude is consistent.
    translate(VIEWPORT_W / 2 + ox, VIEWPORT_H / 2 + oy);
    scale(this.zoom);
    translate(-this.x, -this.y);
  }

  end() {
    pop();
  }

  worldToScreen(wx, wy) {
    return {
      sx: (wx - this.x) * this.zoom + VIEWPORT_W / 2,
      sy: (wy - this.y) * this.zoom + VIEWPORT_H / 2,
    };
  }

  isVisible(wx, wy, radius) {
    const sx = (wx - this.x) * this.zoom + VIEWPORT_W / 2;
    const sy = (wy - this.y) * this.zoom + VIEWPORT_H / 2;
    // Margin in screen pixels; scale radius so large entities aren't culled early when zoomed in
    const margin = radius * this.zoom + 50;
    return sx > -margin && sx < VIEWPORT_W + margin && sy > -margin && sy < VIEWPORT_H + margin;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TANK (base)
// ═══════════════════════════════════════════════════════════════════════════
class Tank {
  constructor(x, y, size) {
    this.x = x;
    this.y = y;
    this.angle = 0;
    this.size = size;
    this.alive = true;
    this.lastFireTime = -999999; // allow firing immediately
    this.fireRateMs = 1000; // overridden by subclasses
    this.vx = 0;
    this.vy = 0;
    this.movementProfile = { mode: 'instant', accel: 999, decel: 999 };
  }

  get radius() {
    return this.size * 1.1;
  }

  // turretAngle: offset from body angle for the turret+barrel (default 0 = locked to hull).
  drawBody(col, sw, turretAngle = 0) {
    push();
    translate(this.x, this.y);
    stroke(col);
    strokeWeight(sw);
    noFill();

    const hw = this.size;
    const hh = this.size * 0.45;

    // Hull — rotates with body angle only
    push();
    rotate(this.angle);
    rect(-hw, -hh, hw * 2, hh * 2);
    for (let t = -0.5; t <= 0.5; t += 0.5) {
      const tx = t * hw;
      line(tx, -hh, tx, -hh - 5);
      line(tx, hh, tx, hh + 5);
    }
    pop();

    // Turret + barrel — rotates at body angle + turret offset
    push();
    rotate(this.angle + turretAngle);
    line(0, 0, hw * 1.6, 0);
    noFill();
    circle(0, 0, hh * 1.4);
    pop();

    pop();
  }

  // Returns true if a bullet was actually fired.
  tryFire(bulletArray, speed, col) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const bx = this.x + Math.cos(this.angle) * this.size * 1.7;
    const by = this.y + Math.sin(this.angle) * this.size * 1.7;
    bulletArray.push(new Bullet(bx, by, this.angle, speed, col));
    this.lastFireTime = millis();
    return true;
  }

  moveTowardVelocity(targetVx, targetVy) {
    this.vx = stepMovementSpeed(this.vx, targetVx, this.movementProfile);
    this.vy = stepMovementSpeed(this.vy, targetVy, this.movementProfile);
    this.x += this.vx;
    this.y += this.vy;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PLAYER
// ═══════════════════════════════════════════════════════════════════════════
class Player extends Tank {
  constructor(x, y) {
    super(x, y, PLAYER_SIZE);
    this.lives = PLAYER_LIVES;
    this.score = 0;
    this.invincible = 0;
    this.fireRateMs = PLAYER_FIRE_RATE_MS;
    this.turretAngle = 0; // offset from body angle; 0 = locked to hull
    this._turretAutoReset = false;
    this.driveSpeed = 0;
    this.movementProfile = {
      mode: PLAYER_MOVE_MODE,
      accel: PLAYER_ACCEL,
      decel: PLAYER_DECEL,
    };
    // Respawn position — defaults to initial spawn; overridden by level config.
    this.respawnX = x;
    this.respawnY = y;
  }

  // The actual direction bullets travel (and where the barrel points).
  get firingAngle() {
    return this.angle + this.turretAngle;
  }

  // Override Tank.tryFire to use firingAngle so bullets leave the turret barrel.
  tryFire(bulletArray, speed, col) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const a = this.firingAngle;
    const bx = this.x + Math.cos(a) * this.size * 1.7;
    const by = this.y + Math.sin(a) * this.size * 1.7;
    bulletArray.push(new Bullet(bx, by, a, speed, col));
    this.lastFireTime = millis();
    return true;
  }

  // Returns true if a shot was fired this frame (used to alert nearby enemies).
  handleInput(
    keys,
    bullets,
    speedBoost = false,
    ricochet = false,
    speedBonus = 0,
    bulletSpeed = BULLET_SPEED,
  ) {
    // Turret rotation — only active in ROTATING TURRET mode (keys set by game.js).
    if (keys.turretLeft || keys.turretRight) {
      this._turretAutoReset = false;
      if (keys.turretLeft) this.turretAngle -= PLAYER_TURRET_ROT_SPEED;
      if (keys.turretRight) this.turretAngle += PLAYER_TURRET_ROT_SPEED;
    } else {
      if (keys.turretReset) this._turretAutoReset = true;
      if (this._turretAutoReset) {
        const resetDiff = normaliseAngle(-this.turretAngle);
        if (Math.abs(resetDiff) <= PLAYER_TURRET_ROT_SPEED) {
          this.turretAngle = 0;
          this._turretAutoReset = false;
        } else {
          this.turretAngle += Math.sign(resetDiff) * PLAYER_TURRET_ROT_SPEED;
        }
      }
    }
    this.turretAngle = normaliseAngle(this.turretAngle);

    if (keys.left) this.angle -= PLAYER_ROT_SPEED;
    if (keys.right) this.angle += PLAYER_ROT_SPEED;

    const fwdSpeed = PLAYER_SPEED + speedBonus + (speedBoost ? PLAYER_SPEED * 0.5 : 0);
    const revSpeed =
      PLAYER_REVERSE_SPEED + speedBonus * 0.5 + (speedBoost ? PLAYER_REVERSE_SPEED * 0.5 : 0);

    let targetSpeed = 0;
    if (keys.up) targetSpeed = fwdSpeed;
    if (keys.down) targetSpeed = -revSpeed;
    this.driveSpeed = stepMovementSpeed(this.driveSpeed, targetSpeed, this.movementProfile);
    this.x += Math.cos(this.angle) * this.driveSpeed;
    this.y += Math.sin(this.angle) * this.driveSpeed;

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));

    if (keys.fire) {
      const fired = this.tryFire(bullets, bulletSpeed, CLR_BULLET_PLR);
      if (fired && ricochet) {
        bullets[bullets.length - 1].canBounce = true;
      }
      return fired;
    }
    return false;
  }

  draw() {
    if (this.invincible > 0 && frameCount % 6 < 3) return;
    this.drawBody(CLR_PRIMARY, SW_TANK, this.turretAngle);
  }

  update() {
    if (this.invincible > 0) this.invincible--;
  }

  respawn() {
    this.x = this.respawnX;
    this.y = this.respawnY;
    this.angle = 0;
    this.turretAngle = 0; // snap turret back to front on respawn
    this._turretAutoReset = false;
    this.driveSpeed = 0;
    this.invincible = PLAYER_INVINCIBLE;
    this.alive = true;
  }

  hit() {
    if (this.invincible > 0) return false;
    this.lives--;
    this.alive = false; // always mark dead; game.js calls respawn() after the delay
    return true;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ENEMY
// ═══════════════════════════════════════════════════════════════════════════
class Enemy extends Tank {
  // secCol/secRow: which cell of the 3×3 section grid this enemy patrols.
  constructor(x, y, secCol, secRow) {
    super(x, y, ENEMY_SIZE);
    this.section = { col: secCol, row: secRow };
    this.sectionBounds = {
      x1: secCol * SECTION_W,
      y1: secRow * SECTION_H,
      x2: (secCol + 1) * SECTION_W,
      y2: (secRow + 1) * SECTION_H,
    };
    this.state = AI_PATROL;
    this.fireRateMs = ENEMY_FIRE_RATE_MS;
    this.alertedUntil = 0; // millis() timestamp – hunts until this time
    this.value = ENEMY_SCORE_VALUE;

    // FOV detection – override these on individual instances to vary enemy types
    this.fovAngle = ENEMY_FOV_ANGLE; // half-angle of vision cone (radians)
    this.fovRange = ENEMY_FOV_RANGE; // max sight distance (world units)
    this.alertTrackMode = ENEMY_ALERT_TRACK_MODE;
    this.huntTargetX = x;
    this.huntTargetY = y;
    this.movementProfile = {
      mode: ENEMY_MOVE_MODE,
      accel: ENEMY_ACCEL,
      decel: ENEMY_DECEL,
    };

    // When set via setPatrolSectors(), enemy roams across multiple sector columns.
    this.patrolSectors = null;

    // Initial patrol waypoint inside own section
    this.waypointX = this._randomInSection('x');
    this.waypointY = this._randomInSection('y');

    // Mine avoidance — set each frame by game.js before update()
    this._mines = [];
    this._mineAvoidChance = 0.5; // probability alerted tank still avoids mines
    this._reckless = false; // true = this alert period the tank ignores mines

    // Zoom scaling — set each frame by game.js before update()
    this._zoomFactor = 1.0; // camera.zoom; <1 = zoomed out → enemies see further
  }

  // Called when this enemy is hit by a player bullet. Returns true if destroyed.
  hit() {
    this.alive = false;
    return true;
  }

  // Called by game.js when the player fires in this enemy's section.
  alert(playerX = this.huntTargetX, playerY = this.huntTargetY) {
    const wasAlerted = this.isAlerted();
    this.alertedUntil = millis() + ENEMY_ALERT_DURATION_MS;
    this.huntTargetX = playerX;
    this.huntTargetY = playerY;
    // Roll recklessness once per NEW alert (not on timer extensions while already alerted)
    if (!wasAlerted) {
      this._reckless = ENEMY_MINE_AWARE && Math.random() > this._mineAvoidChance;
    }
  }

  // Returns desiredAngle blended with mine repulsion.
  // Returns original angle unchanged when: mine awareness is off, no mines nearby,
  // or the tank is alerted and rolled reckless this alert period.
  _mineAwareness(desiredAngle) {
    if (!ENEMY_MINE_AWARE) return desiredAngle;
    if (!this._mines || this._mines.length === 0) return desiredAngle;
    if (this.isAlerted() && this._reckless) return desiredAngle;

    const R = ENEMY_MINE_AVOID_R;
    let repX = 0;
    let repY = 0;
    for (const mine of this._mines) {
      if (!mine.alive) continue;
      const dx = this.x - mine.x;
      const dy = this.y - mine.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < R * R && distSq > 0) {
        const dist = Math.sqrt(distSq);
        const strength = (R - dist) / R;
        repX += (dx / dist) * strength;
        repY += (dy / dist) * strength;
      }
    }
    if (repX === 0 && repY === 0) return desiredAngle;
    // Blend repulsion with desired direction — repulsion wins when close
    return Math.atan2(Math.sin(desiredAngle) + repY, Math.cos(desiredAngle) + repX);
  }

  isAlerted() {
    return millis() < this.alertedUntil;
  }

  // Returns true if a bullet was fired this frame (used to alert section-mates).
  update(player, bullets) {
    if (!this.alive) return false;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    const canSeePlayer = this._canSeePlayer(dist, angleToPlayer);
    if (canSeePlayer) {
      this.alert(player.x, player.y);
    } else if (this.alertTrackMode === ENEMY_ALERT_TRACK_OMNISCIENT && this.isAlerted()) {
      this.huntTargetX = player.x;
      this.huntTargetY = player.y;
    }

    const tdx = this.huntTargetX - this.x;
    const tdy = this.huntTargetY - this.y;
    const distToTarget = Math.sqrt(tdx * tdx + tdy * tdy);
    const angleToTarget = Math.atan2(tdy, tdx);

    let fired = false;
    if (this.isAlerted()) {
      this.state = AI_ENGAGE;
      fired = this._doEngage(distToTarget, angleToTarget, bullets, canSeePlayer);
    } else {
      this.state = AI_PATROL;
      this._doPatrol();
      // Stay within own section while unalerted
      this.x = Math.max(this.sectionBounds.x1 + 20, Math.min(this.sectionBounds.x2 - 20, this.x));
      this.y = Math.max(this.sectionBounds.y1 + 20, Math.min(this.sectionBounds.y2 - 20, this.y));
    }

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));
    return fired;
  }

  _doPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 40) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), ENEMY_ROT_SPEED * 1.4);
      this.moveTowardVelocity(
        Math.cos(this.angle) * ENEMY_SPEED * worldConfig.speedMult * 0.85,
        Math.sin(this.angle) * ENEMY_SPEED * worldConfig.speedMult * 0.85,
      );
    }
  }

  // Returns true if a bullet was fired.
  _doEngage(dist, angleToTarget, bullets, canSeePlayer) {
    if (dist > ENEMY_FIRE_RANGE) {
      // Close the gap
      this._rotateToward(this._mineAwareness(angleToTarget), ENEMY_ROT_SPEED * 1.3);
      this.moveTowardVelocity(
        Math.cos(this.angle) * ENEMY_SPEED * worldConfig.speedMult,
        Math.sin(this.angle) * ENEMY_SPEED * worldConfig.speedMult,
      );
      return false;
    } else {
      // Aim and strafe
      this._rotateToward(this._mineAwareness(angleToTarget), ENEMY_ROT_SPEED * 1.1);
      const ideal = ENEMY_FIRE_RANGE * 0.65;
      if (dist > ideal) {
        this.moveTowardVelocity(
          Math.cos(angleToTarget) * ENEMY_SPEED * worldConfig.speedMult * 0.9,
          Math.sin(angleToTarget) * ENEMY_SPEED * worldConfig.speedMult * 0.9,
        );
      } else {
        // Too close — back away along facing axis (no strafing)
        this.moveTowardVelocity(
          Math.cos(this.angle + Math.PI) * ENEMY_SPEED * worldConfig.speedMult * 0.45,
          Math.sin(this.angle + Math.PI) * ENEMY_SPEED * worldConfig.speedMult * 0.45,
        );
      }
      if (canSeePlayer && Math.abs(this._angleDiff(this.angle, angleToTarget)) < ENEMY_FIRE_ARC) {
        return this.tryFire(bullets, ENEMY_BULLET_SPEED, CLR_BULLET_ENE);
      }
      return false;
    }
  }

  _randomInSection(axis) {
    const margin = 100;
    if (axis === 'x') {
      const span = this.sectionBounds.x2 - this.sectionBounds.x1;
      return this.sectionBounds.x1 + margin + Math.random() * Math.max(0, span - margin * 2);
    } else {
      const span = this.sectionBounds.y2 - this.sectionBounds.y1;
      return this.sectionBounds.y1 + margin + Math.random() * Math.max(0, span - margin * 2);
    }
  }

  // Expand patrol range to span multiple sector columns.
  // sectionBounds is widened to the union of all listed columns; the position
  // clamp in AI_PATROL and waypoint generation both use these bounds.
  setPatrolSectors(sectors) {
    if (!sectors || sectors.length === 0) return;
    this.patrolSectors = sectors;
    const minCol = Math.min(...sectors);
    const maxCol = Math.max(...sectors);
    this.sectionBounds.x1 = minCol * SECTION_W;
    this.sectionBounds.x2 = (maxCol + 1) * SECTION_W;
    // y spans the full world height (sectors are columns, not rows)
    this.sectionBounds.y1 = 0;
    this.sectionBounds.y2 = worldConfig.worldH;
    // Re-roll the initial waypoint within the new bounds
    this.waypointX = this._randomInSection('x');
    this.waypointY = this._randomInSection('y');
  }

  // Returns true when the player falls inside this enemy's vision cone.
  // dist and angleToPlayer are pre-computed in update() and passed in.
  _canSeePlayer(dist, angleToPlayer) {
    const effectiveRange = this.fovRange / this._zoomFactor;
    if (dist > effectiveRange) return false;
    return Math.abs(this._angleDiff(this.angle, angleToPlayer)) < this.fovAngle;
  }

  _angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  _rotateToward(target, speed) {
    const diff = this._angleDiff(this.angle, target);
    this.angle += Math.max(-speed, Math.min(speed, diff));
  }

  draw() {
    if (!this.alive) return;

    // While patrolling, draw the vision cone so the player can see the danger zone.
    // Cone disappears when alerted (enemy is now actively hunting – no need to telegraph it).
    if (!this.isAlerted()) {
      push();
      translate(this.x, this.y);
      stroke(255, 68, 68, 22); // very faint red
      strokeWeight(0.6);
      noFill();
      const len = Math.min(this.fovRange, 260);
      line(
        0,
        0,
        Math.cos(this.angle - this.fovAngle) * len,
        Math.sin(this.angle - this.fovAngle) * len,
      );
      line(
        0,
        0,
        Math.cos(this.angle + this.fovAngle) * len,
        Math.sin(this.angle + this.fovAngle) * len,
      );
      // Arc closing the far end of the cone
      arc(0, 0, len * 2, len * 2, this.angle - this.fovAngle, this.angle + this.fovAngle);
      pop();
    }

    // Orange when hunting, red when patrolling
    const col = this.isAlerted() ? CLR_ENEMY_ALERT : CLR_ENEMY;
    this.drawBody(col, SW_TANK);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SCOUT  – small fast single-hit enemy; wider FOV but shorter sight range.
// Circles the player aggressively at close range.
// ═══════════════════════════════════════════════════════════════════════════
class Scout extends Enemy {
  constructor(x, y, secCol, secRow) {
    super(x, y, secCol, secRow);
    this.size = SCOUT_SIZE;
    this.fireRateMs = SCOUT_FIRE_RATE_MS;
    this.value = SCOUT_SCORE_VALUE;
    this.fovAngle = SCOUT_FOV_ANGLE;
    this.fovRange = SCOUT_FOV_RANGE;
    this.movementProfile = {
      mode: SCOUT_MOVE_MODE,
      accel: SCOUT_ACCEL,
      decel: SCOUT_DECEL,
    };
  }

  _doPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 30) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), SCOUT_ROT_SPEED * 1.4);
      this.moveTowardVelocity(
        Math.cos(this.angle) * SCOUT_SPEED * worldConfig.speedMult * 0.85,
        Math.sin(this.angle) * SCOUT_SPEED * worldConfig.speedMult * 0.85,
      );
    }
  }

  _doEngage(dist, angleToTarget, bullets, canSeePlayer) {
    const fireRange = ENEMY_FIRE_RANGE * 0.75;
    if (dist > fireRange) {
      this._rotateToward(this._mineAwareness(angleToTarget), SCOUT_ROT_SPEED * 1.3);
      this.moveTowardVelocity(
        Math.cos(this.angle) * SCOUT_SPEED * worldConfig.speedMult,
        Math.sin(this.angle) * SCOUT_SPEED * worldConfig.speedMult,
      );
      return false;
    }
    // Circle the player at high speed
    this._rotateToward(angleToTarget, SCOUT_ROT_SPEED * 1.1);
    const perp = angleToTarget + Math.PI / 2;
    this.moveTowardVelocity(
      Math.cos(perp) * SCOUT_SPEED * worldConfig.speedMult * 0.9,
      Math.sin(perp) * SCOUT_SPEED * worldConfig.speedMult * 0.9,
    );
    if (canSeePlayer && Math.abs(this._angleDiff(this.angle, angleToTarget)) < ENEMY_FIRE_ARC) {
      return this.tryFire(bullets, ENEMY_BULLET_SPEED, CLR_BULLET_ENE);
    }
    return false;
  }

  draw() {
    if (!this.alive) return;
    if (!this.isAlerted()) {
      push();
      translate(this.x, this.y);
      stroke(255, 68, 68, 22);
      strokeWeight(0.6);
      noFill();
      const len = Math.min(this.fovRange, 200);
      line(
        0,
        0,
        Math.cos(this.angle - this.fovAngle) * len,
        Math.sin(this.angle - this.fovAngle) * len,
      );
      line(
        0,
        0,
        Math.cos(this.angle + this.fovAngle) * len,
        Math.sin(this.angle + this.fovAngle) * len,
      );
      arc(0, 0, len * 2, len * 2, this.angle - this.fovAngle, this.angle + this.fovAngle);
      pop();
    }
    const col = this.isAlerted() ? CLR_ENEMY_ALERT : CLR_SCOUT;
    this.drawBody(col, SW_TANK * 0.8);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// HEAVY TANK  – slow armoured enemy; takes 3 hits, fires a 3-bullet spread.
// ═══════════════════════════════════════════════════════════════════════════
class HeavyTank extends Enemy {
  constructor(x, y, secCol, secRow) {
    super(x, y, secCol, secRow);
    this.size = HEAVY_SIZE;
    this.hp = HEAVY_HP;
    this.fireRateMs = HEAVY_FIRE_RATE_MS;
    this.value = HEAVY_SCORE_VALUE;
    this._hitFlash = 0;
    this.movementProfile = {
      mode: HEAVY_MOVE_MODE,
      accel: HEAVY_ACCEL,
      decel: HEAVY_DECEL,
    };
  }

  // Override: multi-hit — returns true only when HP reaches zero.
  hit() {
    this.hp--;
    this._hitFlash = 8;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(player, bullets) {
    if (this._hitFlash > 0) this._hitFlash--;
    return super.update(player, bullets);
  }

  _doPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 50) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), HEAVY_ROT_SPEED * 1.4);
      this.moveTowardVelocity(
        Math.cos(this.angle) * HEAVY_SPEED * worldConfig.speedMult * 0.85,
        Math.sin(this.angle) * HEAVY_SPEED * worldConfig.speedMult * 0.85,
      );
    }
  }

  _doEngage(dist, angleToTarget, bullets, canSeePlayer) {
    if (dist > ENEMY_FIRE_RANGE * 1.1) {
      this._rotateToward(this._mineAwareness(angleToTarget), HEAVY_ROT_SPEED * 1.3);
      this.moveTowardVelocity(
        Math.cos(this.angle) * HEAVY_SPEED * worldConfig.speedMult,
        Math.sin(this.angle) * HEAVY_SPEED * worldConfig.speedMult,
      );
      return false;
    }
    // Advance to optimal range, then fire spread
    this._rotateToward(this._mineAwareness(angleToTarget), HEAVY_ROT_SPEED * 1.1);
    if (dist > ENEMY_FIRE_RANGE * 0.8) {
      this.moveTowardVelocity(
        Math.cos(angleToTarget) * HEAVY_SPEED * worldConfig.speedMult * 0.9,
        Math.sin(angleToTarget) * HEAVY_SPEED * worldConfig.speedMult * 0.9,
      );
    } else {
      this.moveTowardVelocity(0, 0);
    }
    if (
      canSeePlayer &&
      Math.abs(this._angleDiff(this.angle, angleToTarget)) < ENEMY_FIRE_ARC * 1.2
    ) {
      return this._tryFireSpread(bullets);
    }
    return false;
  }

  _tryFireSpread(bullets) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const offsets = [-HEAVY_SPREAD_ANGLE, 0, HEAVY_SPREAD_ANGLE];
    for (const off of offsets) {
      const bx = this.x + Math.cos(this.angle + off) * this.size * 1.7;
      const by = this.y + Math.sin(this.angle + off) * this.size * 1.7;
      bullets.push(new Bullet(bx, by, this.angle + off, ENEMY_BULLET_SPEED, CLR_BULLET_ENE));
    }
    this.lastFireTime = millis();
    return true;
  }

  draw() {
    if (!this.alive) return;
    if (!this.isAlerted()) {
      push();
      translate(this.x, this.y);
      stroke(255, 68, 68, 22);
      strokeWeight(0.6);
      noFill();
      const len = Math.min(this.fovRange, 260);
      line(
        0,
        0,
        Math.cos(this.angle - this.fovAngle) * len,
        Math.sin(this.angle - this.fovAngle) * len,
      );
      line(
        0,
        0,
        Math.cos(this.angle + this.fovAngle) * len,
        Math.sin(this.angle + this.fovAngle) * len,
      );
      arc(0, 0, len * 2, len * 2, this.angle - this.fovAngle, this.angle + this.fovAngle);
      pop();
    }
    const col = this._hitFlash > 0 ? '#FFFFFF' : this.isAlerted() ? CLR_ENEMY_ALERT : CLR_HEAVY;
    this.drawBody(col, SW_TANK * 1.3);

    // HP pips above the tank (small filled squares)
    push();
    translate(this.x, this.y - this.size * 2.0);
    const pipW = 7;
    const gap = 3;
    const totalW = HEAVY_HP * (pipW + gap) - gap;
    for (let i = 0; i < HEAVY_HP; i++) {
      const px = -totalW / 2 + i * (pipW + gap);
      noStroke();
      fill(i < this.hp ? CLR_HEAVY : '#332222');
      rect(px, -4, pipW, 4);
    }
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BOSS TANK  – spawns on every BOSS_WAVE_INTERVAL wave
// Extends Tank directly (not Enemy) — always engaged, no patrol.
// Lives in the enemies[] array so existing bullet/mine collision just works.
// ═══════════════════════════════════════════════════════════════════════════
class Boss extends Tank {
  constructor(x, y) {
    super(x, y, BOSS_SIZE);
    this.hp = BOSS_HP;
    this.value = BOSS_SCORE_VALUE;
    this.fireRateMs = BOSS_FIRE_RATE_MS;
    // Boss has no section — it roams freely
    this.section = { col: -1, row: -1 };
    this._glowPhase = 0; // drives the outline pulse
    this.movementProfile = {
      mode: BOSS_MOVE_MODE,
      accel: BOSS_ACCEL,
      decel: BOSS_DECEL,
    };
  }

  get phase() {
    return this.hp <= Math.floor(BOSS_HP / 2) ? 2 : 1;
  }

  // Returns true if a bullet was fired this frame.
  update(player, bullets) {
    if (!this.alive) return false;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // Always hunts the player
    const speed = this.phase === 2 ? BOSS_SPEED * 1.35 : BOSS_SPEED;
    const rotSpeed = this.phase === 2 ? BOSS_ROT_SPEED * 1.4 : BOSS_ROT_SPEED;
    this._rotateToward(angleToPlayer, rotSpeed);

    const fireRange = ENEMY_FIRE_RANGE * 1.2;
    let targetVx = 0;
    let targetVy = 0;
    if (dist > fireRange) {
      targetVx = Math.cos(this.angle) * speed;
      targetVy = Math.sin(this.angle) * speed;
    } else {
      const ideal = fireRange * 0.65;
      if (dist > ideal) {
        targetVx = Math.cos(angleToPlayer) * speed * 0.8;
        targetVy = Math.sin(angleToPlayer) * speed * 0.8;
      } else {
        // Too close — back away along facing axis (no strafing)
        targetVx = Math.cos(this.angle + Math.PI) * speed * 0.5;
        targetVy = Math.sin(this.angle + Math.PI) * speed * 0.5;
      }
    }
    this.moveTowardVelocity(targetVx, targetVy);

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));

    this._glowPhase += 0.12;

    // Fire: phase 2 fires a spread of 3 bullets
    const rateMs = this.phase === 2 ? BOSS_FIRE_RATE_P2_MS : BOSS_FIRE_RATE_MS;
    this.fireRateMs = rateMs;
    if (Math.abs(this._angleDiff(this.angle, angleToPlayer)) < ENEMY_FIRE_ARC * 1.5) {
      if (this.phase === 2) {
        return this._tryFireSpread(bullets);
      }
      return this.tryFire(bullets, ENEMY_BULLET_SPEED * 1.2, CLR_BOSS);
    }
    return false;
  }

  _tryFireSpread(bullets) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const offsets = [-0.18, 0, 0.18];
    for (const off of offsets) {
      const bx = this.x + Math.cos(this.angle + off) * this.size * 1.7;
      const by = this.y + Math.sin(this.angle + off) * this.size * 1.7;
      bullets.push(new Bullet(bx, by, this.angle + off, ENEMY_BULLET_SPEED * 1.2, CLR_BOSS));
    }
    this.lastFireTime = millis();
    return true;
  }

  // Absorb one hit. Returns true if destroyed.
  hit() {
    this.hp--;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  alert() {
    // Shots and sensors alert every tank in the section. The boss already tracks the player.
  }

  isAlerted() {
    return true;
  }

  _angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  _rotateToward(target, speed) {
    const diff = this._angleDiff(this.angle, target);
    this.angle += Math.max(-speed, Math.min(speed, diff));
  }

  draw() {
    if (!this.alive) return;

    // Pulsing outer glow ring
    const glowAlpha = Math.floor((Math.sin(this._glowPhase) * 0.5 + 0.5) * 180 + 50);
    push();
    translate(this.x, this.y);
    noFill();
    stroke(255, 136, 0, glowAlpha);
    strokeWeight(3);
    circle(0, 0, this.size * 3.2);
    strokeWeight(1.5);
    circle(0, 0, this.size * 2.6);
    pop();

    // Draw body in boss colour, with HP bar below
    this.drawBody(this.phase === 2 ? '#FF4444' : CLR_BOSS, SW_TANK + 1);

    // HP pips above the tank
    push();
    translate(this.x, this.y - this.size * 1.8);
    const pipW = 10;
    const gap = 4;
    const totalW = BOSS_HP * (pipW + gap) - gap;
    for (let i = 0; i < BOSS_HP; i++) {
      const px = -totalW / 2 + i * (pipW + gap);
      noStroke();
      fill(i < this.hp ? CLR_BOSS : '#333300');
      rect(px, -5, pipW, 5);
    }
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BULLET
// ═══════════════════════════════════════════════════════════════════════════
class Bullet {
  constructor(x, y, angle, speed, col) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.col = col;
    this.lifetime = BULLET_LIFETIME;
    this.alive = true;
    this.canBounce = false; // set true by ricochet power-up
    this.bounced = false; // bounces at most once
    this.spinAngle = Math.random() * Math.PI * 2;
    // Each bullet spins at a slightly different rate
    this.spinSpeed = BULLET_SPIN * (0.7 + Math.random() * 0.6);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.spinAngle += this.spinSpeed;
    this.lifetime--;
    if (this.lifetime <= 0) this.alive = false;
    if (this.x < 0 || this.x > WORLD_W || this.y < 0 || this.y > worldConfig.worldH) {
      this.alive = false;
    }
  }

  draw() {
    push();
    translate(this.x, this.y);
    rotate(this.spinAngle);
    stroke(this.col);
    strokeWeight(SW_BULLET);
    noFill();

    // 5-pointed star: alternate outer/inner vertices
    const pts = 5;
    beginShape();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? BULLET_OUTER_R : BULLET_INNER_R;
      const a = (Math.PI / pts) * i - Math.PI / 2;
      vertex(Math.cos(a) * r, Math.sin(a) * r);
    }
    endShape(CLOSE);

    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// OBSTACLE
// ═══════════════════════════════════════════════════════════════════════════
class Obstacle {
  constructor(x, y, type, size) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.size = size;
    this.angle = random(TWO_PI);
    this.radius = size * 0.85;
    this.alive = true;
    // Pyramid and pillar: HP = size tier (1–5). Rock: fixed OBSTACLE_HP.
    if (type === 'pyramid' || type === 'pillar') {
      const tier = OBSTACLE_TIER_SIZES.indexOf(size);
      this.hp = tier >= 0 ? tier + 1 : OBSTACLE_HP;
    } else {
      this.hp = OBSTACLE_HP;
    }
    this.maxHp = this.hp;
    this._hitFlash = 0;
    // Deterministic seed for rock shape
    this._seed = Math.floor(x * 0.07 + y * 0.13) % 997;
  }

  // Called when hit by a player bullet. Returns true if the obstacle is destroyed.
  hit() {
    this.hp--;
    this._hitFlash = 6;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  draw() {
    if (!this.alive) return;
    push();
    translate(this.x, this.y);
    rotate(this.angle);
    if (this._hitFlash > 0) {
      stroke(CLR_BULLET_PLR); // bright green flash on hit
      this._hitFlash--;
    } else {
      // Dim progressively as HP is lost (full → 35 % base opacity)
      const alpha = Math.floor(obstacleOpacity(this.hp, this.maxHp) * 255);
      stroke(0, 170, 42, alpha);
    }
    strokeWeight(SW_OBSTACLE);
    noFill();

    switch (this.type) {
      case 'pyramid':
        this._drawPyramid();
        break;
      case 'pillar':
        this._drawPillar();
        break;
      case 'rock':
        this._drawRock();
        break;
    }
    pop();
  }

  _drawPyramid() {
    const s = this.size;
    // Base triangle
    triangle(-s, s * 0.6, s, s * 0.6, 0, -s);
    // Lines to "apex" in the centre (2D foreshortening)
    line(-s, s * 0.6, 0, s * 0.05);
    line(s, s * 0.6, 0, s * 0.05);
    line(0, -s, 0, s * 0.05);
    // Inner glow triangle
    triangle(-s * 0.45, s * 0.25, s * 0.45, s * 0.25, 0, -s * 0.45);
  }

  _drawPillar() {
    const s = this.size;
    // Outer rectangle
    rect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
    // Inner rectangle
    rect(-s * 0.22, -s * 0.22, s * 0.44, s * 0.44);
    // Corner connectors
    line(-s * 0.45, -s * 0.45, -s * 0.22, -s * 0.22);
    line(s * 0.45, -s * 0.45, s * 0.22, -s * 0.22);
    line(-s * 0.45, s * 0.45, -s * 0.22, s * 0.22);
    line(s * 0.45, s * 0.45, s * 0.22, s * 0.22);
  }

  _drawRock() {
    const s = this.size;
    const pts = 7;
    beginShape();
    for (let i = 0; i < pts; i++) {
      const a = (TWO_PI / pts) * i;
      const r = s * (0.55 + 0.45 * (Math.sin(this._seed + i * 2.3) * 0.5 + 0.5));
      vertex(Math.cos(a) * r, Math.sin(a) * r);
    }
    endShape(CLOSE);
    // Inner detail lines from center to each vertex
    for (let i = 0; i < pts; i += 2) {
      const a = (TWO_PI / pts) * i;
      const r = s * (0.55 + 0.45 * (Math.sin(this._seed + i * 2.3) * 0.5 + 0.5));
      line(0, 0, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PARTICLE (explosion fragment)
// ═══════════════════════════════════════════════════════════════════════════
class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.angle = random(TWO_PI);
    this.speed = random(2.5, 7);
    this.len = random(5, 20);
    this.life = 1.0;
    this.decay = random(0.025, 0.06);
  }

  get alive() {
    return this.life > 0;
  }

  update() {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;
    this.speed *= 0.88;
    this.life -= this.decay;
  }

  draw() {
    const alpha = Math.floor(this.life * 255);
    // Fade from white-green to dark green
    stroke(min(255, alpha * 2), alpha, 0);
    strokeWeight(1.5);
    const tx = this.x - Math.cos(this.angle) * this.len * this.life;
    const ty = this.y - Math.sin(this.angle) * this.len * this.life;
    line(this.x, this.y, tx, ty);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// CRATER  – left by tank explosions; blocks tank movement, not bullets
// ═══════════════════════════════════════════════════════════════════════════
class Crater {
  constructor(x, y, col = CLR_CRATER) {
    this.x = x;
    this.y = y;
    this.col = col;
    this.radius = 22 + Math.random() * 12; // 22–34 units, collision radius

    // Pre-bake irregular rim so the shape is stable every frame
    const pts = 12;
    const seed = Math.floor(x * 0.11 + y * 0.07);
    this._rim = [];
    for (let i = 0; i < pts; i++) {
      const a = ((Math.PI * 2) / pts) * i;
      const r = this.radius * (0.72 + 0.28 * (Math.sin(seed + i * 2.1) * 0.5 + 0.5));
      this._rim.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    // Pre-bake radiating cracks
    const numCracks = 3 + (seed % 4);
    this._cracks = [];
    for (let i = 0; i < numCracks; i++) {
      const a = ((Math.PI * 2) / numCracks) * i + seed * 0.15;
      const len = this.radius * (1.1 + 0.4 * Math.abs(Math.sin(seed + i)));
      this._cracks.push({ bx: Math.cos(a) * len, by: Math.sin(a) * len });
    }
  }

  draw() {
    push();
    translate(this.x, this.y);
    stroke(this.col);
    noFill();

    // Outer irregular blast rim
    strokeWeight(1.8);
    beginShape();
    for (const pt of this._rim) vertex(pt.x, pt.y);
    endShape(CLOSE);

    // Inner depression ring
    strokeWeight(1);
    circle(0, 0, this.radius * 0.55);

    // Radiating cracks from centre
    strokeWeight(0.8);
    for (const crack of this._cracks) line(0, 0, crack.bx, crack.by);

    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BUNKER
// Underground bunker entrance. Hollow square with a gap on one side.
// Spawns enemy tanks according to configurable rules.
// ═══════════════════════════════════════════════════════════════════════════
class Bunker {
  // config keys (all optional):
  //   maxTanks, spawnRules, spawnCount, spawnDelayMs, destructible, shotsToDestroy
  //
  // spawnRules is an array of rule objects:
  //   { type: 'alert' }                      – fires when player shoots in section
  //   { type: 'sector_low', threshold: N }   – fires when live enemies in section < N
  //   { type: 'interval', intervalMs: N }    – fires every N milliseconds
  constructor(x, y, secCol, secRow, config = {}) {
    this.x = x;
    this.y = y;
    this.section = { col: secCol, row: secRow };
    this.size = config.size ?? BUNKER_SIZE; // half-side-length

    // Spawn configuration
    this.maxTanks = config.maxTanks ?? 5;
    this.spawnRules = config.spawnRules ?? [];
    this.spawnCount = config.spawnCount ?? 1;
    this.spawnDelayMs = config.spawnDelayMs ?? 2000;
    this.destructible = config.destructible ?? true;
    this.shotsToDestroy = config.shotsToDestroy ?? 4;
    // Tank type this bunker spawns ('enemy' | 'scout' | 'heavy' | 'stealth' | 'tactical').
    this.spawnType = config.spawnType ?? 'enemy';
    // When set, spawned tanks patrol across these sector columns rather than being
    // immediately alerted. Must call setPatrolSectors() which is defined on Enemy subclasses.
    this.spawnSectorsToPatrol = config.sectorsToPatrol ?? null;

    // Runtime state
    this.health = this.shotsToDestroy;
    this.alive = true;
    this.tanksSpawned = 0;
    this._pendingSpawnAt = null; // millis timestamp for next spawn, or null
    this._alertTriggered = false; // set true by triggerAlert(), consumed in update()
    this._lastIntervalCheck = null; // millis timestamp for interval rule
    this._hitFlash = 0; // frames remaining of hit-flash visual

    // Collision radius: inscribed circle (tanks blocked on all sides)
    this.radius = this.size;

    // Entrance faces one of 4 cardinal directions
    // 0=right, π/2=down, π=left, 3π/2=up
    this.openingAngle = Math.floor(Math.random() * 4) * (Math.PI / 2);
  }

  // Called by alertEnemiesInSection() when the player fires in this section.
  triggerAlert() {
    this._alertTriggered = true;
  }

  canSpawnMore() {
    return this.alive && this.tanksSpawned < this.maxTanks;
  }

  // Returns true if the bunker was just destroyed.
  hit() {
    if (!this.destructible) return false;
    this.health--;
    this._hitFlash = 8;
    if (this.health <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(enemies) {
    if (!this.alive) return;
    if (this._hitFlash > 0) this._hitFlash--;

    const now = millis();

    // Fire a pending spawn if the delay has elapsed
    if (this._pendingSpawnAt !== null && now >= this._pendingSpawnAt) {
      this._doSpawn(enemies);
      this._pendingSpawnAt = null;
    }

    // Only queue one spawn at a time, and only if capacity remains
    if (this._pendingSpawnAt === null && this.canSpawnMore()) {
      for (const rule of this.spawnRules) {
        if (this._checkRule(rule, enemies, now)) {
          this._pendingSpawnAt = now + this.spawnDelayMs;
          break;
        }
      }
    }

    // Consume the alert flag at end of frame so it only triggers once per shot
    this._alertTriggered = false;
  }

  _checkRule(rule, enemies, now) {
    switch (rule.type) {
      case 'alert':
        return this._alertTriggered;

      case 'sector_low': {
        const count = enemies.filter(
          (e) =>
            e.alive && e.section.col === this.section.col && e.section.row === this.section.row,
        ).length;
        return count < (rule.threshold ?? 2);
      }

      case 'interval': {
        if (this._lastIntervalCheck === null) {
          this._lastIntervalCheck = now;
          return false;
        }
        if (now - this._lastIntervalCheck >= rule.intervalMs) {
          this._lastIntervalCheck = now;
          return true;
        }
        return false;
      }

      default:
        return false;
    }
  }

  _doSpawn(enemies) {
    const count = Math.min(this.spawnCount, this.maxTanks - this.tanksSpawned);
    for (let i = 0; i < count; i++) {
      if (this.tanksSpawned >= this.maxTanks) break;
      // Spawn just outside the entrance
      const ex = this.x + Math.cos(this.openingAngle) * (this.size * 1.3);
      const ey = this.y + Math.sin(this.openingAngle) * (this.size * 1.3);
      const sc = this.section.col;
      const sr = this.section.row;
      let e;
      switch (this.spawnType) {
        case 'scout':
          e = new Scout(ex, ey, sc, sr);
          break;
        case 'heavy':
          e = new HeavyTank(ex, ey, sc, sr);
          break;
        case 'stealth':
          e = new StealthTank(ex, ey, sc, sr);
          break;
        case 'tactical':
          e = new TacticalTank(ex, ey, sc, sr);
          break;
        default:
          e = new Enemy(ex, ey, sc, sr);
          break;
      }
      if (this.spawnSectorsToPatrol && e.setPatrolSectors) {
        // Multi-sector patrol — tank starts unalerted and roams its assigned sectors.
        e.setPatrolSectors(this.spawnSectorsToPatrol);
      } else {
        // Default: spawned tanks are immediately in hunt mode.
        e.alert();
      }
      enemies.push(e);
      this.tanksSpawned++;
    }
  }

  draw() {
    if (!this.alive) return;
    push();
    translate(this.x, this.y);
    noFill();

    const s = this.size;
    const col = this._hitFlash > 0 ? CLR_BULLET_PLR : CLR_ENEMY;
    const gapHalf = s * 0.35; // half-width of entrance gap

    stroke(col);
    strokeWeight(SW_TANK);

    // Corners clockwise from top-right: side 0=right, 1=bottom, 2=left, 3=top
    const corners = [
      { x: s, y: -s },
      { x: s, y: s },
      { x: -s, y: s },
      { x: -s, y: -s },
    ];
    const openSide = Math.round(this.openingAngle / (Math.PI / 2)) % 4;

    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 4];
      if (i === openSide) {
        // Draw the side with a gap in the middle (the entrance)
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const len = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        line(a.x, a.y, mx - ux * gapHalf, my - uy * gapHalf);
        line(mx + ux * gapHalf, my + uy * gapHalf, b.x, b.y);
      } else {
        line(a.x, a.y, b.x, b.y);
      }
    }

    // Health indicator: orange inner square that shrinks with each hit
    if (this.destructible && this.health < this.shotsToDestroy) {
      const innerS = s * 0.28 * (this.health / this.shotsToDestroy);
      if (innerS > 1) {
        stroke(CLR_ENEMY_ALERT);
        strokeWeight(1);
        rect(-innerS, -innerS, innerS * 2, innerS * 2);
      }
    }

    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// RADAR
// ═══════════════════════════════════════════════════════════════════════════
class Radar {
  draw(
    player,
    enemies,
    obstacles,
    bunkers = [],
    mines = [],
    turrets = [],
    fuelDepots = [],
    powerups = [],
    sensors = [],
    radarCfg = {},
    revealAll = false,
  ) {
    // Resolve per-category visibility.
    // Most default true when unspecified; powerups/stealthTanks default false.
    const show = {
      obstacles: revealAll || radarCfg.obstacles !== false,
      mines: revealAll || radarCfg.mines !== false,
      bunkers: revealAll || radarCfg.bunkers !== false,
      turrets: revealAll || radarCfg.turrets !== false,
      fuelDepots: revealAll || radarCfg.fuelDepots !== false,
      enemies: revealAll || radarCfg.enemies !== false,
      powerups: revealAll || radarCfg.powerups === true,
      stealthTanks: revealAll || radarCfg.stealthTanks === true,
    };

    push();

    // Border only – no fill so the game world shows through
    noFill();
    stroke(CLR_PRIMARY);
    strokeWeight(SW_RADAR);
    rect(RADAR_X, RADAR_Y, worldConfig.radarW, worldConfig.radarH);

    // Section grid lines (drawn over background, before dots)
    stroke(CLR_SECTION[0], CLR_SECTION[1], CLR_SECTION[2]);
    strokeWeight(0.6);
    for (let col = 1; col < worldConfig.sectionCols; col++) {
      const rx = RADAR_X + col * SECTION_W * RADAR_SCALE_X;
      line(rx, RADAR_Y, rx, RADAR_Y + worldConfig.radarH);
    }
    for (let row = 1; row < worldConfig.sectionRows; row++) {
      const ry = RADAR_Y + row * SECTION_H * RADAR_SCALE_Y;
      line(RADAR_X, ry, RADAR_X + worldConfig.radarW, ry);
    }

    // Obstacles (tiny dots, dim)
    if (show.obstacles) {
      noStroke();
      fill(CLR_OBSTACLE);
      for (const o of obstacles) {
        const rx = RADAR_X + o.x * RADAR_SCALE_X;
        const ry = RADAR_Y + o.y * RADAR_SCALE_Y;
        circle(rx, ry, 1.5);
      }
    }

    // Mines – yellow dots (orange when flashing)
    if (show.mines) {
      for (const mine of mines) {
        if (!mine.alive) continue;
        const rx = RADAR_X + mine.x * RADAR_SCALE_X;
        const ry = RADAR_Y + mine.y * RADAR_SCALE_Y;
        noStroke();
        fill(mine.near ? '#FF8800' : CLR_MINE);
        circle(rx, ry, 3);
      }
    }

    // Bunkers – hollow squares in enemy red
    if (show.bunkers) {
      for (const b of bunkers) {
        if (!b.alive) continue;
        const rx = RADAR_X + b.x * RADAR_SCALE_X;
        const ry = RADAR_Y + b.y * RADAR_SCALE_Y;
        noFill();
        stroke(CLR_ENEMY);
        strokeWeight(0.8);
        rect(rx - 3, ry - 3, 6, 6);
      }
    }

    // Turrets – red diamond
    if (show.turrets) {
      for (const t of turrets) {
        if (!t.alive) continue;
        const rx = RADAR_X + t.x * RADAR_SCALE_X;
        const ry = RADAR_Y + t.y * RADAR_SCALE_Y;
        stroke(CLR_TURRET);
        strokeWeight(1);
        noFill();
        const ds = 3;
        line(rx, ry - ds, rx + ds, ry);
        line(rx + ds, ry, rx, ry + ds);
        line(rx, ry + ds, rx - ds, ry);
        line(rx - ds, ry, rx, ry - ds);
      }
    }

    // Fuel depots – orange filled square, shrinks as fuel is drained
    if (show.fuelDepots) {
      for (const depot of fuelDepots) {
        if (!depot.alive) continue;
        const rx = RADAR_X + depot.x * RADAR_SCALE_X;
        const ry = RADAR_Y + depot.y * RADAR_SCALE_Y;
        const ds = 2 + (depot.fuel / FUEL_DEPOT_MAX_FUEL) * 2; // 2–4 px
        noStroke();
        fill('#FF8800');
        rect(rx - ds / 2, ry - ds / 2, ds, ds);
      }
    }

    // Power-ups – small pulsing diamond in their type colour (hidden by default)
    if (show.powerups) {
      for (const p of powerups) {
        if (!p.alive) continue;
        const rx = RADAR_X + p.x * RADAR_SCALE_X;
        const ry = RADAR_Y + p.y * RADAR_SCALE_Y;
        const col = p._colour ? p._colour() : '#FFFFFF';
        const vis = frameCount % 40 < 30; // gentle blink
        if (vis) {
          stroke(col);
          strokeWeight(1);
          noFill();
          const ds = 3;
          line(rx, ry - ds, rx + ds, ry);
          line(rx + ds, ry, rx, ry + ds);
          line(rx, ry + ds, rx - ds, ry);
          line(rx - ds, ry, rx, ry - ds);
        }
      }
    }

    // Sensors – only shown when triggered (orange pulsing dot)
    for (const sensor of sensors) {
      if (!sensor.alive || !sensor.triggered) continue;
      const rx = RADAR_X + sensor.x * RADAR_SCALE_X;
      const ry = RADAR_Y + sensor.y * RADAR_SCALE_Y;
      noStroke();
      fill(frameCount % 20 < 10 ? '#FF6600' : '#FF4444');
      circle(rx, ry, 4);
    }

    // Enemies – alerted ones blink orange, patrolling ones are dim red.
    // Stealth tanks are hidden unless show.stealthTanks is true.
    if (show.enemies) {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (e.stealth && !show.stealthTanks) continue;
        const rx = RADAR_X + e.x * RADAR_SCALE_X;
        const ry = RADAR_Y + e.y * RADAR_SCALE_Y;
        if (e.stealth) {
          // Revealed stealth tank: teal diamond (distinct from normal red)
          stroke(CLR_PU_RADAR);
          strokeWeight(1);
          noFill();
          const ds = 3;
          line(rx, ry - ds, rx + ds, ry);
          line(rx + ds, ry, rx, ry + ds);
          line(rx, ry + ds, rx - ds, ry);
          line(rx - ds, ry, rx, ry - ds);
        } else if (e.isAlerted && e.isAlerted()) {
          noStroke();
          fill(frameCount % 20 < 10 ? '#FF8800' : '#FF4444');
          circle(rx, ry, 5);
        } else {
          noStroke();
          fill(CLR_ENEMY);
          circle(rx, ry, 3);
        }
      }
    }

    // Player dot + heading line
    const px = RADAR_X + player.x * RADAR_SCALE_X;
    const py = RADAR_Y + player.y * RADAR_SCALE_Y;
    fill(CLR_PRIMARY);
    circle(px, py, 5);
    stroke(CLR_PRIMARY);
    strokeWeight(1);
    noFill();
    line(px, py, px + Math.cos(player.angle) * 7, py + Math.sin(player.angle) * 7);

    // Label
    fill(CLR_HUD);
    noStroke();
    textFont('monospace');
    textSize(9);
    textAlign(LEFT, TOP);
    text('RADAR', RADAR_X + 2, RADAR_Y + worldConfig.radarH + 2);

    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// HUD
// ═══════════════════════════════════════════════════════════════════════════
class HUD {
  draw(player, wave, enemiesAlive) {
    push();
    fill(CLR_HUD);
    noStroke();
    textFont('monospace');
    textAlign(LEFT, TOP);

    textSize(13);
    text(`SCORE  ${String(player.score).padStart(7, '0')}`, 10, 10);
    text(`WAVE   ${wave}`, 10, 28);
    text(`ENEMY  ${enemiesAlive}`, 10, 46);

    // Lives as mini-tank icons
    text('LIVES', 10, 64);
    for (let i = 0; i < player.lives; i++) {
      this._miniTank(78 + i * 24, 70);
    }

    pop();
  }

  drawDanger(msg) {
    if (frameCount % 30 < 15) {
      push();
      fill('#FF4444');
      noStroke();
      textFont('monospace');
      textSize(13);
      textAlign(CENTER, BOTTOM);
      text(msg, VIEWPORT_W / 2, VIEWPORT_H - 10);
      pop();
    }
  }

  drawCentreMessage(msg, size, yFrac) {
    push();
    fill(CLR_HUD);
    noStroke();
    textFont('monospace');
    textSize(size);
    textAlign(CENTER, CENTER);
    text(msg, VIEWPORT_W / 2, VIEWPORT_H * yFrac);
    pop();
  }

  drawSmallCentreMessage(msg, size, yFrac) {
    push();
    fill(CLR_HUD);
    noStroke();
    textFont('monospace');
    textSize(size);
    textAlign(CENTER, CENTER);
    text(msg, VIEWPORT_W / 2, VIEWPORT_H * yFrac);
    pop();
  }

  _miniTank(sx, sy) {
    push();
    translate(sx, sy);
    stroke(CLR_HUD);
    strokeWeight(1);
    noFill();
    rect(-9, -4, 18, 8);
    line(0, 0, 11, 0);
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BURIED SENSOR – invisible until triggered, not shown on radar until triggered.
// Detects player proximity → sounds alarm → alerts all enemies in section.
// One bullet hit destroys it. Pulsing orange ring when active.
// ═══════════════════════════════════════════════════════════════════════════
class Sensor {
  constructor(x, y, secCol, secRow) {
    this.x = x;
    this.y = y;
    this.size = SENSOR_SIZE;
    this.radius = SENSOR_SIZE;
    this.section = { col: secCol, row: secRow };
    this.alive = true;
    this.triggered = false; // false = buried/hidden; true = alarming
    this.value = SENSOR_SCORE;
    this._nextAlertAt = 0; // millis timestamp — fires immediately on first trigger check
  }

  // Called each frame with the player position.
  // Returns true when the alarm should broadcast (initial trigger + every 10 s while alive).
  update(playerX, playerY) {
    if (!this.alive) return false;
    if (!this.triggered) {
      const dx = playerX - this.x;
      const dy = playerY - this.y;
      if (dx * dx + dy * dy < SENSOR_DETECT_RANGE * SENSOR_DETECT_RANGE) {
        this.triggered = true;
        this._nextAlertAt = millis(); // broadcast immediately this frame
      }
    }
    if (this.triggered && millis() >= this._nextAlertAt) {
      this._nextAlertAt = millis() + 10000; // schedule next broadcast in 10 s
      return true;
    }
    return false;
  }

  // One hit destroys it.
  hit() {
    this.alive = false;
    return true;
  }

  draw() {
    if (!this.alive) return;

    if (!this.triggered) {
      // Buried: faint ground-disturb mark — subtle hint for alert players
      push();
      translate(this.x, this.y);
      stroke(60, 30, 0, 40);
      strokeWeight(0.8);
      noFill();
      circle(0, 0, this.size * 1.6);
      pop();
      return;
    }

    // Triggered: pulsing orange ring + crosshair
    const pulse = (Math.sin(frameCount * 0.2) + 1) / 2;
    const alpha = Math.floor(120 + pulse * 135);
    push();
    translate(this.x, this.y);

    // Outer detection-range ring (faint)
    stroke(255, 102, 0, Math.floor(alpha * 0.35));
    strokeWeight(0.8);
    noFill();
    circle(0, 0, SENSOR_DETECT_RANGE * 2);

    // Body ring
    stroke(255, 102, 0, alpha);
    strokeWeight(1.5);
    circle(0, 0, this.size * 2);

    // Crosshair
    strokeWeight(1);
    const hs = this.size * 0.7;
    line(-hs, 0, hs, 0);
    line(0, -hs, 0, hs);
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// MINE
// Fixed-position proximity mine. Flashes when a tank is nearby; explodes on contact.
// ═══════════════════════════════════════════════════════════════════════════
class Mine {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = MINE_SIZE;
    this.radius = MINE_SIZE; // contact radius
    this.alive = true;
    this.near = false; // set true each frame when a tank is within proximity range
  }

  draw() {
    // Blink when a tank is close — skip drawing on alternating frames
    if (this.near && frameCount % 20 < 10) return;

    push();
    translate(this.x, this.y);
    const col = this.near ? '#FF8800' : CLR_MINE;
    stroke(col);
    strokeWeight(1.5);
    noFill();

    // Outer circle
    circle(0, 0, this.size * 2);

    // 8 spikes radiating outward
    const spikes = 8;
    for (let i = 0; i < spikes; i++) {
      const a = (TWO_PI / spikes) * i;
      const r1 = this.size;
      const r2 = this.size * 1.7;
      line(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2);
    }

    // Centre dot
    strokeWeight(2.5);
    point(0, 0);
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// MUZZLE FLASH
// Brief bright circle at the barrel tip when a tank fires. Lives in particles[].
// ═══════════════════════════════════════════════════════════════════════════
class MuzzleFlash {
  constructor(x, y, angle, tankSize) {
    // Position at barrel tip (same offset as Bullet spawn in tryFire)
    const pos = muzzlePosition(x, y, angle, tankSize);
    this.x = pos.x;
    this.y = pos.y;
    this.life = 1.0;
    this.r = tankSize * 0.4; // scales with tank size
  }

  get alive() {
    return this.life > 0;
  }

  update() {
    this.life -= 0.22; // ~5 frames
  }

  draw() {
    const alpha = Math.floor(this.life * 255);
    push();
    noStroke();
    fill(255, 255, 200, alpha);
    circle(this.x, this.y, this.r * 2 * this.life + 2);
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SHOCKWAVE
// Expanding ring spawned at mine explosion centre. Lives in the particles array.
// ═══════════════════════════════════════════════════════════════════════════
class Shockwave {
  constructor(
    x,
    y,
    {
      maxR = MINE_BLAST_R,
      frames = 20,
      outerCol = [255, 220, 0],
      innerCol = [255, 255, 255],
      outerWeight = 2.5,
      innerWeight = 1,
      innerScale = 1.4,
      delayFrames = 0,
    } = {},
  ) {
    this.x = x;
    this.y = y;
    this.r = 0; // current radius
    this.maxR = maxR;
    this.life = 1.0;
    this.speed = this.maxR / Math.max(1, frames);
    this.outerCol = outerCol;
    this.innerCol = innerCol;
    this.outerWeight = outerWeight;
    this.innerWeight = innerWeight;
    this.innerScale = innerScale;
    this.delayFrames = delayFrames;
  }

  get alive() {
    return this.delayFrames > 0 || this.life > 0;
  }

  update() {
    if (this.delayFrames > 0) {
      this.delayFrames--;
      return;
    }
    this.r += this.speed;
    this.life = Math.max(0, 1.0 - this.r / this.maxR);
  }

  draw() {
    if (this.delayFrames > 0) return;
    const alpha = Math.floor(this.life * 255);
    push();
    noFill();
    stroke(this.outerCol[0], this.outerCol[1], this.outerCol[2], alpha);
    strokeWeight(this.outerWeight);
    circle(this.x, this.y, this.r * 2);
    // Second inner ring for visual depth
    strokeWeight(this.innerWeight);
    stroke(this.innerCol[0], this.innerCol[1], this.innerCol[2], Math.floor(alpha * 0.5));
    circle(this.x, this.y, this.r * 2 * this.innerScale);
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POWER-UP  – collectable item. Player drives over it to activate.
// ═══════════════════════════════════════════════════════════════════════════
class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.size = PU_SIZE;
    this.radius = PU_SIZE;
    this.alive = true;
    this._phase = Math.random() * Math.PI * 2; // for pulsing animation
  }

  _colour() {
    switch (this.type) {
      case PU_SHIELD:
        return CLR_PU_SHIELD;
      case PU_RAPID:
        return CLR_PU_RAPID;
      case PU_SPEED:
        return CLR_PU_SPEED;
      case PU_RICOCHET:
        return CLR_PU_RICOCHET;
      case PU_NUKE:
        return CLR_PU_NUKE;
      case PU_RADAR:
        return CLR_PU_RADAR;
      default:
        return '#FFFFFF';
    }
  }

  _label() {
    switch (this.type) {
      case PU_SHIELD:
        return 'S';
      case PU_RAPID:
        return 'R';
      case PU_SPEED:
        return 'V';
      case PU_RICOCHET:
        return 'B';
      case PU_NUKE:
        return 'N';
      case PU_RADAR:
        return 'W'; // W for sweep/wave
      default:
        return '?';
    }
  }

  draw() {
    if (!this.alive) return;
    this._phase += 0.06;
    const pulse = Math.sin(this._phase) * 0.25 + 0.75; // 0.5–1.0
    const col = this._colour();
    push();
    translate(this.x, this.y);
    noFill();
    stroke(col);
    strokeWeight(1.5);

    // Outer rotating square frame (common to all types)
    push();
    rotate(this._phase * 0.4);
    const fr = this.size * pulse;
    rect(-fr, -fr, fr * 2, fr * 2);
    pop();

    // Type-specific inner symbol
    const s = this.size * 0.62 * pulse;
    switch (this.type) {
      case PU_SHIELD: {
        // Shield: heraldic shield outline (pentagon with pointed base)
        beginShape();
        vertex(-s * 0.8, -s);
        vertex(s * 0.8, -s);
        vertex(s * 0.8, s * 0.15);
        vertex(0, s);
        vertex(-s * 0.8, s * 0.15);
        endShape(CLOSE);
        break;
      }
      case PU_RAPID: {
        // Rapid: three horizontal dashes (rapid fire bursts)
        const hw = s * 0.8;
        const gap = s * 0.5;
        line(-hw, -gap, hw, -gap);
        line(-hw, 0, hw, 0);
        line(-hw, gap, hw, gap);
        break;
      }
      case PU_SPEED: {
        // Speed: double forward chevron >>
        const hw = s * 0.45;
        line(-hw, -s, 0, 0);
        line(-hw, s, 0, 0);
        line(0, -s, hw, 0);
        line(0, s, hw, 0);
        break;
      }
      case PU_RICOCHET: {
        // Ricochet: bullet path bouncing off a wall
        strokeWeight(2);
        line(-s, -s * 0.9, -s, s * 0.3); // wall
        strokeWeight(1.5);
        line(-s, -s * 0.4, s * 0.6, s * 0.8); // incoming
        line(s * 0.6, s * 0.8, s, -s * 0.6); // outgoing
        break;
      }
      case PU_NUKE: {
        // Nuke: 8-point explosion starburst
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const inner = s * 0.28;
          line(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * s, Math.sin(a) * s);
        }
        strokeWeight(3);
        point(0, 0);
        break;
      }
      default: {
        // Fallback: diamond
        beginShape();
        vertex(0, -s);
        vertex(s, 0);
        vertex(0, s);
        vertex(-s, 0);
        endShape(CLOSE);
      }
    }
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TURRET  – stationary 360° gun emplacement. Lives in a dedicated turrets[].
// ═══════════════════════════════════════════════════════════════════════════
class Turret {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = TURRET_SIZE;
    this.radius = TURRET_SIZE; // collision radius
    this.angle = Math.random() * Math.PI * 2;
    this.hp = TURRET_HP;
    this.alive = true;
    this.value = TURRET_SCORE_VALUE;
    this.fireRateMs = TURRET_FIRE_RATE_MS;
    this.lastFireTime = -999999;
    this._hitFlash = 0;
    this.section = {
      col: Math.min(Math.floor(x / SECTION_W), SECTION_COLS - 1),
      row: Math.min(Math.floor(y / SECTION_H), worldConfig.sectionRows - 1),
    };
  }

  // Rotate toward player; fire when aimed within a generous arc (360° sweep).
  // Returns true if a bullet was fired.
  update(player, bullets) {
    if (!this.alive) return false;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const angleToPlayer = Math.atan2(dy, dx);

    // Smoothly rotate toward player
    let diff = angleToPlayer - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += Math.max(-TURRET_ROT_SPEED, Math.min(TURRET_ROT_SPEED, diff));

    if (this._hitFlash > 0) this._hitFlash--;

    // Fire when barrel is roughly aimed at player
    if (Math.abs(diff) < 0.3) {
      if (millis() - this.lastFireTime >= this.fireRateMs) {
        const bx = this.x + Math.cos(this.angle) * this.size * 1.8;
        const by = this.y + Math.sin(this.angle) * this.size * 1.8;
        bullets.push(new Bullet(bx, by, this.angle, ENEMY_BULLET_SPEED, CLR_BULLET_ENE));
        this.lastFireTime = millis();
        return true;
      }
    }
    return false;
  }

  // Absorb one hit. Returns true if destroyed.
  hit() {
    this.hp--;
    this._hitFlash = 8;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  // Turret is always a threat — shows on radar as alerted.
  isAlerted() {
    return true;
  }

  draw() {
    if (!this.alive) return;
    push();
    translate(this.x, this.y);

    const col = this._hitFlash > 0 ? '#FFFFFF' : CLR_TURRET;

    // Octagonal base
    stroke(col);
    strokeWeight(SW_TANK);
    noFill();
    beginShape();
    for (let i = 0; i < 8; i++) {
      const a = (TWO_PI / 8) * i + Math.PI / 8;
      vertex(Math.cos(a) * this.size, Math.sin(a) * this.size);
    }
    endShape(CLOSE);

    // Inner ring
    strokeWeight(1);
    circle(0, 0, this.size * 0.9);

    // Barrel
    rotate(this.angle);
    strokeWeight(SW_TANK);
    line(0, 0, this.size * 1.8, 0);
    strokeWeight(1.5);
    line(0, -3, 0, 3); // perpendicular base mark

    // HP pips — dots below the barrel tip
    pop();

    push();
    translate(this.x, this.y - this.size * 1.6);
    noStroke();
    for (let i = 0; i < TURRET_HP; i++) {
      fill(i < this.hp ? CLR_TURRET : '#331111');
      circle(-((TURRET_HP - 1) * 6) / 2 + i * 6, 0, 4);
    }
    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// FUEL DEPOT  – siphon fuel for score; shoots explode it (larger blast when fuller)
// ═══════════════════════════════════════════════════════════════════════════
class FuelDepot {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = FUEL_DEPOT_SIZE;
    this.size = FUEL_DEPOT_SIZE;
    this.fuel = FUEL_DEPOT_MAX_FUEL; // 0–100
    this.alive = true;
    this._hitFlash = 0;
    this._hitsRemaining = FUEL_DEPOT_HITS_TO_EXPLODE;
  }

  // Called by bullet collision. Returns true if depot should explode.
  hit() {
    this._hitFlash = 8;
    this._hitsRemaining--;
    this.fuel = Math.max(
      0,
      (this._hitsRemaining / FUEL_DEPOT_HITS_TO_EXPLODE) * FUEL_DEPOT_MAX_FUEL,
    );
    if (this._hitsRemaining <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  // Drain fuel gradually (siphoning). Returns amount drained this call.
  drain(amount) {
    const actual = Math.min(this.fuel, amount);
    this.fuel -= actual;
    if (this.fuel <= 0) {
      this.fuel = 0;
      this.alive = false; // depot emptied — collapses silently
    }
    return actual;
  }

  draw() {
    if (!this.alive) return;
    push();
    translate(this.x, this.y);

    const fuelFrac = this.fuel / FUEL_DEPOT_MAX_FUEL;
    // Color shifts orange→red as fuel is depleted
    const col = this._hitFlash > 0 ? '#FFFFFF' : CLR_FUEL;
    if (this._hitFlash > 0) this._hitFlash--;

    stroke(col);
    strokeWeight(1.5);
    noFill();

    // Main drum body (rounded rectangle approximated with rect)
    const w = this.size * 1.4;
    const h = this.size * 1.8;
    rect(-w / 2, -h / 2, w, h, 4);

    // Horizontal banding lines (fuel drum style)
    const bands = 3;
    for (let i = 1; i < bands; i++) {
      const by = -h / 2 + (h / bands) * i;
      line(-w / 2 + 2, by, w / 2 - 2, by);
    }

    // Filler cap on top
    strokeWeight(1);
    rect(-4, -h / 2 - 6, 8, 6);

    // Fuel level gauge — vertical bar on right side
    const gaugeH = h * 0.7;
    const gaugeX = w / 2 + 5;
    const gaugeY = gaugeH / 2;
    strokeWeight(1);
    // Background bar
    stroke('#333300');
    line(gaugeX, -gaugeY, gaugeX, gaugeY);
    // Fill bar (green→orange→red)
    const fillH = gaugeH * fuelFrac;
    if (fuelFrac > 0.5) stroke('#00CC00');
    else if (fuelFrac > 0.25) stroke(CLR_FUEL);
    else stroke('#FF2200');
    line(gaugeX, gaugeY, gaugeX, gaugeY - fillH);

    // Tick marks on gauge
    stroke('#444400');
    strokeWeight(0.5);
    for (let i = 1; i < 4; i++) {
      const ty = gaugeY - gaugeH * (i / 4);
      line(gaugeX - 2, ty, gaugeX + 2, ty);
    }

    pop();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STEALTH TANK  – independent turret; cannot move AND rotate turret at once.
// Not shown on radar unless RADAR SWEEP power-up is active or wave config
// enables stealthTanks. Visually dark and hard to spot at distance.
// ═══════════════════════════════════════════════════════════════════════════
class StealthTank extends Enemy {
  constructor(x, y, secCol, secRow) {
    super(x, y, secCol, secRow);
    this.size = STEALTH_SIZE;
    this.fireRateMs = STEALTH_FIRE_RATE_MS;
    this.value = STEALTH_SCORE_VALUE;
    this.hp = STEALTH_HP;
    this._hitFlash = 0;
    // Wide sensing radius but no visible FOV cone
    this.fovAngle = Math.PI; // 360° detection (half-angle = π)
    this.fovRange = STEALTH_FOV_RANGE;
    // Independent turret (world-space offset from body angle, like Player)
    this.turretAngle = 0;
    // Three states: 'move' → 'aim' → 'cooldown' → 'move'
    this._stealthState = 'move';
    this._cooldownUntil = 0;
    this.stealth = true; // flag checked by Radar and spawnPowerups
    this.movementProfile = {
      mode: MOVE_MODE_SMOOTHED,
      accel: STEALTH_ACCEL,
      decel: STEALTH_DECEL,
    };
  }

  // Two-hit kill — returns true when hp reaches zero.
  hit() {
    this._hitFlash = 10;
    this.hp--;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(player, bullets) {
    if (!this.alive) return false;
    if (this._hitFlash > 0) this._hitFlash--;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    let fired = false;

    if (this._stealthState === 'move') {
      // Patrol; transition to aim when player enters firing range
      if (dist < STEALTH_FIRE_RANGE) {
        this._stealthState = 'aim';
        this.moveTowardVelocity(0, 0); // hard-stop body
      } else {
        this._doPatrol();
      }
    } else if (this._stealthState === 'aim') {
      // Body is stationary; rotate turret toward player
      this.moveTowardVelocity(0, 0);

      // Turret angle is relative to body — compute desired relative angle
      const targetRel = normaliseAngle(angleToPlayer - this.angle);
      const diff = this._angleDiff(this.turretAngle, targetRel);
      this.turretAngle += Math.max(
        -STEALTH_TURRET_ROT_SPEED,
        Math.min(STEALTH_TURRET_ROT_SPEED, diff),
      );
      this.turretAngle = normaliseAngle(this.turretAngle);

      // Fire when turret is aligned with player; bullets travel 1.4× player range
      const firingAngle = this.angle + this.turretAngle;
      if (Math.abs(this._angleDiff(firingAngle, angleToPlayer)) < ENEMY_FIRE_ARC) {
        if (millis() - this.lastFireTime >= this.fireRateMs) {
          const bx = this.x + Math.cos(firingAngle) * this.size * 1.7;
          const by = this.y + Math.sin(firingAngle) * this.size * 1.7;
          bullets.push(new Bullet(bx, by, firingAngle, STEALTH_BULLET_SPEED, CLR_BULLET_ENE));
          this.lastFireTime = millis();
          fired = true;
          this._stealthState = 'cooldown';
          this._cooldownUntil = millis() + STEALTH_COOLDOWN_MS;
        }
      }

      // Player moved out of firing range — give up and reposition
      if (dist >= STEALTH_FIRE_RANGE) {
        this._stealthState = 'cooldown';
        this._cooldownUntil = millis() + 500;
      }
    } else {
      // 'cooldown' — hold still then pick a new waypoint
      this.moveTowardVelocity(0, 0);
      if (millis() >= this._cooldownUntil) {
        this._stealthState = 'move';
        this.waypointX = this._randomInSection('x');
        this.waypointY = this._randomInSection('y');
        this.turretAngle = 0; // snap turret back to hull when repositioning
      }
    }

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));
    return fired;
  }

  // Override patrol: slightly slower to stay camo-consistent
  _doPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 40) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), STEALTH_ROT_SPEED * 1.2);
      this.moveTowardVelocity(
        Math.cos(this.angle) * STEALTH_SPEED * worldConfig.speedMult * 0.9,
        Math.sin(this.angle) * STEALTH_SPEED * worldConfig.speedMult * 0.9,
      );
    }
  }

  draw() {
    if (!this.alive) return;

    const col = this._hitFlash > 0 ? '#FFFFFF' : CLR_STEALTH;

    // Draw body + independent turret
    this.drawBody(col, 1.5, this.turretAngle);

    // Aiming: faint laser-dot line along the turret barrel
    if (this._stealthState === 'aim') {
      push();
      translate(this.x, this.y);
      const fa = this.angle + this.turretAngle;
      const blink = frameCount % 20 < 10;
      stroke(255, 0, 0, blink ? 55 : 25);
      strokeWeight(0.5);
      noFill();
      const len = 180;
      line(
        Math.cos(fa) * this.size * 1.7,
        Math.sin(fa) * this.size * 1.7,
        Math.cos(fa) * len,
        Math.sin(fa) * len,
      );
      pop();
    }

    // HP pip above hull (visible only at 2 HP = full health)
    if (this.hp >= STEALTH_HP) {
      push();
      translate(this.x, this.y - this.size * 1.8);
      noStroke();
      fill(CLR_STEALTH);
      circle(0, 0, 4);
      pop();
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ROTATING TURRET TANK  – independent turret that tracks while body moves.
// Unlike StealthTank, this enemy never stops to aim: body movement and turret
// rotation happen every frame simultaneously. Fires when the turret is aligned,
// not the body.
// ═══════════════════════════════════════════════════════════════════════════
class RotatingTurretTank extends Enemy {
  constructor(x, y, secCol, secRow) {
    super(x, y, secCol, secRow);
    this.size = ROTTURRET_SIZE;
    this.fireRateMs = ROTTURRET_FIRE_RATE_MS;
    this.value = ROTTURRET_SCORE;
    // Body-relative turret offset angle, same architecture as Player and StealthTank.
    this.turretAngle = 0;
    this.movementProfile = {
      mode: MOVE_MODE_SMOOTHED,
      accel: ROTTURRET_ACCEL,
      decel: ROTTURRET_DECEL,
    };
  }

  // Returns true if a bullet was fired this frame.
  update(player, bullets) {
    if (!this.alive) return false;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // Alert / vision detection (same as Enemy base class)
    const canSeePlayer = this._canSeePlayer(dist, angleToPlayer);
    if (canSeePlayer) {
      this.alert(player.x, player.y);
    } else if (this.alertTrackMode === ENEMY_ALERT_TRACK_OMNISCIENT && this.isAlerted()) {
      this.huntTargetX = player.x;
      this.huntTargetY = player.y;
    }

    const tdx = this.huntTargetX - this.x;
    const tdy = this.huntTargetY - this.y;
    const distToTarget = Math.sqrt(tdx * tdx + tdy * tdy);
    const angleToTarget = Math.atan2(tdy, tdx);

    // Step 1: Body movement — patrol or engage, never stops regardless of turret state
    if (this.isAlerted()) {
      this.state = AI_ENGAGE;
      this._doRTEngage(distToTarget, angleToTarget);
    } else {
      this.state = AI_PATROL;
      this._doRTPatrol();
      this.x = Math.max(this.sectionBounds.x1 + 20, Math.min(this.sectionBounds.x2 - 20, this.x));
      this.y = Math.max(this.sectionBounds.y1 + 20, Math.min(this.sectionBounds.y2 - 20, this.y));
    }

    // Step 2: Turret rotation — every frame, independent of body movement
    const targetRel = normaliseAngle(angleToPlayer - this.angle);
    const turretDiff = this._angleDiff(this.turretAngle, targetRel);
    this.turretAngle += Math.max(
      -ROTTURRET_TURRET_ROT_SPEED,
      Math.min(ROTTURRET_TURRET_ROT_SPEED, turretDiff),
    );
    this.turretAngle = normaliseAngle(this.turretAngle);

    // Step 3: Fire when turret (not body) is aligned with player
    let fired = false;
    const firingAngle = this.angle + this.turretAngle;
    if (this.isAlerted() && canSeePlayer && dist <= ROTTURRET_FIRE_RANGE) {
      if (Math.abs(this._angleDiff(firingAngle, angleToPlayer)) < ENEMY_FIRE_ARC) {
        fired = this._tryFireTurret(bullets);
      }
    }

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));
    return fired;
  }

  // Body-only patrol movement using RT speed constants.
  _doRTPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 40) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), ROTTURRET_ROT_SPEED * 1.4);
      this.moveTowardVelocity(
        Math.cos(this.angle) * ROTTURRET_SPEED * 0.85,
        Math.sin(this.angle) * ROTTURRET_SPEED * 0.85,
      );
    }
  }

  // Body-only engage movement using RT speed constants. Fire decision is in update().
  _doRTEngage(dist, angleToTarget) {
    if (dist > ROTTURRET_FIRE_RANGE) {
      // Close the gap
      this._rotateToward(this._mineAwareness(angleToTarget), ROTTURRET_ROT_SPEED * 1.3);
      this.moveTowardVelocity(
        Math.cos(this.angle) * ROTTURRET_SPEED,
        Math.sin(this.angle) * ROTTURRET_SPEED,
      );
    } else {
      // Maintain position — body faces travel direction, turret independently faces player
      this._rotateToward(this._mineAwareness(angleToTarget), ROTTURRET_ROT_SPEED * 1.1);
      const ideal = ROTTURRET_FIRE_RANGE * 0.65;
      if (dist > ideal) {
        this.moveTowardVelocity(
          Math.cos(angleToTarget) * ROTTURRET_SPEED * 0.9,
          Math.sin(angleToTarget) * ROTTURRET_SPEED * 0.9,
        );
      } else {
        // Too close — back away along facing axis (no strafing)
        this.moveTowardVelocity(
          Math.cos(this.angle + Math.PI) * ROTTURRET_SPEED * 0.45,
          Math.sin(this.angle + Math.PI) * ROTTURRET_SPEED * 0.45,
        );
      }
    }
  }

  // Fires a bullet along the turret axis (this.angle + this.turretAngle).
  _tryFireTurret(bullets) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const fa = this.angle + this.turretAngle;
    const bx = this.x + Math.cos(fa) * this.size * 1.7;
    const by = this.y + Math.sin(fa) * this.size * 1.7;
    bullets.push(new Bullet(bx, by, fa, ROTTURRET_BULLET_SPEED, CLR_BULLET_ENE));
    this.lastFireTime = millis();
    return true;
  }

  draw() {
    if (!this.alive) return;

    // Patrol: teal FOV cone
    if (!this.isAlerted()) {
      push();
      translate(this.x, this.y);
      stroke(0, 204, 204, 22);
      strokeWeight(0.6);
      noFill();
      const len = Math.min(this.fovRange, 260);
      line(
        0,
        0,
        Math.cos(this.angle - this.fovAngle) * len,
        Math.sin(this.angle - this.fovAngle) * len,
      );
      line(
        0,
        0,
        Math.cos(this.angle + this.fovAngle) * len,
        Math.sin(this.angle + this.fovAngle) * len,
      );
      arc(0, 0, len * 2, len * 2, this.angle - this.fovAngle, this.angle + this.fovAngle);
      pop();
    }

    // Alerted: short aim line from barrel tip along turret direction
    if (this.isAlerted()) {
      push();
      translate(this.x, this.y);
      const fa = this.angle + this.turretAngle;
      stroke(0, 204, 204, 35);
      strokeWeight(0.5);
      noFill();
      line(
        Math.cos(fa) * this.size * 1.7,
        Math.sin(fa) * this.size * 1.7,
        Math.cos(fa) * 130,
        Math.sin(fa) * 130,
      );
      pop();
    }

    const col = this.isAlerted() ? CLR_ENEMY_ALERT : CLR_ROTTURRET;
    this.drawBody(col, SW_TANK, this.turretAngle);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TACTICAL TANK  – boolean move-or-aim: each frame the body either moves OR
// the turret rotates, never both. No cooldown between switching — the instant
// a shot is fired the tank starts repositioning again.
// Matches player speed (3.5 u/f) and bullet range (BULLET_SPEED × BULLET_LIFETIME).
// ═══════════════════════════════════════════════════════════════════════════
class TacticalTank extends Enemy {
  constructor(x, y, secCol, secRow) {
    super(x, y, secCol, secRow);
    this.size = TACTICAL_SIZE;
    this.fireRateMs = TACTICAL_FIRE_RATE_MS;
    this.value = TACTICAL_SCORE;
    // Body-relative turret offset, same architecture as Player / StealthTank.
    this.turretAngle = 0;
    // 'move': body moves, turret locked forward.
    // 'aim':  body stopped, turret rotates toward player and fires.
    this._tacMode = 'move';
    this.movementProfile = {
      mode: MOVE_MODE_SMOOTHED,
      accel: TACTICAL_ACCEL,
      decel: TACTICAL_DECEL,
    };
  }

  // Returns true if a bullet was fired this frame.
  update(player, bullets) {
    if (!this.alive) return false;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // Alert / vision detection
    const canSeePlayer = this._canSeePlayer(dist, angleToPlayer);
    if (canSeePlayer) {
      this.alert(player.x, player.y);
    } else if (this.alertTrackMode === ENEMY_ALERT_TRACK_OMNISCIENT && this.isAlerted()) {
      this.huntTargetX = player.x;
      this.huntTargetY = player.y;
    }

    const tdx = this.huntTargetX - this.x;
    const tdy = this.huntTargetY - this.y;
    const distToTarget = Math.sqrt(tdx * tdx + tdy * tdy);
    const angleToTarget = Math.atan2(tdy, tdx);

    let fired = false;

    if (this._tacMode === 'move') {
      // ── MOVE: body moves, turret stays locked forward ─────────────────
      this.turretAngle = 0;

      if (this.isAlerted()) {
        this.state = AI_ENGAGE;
        this._doTacMove(distToTarget, angleToTarget);
        // Switch to aim when player is within firing range
        if (canSeePlayer && dist <= TACTICAL_FIRE_RANGE) {
          this._tacMode = 'aim';
        }
      } else {
        this.state = AI_PATROL;
        this._doTacPatrol();
        this.x = Math.max(this.sectionBounds.x1 + 20, Math.min(this.sectionBounds.x2 - 20, this.x));
        this.y = Math.max(this.sectionBounds.y1 + 20, Math.min(this.sectionBounds.y2 - 20, this.y));
      }
    } else {
      // ── AIM: body stopped, turret rotates and fires ───────────────────
      this.state = AI_ENGAGE;
      this.moveTowardVelocity(0, 0);

      // Rotate turret toward player
      const targetRel = normaliseAngle(angleToPlayer - this.angle);
      const turretDiff = this._angleDiff(this.turretAngle, targetRel);
      this.turretAngle += Math.max(
        -TACTICAL_TURRET_ROT_SPEED,
        Math.min(TACTICAL_TURRET_ROT_SPEED, turretDiff),
      );
      this.turretAngle = normaliseAngle(this.turretAngle);

      // Fire when aligned
      const firingAngle = this.angle + this.turretAngle;
      if (canSeePlayer && dist <= TACTICAL_FIRE_RANGE) {
        if (Math.abs(this._angleDiff(firingAngle, angleToPlayer)) < ENEMY_FIRE_ARC) {
          fired = this._tryFireTactical(bullets);
          if (fired) {
            // Immediately switch back to move — no cooldown
            this._tacMode = 'move';
          }
        }
      } else {
        // Player left range — go back to moving
        this._tacMode = 'move';
      }
    }

    this.x = Math.max(0, Math.min(WORLD_W, this.x));
    this.y = Math.max(0, Math.min(worldConfig.worldH, this.y));
    return fired;
  }

  // Patrol waypoint movement at player speed.
  _doTacPatrol() {
    const wdx = this.waypointX - this.x;
    const wdy = this.waypointY - this.y;
    const wdist = Math.sqrt(wdx * wdx + wdy * wdy);
    if (wdist < 40) {
      this.waypointX = this._randomInSection('x');
      this.waypointY = this._randomInSection('y');
      this.moveTowardVelocity(0, 0);
    } else {
      this._rotateToward(this._mineAwareness(Math.atan2(wdy, wdx)), TACTICAL_ROT_SPEED * 1.4);
      this.moveTowardVelocity(
        Math.cos(this.angle) * TACTICAL_SPEED * worldConfig.speedMult * 0.85,
        Math.sin(this.angle) * TACTICAL_SPEED * worldConfig.speedMult * 0.85,
      );
    }
  }

  // Engage movement — close the gap or hold position for next aim opportunity.
  _doTacMove(dist, angleToTarget) {
    if (dist > TACTICAL_FIRE_RANGE) {
      this._rotateToward(this._mineAwareness(angleToTarget), TACTICAL_ROT_SPEED * 1.3);
      this.moveTowardVelocity(
        Math.cos(this.angle) * TACTICAL_SPEED * worldConfig.speedMult,
        Math.sin(this.angle) * TACTICAL_SPEED * worldConfig.speedMult,
      );
    } else {
      // Already in range — back away along facing axis to maintain distance (no strafing)
      this._rotateToward(this._mineAwareness(angleToTarget), TACTICAL_ROT_SPEED * 1.1);
      this.moveTowardVelocity(
        Math.cos(this.angle + Math.PI) * TACTICAL_SPEED * worldConfig.speedMult * 0.5,
        Math.sin(this.angle + Math.PI) * TACTICAL_SPEED * worldConfig.speedMult * 0.5,
      );
    }
  }

  // Fires a bullet along this.angle + this.turretAngle.
  _tryFireTactical(bullets) {
    if (millis() - this.lastFireTime < this.fireRateMs) return false;
    const fa = this.angle + this.turretAngle;
    const bx = this.x + Math.cos(fa) * this.size * 1.7;
    const by = this.y + Math.sin(fa) * this.size * 1.7;
    bullets.push(new Bullet(bx, by, fa, TACTICAL_BULLET_SPEED, CLR_BULLET_ENE));
    this.lastFireTime = millis();
    return true;
  }

  draw() {
    if (!this.alive) return;

    // FOV cone while patrolling
    if (!this.isAlerted()) {
      push();
      translate(this.x, this.y);
      stroke(187, 68, 255, 22); // faint purple
      strokeWeight(0.6);
      noFill();
      const len = Math.min(this.fovRange, 260);
      line(
        0,
        0,
        Math.cos(this.angle - this.fovAngle) * len,
        Math.sin(this.angle - this.fovAngle) * len,
      );
      line(
        0,
        0,
        Math.cos(this.angle + this.fovAngle) * len,
        Math.sin(this.angle + this.fovAngle) * len,
      );
      arc(0, 0, len * 2, len * 2, this.angle - this.fovAngle, this.angle + this.fovAngle);
      pop();
    }

    // Aim line when stopped and aiming
    if (this._tacMode === 'aim') {
      push();
      translate(this.x, this.y);
      const fa = this.angle + this.turretAngle;
      stroke(187, 68, 255, 45);
      strokeWeight(0.5);
      noFill();
      line(
        Math.cos(fa) * this.size * 1.7,
        Math.sin(fa) * this.size * 1.7,
        Math.cos(fa) * 130,
        Math.sin(fa) * 130,
      );
      pop();
    }

    const col = this.isAlerted() ? CLR_ENEMY_ALERT : CLR_TACTICAL;
    this.drawBody(col, SW_TANK, this.turretAngle);
  }
}

export {
  Camera,
  Tank,
  Player,
  Enemy,
  Scout,
  HeavyTank,
  Boss,
  Turret,
  PowerUp,
  Bullet,
  Obstacle,
  Particle,
  Crater,
  Bunker,
  MuzzleFlash,
  Radar,
  HUD,
  Mine,
  Shockwave,
  FuelDepot,
  StealthTank,
  RotatingTurretTank,
  TacticalTank,
  Sensor,
};
