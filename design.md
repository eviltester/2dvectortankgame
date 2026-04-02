# Zone of Battle 2D — Design Document

## Overview

Zone of Battle 2D is a top-down 2D tank combat game inspired by the classic Atari Battlezone arcade game. Rather than the original's first-person 3D wireframe perspective, this game uses a top-down scrolling view rendered entirely in vector line art — no sprites, no filled shapes (except transparent HUD overlays). The aesthetic is green-on-black retro vector, running in the browser with no build tools or server required.

---

## Technology

- **Engine:** [p5.js](https://p5js.org/) v1.9.0 loaded from CDN
- **Rendering:** p5.js Canvas 2D via `stroke()`, `line()`, `beginShape()`/`vertex()`, `arc()` — all wireframe
- **No build tools:** open `index.html` directly in a browser
- **Files:**
  - `index.html` — canvas setup, CDN include, script tags
  - `js/constants.js` — all tunable values and colour definitions
  - `js/classes.js` — all entity and UI classes
  - `js/game.js` — p5 setup/draw loop, game state machine, collision, wave spawning

---

## World

| Property     | Value                  | Notes                                  |
| ------------ | ---------------------- | -------------------------------------- |
| World size   | 6000 × 6000 units      |                                        |
| Viewport     | 800 × 600 units        | Camera-centred on player               |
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

## Player Tank

- **Movement:** rotation-based (Battlezone style) — A/D rotate the body, W/S move forward/reverse along the facing direction
- **Size:** half-length 18 units
- **Speed:** 3.5 units/frame forward, 1.8 units/frame reverse
- **Rotation speed:** 0.045 radians/frame
- **Fire rate:** 900 ms between shots (tank, not machine gun)
- **Lives:** 3
- **Respawn:** teleports to world centre (3000, 3000) with 180 frames of invincibility (blinks during this period)
- **Visual:** wireframe rectangle body + turret circle + barrel line + tread tick marks

### Drawing Layer Order (world space)

1. Ground grid
2. Craters
3. Obstacles
4. Mines
5. Explosion particles / shockwaves
6. Enemy tanks (with FOV cones)
7. Bullets
8. Player tank

---

## Enemy Tanks

- **Size:** half-length 16 units
- **Speed:** 2.2 units/frame
- **Rotation speed:** 0.055 radians/frame
- **Fire rate:** 2400 ms between shots
- **Fire arc:** only fires when barrel is within 0.18 radians (~10°) of the player
- **Fire range:** engages when player is within 320 units
- **Score value:** 100 points base; +50 per wave above wave 3

### AI State Machine

Each enemy has two states:

**`AI_PATROL`** — enemy has no knowledge of the player. It navigates to a series of random waypoints within its assigned section. When a waypoint is reached (within 40 units), a new random waypoint is chosen. The enemy stays within its section boundary during patrol. Speed is 85% of full speed.

**`AI_ENGAGE`** — enemy knows the player's position and actively hunts. It closes the gap at full speed until within `ENEMY_FIRE_RANGE`, then strafes perpendicularly to maintain a comfortable fighting distance (~65% of fire range). It only fires when aimed within `ENEMY_FIRE_ARC` of the player.

### Alert System

Enemies transition from `AI_PATROL` to `AI_ENGAGE` via two triggers:

1. **Gunshot alert:** when the player fires, all enemies in the **same section** are alerted for `ENEMY_ALERT_DURATION_MS` (10 seconds). Implemented via `alertEnemiesInSection()` which calls `enemy.alert()` on matching enemies.

2. **Field-of-view detection:** each frame while patrolling, the enemy checks if the player is inside its vision cone. Detection requires both:
   - Distance ≤ `fovRange` (default 300 units)
   - Angle between enemy facing and direction-to-player ≤ `fovAngle` (default 60°, giving a 120° total cone)

The alert timer is a millisecond timestamp (`alertedUntil = millis() + duration`), so it is frame-rate independent. Continued shooting in the same section resets the timer.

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

## Obstacles

120 obstacles are generated once per game and persist for its entire duration. Three wireframe types:

| Type    | Description                                                                                                                       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Pyramid | Triangle base + lines to a foreshortened centre apex + inner triangle                                                             |
| Pillar  | Two concentric rectangles with diagonal corner connectors                                                                         |
| Rock    | 7-vertex irregular polygon; vertex radii are seeded from position so the shape is consistent frame-to-frame without storing state |

**Generation:** rejection sampling. Each candidate position is rejected if it is within `OBSTACLE_MIN_PLAYER_DIST` (200 units) of the world centre, or within `OBSTACLE_MAX_SIZE × 2.8` of another obstacle. Up to 12× attempts per obstacle.

**Collision:** circle broadphase (`radius = size × 0.85`). Tanks are pushed apart from obstacles using a simple overlap-resolution vector. Bullets are destroyed on contact. Craters use identical collision logic.

---

## Mines

10 mines are randomly placed once per game and persist for its entire duration (they are not reset between waves).

| Property              | Value                                           |
| --------------------- | ----------------------------------------------- |
| Count                 | 10                                              |
| Radius                | 8 units (contact + drawing)                     |
| Proximity trigger     | Any tank centre within `MINE_SIZE × 10` (80 u)  |
| Contact trigger       | `circlesOverlap(tank, mine)` — edge touches edge |
| Blast radius          | `PLAYER_SIZE × 3` = 54 units                    |
| Bullet interaction    | None — bullets pass through mines               |
| Push-apart            | None — tanks walk over/onto them                |
| Placement exclusions  | Same rejection rules as obstacles (200-unit clear zone around world centre; not stacked on obstacles) |

### Behaviour

**Proximity flash:** each frame, if any live tank's centre is within 80 units of a mine, the mine's `near` flag is set. The mine blinks (visible for 10 frames, invisible for 10 frames) and its stroke colour changes from yellow to orange as a warning.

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

| Function | Purpose |
|---|---|
| `isTankNearMine(tx, ty, mx, my, proximityR)` | Returns `true` if tank centre is within proximity radius |
| `isTankContactMine(tx, ty, tRadius, mx, my, mRadius)` | Returns `true` if tank and mine circles overlap (delegates to `circlesOverlap`) |
| `isTankInBlast(tx, ty, mx, my, blastR)` | Returns `true` if tank centre is within blast radius |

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

---

## Collision System

All collision is **broadphase circle-circle** using squared distance (no sqrt in the broadphase check). At maximum load (~20 enemies, 50 bullets, 120 obstacles, 30 craters) this is ~4000 pairs/frame, well within JavaScript's per-frame budget.

Two operations:

- `circlesOverlap(ax, ay, ar, bx, by, br)` — boolean, used for bullet/tank hits and mine contact
- `pushApart(mover, obstacle)` — resolves overlap by pushing `mover` along the collision normal; used for tanks vs obstacles and craters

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

## Game State Machine

```
STATE_TITLE
    │  (Space / gamepad fire)
    ▼
STATE_PLAYING ──────────────────────────────┐
    │  (all enemies dead)                    │
    ▼                                        │
STATE_WAVECLEAR                              │
    │  (200-frame timer)                     │
    └──────────────────── STATE_PLAYING ◄───┘
                                (new wave)
STATE_PLAYING
    │  (player.lives = 0)
    ▼
STATE_GAMEOVER
    │  (Space / gamepad fire)
    ▼
STATE_TITLE (via initGame)
```

Note: `STATE_DEAD` is defined but the current implementation goes directly to `STATE_GAMEOVER` when lives reach zero and respawns in-place (with invincibility) when lives remain, so no dead-state pause occurs mid-wave.

---

## Input

### Keyboard

| Key             | Action                 |
| --------------- | ---------------------- |
| W / Up arrow    | Move forward           |
| S / Down arrow  | Move backward          |
| A / Left arrow  | Rotate left            |
| D / Right arrow | Rotate right           |
| Space           | Fire / start / restart |

Arrow keys and Space have default browser scroll behaviour suppressed via `return false` in `keyPressed`.

### Gamepad (Web Gamepad API)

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
