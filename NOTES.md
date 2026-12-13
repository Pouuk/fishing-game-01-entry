# Build notes — Duskwater Pier

Entry for make.fun "Make the best fishing game"
(best-fishing-game-20261213-1200). Built 14 Dec 2026 in one session,
fresh-written throughout; only `vendor/makefun-game.ts` and `serve.ts`
come from the kit, unchanged.

## Design choices

- One dusk-lake palette across sky, water, pier and UI; the day clock
  (dawn/day/dusk/night) lerps the sky and decides which of the 8 species
  bite at which of the 3 spots, so spot + time choices are real.
- The catch needs reading: nibble teases punish early strikes, the hook
  window is short, and reeling is a tension meter — hold to gain line,
  ease off while the fish surges, tire it out before it escapes or the
  line snaps.
- Gear is three permanent tracks (rod/line/bait, 3 tiers each) that change
  the cast sweet zone, hook window, reel rate, snap tolerance and bite
  speed/rarity. Catch log + tackle shop panels show the day's worth.
- Fish are drawn parametrically per species (body, tail, dorsal, pattern,
  whiskers, eel ribbon) so each reads as itself, shadow and full colour.
- Sound is WebAudio-synthesised; no audio files, no network references.

## Verification

- `node --check` clean on `main.ts` and every `game/src/*.js`.
- Headless state-machine test (720 attempts, 24 seeds, human reaction
  delay): 92.5% caught, losses are escapes, all 8 species reachable,
  no stuck states.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` twice: byte-identical output,
  dossier ~0.76 MB (cap 1.5 MiB).
- Screenshots are real headless-Chromium renders of `?shot=1..4`
  (deterministic staging in `game/src/shots.js`), 1280x800 JPEG, each
  under 256 KiB. Responsive proof at 1024x640 in `responsive-1024x640.png`.
- One review pass via a free LLM (OpenRouter free tier; CoArena and
  9Router free routes were down) flagged: shop/gear depth invisible in
  screenshots, cover fish not clearly visible. Fixes applied by hand:
  shot 4 now shows the tackle shop (sell row + gear ladder), cover fish
  shadow enlarged and staged closer, daily target raised 250 -> 300.
