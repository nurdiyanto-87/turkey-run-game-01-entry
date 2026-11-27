# Turkey Run: The Great Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/nurdiyanto-87/turkey-run-game-01-entry/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/nurdiyanto-87/turkey-run-game-01-entry/reward.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving is coming — and you are the dinner. **Turkey Run: The Great Escape**
is a complete, original side-scrolling escape game: outrun the farmer through
the farmyard, sneak through the barn, dodge the oven and the carving knives in
the kitchen, and burst through the woods gate to freedom.

## How to play

- **← → / A D** — run faster / slower
- **SPACE / ↑ / W / click** — jump
- **↓ / S** — slide under low beams and scarecrow arms; hold beside a haystack
  or cupboard to hide from the farmer
- **SHIFT** — dash away (costs stamina, refilled by golden feathers)
- **P** — pause, **M** — mute, **R** — restart

Grab corn (+10), pumpkin pie (+25) and golden feathers (+50, full dash).
The farmer closes in every second — stumbling costs a life and 6 metres of
lead. Three lives, three stages, 1,700 metres to freedom.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules are plain
static files, all art drawn on canvas, all sound synthesized live with
WebAudio.

## Layout

- `game/` — the playable game (`index.html`, `src/`)
- `game/src/config.js` — tuning and palette
- `game/src/world.js` — simulation: farmer AI, obstacles, hiding, knives
- `game/src/render.js` — all canvas art, HUD and menus
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
- `screenshots/` — renders of the game itself
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`)

Built for the [make.fun turkey escape game bounty](https://make.fun/c/turkey-run-game-01).
Licensed MIT.
