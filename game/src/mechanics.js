// Mistfall River — pure game mechanics. No DOM, no canvas: the browser loop
// and the headless tests drive exactly the same code. A day of fishing is a
// sequence of casts; each cast resolves spot + bait + weather + hour into a
// fish, a bite schedule, and a reeling fight the player has to read.

import {
  SPOTS, BAITS, WEATHERS, SPECIES, GEAR_TRACKS, DAY_START_MINUTES,
  DAY_END_MINUTES, DAY_TARGET_COINS, gearTier, spotById, baitById,
} from './config.js';
import { makeRng, range, pickWeighted } from './rng.js';

export function createDay(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    coins: 40,
    minutes: DAY_START_MINUTES,
    weather: 'mist', // the river always wakes up in mist
    weatherUntil: DAY_START_MINUTES + 150,
    gear: { rod: 0, line: 0, tackle: 0 },
    spotId: 'fallspool',
    baitId: 'fly',
    log: [], // {speciesId, name, kg, value, perfect}
    streak: 0,
    bestStreak: 0,
    casts: 0,
    caught: 0,
    escaped: 0,
    dayOver: false,
  };
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phaseOfDay(minutes) {
  if (minutes < 7 * 60) return 'dawn';
  if (minutes < 16 * 60) return 'day';
  if (minutes < 19 * 60 + 30) return 'dusk';
  return 'night';
}

// Advance the clock; weather re-rolls on its own schedule. Returns events
// the UI may announce (weather change, day end).
export function advanceClock(state, deltaMinutes) {
  const events = [];
  state.minutes += deltaMinutes;
  if (state.minutes >= state.weatherUntil && state.minutes < DAY_END_MINUTES) {
    const roll = state.rng();
    const next = roll < 0.45 ? 'clear' : roll < 0.8 ? 'mist' : 'rain';
    if (next !== state.weather) events.push({ type: 'weather', weather: next });
    state.weather = next;
    state.weatherUntil = state.minutes + range(state.rng, 90, 210);
  }
  if (state.minutes >= DAY_END_MINUTES && !state.dayOver) {
    state.minutes = DAY_END_MINUTES;
    state.dayOver = true;
    events.push({ type: 'day-over' });
  }
  return events;
}

// Cast power 0..1 maps to a landing distance; the golden zone is the middle
// of the chosen spot's range, widened by the rod. Landing in the zone is a
// "perfect cast": faster bites and better fish.
export function judgeCast(state, power) {
  const spot = spotById(state.spotId);
  const [lo, hi] = spot.castRange;
  const center = (lo + hi) / 2;
  const goldenHalf = gearTier(state, 'rod').goldenZone / 2;
  const inSpot = power >= lo && power <= hi;
  const perfect = Math.abs(power - center) <= goldenHalf;
  return { power, inSpot, perfect, distanceM: Math.round(6 + power * 34) };
}

// Which fish takes the bait: spot table, bent by bait preference, the hour
// (species keep hours), weather, tackle and a perfect cast.
export function pickFish(state, cast) {
  const spot = spotById(state.spotId);
  const bait = baitById(state.baitId);
  const hour = state.minutes / 60;
  const rareBoost = bait.rareBoost + gearTier(state, 'tackle').rareBoost + (cast.perfect ? 0.8 : 0);
  const weights = {};
  for (const [speciesId, base] of Object.entries(spot.speciesWeights)) {
    const species = SPECIES[speciesId];
    let w = base;
    if (bait.favored.includes(speciesId)) w *= 2.1;
    const [from, to] = species.activeHours;
    if (hour < from || hour > to) w *= 0.12;
    if (species.rarity === 'rare') w *= 1 + rareBoost * 0.55;
    if (species.rarity === 'legendary') {
      w *= 1 + rareBoost * 0.9;
      if (state.weather !== 'mist') w *= 0.25; // it only rises in the mist
    }
    if (!cast.inSpot) w *= species.rarity === 'common' ? 1.6 : 0.45;
    weights[speciesId] = w;
  }
  const speciesId = pickWeighted(state.rng, weights);
  const species = SPECIES[speciesId];
  // Size roll skews small; a perfect cast and good tackle skew it back up.
  const skew = 0.55 + (cast.perfect ? 0.25 : 0) + gearTier(state, 'tackle').rareBoost * 0.08;
  const sizeRoll = Math.pow(state.rng(), 1 / skew);
  const kg = species.minKg + (species.maxKg - species.minKg) * sizeRoll;
  const value = Math.max(1, Math.round(species.baseValue * (0.55 + kg / species.maxKg)));
  return { speciesId, species, kg, value };
}

// Seconds until the real bite, plus how many teasing nibbles come first.
export function biteSchedule(state, cast) {
  const bait = baitById(state.baitId);
  const weather = WEATHERS[state.weather];
  const rate = bait.biteRate * weather.biteRate * gearTier(state, 'tackle').biteRate
    * (cast.perfect ? 1.5 : cast.inSpot ? 1.0 : 0.7);
  const wait = range(state.rng, 2.2, 6.5) / rate;
  const nibbles = Math.floor(range(state.rng, 0, 3.4));
  return { wait, nibbles, hookWindow: 0.85 };
}

// The reeling fight. The fish cycles through readable patterns; the player
// holds to reel (closing distance, raising tension) and eases off to let
// tension fall. Tension in the green drains stamina; tension pinned in the
// red builds line strain until it snaps. Slack line during a surge lets the
// fish throw the hook.
export class ReelFight {
  constructor(state, fish, cast, perfectHook) {
    this.state = state;
    this.fish = fish;
    this.perfectHook = perfectHook;
    this.distance = 14 + cast.power * 22; // metres of line out
    this.startDistance = this.distance;
    this.tension = 32;
    this.strain = 0;
    this.strainCapacity = gearTier(state, 'line').strainCapacity;
    this.reelPower = gearTier(state, 'rod').reelPower;
    this.forgiveness = gearTier(state, 'line').tensionForgiveness;
    const sizeFactor = 0.6 + fish.kg / fish.species.maxKg;
    this.stamina = 100 * fish.species.stamina * sizeFactor * (perfectHook ? 0.78 : 1);
    this.maxStamina = this.stamina;
    this.pattern = 'rest';
    this.patternTimer = range(state.rng, 0.7, 1.4);
    this.time = 0;
    this.outcome = null; // 'caught' | 'escaped' | 'line-break'
    this.slackTime = 0;
  }

  nextPattern() {
    const s = this.fish.species.strength;
    const roll = this.state.rng();
    if (this.stamina < this.maxStamina * 0.25 && roll < 0.5) return 'rest';
    if (roll < 0.34) return 'surge';
    if (roll < 0.58) return 'dive';
    if (roll < 0.8) return 'shake';
    return 'rest';
  }

  // reelHeld: player input. Returns an event string or null.
  update(dt, reelHeld) {
    if (this.outcome) return this.outcome;
    this.time += dt;
    const strength = this.fish.species.strength;
    const tired = 1 - 0.45 * (1 - this.stamina / this.maxStamina);

    this.patternTimer -= dt;
    if (this.patternTimer <= 0) {
      this.pattern = this.nextPattern();
      const base = { surge: 1.15, dive: 1.7, shake: 1.0, rest: 1.5 }[this.pattern];
      this.patternTimer = base * range(this.state.rng, 0.8, 1.3);
    }

    // Fish pull by pattern; shake oscillates fast so the meter dances.
    let pull = 0;
    if (this.pattern === 'surge') pull = 59 * strength * tired;
    else if (this.pattern === 'dive') pull = 39 * strength * tired;
    else if (this.pattern === 'shake') pull = (27 + 32 * Math.sin(this.time * 17)) * strength * tired;
    else pull = 10 * strength * tired;

    if (reelHeld) {
      this.tension += (pull + 34 * this.reelPower) * dt * this.forgiveness;
      const closeRate = (3.4 * this.reelPower) / (1 + Math.max(0, this.tension - 55) / 38);
      this.distance -= closeRate * dt * (this.pattern === 'rest' ? 1.25 : 0.8);
      this.slackTime = 0;
    } else {
      this.tension += (pull - 45) * dt;
      if (this.pattern === 'surge') {
        this.distance += 3.1 * strength * dt; // it takes line back
        if (this.tension < 19) this.slackTime += dt;
      }
    }
    this.tension = Math.max(0, Math.min(112, this.tension));
    this.distance = Math.max(0, Math.min(this.startDistance + 14, this.distance));

    // Green zone drains the fish; red zone strains the line.
    if (this.tension >= 34 && this.tension <= 82) {
      this.stamina -= dt * (5.8 + (this.tension - 34) / 7) * (this.perfectHook ? 1.15 : 1);
      this.strain = Math.max(0, this.strain - dt * 4.5);
    } else if (this.tension > 86) {
      this.strain += dt * (this.tension - 80) * 1.42;
    } else {
      this.stamina -= dt * 1.2;
      this.strain = Math.max(0, this.strain - dt * 3);
    }

    if (this.strain >= this.strainCapacity) this.outcome = 'line-break';
    else if (this.slackTime > 0.62) this.outcome = 'escaped';
    else if (this.distance <= 1.6 || this.stamina <= 0) this.outcome = 'caught';
    else if (this.time > 75) this.outcome = 'escaped'; // it wins the long game
    return this.outcome;
  }

  get staminaFraction() {
    return Math.max(0, this.stamina / this.maxStamina);
  }

  get strainFraction() {
    return Math.min(1, this.strain / this.strainCapacity);
  }
}

// Record a landed fish: log entry, streak, clock cost of the fight.
export function landFish(state, fish, perfectHook) {
  const value = Math.round(fish.value * (perfectHook ? 1.25 : 1) * (1 + Math.min(state.streak, 8) * 0.04));
  const entry = {
    speciesId: fish.speciesId,
    name: fish.species.name,
    rarity: fish.species.rarity,
    kg: fish.kg,
    value,
    perfect: perfectHook,
    at: clockLabel(state.minutes),
  };
  state.log.push(entry);
  state.caught += 1;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  return entry;
}

export function loseFish(state) {
  state.escaped += 1;
  state.streak = 0;
}

export function unsoldValue(state) {
  return state.log.reduce((sum, e) => sum + (e.sold ? 0 : e.value), 0);
}

export function sellAll(state) {
  const total = unsoldValue(state);
  for (const entry of state.log) entry.sold = true;
  state.coins += total;
  return total;
}

const GEAR_BY_ID = Object.fromEntries(GEAR_TRACKS.map((t) => [t.id, t]));

export function buyGear(state, trackId) {
  const trackDef = GEAR_BY_ID[trackId];
  if (!trackDef) return { ok: false, reason: 'unknown track' };
  const tier = state.gear[trackId];
  if (tier >= trackDef.tiers.length - 1) return { ok: false, reason: 'max tier' };
  const next = trackDef.tiers[tier + 1];
  if (state.coins < next.price) return { ok: false, reason: 'not enough coins' };
  state.coins -= next.price;
  state.gear[trackId] = tier + 1;
  return { ok: true, tier: next };
}

export function daySummary(state) {
  const earned = state.log.reduce((sum, e) => sum + e.value, 0);
  return {
    casts: state.casts,
    caught: state.caught,
    escaped: state.escaped,
    bestStreak: state.bestStreak,
    earned,
    target: DAY_TARGET_COINS,
    targetMet: earned >= DAY_TARGET_COINS,
    biggest: state.log.reduce((best, e) => (!best || e.kg > best.kg ? e : best), null),
  };
}

export { SPOTS, BAITS, WEATHERS, SPECIES };
