[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/suchonamehzabin8-maker/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/suchonamehzabin8-maker/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

A complete, original two-player fighting game that runs in a desktop browser
from static files, with no network request. Two fighters share one screen in a
dusk arena: **Kaze, the Gale Monk** (fast, teal) and **Rongo, the Ember
Brawler** (heavy, orange). Punch, kick, low sweep and a meter-powered special
— Kaze's lunging Gale Dash, Rongo's Ember Burst fireball — across best-of-3
rounds with a 60-second timer, health bars, round pips, blocking, hitstop,
screen shake, particles and synthesised WebAudio sound effects.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No install, no network.

| | Player 1 (Kaze) | Player 2 (Rongo) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | , |
| Kick | G | . |
| Low sweep | S + G | ↓ + . |
| Special (50 meter) | H | / |

On the title screen press **1** for two players on one keyboard, or **2** to
fight the CPU. **Enter** rematches after a match ends, **M** mutes, **P**
pauses. Landing hits builds meter; a blocked hit only chips 1 damage.

## How it is built

Plain ES modules on a 2D canvas, no libraries, no assets to download — every
sound is synthesised with WebAudio and every sprite is drawn in code.

| File | Job |
|---|---|
| `game/index.html` | The page: canvas + module entry point |
| `game/src/main.js` | Bootstrap, 60 fps loop, `?shot=` / `?demo=` hooks |
| `game/src/config.js` | Arena, moves, fighter stats, key bindings |
| `game/src/game.js` | The match: rounds, timer, hits, projectiles, banners |
| `game/src/fighter.js` | One fighter: physics and the move state machine |
| `game/src/ai.js` | The CPU opponent |
| `game/src/input.js` | Keyboard state for both players |
| `game/src/render.js` | Fighters, HUD, banners, title and KO screens |
| `game/src/stage.js` | The dusk arena backdrop with parallax |
| `game/src/particles.js` | Hit sparks, dust, embers, floating damage numbers |
| `game/src/audio.js` | Synthesised sound effects |
| `game/src/shots.js` | Staged scenes for the screenshots |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` needs Node 22. The screenshots in `screenshots/` are real renders of
the game's own code (title screen, a punch landing, the Ember Burst special,
and the K.O. screen), taken with headless Chromium.

## License

MIT — see `LICENSE`.
