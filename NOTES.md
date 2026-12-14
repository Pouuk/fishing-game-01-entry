# Coral Hour — build notes (v3)

Golden-hour tropical lagoon fishing. Cast from a wooden boat over a coral
reef, read the fish's fight pattern, sell the catch, upgrade gear, fill the
species collection before the day target runs out.

## Loop
Pick a spot (Coral Shelf / Turtle Cove / The Blue Drop) and bait, charge the
cast (gold zone = perfect), watch the shadow approach and the bobber plunge,
strike inside the gold ring, then fight: the fish cycles rest / dive / shake /
run patterns announced on the meter. Hold to reel, ease off when it runs,
keep tension in the green to drain stamina, watch strain and slack warnings.

## Depth systems
- Clock 06:00–20:00 with dawn/day/dusk species bands and a shifting palette.
- Tide cycle (Low/Rising/High/Falling) boosts different spots.
- Weather (clear / trade breeze / warm shower) changes bite pace and odds.
- 4 baits with rarity trade-offs; Glow Lure unlocks with the first reel.
- 10 parametric reef species + legendary Sunset Sailfish (deep water,
  golden hours only). Collection book tracks counts and best weights.
- Shop: sell the creel, three gear tracks × three tiers.
- Streak bonuses, perfect cast/hook bonuses, daily coin target.

## Files
- `game/src/config.js` — species/spot/bait/gear data tables.
- `game/src/mechanics.js` — pure simulation (no DOM), headless-testable.
- `game/src/scene.js` — lagoon, boat, angler, rod/line, particles.
- `game/src/fish-art.js` — parametric species painter.
- `game/src/hud.js` — panels, meters, shop and collection overlays.
- `game/src/audio.js` — WebAudio synth effects, no audio files.
- `game/src/main.js` — boot, input, letterboxing, `?shot=` staging.
- `main.ts` — hand-in: copies game/ + screenshots/, writes dossier.json.

Screenshots staged with `?shot=cover|bite|reel|shop`, rendered headless
at 1280×800 from the game's own code.
