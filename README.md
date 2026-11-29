# Ember vs Stone — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/moraclem/fighting-game-makefun/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/moraclem/fighting-game-makefun/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): the best two-player fighting game. Two original fighters meet at a dusk mountain shrine — **KIRA the Ember Fox** (fast, lunging, light) against **BRAM the Stone Golem** (slow, heavy, long reach). Best of 3 rounds, 60-second timer, health bars, blocking, hitstop, hit sparks, screen shake and KO slow motion. All art is drawn in code and all sounds are synthesised with WebAudio — no assets, no network.

## How to play

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
cd game && python3 -m http.server 8080
```

Press any key to fight. First to win 2 rounds takes the match; R restarts.

|  | P1 — KIRA | P2 — BRAM |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Sweep | H | / |
| Special | J — Ember Dash (lunging strike) | Right Shift — Quake Slam (ground shockwave) |

Blocking stops most damage (chip only) and shows a guard shimmer. Specials have a cooldown — the HUD shows when each is ready. M mutes the sound.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — stage, match rules, fighter stats, controls.
- `game/src/moves.js` — each attack's reach, damage and timing, per fighter.
- `game/src/input.js` — keyboard state for both players on one keyboard.
- `game/src/fighter.js` — fighter state machine (idle, walk, jump, attack, block, hit, down, KO).
- `game/src/stage.js` — the dusk mountain shrine backdrop.
- `game/src/audio.js` — synthesised WebAudio sound effects.
- `game/src/render.js` — vector fighters, sparks, HUD, title / KO / winner screens.
- `game/src/game.js` — the match: rounds, hit detection, hitstop, shake, slow motion, screenshots.
- `game/src/main.js` — bootstrap.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — renders of the game's own code: the fight, the clash, the title, the KO.
