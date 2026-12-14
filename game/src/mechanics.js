// Coral Hour simulation: cast, wait, bite, fight, catch, shop. Pure logic
// with no DOM access, so the same code runs in the browser and in headless
// balance tests. The painter reads state; it never writes it.
import {
  BAITS, DAY, GEAR, SPECIES, SPOTS, WEATHERS, speciesById, tideAt, timeBand,
} from './config.js';
import { makeRng, pickWeighted, range } from './rng.js';

export const PATTERNS = {
  rest: { label: 'IT RESTS — reel hard!', tension: 0.55, progress: 1.55, pull: 0.4 },
  dive: { label: 'IT DIVES — keep steady tension', tension: 1.0, progress: 0.85, pull: 2.6 },
  shake: { label: 'IT SHAKES — feather the line!', tension: 1.18, progress: 0.55, pull: 4.4 },
  run: { label: 'IT RUNS — ease off!', tension: 1.72, progress: 0.22, pull: 11.5 },
};

export function createGame(seed = 1) {
  return {
    rng: makeRng(seed),
    phase: 'idle', phaseT: 0, time: 0,
    clock: DAY.startMin + 95, day: 1, weather: WEATHERS[0], weatherT: 0,
    coins: 120, soldToday: 0, caughtToday: 0, streak: 0, bestStreak: 0,
    spotIdx: 0, baitIdx: 0, gear: { rod: 0, line: 0, reel: 0 },
    creel: [], collection: {},
    power: 0, powerDir: 1, perfectCast: false,
    lure: { x: 520, y: 430, tx: 880, ty: 612, t: 0 },
    bobber: { x: 880, y: 612, dip: 0 },
    shadow: { x: 1150, y: 660, visible: false },
    waitT: 0, waitTotal: 0, nibbles: 0, biteAge: 0,
    fish: null, lastCatch: null, message: '', messageT: 0,
    shopOpen: false, bookOpen: false, paused: false, muted: false,
    particles: [], ripples: [], events: [], clickZones: [], floaters: [],
  };
}

export function spot(G) { return SPOTS[G.spotIdx]; }
export function bait(G) { return BAITS[G.baitIdx]; }
export function tide(G) { return tideAt(G.clock); }
export function creelValue(G) { return G.creel.reduce((sum, f) => sum + f.value, 0); }
export function earnedToday(G) { return G.soldToday + creelValue(G); }

function say(G, text, seconds = 2.6) {
  G.message = text;
  G.messageT = seconds;
}

function floater(G, x, y, text, color = '#ffd23e') {
  G.floaters.push({ x, y, text, color, t: 0 });
}

function setPhase(G, phase) {
  G.phase = phase;
  G.phaseT = 0;
}

export function setSpot(G, idx) {
  if (G.phase !== 'idle') return;
  G.spotIdx = ((idx % SPOTS.length) + SPOTS.length) % SPOTS.length;
  say(G, `${spot(G).name} — ${spot(G).depth}, ${spot(G).temp}`, 2.0);
  G.events.push('ui');
}

export function cycleBait(G, dir = 1) {
  if (G.phase !== 'idle') return;
  for (let step = 0; step < BAITS.length; step++) {
    G.baitIdx = ((G.baitIdx + dir) % BAITS.length + BAITS.length) % BAITS.length;
    const b = bait(G);
    if (!b.lockedBy || G.gear[b.lockedBy] >= 1) break;
  }
  say(G, `Bait: ${bait(G).name} — ${bait(G).note}`, 2.0);
  G.events.push('ui');
}

export function sellAll(G) {
  const value = creelValue(G);
  if (value <= 0) { say(G, 'Nothing to sell yet — catch something first'); return; }
  G.coins += value;
  G.soldToday += value;
  G.creel = [];
  say(G, `Sold the catch for ${value} coins`);
  G.events.push('coin');
}

export function buyGear(G, track) {
  const tier = G.gear[track];
  if (tier >= 2) { say(G, `${GEAR[track].name} is already top tier`); return; }
  const price = GEAR[track].prices[tier + 1];
  if (G.coins < price) {
    say(G, `Need ${price} coins for the ${GEAR[track].tiers[tier + 1]}`);
    G.events.push('denied');
    return;
  }
  G.coins -= price;
  G.gear[track] = tier + 1;
  say(G, `Bought the ${GEAR[track].tiers[tier + 1]}!`);
  G.events.push('buy');
}

function speciesWeight(G, sp) {
  const band = timeBand(G.clock);
  let w = sp.rarity;
  w *= sp.spots[spot(G).id] ?? 0.4;
  w *= sp.baits[bait(G).id] ?? 0.85;
  w *= sp.times[band] ?? 1;
  w *= sp.tides[tide(G)] ?? 1;
  if (sp.rarity <= 9) w *= bait(G).rare;
  if (G.perfectCast && sp.rarity <= 11) w *= 1.55;
  if (G.power < 45 && sp.rarity <= 9) w *= 0.45; // short cast, shallow water
  if (G.weather.id === 'shower' && sp.rarity <= 9) w *= 1.25;
  return w;
}

function rollFish(G) {
  const sp = pickWeighted(G.rng, SPECIES, (s) => speciesWeight(G, s));
  const kg = range(G.rng, sp.kg[0], sp.kg[1]);
  const sizeFrac = (kg - sp.kg[0]) / Math.max(0.001, sp.kg[1] - sp.kg[0]);
  return { sp, kg, sizeFrac };
}

function beginCast(G) {
  setPhase(G, 'charging');
  G.power = 0;
  G.powerDir = 1;
}

function releaseCast(G) {
  G.perfectCast = G.power >= 76 && G.power <= 92;
  const reach = spot(G).castX + G.gear.rod * 28;
  const tx = 610 + (reach - 610) * (G.power / 100);
  G.lure = { x: 535, y: 425, tx, ty: 596 + (tx - 610) * 0.055, t: 0 };
  G.bobber.x = tx;
  G.bobber.y = G.lure.ty;
  setPhase(G, 'casting');
  G.events.push('cast');
  if (G.perfectCast) {
    say(G, 'Perfect cast — right on the spot!', 1.8);
    floater(G, tx, G.lure.ty - 46, 'PERFECT CAST');
  }
}

function landLure(G) {
  setPhase(G, 'waiting');
  const pace = bait(G).bite * G.weather.bite * spot(G).tideBonus[tide(G)]
    * (G.perfectCast ? 1.4 : 1);
  G.waitTotal = range(G.rng, 2.4, 5.4) / pace;
  G.waitT = G.waitTotal;
  G.nibbles = 0;
  G.shadow.visible = true;
  G.shadow.x = Math.min(1240, G.bobber.x + range(G.rng, 180, 320));
  G.shadow.y = G.bobber.y + range(G.rng, 42, 78);
  G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 6, r: 6, a: 0.8 });
  splash(G, G.bobber.x, G.bobber.y, 14);
  G.events.push('splash');
}

function splash(G, x, y, count, spread = 90) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      x, y, vx: range(G.rng, -spread, spread), vy: range(G.rng, -190, -40),
      life: range(G.rng, 0.35, 0.8), maxLife: 0.8, r: range(G.rng, 1.6, 3.6),
    });
  }
}

function startBite(G) {
  setPhase(G, 'bite');
  G.biteAge = 0;
  G.bobber.dip = 1;
  G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 8, r: 10, a: 0.95 });
  splash(G, G.bobber.x, G.bobber.y, 10, 60);
  G.events.push('bite');
}

function hookFish(G) {
  const rolled = rollFish(G);
  const perfectHook = G.biteAge < 0.32;
  const depthBonus = [0, 9, 18][G.spotIdx];
  const stamina = rolled.sp.stamina * (0.85 + rolled.sizeFrac * 0.4)
    * (perfectHook ? 0.88 : 1);
  G.fish = {
    ...rolled, perfectHook,
    stamina, maxStamina: stamina,
    distance: 44 + G.power * 0.34 + depthBonus,
    tension: 42, strain: 0, slack: 0,
    pattern: 'rest', patternT: range(G.rng, 1.2, 1.9),
    x: G.bobber.x, y: G.bobber.y + 26, angle: 0, jumpT: 0,
  };
  G.shadow.visible = false;
  setPhase(G, 'fight');
  say(G, perfectHook ? 'Perfect hook!' : `Hooked — ${rolled.sp.name}!`, 1.6);
  if (perfectHook) floater(G, G.bobber.x, G.bobber.y - 84, 'PERFECT HOOK!', '#3ddc84');
  G.events.push(perfectHook ? 'perfectHook' : 'hook');
  splash(G, G.bobber.x, G.bobber.y, 22, 130);
}

function nextPattern(G) {
  const aggr = G.fish.sp.aggression;
  const table = [
    ['rest', 3.2 - aggr * 1.5], ['dive', 2.2], ['shake', 1.1 + aggr * 1.7],
    ['run', 0.8 + aggr * 2.1],
  ];
  G.fish.pattern = pickWeighted(G.rng, table, (row) => row[1])[0];
  // the lunge: switching into a run or shake yanks the line taut at once
  if (G.fish.pattern === 'run' || G.fish.pattern === 'shake') {
    G.fish.tension = Math.min(100, G.fish.tension + 7 + aggr * 11);
  }
  const base = { rest: [1.4, 2.3], dive: [1.4, 2.1], shake: [1.1, 1.8], run: [1.2, 1.9] };
  G.fish.patternT = range(G.rng, ...base[G.fish.pattern]);
  if (G.fish.pattern === 'shake' || G.fish.pattern === 'run') {
    G.fish.jumpT = 0.55;
    splash(G, G.fish.x, 612, 16, 120);
    G.events.push('jump');
  }
}

function landCatch(G) {
  const f = G.fish;
  G.streak += 1;
  G.bestStreak = Math.max(G.bestStreak, G.streak);
  const streakBonus = 1 + Math.min(0.4, (G.streak - 1) * 0.04);
  const value = Math.round(f.sp.coins * (0.75 + f.sizeFrac * 0.9)
    * (f.perfectHook ? 1.15 : 1) * (G.perfectCast ? 1.1 : 1) * streakBonus);
  const record = { id: f.sp.id, name: f.sp.name, kg: f.kg, value };
  G.creel.push(record);
  G.caughtToday += 1;
  const entry = G.collection[f.sp.id] || { count: 0, best: 0 };
  entry.count += 1;
  entry.best = Math.max(entry.best, f.kg);
  G.collection[f.sp.id] = entry;
  G.lastCatch = { ...record, sp: f.sp, streak: G.streak };
  G.fish = null;
  setPhase(G, 'caught');
  say(G, `${record.name} — ${record.kg.toFixed(1)} kg, worth ${value} coins`, 3.2);
  G.events.push('catch');
  splash(G, 470, 612, 30, 150);
}

function loseFish(G, why) {
  G.fish = null;
  G.streak = 0;
  G.shadow.visible = false;
  setPhase(G, 'escaped');
  say(G, why, 2.6);
  G.events.push(why.includes('snapped') ? 'break' : 'escape');
}

function updateFight(G, dt, input) {
  const f = G.fish;
  const pat = PATTERNS[f.pattern];
  f.patternT -= dt;
  if (f.patternT <= 0) nextPattern(G);

  if (input.hold) {
    const climb = (30 - G.gear.rod * 4 + f.sp.aggression * 13) * pat.tension;
    f.tension = Math.min(100, f.tension + climb * dt);
    const green = f.tension >= 32 && f.tension <= 78;
    if (green) {
      f.stamina -= (6.4 + G.gear.reel * 2.4) * dt;
      f.distance -= (7.6 + G.gear.reel * 1.7) * pat.progress * dt;
    } else if (f.tension < 32) {
      f.stamina -= 2 * dt;
      f.distance -= 3.2 * dt;
    } else {
      f.distance -= 2.0 * dt;
    }
    if (Math.floor(G.time * 9) !== Math.floor((G.time - dt) * 9)) G.events.push('reel');
  } else {
    f.tension = Math.max(0, f.tension - 34 * dt);
    f.distance = Math.min(132, f.distance + pat.pull * (0.7 + f.sp.aggression * 0.6) * dt);
    if (f.pattern === 'rest' && f.tension < 25) {
      f.stamina = Math.min(f.maxStamina, f.stamina + 2.2 * dt);
    }
  }

  // a fish held against a taut line tires even outside the green zone
  if (f.tension > 55) f.stamina -= 2.2 * dt;

  if (f.tension > 80) {
    f.strain += (f.tension - 80) * 2.3 * (1 - G.gear.line * 0.24) * dt;
    if (f.strain > 55 && Math.floor(G.time * 4) !== Math.floor((G.time - dt) * 4)) {
      G.events.push('creak');
    }
  } else {
    f.strain = Math.max(0, f.strain - 4 * dt);
  }

  if (f.tension < 22 && (f.pattern === 'run' || f.pattern === 'shake')) {
    f.slack += 34 * dt;
  } else {
    f.slack = Math.max(0, f.slack - 14 * dt);
  }

  // Fish position: distance maps onto the water; jumps arc out of it.
  const targetX = Math.min(1150, 470 + f.distance * 6.4);
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  if (f.jumpT > 0) {
    f.jumpT -= dt;
    const k = 1 - Math.max(0, f.jumpT) / 0.55;
    f.y = 612 - Math.sin(k * Math.PI) * (86 + f.sp.size * 34);
    f.angle = 0.72 - k * 1.5; // flipped sprite: nose up, then nose down
    if (f.jumpT <= 0) splash(G, f.x, 612, 18, 130);
  } else {
    f.y = 618 + Math.sin(G.time * 3.1) * 5;
    f.angle = Math.sin(G.time * 5.2) * 0.14;
  }

  if (f.strain >= 100) return loseFish(G, 'The line snapped! Ease off when it runs.');
  if (f.slack >= 100) return loseFish(G, 'The hook slipped free — keep some tension on.');
  if (f.distance <= 0 || f.stamina <= 0) return landCatch(G);
  return undefined;
}

function advanceClock(G, dt) {
  G.clock += dt * 2.5;
  G.weatherT += dt * 2.5;
  if (G.weatherT > 110) {
    G.weatherT = 0;
    G.weather = pickWeighted(G.rng, WEATHERS, (w) => (w.id === 'clear' ? 5 : 2));
  }
  if (G.clock >= DAY.endMin) {
    G.clock = DAY.startMin;
    G.day += 1;
    G.soldToday = 0;
    G.caughtToday = 0;
    say(G, `Day ${G.day} — the lagoon glows again. Target ${DAY.targetCoins} coins`, 3.4);
  }
}

export function update(G, dt, input) {
  G.events.length = 0;
  if (G.paused || G.shopOpen || G.bookOpen) return;
  G.time += dt;
  G.phaseT += dt;
  if (G.messageT > 0) G.messageT -= dt;
  advanceClock(G, dt);

  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0 && p.y < 820);
  for (const r of G.ripples) { r.r += 46 * dt; r.a -= 0.55 * dt; }
  G.ripples = G.ripples.filter((r) => r.a > 0);
  for (const f of G.floaters) { f.t += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter((f) => f.t < 1.5);
  G.bobber.dip = Math.max(0, G.bobber.dip - dt * 2.4);

  switch (G.phase) {
    case 'idle':
      if (input.pressed) beginCast(G);
      break;
    case 'charging':
      G.power += G.powerDir * 96 * dt;
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      if (!input.hold && G.phaseT > 0.12) releaseCast(G);
      break;
    case 'casting': {
      G.lure.t += dt / 0.78;
      const k = Math.min(1, G.lure.t);
      G.lure.x = 535 + (G.lure.tx - 535) * k;
      G.lure.y = 425 + (G.lure.ty - 425) * k - Math.sin(k * Math.PI) * 150;
      if (k >= 1) landLure(G);
      break;
    }
    case 'waiting': {
      G.waitT -= dt;
      const approach = 1 - Math.max(0, G.waitT) / G.waitTotal;
      G.shadow.x += ((G.bobber.x + 46) - G.shadow.x) * dt * (0.35 + approach * 1.5);
      G.shadow.y += ((G.bobber.y + 34) - G.shadow.y) * dt * 1.2;
      const nibbleAt = [0.55, 0.24];
      if (G.nibbles < 2 && G.waitT / G.waitTotal < nibbleAt[G.nibbles] && G.waitTotal > 2.6) {
        G.nibbles += 1;
        G.bobber.dip = 0.55;
        G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 6, r: 5, a: 0.7 });
        G.events.push('nibble');
      }
      if (input.pressed) { // struck too early
        G.streak = 0;
        G.shadow.visible = false;
        setPhase(G, 'escaped');
        say(G, 'Too early — wait for the bobber to plunge');
        floater(G, G.bobber.x, G.bobber.y - 70, 'TOO EARLY', '#ff8a75');
        G.events.push('escape');
      } else if (G.waitT <= 0) startBite(G);
      break;
    }
    case 'bite':
      G.biteAge += dt;
      G.bobber.dip = 1;
      if (input.pressed) hookFish(G);
      else if (G.biteAge > 0.95) {
        G.streak = 0;
        G.shadow.visible = false;
        setPhase(G, 'escaped');
        say(G, 'It stole the bait! Strike when the ring is gold');
        floater(G, G.bobber.x, G.bobber.y - 70, 'MISSED!', '#ff8a75');
        G.events.push('escape');
      }
      break;
    case 'fight':
      updateFight(G, dt, input);
      break;
    case 'caught':
    case 'escaped':
      if (G.phaseT > 1.5 || input.pressed) setPhase(G, 'idle');
      break;
    default:
      setPhase(G, 'idle');
  }
}

export { speciesById };
