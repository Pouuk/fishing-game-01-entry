// Deterministic staging for the four screenshots (?shot=1..4). Each shot
// freezes the game in a real, reachable state — title over a live cast,
// the bite plunge, a fish mid-fight, and the log/shop after a good day —
// so the renders show the game as it actually plays, just composed.

import { SPOTS, bobberXFor, bobberYFor } from './world.js';
import { speciesById } from './species.js';

function seedLog(player) {
  const rows = [
    ['sun-perch', 0.62, 17, 0, 'dawn'],
    ['silver-dace', 0.94, 31, 0, 'day'],
    ['ember-trout', 1.48, 90, 1, 'dusk'],
    ['mud-catfish', 2.31, 62, 0, 'dusk'],
    ['moon-carp', 3.12, 136, 1, 'night'],
  ];
  player.log = rows.map(([speciesId, kg, value, rarity, phase]) => ({
    speciesId,
    name: speciesById(speciesId).name,
    kg, value, rarity, day: 1, phase,
  }));
  player.todayCount = 5;
  player.todayValue = rows.reduce((sum, r) => sum + r[2], 0);
  player.todayEarned = 96;
  player.coins = 214;
  player.gear = { rod: 1, line: 1, bait: 1 };
  player.lifetimeCaught = 5;
  player.bestCatch = player.log[4];
}

export function applyShot(game, shot) {
  const { world, fishing, player } = game;
  game.screen = 'play';
  game.panel = null;
  game.paused = false;

  if (shot === 1) {
    // Cover: title over a dusk cast, bobber out, fish shadow closing in,
    // HUD showing a day already under way.
    world.day = 1;
    world.minutes = 18 * 60 + 24;
    seedLog(player);
    player.todayCount = 3;
    fishing.spot = SPOTS[1];
    fishing.state = 'waiting';
    fishing.castOffset = 0.1;
    fishing.perfectCast = true;
    fishing.bobber.x = bobberXFor(SPOTS[1], 0.1);
    fishing.bobber.y = bobberYFor(SPOTS[1]);
    fishing.waitTotal = 5;
    fishing.waitLeft = 0.7;
    game.screen = 'title';
    game.shotTime = 41.2;
  } else if (shot === 2) {
    // The bite: bobber plunged, ember trout at the hook, strike prompt up.
    world.day = 1;
    world.minutes = 18 * 60 + 41;
    seedLog(player);
    fishing.spot = SPOTS[1];
    fishing.state = 'bite';
    fishing.castOffset = -0.15;
    fishing.bobber.x = bobberXFor(SPOTS[1], -0.15);
    fishing.bobber.y = bobberYFor(SPOTS[1]);
    fishing.hooked = { species: speciesById('ember-trout'), kg: 1.48, value: 90 };
    fishing.biteLeft = 0.7;
    game.shotTime = 87.6;
    game.particles.splash(fishing.bobber.x, fishing.bobber.y + 4, 1.3);
    game.particles.ripple(fishing.bobber.x, fishing.bobber.y + 6);
  } else if (shot === 3) {
    // Mid-fight at nightfall: moon carp surging, rod bent, tension green.
    world.day = 1;
    world.minutes = 19 * 60 + 38;
    seedLog(player);
    fishing.spot = SPOTS[2];
    fishing.state = 'reeling';
    fishing.castOffset = 0.2;
    fishing.bobber.x = bobberXFor(SPOTS[2], 0.2);
    fishing.bobber.y = bobberYFor(SPOTS[2]);
    fishing.hooked = { species: speciesById('moon-carp'), kg: 3.12, value: 136 };
    fishing.distance = 46;
    fishing.tension = 63;
    fishing.stamina = 0.55;
    fishing.surging = true;
    fishing.surgeLeft = 0.45;
    game.shotTime = 132.9;
  } else if (shot === 4) {
    // Dawn next morning: tackle shop open — the day's catch ready to sell
    // and the gear ladder on show.
    world.day = 2;
    world.minutes = 6 * 60 + 38;
    seedLog(player);
    player.gear = { rod: 1, line: 0, bait: 1 };
    fishing.spot = SPOTS[0];
    fishing.state = 'idle';
    game.panel = 'shop';
    game.shotTime = 205.4;
  }
  return game;
}
