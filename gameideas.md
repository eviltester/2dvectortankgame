- more control options
  - [x] fixed turret
  - [x] rotate turret separate from movement
  - [x] rotate turret gradually back to start
  - tank controls left and right up/down control treads, left/right are turret rotation (gamepad only)
- [x] add sound effects
- [x] have fuel depots that can be shot and explode causing damage or can be 'stolen' by standing next to (have a 'fullness' indicator - this also controls explosion strength)
- [x] acceleration and deceleration rather than just go/stop

- [x] fill screen/full screen (scale to screen size)

- [x] add instructions on screen - show each enemy and feature with explanation in sequences - animate show, reveal for 5 seconds, animate disappear, loop
- [x] attract screen control (allow selecting with joypad and left/right to go through or back (instant appear, disappear))

- [] zoom playfield in/out show more or less detail (should be possible in game, mousewheel? 1/2? buttons on gamepad?)

- [x] alert zoom in modes
  - when in alert the enemies know exactly where player is (current)
  - when in alert the enemies know where the player was when the alert was triggered (this should be the default) and then they try and find the player from there (hunting mode), but unless they see the player they don't know where he is, if they don't see the player after some time (like current) then they should give up and go back to patrolling

- [x] more intelligent tanks - at the moment tanks seem to wander over mines. have a config setting for more intellgent tanks - when they are intelligent they should be aware of mines and avoid them, unless they are in alert mode in which case there is a 50% chance (configurable per level) that they do not avoid mines

- [x] pyramids and pillars should take more hits if they are bigger and less if smaller. Have 5 diameter sizes of pyramid and pillar to choose from. 1 hit for smallest to destroy, 5 for largest.

- [x] pyramids might randomly generate a power up when destroyed (hitpoints chance in 25)

- configurable screen sizes

- add animation on front screen - tanks moving around in background and turrents and mines, respawn tanks if they die

- multiple enemy types
  - [x] tower turrets
  - [x] small fast tanks (scouts)
  - [x] heavy tanks
  - cloaked stealth tanks with boolean move or rotate turret enemies that do not appear on radar (with a power up to reveal)
  - [x] tanks with fixed turret
  - [x] x tanks with rotation turrets - these are slower and do not shoot as far as player
  - [x] normal tanks (not stealth) with boolean move or rotate turret (same speed and firing distance as player) - tactical tank
  - [x] buried sensors that sound the alarm when the player gets within range - they can be shot with one hit - they are not visible, or shown on radar, until they detect player and sound the alarm
  - helicopters or drones to 'find' player and alert tanks - once spotted they let the tanks know where the player was and tanks go to that position

- [x] upgrades after wave - cost score - in a 'shop'
- [x] boss waves
- [x] starting wave selector (allows testing and allows player to advance through game)

- package as an executable with electron or nw.js or tauri
- have a 'config' screen where game and enemy configurations can be tweaked e.g. rotation speed of turrets (activate with a secret code on front screen up up, down down, left right, left right, fire fire)
- varying size and number of sectors in levels e.g. 4, 2 (would change dynamics of enemies being alerted)
- multiple armies in different sectors
- wave objectives - kill all enemies, take out the bunker, capture the flag

- have selectable weapons rather than just pickup instant power-ups
- different game modes
  - multi-player arenas , with different tanks of different colours, spawning from bunkers - waves adding new mines and turrets, turrets of own colour would not shoot the tanks, but have some 'neutral' turrets that kill any one
  - campaign mode with levels which have defined objectives and start/end messages on levels, stealth levels with bonus points for not being detected etc.
  - different level sizes, some too small for the number of enemies, too big would be boring if not enough enemies
  - capture the flag
  - defend your base
  - rpg mode where you can level up the tank
  - arcade mode where you gradually become stronger unless you die then your weapons reset
  - enemy waves - arcade style levels - kill everything - e.g. all rotation, all fixed, all stealth, etc.
