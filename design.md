# Zone of Battle 2D — Design Document

## Overview

Zone of Battle 2D is a top-down tank combat game inspired by the classic Atari Battlezone arcade game. The browser renders a scrolling battlefield in green-on-black vector line art.

---

## Technology

- `index.html` loads `src/main.js`, which imports [p5.js](https://p5js.org/) from the installed dependencies and connects the Canvas 2D rendering and input callbacks.
- `src/constants.js` defines tuning values and colours. `src/classes.js` contains the entity and UI classes.
- `src/game.js` runs the game loop, state transitions, collisions and spawning. `src/modes/` describes Waves and defines the Practice Arcade levels.

### Local development and GitHub Pages

Run `vp install` and `vp dev` to play locally. The production build uses relative asset URLs so the game loads under [the GitHub Pages project path](https://eviltester.github.io/2dvectortankgame/) and at a server root. Vite+ bundles p5.js and writes the dependency licences to `third-party-licenses.md`.

The [CI workflow](.github/workflows/ci.yml) runs static checks, tests and a production build for pull requests and pushes to `main`. A successful push or manual run on `main` publishes only `dist/`, including the MIT licence, through the `github-pages` environment. The site uses GitHub Actions as its publishing source.

### Responsive Canvas

The game uses a square viewport and responsive square display size. The internal render viewport is `800 × 800`, and the canvas element is styled to `min(window.innerWidth, window.innerHeight)` on setup and browser resize. This guarantees the largest square that fits the browser at all times; in landscape, the square is height-bound and remains centered.

---

## World

| Property     | Value                  | Notes                                  |
| ------------ | ---------------------- | -------------------------------------- |
| World size   | 6000 × 6000 units      |                                        |
| Viewport     | 800 × 800 units        | Camera-centred on player               |
| Sub-grid     | 200-unit cells         | Very faint, for spatial reference      |
| Section grid | 3 × 3 = 9 sections     | Each section is 2000 × 2000 units      |
| World border | Bright green rectangle | Hard boundary; tanks are clamped to it |

### Camera

The camera uses a p5 matrix transform: `translate(VIEWPORT_W/2 - cam.x, VIEWPORT_H/2 - cam.y)` pushed inside `push()`/`pop()`. All world entities draw at raw world coordinates and the matrix handles the viewport offset. Screen-space elements (HUD, radar) are drawn after `pop()`.

### Ground Grid

Two levels of grid are drawn each frame, both frustum-bounded so only visible lines are emitted:

1. **Sub-grid** (200 units, very dim green) — gives the player a sense of movement speed
2. **Section boundaries** (2000 units, medium green) — show the 3×3 patrol zones

### Frustum Culling

Before drawing any obstacle or enemy, `camera.isVisible(x, y, radius)` checks if the bounding circle intersects the viewport with a 50-unit margin. Only ~20 of 120 obstacles are drawn per frame.

---

## Visual Style

All game elements are rendered as wireframe outlines. The colour palette:

| Element                 | Colour                 | Notes                                |
| ----------------------- | ---------------------- | ------------------------------------ |
| Background              | `#000000` black        |                                      |
| Player tank             | `#00FF41` bright green | Also used for HUD and player bullets |
| Enemy tank (patrolling) | `#FF4444` red          |                                      |
| Enemy tank (alerted)    | `#FF8800` orange       | Changes when enemy enters hunt state |
| Obstacles               | `#00AA2A` dim green    |                                      |
| Craters                 | `#5A3800` dark amber   | Scorched earth appearance            |
| Mines (idle)            | `#FFFF00` yellow       | Spiked wireframe circle              |
| Mines (proximity)       | `#FF8800` orange       | Blinking when a tank is near         |
| Enemy bullets           | `#FF4444` red          | Same colour as enemy tank            |
| Ground grid             | `rgb(8,60,8)`          | Near-invisible                       |
| Section lines           | `rgb(0,100,0)`         | Visible but not distracting          |

Stroke weights: tanks = 2px, bullets = 1.5px, obstacles = 1.5px, radar = 1px.

---

## Audio

All SFX are procedural Web Audio synthesis in `src/sound.js` (no audio assets).

### Enemy fire audibility + class variants

Enemy and turret shot sounds use a binary hearing gate: the shot is audible only when the shooter is within `ENEMY_SHOT_HEARING_RANGE` (550 world units) of the player. At distances greater than 550, no enemy shot SFX is played.

Enemy shot sounds are class-specific:

- `Enemy` (standard): default hostile cannon thump
- `Scout`: lighter, higher-pitched shot
- `HeavyTank`: deeper, heavier low-end shot
- `Boss`: aggressive longer saw-wave blast
- `Turret`: distinct emplacement cannon tone

To avoid audio clutter, enemy fire SFX still uses the existing per-frame cap (max 2 enemy shots sounded per frame).

---

## Player Tank

- **Movement:** rotation-based (Battlezone style) with configurable accel/decel smoothing — A/D rotate the body, W/S set forward/reverse target speed along facing
- **Size:** half-length 18 units
- **Speed:** 3.5 units/frame forward, 1.8 units/frame reverse
- **Rotation speed:** 0.045 radians/frame
- **Fire rate:** 900 ms between shots (tank, not machine gun)
- **Lives:** 3
- **Respawn:** teleports to world centre (3000, 3000) with 180 frames of invincibility (blinks during this period)
- **Visual:** wireframe rectangle body + turret circle + barrel line + tread tick marks

Player motion profile defaults to `smoothed` and uses higher acceleration than standard enemies, with stronger deceleration for quick braking feel.

### Drawing Layer Order (world space)

1. Ground grid
2. Craters
3. Obstacles
4. Mines
5. Explosion particles / shockwaves / muzzle flashes
6. Enemy tanks (with FOV cones)
7. Bullets
8. Player tank

---

## Enemy Tanks

- **Size:** half-length 16 units
- **Speed:** 2.2 units/frame (top speed; movement ramps via accel/decel)
- **Rotation speed:** 0.055 radians/frame
- **Fire rate:** 2400 ms between shots
- **Fire arc:** only fires when barrel is within 0.18 radians (~10°) of the player
- **Fire range:** engages when player is within 320 units
- **Score value:** 100 points base; +50 per wave above wave 3

All current moving enemy classes (`Enemy`, `Scout`, `HeavyTank`, `Boss`) use configurable movement profiles with `mode: 'smoothed'`. Profiles expose `accel` and `decel` so future enemies can switch to `mode: 'instant'` for legacy start/stop behavior. Heavy tanks use lower accel/decel than other classes.

### AI State Machine

Each enemy has two states:

**`AI_PATROL`** — enemy has no knowledge of the player. It navigates to a series of random waypoints within its assigned section. When a waypoint is reached (within 40 units), a new random waypoint is chosen. The enemy stays within its section boundary during patrol. Speed is 85% of full speed.

**`AI_ENGAGE`** — enemy hunts the alert target. By default this is the **last seen player position** (or alert trigger location), not omniscient tracking. It closes the gap until within `ENEMY_FIRE_RANGE`, then strafes around that target area. It only fires when it currently has line-of-sight/FOV sighting of the player and is aimed within `ENEMY_FIRE_ARC`.

### Alert System

Enemies transition from `AI_PATROL` to `AI_ENGAGE` via two triggers:

1. **Gunshot alert:** when the player fires, all enemies in the **same section** are alerted for `ENEMY_ALERT_DURATION_MS` (10 seconds). Implemented via `alertEnemiesInSection()` which calls `enemy.alert()` on matching enemies.

2. **Field-of-view detection:** each frame while patrolling, the enemy checks if the player is inside its vision cone. Detection requires both:
   - Distance ≤ `fovRange` (default 300 units)
   - Angle between enemy facing and direction-to-player ≤ `fovAngle` (default 60°, giving a 120° total cone)

The alert timer is a millisecond timestamp (`alertedUntil = millis() + duration`), so it is frame-rate independent. Continued shooting in the same section resets the timer and refreshes hunt target to the trigger location. If the enemy does not re-acquire the player before the timer expires, it gives up and returns to patrol.

Alert tracking is configurable via `ENEMY_ALERT_TRACK_MODE`:

- `last_seen` (default): hunt last known position
- `omniscient`: continuously track current player position while alerted (legacy behavior)

### FOV Cone Visualisation

While patrolling, a faint wireframe cone (two lines + an arc) is drawn showing the enemy's vision angle. Stroke is `rgba(255,68,68,22)` — visible but not distracting. The cone disappears when the enemy is alerted (they're already hunting; telegraphing their cone is no longer useful).

### Per-Enemy Configurability

`fovAngle` and `fovRange` are instance properties on `Enemy`, set to the default constants at construction. Override them after spawning to create enemy variants:

```js
const scout = new Enemy(x, y, col, row);
scout.fovAngle = Math.PI / 2; // 180° total — wide-angle scanner
scout.fovRange = 500; // sees much further
scout.fireRateMs = 3500; // but shoots slowly
```

---

## Bullets

- **Speed:** 9 units/frame (player), 6 units/frame (enemy)
- **Lifetime:** 85 frames, then despawn; also despawn on world boundary
- **Visual:** spinning 5-pointed wireframe star
  - Outer radius: 7 units, inner radius: 3 units
  - Each bullet has its own random initial rotation and spin speed (±30% of base 0.22 rad/frame)
  - Colour matches the firing tank (green for player, red for enemy)

### Bullet Collision Rules

- Player bullets **kill enemies** (circle-circle broadphase, radius 4 for bullet)
- Enemy bullets **damage the player** (skipped while player is invincible)
- All bullets are **destroyed by obstacles** (spawn a small spark on impact)
- Bullets **pass over craters** — no collision with craters

---

## Screen Shake

Implemented on the `Camera` class. When `camera.shake(amount, frames)` is called, the camera applies a random pixel offset each frame for the given number of frames, decaying by ×0.85 per frame. Only upgrades if the new shake is stronger than any currently active shake.

| Event                    | Shake amount | Frames |
| ------------------------ | ------------ | ------ |
| Enemy / bunker explosion | 4 px         | 8      |
| Player death             | 7 px         | 14     |
| Mine explosion           | 10 px        | 20     |

`spawnExplosion(x, y, col, shakeStr)` calls `camera.shake()` internally. The default `shakeStr` is 4; mine and player-death call sites pass 10 and 7 respectively.

---

## Muzzle Flash

A `MuzzleFlash` particle is pushed into the shared `particles[]` array whenever any tank fires successfully. It renders as a small filled circle at the barrel tip, fading from white-yellow to transparent over ~5 frames. Radius scales with tank size (`tankSize × 0.4`). The flash position matches the bullet spawn point (`tankSize × 1.7` ahead of the tank centre).

---

## Obstacles

120 obstacles are generated once per game and persist for its entire duration. Three wireframe types:

| Type    | Description                                                                                                                       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Pyramid | Triangle base + lines to a foreshortened centre apex + inner triangle                                                             |
| Pillar  | Two concentric rectangles with diagonal corner connectors                                                                         |
| Rock    | 7-vertex irregular polygon; vertex radii are seeded from position so the shape is consistent frame-to-frame without storing state |

**Generation:** rejection sampling. Each candidate position is rejected if it is within `OBSTACLE_MIN_PLAYER_DIST` (200 units) of the world centre, within `OBSTACLE_MAX_SIZE × 2.8` of another obstacle, or inside bunker/base clearance space. Up to 12× attempts per obstacle.

**Collision:** circle broadphase (`radius = size × 0.85`). Tanks are pushed apart from obstacles using a simple overlap-resolution vector. Craters use identical collision logic.

### Destructible Obstacles

Obstacles take **3 player bullet hits** (`OBSTACLE_HP = 3`) before shattering. Whether enemy bullets also damage obstacles is controlled by the **wave config** (see Wave Configuration below).

| HP remaining | Visual effect                                                      |
| ------------ | ------------------------------------------------------------------ |
| 3 (full)     | Full brightness (`CLR_OBSTACLE`, opacity 1.0)                      |
| 2            | Slightly dimmed (opacity ≈ 0.78)                                   |
| 1            | Noticeably dim (opacity ≈ 0.57)                                    |
| 0 (dead)     | Removed from `obstacles[]`; shatter explosion + crater left behind |

On each hit the obstacle flashes bright green (`CLR_BULLET_PLR`) for 6 frames. On destruction, `spawnExplosion` is called (12 particles + crater) and the camera shakes with strength 3.

Opacity is computed by the pure function `obstacleOpacity(hp, maxHp)` → `0.35 + 0.65 × (hp / maxHp)`.

**Ricochet interaction:** ricochet-capable player bullets are excluded from section 3a of the collision handler and bounce off the obstacle surface (section 11b) — dealing one damage hit per bounce.

---

## Mines

10 mines are randomly placed once per game and persist for its entire duration (they are not reset between waves).

| Property             | Value                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Count                | 10                                                                                                                                      |
| Radius               | 8 units (contact + drawing)                                                                                                             |
| Proximity trigger    | Any tank centre within `MINE_SIZE × 10` (80 u)                                                                                          |
| Contact trigger      | `circlesOverlap(tank, mine)` — edge touches edge                                                                                        |
| Blast radius         | `PLAYER_SIZE × 3` = 54 units                                                                                                            |
| Bullet interaction   | None — bullets pass through mines                                                                                                       |
| Push-apart           | None — tanks walk over/onto them                                                                                                        |
| Placement exclusions | Same rejection rules as obstacles (200-unit clear zone around world centre; not stacked on obstacles; not inside bunker/base clearance) |

### Behaviour

**Proximity flash:** each frame, if any live tank's centre is within 80 units of a mine, the mine's `near` flag is set. The mine blinks (visible for 10 frames, invisible for 10 frames) and its stroke colour changes from yellow to orange as a warning.

**Audio warning:** when the player is near a mine, a warning ping plays with interval scaled by distance (faster when closer).

**Contact explosion:** when any tank edge overlaps the mine (`circlesOverlap`), the mine is immediately destroyed, a crater-sized explosion particle burst is spawned at the mine's position, and a `Shockwave` expanding ring animation is pushed into the particles array. Every live tank whose centre is within the 54-unit blast radius takes damage:

- **Player** — `player.hit()` is called. If this kills the player, the normal death/game-over flow runs.
- **Enemies** — `e.alive = false`; the player scores `e.value` points; an enemy explosion spawns.

Only one tank triggers the mine (the first overlap found), but the blast damages all tanks in radius simultaneously.

### Shockwave Animation

`Shockwave` is a short-lived particle class stored in the shared `particles[]` array. It expands from radius 0 to `MINE_BLAST_R` (54 units) over 20 frames, then dies. It renders as two concentric expanding rings: a bright gold outer ring and a semi-transparent white inner ring, both fading as the radius grows.

### Visual

Each mine is drawn as a spiked circle:

- Outer circle (diameter = `MINE_SIZE × 2`)
- 8 radial spike lines from the circle edge to `1.7× radius`
- Centre point dot
- Stroke colour: yellow `#FFFF00` when idle; orange `#FF8800` when a tank is near (and blinking)

### Radar

Mines appear as 3px dots on the radar — yellow when idle, orange when a tank is in proximity.

### Pure Logic Functions (`src/utils.js`)

Mine geometry is extracted into three exported pure functions to support unit testing independently of p5:

| Function                                              | Purpose                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| `isTankNearMine(tx, ty, mx, my, proximityR)`          | Returns `true` if tank centre is within proximity radius                        |
| `isTankContactMine(tx, ty, tRadius, mx, my, mRadius)` | Returns `true` if tank and mine circles overlap (delegates to `circlesOverlap`) |
| `isTankInBlast(tx, ty, mx, my, blastR)`               | Returns `true` if tank centre is within blast radius                            |

---

## Buried Sensors

6 sensors are randomly placed once per game and persist for its entire duration (not reset between waves).

| Property          | Value                                              |
| ----------------- | -------------------------------------------------- |
| Count             | 6                                                  |
| Radius            | 10 units (collision + drawing)                     |
| Detect range      | 180 units (player proximity triggers alarm)        |
| Bullet hits       | 1 hit destroys immediately                         |
| Score value       | 75 points                                          |
| Color (triggered) | Orange `#FF6600`                                   |
| Radar             | Hidden until triggered; pulsing orange dot when on |

### Behaviour

**Hidden state:** Sensors are invisible to the player until triggered. They do not appear on the radar. A very faint earthy ground-disturb mark (barely visible circle, low alpha) hints at the burial site for observant players.

**Trigger:** When the player moves within 180 units of a sensor's centre (strict `< SENSOR_DETECT_RANGE²`), the sensor triggers on that frame. Triggering is a one-time event: once `triggered = true`, the sensor stays triggered regardless of the player's subsequent position.

**Alarm:** On the trigger frame, `alertEnemiesInSection(sensor.x, sensor.y)` is called to put all enemies in the same section into `AI_ENGAGE` mode. An audio alarm plays (re-uses the player hit sound as an alarm cue).

**Destruction:** One player bullet hit calls `sensor.hit()`, sets `alive = false`, awards 75 points, and spawns a small explosion. Enemy bullets do not destroy sensors.

### Visual (triggered state)

- Outer faint orange ring at `SENSOR_DETECT_RANGE` radius (detection area indicator)
- Body ring at `size × 2` diameter, pulsing alpha using `sin(frameCount × 0.2)`
- Crosshair lines (half-size length) centred on the sensor
- Colour: orange `#FF6600` pulsing between full and 120 alpha

### Radar

Only triggered sensors appear on the radar — as a 4px orange dot (`#FF6600` / `#FF4444`) that blinks on a 20-frame cycle.

### Placement Rules

Same rejection rules as mines: 200-unit clear zone around world centre, not stacked on obstacles or turrets or mines, sensors spaced at least `SENSOR_DETECT_RANGE × 1.5` apart from each other. Each sensor is assigned a section (`secCol`, `secRow`) matching its world position.

---

## Craters

Craters are created at the exact position of any tank explosion (player or enemy). They are permanent terrain features within a wave.

- **Radius:** random 22–34 units
- **Visual:** pre-baked irregular rim (12 vertices with sinusoidal radius variation), inner circle, 3–6 radiating crack lines; all in dark amber `#5A3800`
- **Collision:** tanks (player and enemies) are pushed apart — same `pushApart()` as obstacles
- **Bullets pass over craters** — no bullet/crater collision
- **Lifetime:** persist through player deaths within the same wave; cleared when a new wave starts (`spawnWave()` resets the array)

---

## Sections

The world is divided into a 3×3 grid of sections (2000 × 2000 units each). Sections serve two purposes:

1. **Enemy patrol zones** — each enemy is assigned a section at spawn and stays within it while unalerted
2. **Alert propagation** — when the player fires, only enemies in the **same section** are alerted

Section boundaries are drawn as medium-brightness green lines on the world and as a grid overlay on the radar. Section columns and rows are computed from world coordinates: `col = floor(x / SECTION_W)`, `row = floor(y / SECTION_H)`.

---

## Waves

| Property           | Value                         |
| ------------------ | ----------------------------- |
| Wave 1 enemies     | 5                             |
| Increment per wave | +2                            |
| Inter-wave pause   | 200 frames (~3.3 s at 60 fps) |

Enemy score value increases by 50 per wave above wave 3.

Enemies are distributed across sections at spawn. The spawning loop avoids placing enemies in the player's current section (up to 20 attempts). Each enemy spawns at a random position inside its section with a 120-unit margin from section edges.

**Wave reset:** craters, player bullets, and enemy bullets are cleared. Obstacles persist unchanged.

### Wave Configuration

Each wave is assigned a config object by `_getWaveConfig(waveNum)` and stored in `_waveConfig` at wave start. This allows per-wave feature flags without changing the core game loop.

| Flag                         | Type    | Default | Description                                                                                                                                                |
| ---------------------------- | ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enemyBulletsDestroyScenery` | boolean | `true`  | When true, enemy bullets damage and can destroy obstacles (same as player bullets). When false, enemy bullets are stopped by obstacles but deal no damage. |

To add a wave-specific override, add a conditional inside `_getWaveConfig(waveNum)` in `src/game.js`.

---

## Collision System

All collision is **broadphase circle-circle** using squared distance (no sqrt in the broadphase check). At maximum load (~20 enemies, 50 bullets, 120 obstacles, 30 craters) this is ~4000 pairs/frame, well within JavaScript's per-frame budget.

Two operations:

- `circlesOverlap(ax, ay, ar, bx, by, br)` — boolean, used for bullet/tank hits and mine contact
- `pushApart(mover, obstacle)` — resolves overlap by pushing `mover` along the collision normal; used for tanks vs obstacles and craters
- `separateSolidCircles(a, b)` — resolves overlap by separating both circles equally; used for solid tank-vs-tank body blocking (player/enemy and enemy/enemy)
- `pushCircleOutOfSquare(mover, square)` — resolves circle-vs-AABB overlap; used for solid square bunker collisions so tanks cannot clip through bunker corners

Mine collision is handled separately after all other checks (section 10 of `handleCollisions()`), using the extracted pure functions from `utils.js`.

---

## HUD

Drawn in screen space (after `camera.end()`). Monospace font throughout.

| Element       | Position      | Content                                           |
| ------------- | ------------- | ------------------------------------------------- |
| Score         | Top-left      | Zero-padded to 7 digits                           |
| Wave          | Top-left      | Current wave number                               |
| Enemy count   | Top-left      | Remaining enemies this wave                       |
| Lives         | Top-left      | Mini wireframe tank icons (one per life)          |
| Alert message | Bottom-centre | Flashing red, only shown when ≥1 enemy is alerted |

**Alert messages** are chosen randomly from 8 variants on each new danger event (rising edge of `isAlerted()`), then held stable until the danger passes:

- `! ALERT !`
- `!! RED ALERT !!`
- `!! INTRUDER ALERT !!`
- `! HOSTILE DETECTED !`
- `!! COMBAT ALERT !!`
- `! THREAT DETECTED !`
- `!! UNDER ATTACK !!`
- `! ENEMY CONTACT !`

---

## Radar

The radar is a 105 × 105 pixel overlay in the top-right corner. It is fully transparent (no background fill) so the live game world shows through it.

| Element            | Appearance                                                  |
| ------------------ | ----------------------------------------------------------- |
| Border             | Bright green 1px rectangle                                  |
| Section grid       | Medium green lines dividing the radar into 3×3              |
| Obstacles          | 1.5px dim green dots                                        |
| Patrolling enemies | 3px red dots                                                |
| Alerted enemies    | 5px dots, alternating orange/red every 10 frames (blinking) |
| Player             | 5px bright green dot + heading line                         |
| Mines (idle)       | 3px yellow dots                                             |
| Mines (proximity)  | 3px orange dots                                             |

Scale: `RADAR_SCALE_X = RADAR_W / WORLD_W` (and Y equivalent), so every world position maps linearly to a radar pixel.

---

## High Score Table

Top 10 scores are persisted in `localStorage` under the key `zob2d_hiscores` as a JSON array of `{ score, wave }` objects sorted descending by score.

| When             | What happens                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| Game over        | `triggerGameOver()` saves the score, refreshes the in-memory cache, sets `_lastScoreIsHigh` flag |
| Title screen     | Table rendered in right column — rank, zero-padded score, wave reached; top entry in yellow      |
| Game-over screen | Top 5 entries shown; flashing "★ NEW HIGH SCORE ★" banner if current run qualified               |
| `initGame()`     | Cache refreshed from `localStorage`; `_lastScoreIsHigh` reset                                    |

Pure logic extracted to `src/utils.js`:

- `insertHighScore(scores, entry, maxEntries=10)` — inserts and trims to top N, returns new sorted array (no mutation)
- `isHighScore(scores, score, maxEntries=10)` — returns `true` if score qualifies for the table

---

## Power-Ups

3 power-ups spawn on the map at the start of each wave (reset with craters/bullets). The player collects them by driving over them.

| Type        | Letter | Colour  | Effect                                                                                             | Duration  |
| ----------- | ------ | ------- | -------------------------------------------------------------------------------------------------- | --------- |
| Shield      | S      | Cyan    | Absorbs the next bullet or mine-blast hit                                                          | Until hit |
| Rapid Fire  | R      | Orange  | Fire rate ×3                                                                                       | 10 s      |
| Speed Boost | V      | Yellow  | Movement speed ×1.5                                                                                | 8 s       |
| Ricochet    | B      | Magenta | Player bullets bounce once off obstacles                                                           | 15 s      |
| Nuke        | N      | Red     | Destroys alive enemies and turrets in the player's current section; large shockwave + screen shake | Instant   |

### Visual

Each power-up is a pulsing animated shape (rotating outer square + inner diamond) with the single-letter type code in the centre. The pulse is driven by a per-instance sine phase.

### Active Effects HUD

A status bar is drawn at the bottom-left of the screen showing `[TYPE Xs]` labels for each active timed effect with the seconds remaining. Shield shows `[SHIELD]` with no timer.

### Collision

- Player drives over a power-up (circle overlap with `PU_SIZE` radius) → collected and activated
- Power-ups emit a sparkly proximity ping while alive when within 550 world units of the player (same hearing radius as enemy gunfire); ping cadence speeds up as distance decreases
- Shield is consumed on the first bullet or mine-blast hit that would otherwise damage the player
- Ricochet: each frame during the effect, player bullets that overlap an obstacle have their velocity reflected along the collision normal; bullets bounce at most once (`bounced` flag)
- Nuke activates immediately on pickup, but only affects enemies/turrets in the player's current section
- Nuke spawns a layered multi-ring shockwave animation from the pickup point that expands across the viewport

### Pure Utility Functions (`src/utils.js`)

- `isPowerupActive(expiresAt, now)` — returns `true` if the power-up timestamp hasn't passed
- `powerupSecsLeft(expiresAt, now)` — returns remaining seconds rounded up (0 if expired)

---

## Upgrade Shop

Shown during the wave-clear pause (`STATE_WAVECLEAR`) on the right side of the screen. The player uses **W / S** to navigate rows and **Space** to purchase. Upgrades are permanent for the run and persist through death (reapplied on respawn via `_reapplyUpgrades()`).

| Upgrade         | Cost | Effect                                                   | Cap |
| --------------- | ---- | -------------------------------------------------------- | --- |
| Hull Armour     | 500  | +1 max HP per life (player can take 2 hits before dying) | 2   |
| Engine Boost    | 400  | +0.8 u/f top speed per purchase                          | 3   |
| Quick Reload    | 600  | Fire rate 900 → 600 → 400 ms                             | 2   |
| Bullet Velocity | 350  | +3 u/f bullet speed per purchase                         | 3   |
| Extra Life      | 1000 | +1 life at purchase time (cap 5)                         | 2   |

The shop cursor is drawn as a `>` indicator; purchased upgrades show their current rank. A brief confirmation message ("UPGRADED!" or "MAXED OUT" / "NOT ENOUGH SCORE") fades after 1.5 s. The available score is shown at the top of the shop panel.

`SHOP_UPGRADES` in `constants.js` defines all upgrade metadata (`id`, `label`, `desc`, `cost`, `cap`).

---

## Turrets

6 turrets are placed on the map at game start alongside obstacles (permanent, not reset between waves). A `Turret` is a stationary gun emplacement — it rotates to track the player and fires enemy-coloured bullets in any direction. Turret placement excludes bunker/base clearance areas.

| Property       | Value                                      |
| -------------- | ------------------------------------------ |
| Size / radius  | 20 units                                   |
| HP             | 3 hits                                     |
| Rotation speed | 0.025 rad/f                                |
| Fire rate      | 1600 ms                                    |
| Fire arc       | ±0.3 rad (~17°) — fires when roughly aimed |
| Bullet speed   | Same as enemy bullets                      |
| Score value    | 250 points                                 |
| Colour         | Red `#FF4444`                              |

### Visual

Octagonal base + inner ring + rotating barrel. HP pips (dots) shown above the base. Flashes white briefly when hit.

### Collision

- Player bullets damage the turret (3 hits to destroy); sparks on non-lethal hits
- Player and enemies are pushed apart from turrets (solid obstacle)
- Turret bullets damage the player via the existing enemy-bullet collision path

### Radar

Diamond outline in red at the turret's position.

---

## Enemy Variants

In addition to the standard `Enemy`, two specialised sub-classes extend `Enemy` and are spawned according to wave number via `pickEnemyType(waveNum, rand)` in `utils.js`.

| Variant   | Waves available | Mix                 | Size | Speed | HP  | Score |
| --------- | --------------- | ------------------- | ---- | ----- | --- | ----- |
| Normal    | 1+              | 100 % → 75 % → 50 % | 16   | 2.2   | 1   | 100   |
| **Scout** | 3+              | 25 %                | 10   | 3.5   | 1   | 50    |
| **Heavy** | 5+              | 25 %                | 22   | 1.5   | 3   | 300   |

### Scout (`class Scout extends Enemy`)

- **Smaller** hitbox (size 10), **faster** patrol and engage speed (3.5 u/f).
- **Wider FOV** cone (~72° half-angle) but **shorter sight range** (240 units).
- Circles the player at high speed when engaged instead of advancing.
- Single hit to destroy — identical to standard enemy.
- Drawn at 80 % stroke weight in a lighter red (`CLR_SCOUT = '#FF6666'`).

### Heavy Tank (`class HeavyTank extends Enemy`)

- **Larger** hitbox (size 22), **slower** movement (1.5 u/f) and rotation.
- Takes **3 hits** to destroy; flashes white on each hit; shows HP pips above body.
- Fires a **3-bullet spread** (±`HEAVY_SPREAD_ANGLE` ≈ ±15°) at 3 000 ms intervals.
- Drawn at 130 % stroke weight in a darker red (`CLR_HEAVY = '#CC2222'`).

### Rotating Turret Tank (`class RotatingTurretTank extends Enemy`)

| Property        | Value                                               |
| --------------- | --------------------------------------------------- |
| Class           | `RotatingTurretTank extends Enemy`                  |
| Colour          | `#00CCCC` teal (patrol), `#FF8800` orange (alerted) |
| Size            | 16 units (same as standard enemy)                   |
| Speed           | 2.8 u/f (0.8 × player speed)                        |
| Body rotation   | 0.05 rad/frame                                      |
| Turret rotation | 0.045 rad/frame (independent of body)               |
| Fire range      | 612 units (0.8 × player max range)                  |
| Fire rate       | 2000 ms                                             |
| Bullet speed    | 7 u/f                                               |
| Score value     | 200 points                                          |
| HP              | 1 hit                                               |
| First wave      | Wave 5+ (20 % chance)                               |

The defining feature: the body **never stops moving**. In every frame, body movement and turret rotation execute simultaneously — unlike `StealthTank` which halts its hull to aim. The turret is a body-relative `turretAngle` offset (same architecture as the `Player`).

**Firing:** bullets spawn at the barrel tip along `this.angle + this.turretAngle`. The fire condition checks the turret-to-player angle difference against `ENEMY_FIRE_ARC`, not the body-to-player difference.

**Visual:** teal FOV cone while patrolling; a short aim line extends from the barrel when alerted. Hull shifts to orange (`CLR_ENEMY_ALERT`) when engaged, consistent with all other alerted enemies. Appears normally on the radar (not hidden like `StealthTank`).

### Tactical Tank (`class TacticalTank extends Enemy`)

| Property        | Value                                                   |
| --------------- | ------------------------------------------------------- |
| Class           | `TacticalTank extends Enemy`                            |
| Colour          | `#BB44FF` purple (patrol), `#FF8800` orange (alerted)   |
| Size            | 16 units                                                |
| Speed           | 3.5 u/f (matches player)                                |
| Body rotation   | 0.055 rad/frame                                         |
| Turret rotation | 0.055 rad/frame (matches player)                        |
| Fire range      | 765 units (BULLET_SPEED × BULLET_LIFETIME = player max) |
| Fire rate       | 1500 ms                                                 |
| Bullet speed    | 9 u/f (matches player)                                  |
| Score value     | 150 points                                              |
| HP              | 1 hit                                                   |
| First wave      | Wave 4+ (20 % chance on wave 4, 15 % on wave 5+)        |

**The boolean constraint:** at any given frame, the tank is in exactly one of two modes:

- **`'move'` mode:** body moves at full player speed; turret is locked at 0° offset (pointing forward). Switches to `'aim'` the moment the player enters fire range.
- **`'aim'` mode:** body stops completely (`moveTowardVelocity(0, 0)`); turret rotates independently toward the player. Fires when the turret-to-player angle is within `ENEMY_FIRE_ARC`. Immediately switches back to `'move'` after firing — **no cooldown**.

This is the key distinction from `StealthTank`: there is no `'cooldown'` state. The switch `aim → move` is instantaneous the moment a bullet leaves the barrel.

**Visual:** purple hull (`#BB44FF`) while patrolling, orange when alerted. Purple FOV cone while undetected. A short aim line extends from the barrel during `'aim'` mode.

**Spawning:** available from wave 4; `pickEnemyType()` allocates 20 % on wave 4 (rand 0.25–0.45) and 15 % on wave 5+ (rand 0.65–0.80).

### Spawn logic

`pickEnemyType(waveNum, rand)` is a pure function (tested in `utils.test.js`) that maps a `[0, 1)` random value to a type string:

```
wave < 3  → 'normal'
wave 3    → rand < 0.25 → 'scout'; else 'normal'
wave 4    → rand < 0.15 → 'scout'
           rand < 0.25 → 'stealth'
           rand < 0.45 → 'tactical'
           else        → 'normal'
wave 5+   → rand < 0.20 → 'scout'
           rand < 0.35 → 'heavy'
           rand < 0.50 → 'stealth'
           rand < 0.65 → 'rotturret'
           rand < 0.80 → 'tactical'
           else        → 'normal'
```

---

## Boss Waves

A `Boss` tank spawns on every `BOSS_WAVE_INTERVAL` (5th) wave alongside half the normal enemy count. The boss lives in the `enemies[]` array so all existing bullet, mine, and obstacle collision code works without modification.

| Property       | Value                                               |
| -------------- | --------------------------------------------------- |
| Size           | 36 units (2× regular enemy)                         |
| HP             | 5 hits                                              |
| Speed          | 1.6 u/f (phase 1), ×1.35 in phase 2                 |
| Rotation speed | 0.035 rad/f (phase 1), ×1.4 in phase 2              |
| Fire rate      | 700 ms (phase 1), 500 ms (phase 2)                  |
| Score value    | 1000 points                                         |
| Colour         | Orange `#FF8800` (phase 1), red `#FF4444` (phase 2) |

### Phases

**Phase 1** (HP > `floor(BOSS_HP/2)`): chases and fires single fast bullets.

**Phase 2** (HP ≤ `floor(BOSS_HP/2)`): faster movement, faster rotation, fires a 3-bullet spread (±0.18 rad) each shot.

Phase is computed by the pure function `bossPhase(hp, maxHp)` in `src/utils.js`.

### Visual

- Pulsing double-ring glow (orange, alpha driven by sine wave)
- HP pips drawn above the tank (filled orange = remaining, dark = lost)
- Body uses `drawBody()` from the `Tank` base class

### Alert

`Boss.isAlerted()` always returns `true`. The boss appears as a blinking orange dot on the radar and triggers the ALERT HUD message. It receives the same `alert(x, y)` calls as other enemies when a gun fires or a sensor trips, but keeps tracking the player regardless of the alert location.

### Wave-clear screen

If the next wave is a boss wave, a "⚠ BOSS INCOMING ⚠" warning flashes during the wave-clear countdown instead of the normal "PREPARING WAVE…" message.

---

## Game Modes

The title screen lets the player choose between two game modes before starting. The active mode is stored in the `gameMode` variable (`GAMEMODE_WAVES` or `GAMEMODE_PRACTICE`).

### Waves Mode

The original mode. Enemies are spawned in procedurally increasing waves across the full 3×3 section world. A single bunker (destructible) spawns alert-triggered reinforcements. After each wave the player visits the upgrade shop. Boss waves occur every 5th wave.

### Practice Arcade Mode

A structured mission mode with hand-authored levels. Key differences from Waves:

- **3 sectors** — the world is divided into three full-height columns (left = enemy territory, middle = contested, right = player start):
  - Sector 0 (left): x ∈ [0, 2000]
  - Sector 1 (middle): x ∈ [2000, 4000]
  - Sector 2 (right): x ∈ [4000, 6000]
- **Player starts at (5000, 3000)** — center of the right sector each level.
- **Indestructible spawning base** at (1000, 3000) — left sector. Cannot be destroyed by the player; spawns a fixed quota of tanks over time.
- **No upgrade shop** — level-clear shows a brief screen then advances to the next level.
- **Level ends** when all enemies are destroyed and the base has exhausted its spawn quota.
- **Enemies cross sector boundaries once alerted** (already the default `AI_ENGAGE` behaviour).

#### Level Definitions

| Level | Base quota     | Spawn interval | Pre-placed enemies                    | Mines                  | Obstacles                      |
| ----- | -------------- | -------------- | ------------------------------------- | ---------------------- | ------------------------------ |
| 1     | 5 normal tanks | 30 s each      | none                                  | 3 per sector (9 total) | none                           |
| 2     | 3 normal tanks | 3 s each       | 2 Scouts (one per left/middle sector) | 3 per sector (9 total) | 2 pyramids, 2 pillars, 2 rocks |

Level configs live in `PRACTICE_ARCADE_LEVELS` (constants.js) as an array of plain objects, making it easy to add further levels.

#### Level-clear flow

```
STATE_PLAYING (all enemies dead + base exhausted)
    │
    ▼
STATE_LEVELCLEAR  (180-frame timer, then waits for Space)
    │  (Space — more levels remain)
    ▼
initPracticeArcadeLevel(next)  →  STATE_PLAYING
    │  (Space — all levels complete)
    ▼
STATE_GAMEOVER
```

---

## Game State Machine

```
STATE_TITLE
    │  (Space / gamepad fire)
    ▼
STATE_PLAYING ──────────────────────────────┐
    │  (all enemies dead — Waves mode)       │
    ▼                                        │
STATE_WAVECLEAR                              │
    │  (200-frame timer + shop)              │
    └──────────────────── STATE_PLAYING ◄───┘
                                (new wave)
STATE_PLAYING
    │  (all enemies dead — Practice Arcade)
    ▼
STATE_LEVELCLEAR
    │  (Space — next level exists)
    ▼
STATE_PLAYING (next level)
    │  (Space — all levels done, or player.lives = 0)
    ▼
STATE_GAMEOVER
    │  (Space / gamepad fire)
    ▼
STATE_TITLE
```

Note: `STATE_DEAD` handles per-life death pauses; the player respawns in-place with invincibility when lives remain.

---

## Control Modes

Two schemes are selectable from the title screen. The choice is stored in the module-level `controlMode` variable and persists until the game is closed.

### Selecting a mode — two-screen UX

#### Title screen (`STATE_TITLE`)

The title screen shows a four-item menu:

1. **START GAME** — begins the game immediately with the current control mode.
2. **START ON WAVE** — starts from a selected wave number.
3. **CONTROL MODE — Fixed Turret** (or Rotating Turret) — shows the currently selected mode; navigates to the control mode selection screen.
4. **FULL SCREEN — Yes/No** — toggles browser fullscreen mode.

- **Up / Down arrow** (or W/S) cycles the cursor between the two items.
- **Space** activates the highlighted item (start/toggle/open controls).
- **Mouse click** on an item row activates it directly.
- **Gamepad fire** (A/Cross, RT, RB) activates the highlighted item.

The active item is drawn in full green (`CLR_PRIMARY`) with a `>` cursor; the inactive item uses a readable dim green (`#55AA55`).

#### Control mode screen (`STATE_CONTROLS`)

Reached via the CONTROL MODE item on the title screen. Shows two options:

1. **FIXED TURRET** — hull and turret rotate as one unit.
2. **ROTATING TURRET** — hull and turret move independently.

Per-mode control hints are displayed beneath each option in readable dim green, including gamepad mappings.

- **Up / Down arrow** (or W/S) cycles between the two options; the selection updates `controlMode` immediately.
- **Space** confirms and returns to the title screen.
- **Mouse click** on an option row selects it and returns to the title screen.
- **Gamepad fire** confirms and returns to the title screen; D-pad Up/Down cycles the option.

The selected option is drawn in full green with a `>` cursor.

Module-level variables: `_titleCursor` (0 = START GAME, 1 = START ON WAVE, 2 = CONTROL MODE, 3 = FULL SCREEN) and `_controlCursor` (0 = FIXED, 1 = ROTATING).

### Mode 1 — Fixed Turret

The hull and turret/barrel rotate as a single unit — the classic Battlezone control style.

### Mode 2 — Rotating Turret (default)

The hull and turret move independently. `turretAngle` on the Player tracks the turret's offset from the hull angle. The actual firing direction (`Player.firingAngle = this.angle + this.turretAngle`) and muzzle-flash position are both derived from the combined angle.

The turret can rotate a full 360° and is clamped to `[-PI, PI]` each frame via `normaliseAngle()`.

#### Keyboard (Rotating Turret mode)

| Key               | Action                               |
| ----------------- | ------------------------------------ |
| W / Up            | Move forward                         |
| S / Down          | Move backward                        |
| A / Left          | Rotate hull left                     |
| D / Right         | Rotate hull right                    |
| Shift + A / Left  | Rotate turret left                   |
| Shift + D / Right | Rotate turret right                  |
| Shift + W / Up    | Gradually reset turret to face front |
| Space             | Fire                                 |

When Shift is held, hull rotation (A/D) is suppressed so A/D control the turret. If a reset-to-front is triggered, the turret auto-rotates toward front at the normal turret rotation speed using the shortest path. Manual turret input (Shift + A/D) cancels that auto-reset immediately.

#### Gamepad (Rotating Turret mode)

| Input                            | Action                     |
| -------------------------------- | -------------------------- |
| Left stick (axes 0/1)            | Move / rotate hull         |
| D-pad (buttons 12–15)            | Move / rotate hull         |
| Right stick X (axis 2)           | Rotate turret left / right |
| Right stick Y-up (axis 3 < −0.2) | Reset turret to front      |

---

## Input

### Keyboard (Fixed Turret mode)

| Key             | Action                 |
| --------------- | ---------------------- |
| W / Up arrow    | Move forward           |
| S / Down arrow  | Move backward          |
| A / Left arrow  | Rotate left            |
| D / Right arrow | Rotate right           |
| Space           | Fire / start / restart |

Arrow keys and Space have default browser scroll behaviour suppressed via `return false` in `keyPressed`.

### Gamepad (Fixed Turret mode — Web Gamepad API)

Gamepad state is **polled each frame** via `navigator.getGamepads()` (the API does not fire events). The first connected gamepad is used. Gamepad inputs are ORed into the same `keys` object as the keyboard, so both work simultaneously.

| Input                           | Action                             |
| ------------------------------- | ---------------------------------- |
| Left stick (axes 0/1)           | Move / rotate                      |
| Right stick (axes 2/3)          | Move / rotate (same as left stick) |
| D-pad (buttons 12–15)           | Move / rotate                      |
| A / Cross (button 0)            | Fire                               |
| Right trigger / RT (button 7)   | Fire                               |
| Right bumper / RB (button 5)    | Fire                               |
| A / Cross on title or game-over | Start / restart (rising-edge only) |

Deadzone: 0.2 on both sticks.

---

## Performance Notes

- **No spatial hash:** brute-force O(n²) collision is fast enough at current entity counts (~4000 pairs/frame max). A spatial hash would add ~150 lines of code with no perceptible gain.
- **Frustum culling** on obstacles, craters, and enemies keeps draw calls proportional to viewport size, not world size.
- **Grid draw optimisation:** sub-grid line bounds are computed from camera position each frame so only ~6–8 lines per axis are drawn.
- **Deterministic rock shapes:** rock obstacle vertices are derived from `sin(seed + i * 2.3)` using a position-based seed. No vertex array is stored; the same shape is reproduced every frame.
- **Crater pre-baking:** crater rim vertices and crack endpoints are computed once in the constructor and stored, avoiding repeated trig calculations in the draw loop.
- **Firing rates use `millis()`** rather than frame counters, making them frame-rate independent.

---

## Title Screen Attract Mode

The title screen displays an **attract mode panel** in the bottom-centre (`x=[240,560], y=[430,620]`, 320×190 px). It cycles through all 16 game entities, showing each for 5 seconds (300 frames at 60 fps).

### Entities cycled (in order)

Enemy Tank, Scout Tank, Heavy Tank, Boss Tank, Gun Turret, Bunker, Mine, Shield, Rapid Fire, Speed Boost, Ricochet, Nuke, Pyramid, Pillar, Rock Outcrop, Crater.

### Layout

```
Panel:       x=[240,560], y=[430,620] — black fill, dim green (#224422) border
Entity:      drawn at (400, 492); clipped to panel bounds via canvas 2D clip()
Title:       y=545, textSize 14, CLR_PRIMARY, centered
Description: y=563 and y=578, textSize 11, #55AA55, centered (two lines)
Progress:    16 dots at y=598, 14 px spacing; active dot = CLR_PRIMARY, others = #224422
```

### Animation

| Entity type           | Per-frame update                            |
| --------------------- | ------------------------------------------- |
| Enemy / Scout / Heavy | `angle += 0.008` (slow spin)                |
| Boss                  | `_glowPhase += 0.05` (pulsing glow)         |
| Turret                | `angle += 0.012` (rotating barrel)          |
| Mine / PowerUp        | Self-animating via `frameCount` in `draw()` |
| Obstacles / Crater    | Static                                      |

### State variables (`game.js`)

- `_attractIdx` — index into `_ATTRACT_ITEMS` (0–15)
- `_attractTimer` — frames elapsed on current item; resets to 0 each slot
- `_attractEntity` — live dummy entity instance; nulled on slot change
- `ATTRACT_DURATION = 300` — frames per entity (5 s at 60 fps)
