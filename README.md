# Duskwater Pier

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Pouuk/fishing-game-01-entry/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Pouuk/fishing-game-01-entry/reward.svg)](https://make.fun)

A dusk fishing game for the make.fun "best fishing game" bounty. Eight fish,
three spots, one long evening: cast into the shallows, the drop-off or the
deep hole, read the bobber, strike at the plunge, and fight the fish home
without snapping the line. Sell the day's catch, upgrade rod, line and bait,
and beat the daily coin target before midnight.

## How to play

- **1 / 2 / 3** — choose a spot (The Shallows, The Drop-off, The Deep Hole).
  Spots and time of day decide what bites: perch and the golden koi in the
  shallows at dawn, ember trout on the drop-off at dusk, catfish, moon carp
  and the glass eel in the deep hole at night.
- **Hold + release SPACE** (or mouse) — cast. Release in the golden zone of
  the power meter for a perfect cast and a better chance at rare fish.
- **SPACE at the plunge** — hook. Nibbles are teases; striking early spooks
  the fish.
- **Hold / ease SPACE** — reel. Keep the tension meter in the green, ease
  off while the fish runs, and tire it out before it shakes the hook or
  snaps the line.
- **L** — catch log. **B** — tackle shop (sell fish, buy gear).
  **M** — mute. **P** — pause.

## Running it

Static files, no build step, no network: serve `game/` with any static
server and open `game/index.html` in desktop Chrome. For local play:

```
node serve.ts        # http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` to the output and writes
`dossier.json` via the kit's `buildDossier`):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/config.js` — design space, palette, tuning.
- `game/src/random.js` — seeded RNG and easing helpers.
- `game/src/species.js` — the eight fish: habitat, fight, value, look.
- `game/src/world.js` — spots, day clock, sky light.
- `game/src/player.js` — coins, gear tracks, catch log, shop logic.
- `game/src/fishing.js` — cast / bite / hook / reel state machine (DOM-free).
- `game/src/render.js` — lake scene, pier, angler, fish drawing, particles.
- `game/src/hud.js` — status bars, meters, catch card, log/shop panels.
- `game/src/input.js` — keyboard and mouse intents.
- `game/src/audio.js` — WebAudio-synthesised sound, no audio files.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=1..4`).
- `game/src/main.js` — canvas, loop, screen flow, wiring.

MIT licensed. All art, names and sounds are original and drawn/synthesised
in code.
