# Zone of Battle 2D

**[Play Zone of Battle 2D in your browser](https://eviltester.github.io/2dvectortankgame/)**

You have three lives and a tank with a rotating turret. Watch the radar, steer around mines and line up your shot. Firing alerts the other tanks in your sector.

|                                         Choose your starting wave                                          |                                                        Face the boss on wave 10                                                        |
| :--------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------: |
| [![Start on Wave 1 highlighted on the title screen](docs/screenshots/menu.png)](docs/screenshots/menu.png) | [![The green player tank dodges fire from an orange boss and a scout](docs/screenshots/boss-wave.png)](docs/screenshots/boss-wave.png) |

## How to play

Press **↓** then **Space** on the title screen to start wave 1. Use **↑** and **↓** to move through the menu, **←** and **→** to change a setting, and **Space** to confirm.

- **Waves** — Start on any wave from 1 to 10 and see how far you can get. A boss joins the fight every fifth wave. Between waves, spend your score on upgrades or save it for a high score.
- **Practice Arcade** — Play two shorter levels. Learn to spot patrols and avoid mines before taking on faster scouts.

| Action                   | Keyboard and mouse         | Gamepad                  |
| ------------------------ | -------------------------- | ------------------------ |
| Drive forward or reverse | W / S or ↑ / ↓             | Left stick up / down     |
| Turn the tank            | A / D or ← / →             | Left stick left / right  |
| Aim the rotating turret  | Hold Shift and press A / D | Right stick left / right |
| Point the turret forward | Hold Shift and tap W twice | Left trigger             |
| Fire                     | Space                      | Right trigger            |
| Zoom out or in           | Mouse wheel                | LB / RB                  |

Choose **Fixed Turret** under **Control Mode** to aim by turning the whole tank.

## Run locally

With [Vite+](https://viteplus.dev/) installed, run these commands from the project directory and open the local URL printed by the dev server.

```sh
vp install
vp dev
```

Run `vp check` for formatting and lint checks, `vp test --run` for the test suite and `vp build` to build the game in `dist/`. See [design.md](design.md) for game mechanics and deployment details.

## Credits and licence

Game Design 2026 — Alan Richardson — [https://eviltester.com](https://eviltester.com)

[MIT License](LICENSE) © 2026 Alan Richardson. The game uses [p5.js](https://p5js.org/), which has its [own licence](https://github.com/processing/p5.js/blob/v1.11.12/license.txt).
