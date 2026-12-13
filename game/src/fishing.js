// The fishing itself, as a small state machine with no DOM in it:
// idle -> charging -> casting -> waiting -> bite -> reeling -> caught,
// with escaped / snapped / missed falling back to idle. main.js feeds it
// input and time; render.js reads its fields; the headless tests drive it
// directly with a seeded rng.

import { FEEL } from './config.js';
import { clamp } from './random.js';
import { rollCatch } from './species.js';
import { bobberXFor, bobberYFor } from './world.js';

export const FISH_STATES = [
  'idle', 'charging', 'casting', 'waiting', 'bite',
  'reeling', 'caught', 'escaped', 'snapped', 'missed',
];

export function makeFishing(rng) {
  const f = {
    state: 'idle',
    spot: null,            // chosen spot object
    power: 0,              // cast power 0..100 while charging
    powerDir: 1,
    castOffset: 0,         // -1..1 where the bobber lands in the spot
    perfectCast: false,
    castT: 0,              // cast flight progress 0..1
    bobber: { x: 0, y: 0 },
    waitLeft: 0,           // seconds until the bite
    nibbleAt: -1,          // seconds until a fake nibble, or -1
    biteLeft: 0,           // hook window remaining
    hooked: null,          // the rolled catch being fought
    distance: 0,           // fish distance while reeling
    tension: 0,            // 0..100
    stamina: 1,            // fish stamina 0..1
    surging: false,
    surgeLeft: 0,
    nextSurgeIn: 0,
    snapMeter: 0,          // accumulated seconds pinned at full tension
    fishX: 0,              // where the fish is drawn while reeling
    fishY: 0,
    fishAngle: 0,
    result: null,          // last catch entry info for the catch card
    resultT: 0,
    message: '',
    messageT: 0,
    events: [],            // sound / splash cues for main.js to consume

    emit(kind, data) {
      this.events.push({ kind, ...data });
    },

    say(text) {
      this.message = text;
      this.messageT = 2.6;
    },

    chooseSpot(spot) {
      if (this.state === 'idle') this.spot = spot;
    },

    // --- input -----------------------------------------------------------
    press(stats) {
      if (this.state === 'idle' && this.spot) {
        this.state = 'charging';
        this.power = 0;
        this.powerDir = 1;
      } else if (this.state === 'bite') {
        this.hook(stats);
      } else if (this.state === 'waiting') {
        // Struck too early: the fish spooks and the wait restarts longer.
        this.say('Too soon — you spooked it!');
        this.emit('spook');
        this.armWait(stats, 1.6);
      }
    },

    release(stats, phase) {
      if (this.state === 'charging') this.cast(stats, phase);
    },

    cast(stats, phase) {
      const sweetCentre = 74;
      const error = this.power - sweetCentre;
      this.perfectCast = Math.abs(error) <= stats.sweetHalfWidth;
      this.castOffset = clamp(error / 42, -1, 1);
      this.state = 'casting';
      this.castT = 0;
      this.phaseAtCast = phase;
      this.emit('cast');
    },

    armWait(stats, scale = 1) {
      const base = rng.range(FEEL.biteWaitMin, FEEL.biteWaitMax);
      this.waitLeft = base * stats.biteSpeed * scale;
      this.waitTotal = this.waitLeft;
      // Half the waits get one teasing nibble before the real bite.
      this.nibbleAt = rng.chance(0.55) ? this.waitLeft * rng.range(0.35, 0.7) : -1;
    },

    hook(stats) {
      this.state = 'reeling';
      this.distance = FEEL.reelDistanceStart;
      this.tension = 42;
      this.stamina = 1;
      this.snapMeter = 0;
      this.surging = false;
      this.nextSurgeIn = rng.range(1.2, 2.2);
      this.emit('hook');
      this.say(`Hooked a ${this.hooked.species.name}!`);
    },

    finishCatch() {
      this.state = 'caught';
      this.result = this.hooked;
      this.resultT = 0;
      this.emit('caught', { rarity: this.hooked.species.rarity });
    },

    lose(kind, text) {
      this.state = kind;
      this.resultT = 0;
      this.say(text);
      this.emit(kind);
      this.hooked = null;
    },

    // --- per-frame update --------------------------------------------------
    // holding: is the reel button held right now.
    update(dt, stats, phase, holding) {
      if (this.messageT > 0) this.messageT -= dt;
      switch (this.state) {
        case 'charging': {
          this.power += this.powerDir * dt * 95;
          if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
          if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
          break;
        }
        case 'casting': {
          this.castT += dt / FEEL.castFlightSeconds;
          if (this.castT >= 1) {
            this.castT = 1;
            this.bobber.x = bobberXFor(this.spot, this.castOffset);
            this.bobber.y = bobberYFor(this.spot);
            this.state = 'waiting';
            this.armWait(stats);
            this.emit('plop', { x: this.bobber.x, y: this.bobber.y });
            if (this.perfectCast) this.say('Perfect cast!');
          }
          break;
        }
        case 'waiting': {
          this.waitLeft -= dt;
          if (this.nibbleAt > 0) {
            this.nibbleAt -= dt;
            if (this.nibbleAt <= 0) {
              this.nibbleAt = -1;
              this.emit('nibble', { x: this.bobber.x, y: this.bobber.y });
            }
          }
          if (this.waitLeft <= 0) {
            // The fish that bites is decided now, from spot + phase + bait.
            this.hooked = rollCatch(rng, this.spot.id, phase, stats.baitTier, this.perfectCast);
            this.state = 'bite';
            this.biteLeft = FEEL.hookWindowSeconds + stats.hookWindowBonus;
            this.emit('bite', { x: this.bobber.x, y: this.bobber.y });
          }
          break;
        }
        case 'bite': {
          this.biteLeft -= dt;
          if (this.biteLeft <= 0) {
            this.lose('missed', 'It slipped the hook…');
          }
          break;
        }
        case 'reeling': {
          this.updateReel(dt, stats, holding);
          break;
        }
        case 'caught':
        case 'escaped':
        case 'snapped':
        case 'missed': {
          this.resultT += dt;
          if (this.resultT > 2.4) {
            this.state = 'idle';
            this.result = null;
          }
          break;
        }
        default:
          break;
      }
    },

    updateReel(dt, stats, holding) {
      const fight = this.hooked.species.fight;
      // Surge rhythm: the fish runs, you must ease off; it rests, you gain.
      if (this.surging) {
        this.surgeLeft -= dt;
        if (this.surgeLeft <= 0) {
          this.surging = false;
          this.nextSurgeIn = rng.range(1.4, 3.0) / (0.7 + fight * 0.12);
        }
      } else if (this.stamina > 0.05) {
        this.nextSurgeIn -= dt;
        if (this.nextSurgeIn <= 0) {
          this.surging = true;
          this.surgeLeft = rng.range(0.65, 1.15);
          this.emit('surge');
        }
      }

      const tired = this.stamina <= 0.05;
      if (holding) {
        const gain = (20 + fight * 9) * (this.surging ? 2.6 : 1) * (tired ? 0.55 : 1);
        this.tension += gain * dt;
        const pull = stats.reelRate * (this.surging ? 0.22 : 1) * (tired ? 1.5 : 1);
        this.distance -= pull * dt;
        // Stamina drains fastest while tension sits in the green zone.
        const inGreen = this.tension >= 32 && this.tension <= stats.greenHigh;
        this.stamina -= dt * (inGreen ? 0.07 : 0.034) / (0.6 + fight * 0.22);
      } else {
        this.tension -= 46 * dt;
        // A surging fish takes line back; a resting one barely moves.
        this.distance += (this.surging ? 9 + fight * 3 : 1.6) * dt;
        this.stamina -= dt * 0.012;
      }
      this.tension = clamp(this.tension, 0, 100);
      this.stamina = clamp(this.stamina, 0, 1);

      if (this.tension >= 99.5) {
        this.snapMeter += dt;
        if (this.snapMeter > FEEL.tensionSnapSeconds * stats.snapTolerance) {
          this.lose('snapped', 'The line snapped!');
          return;
        }
      } else {
        this.snapMeter = Math.max(0, this.snapMeter - dt * 1.6);
      }

      if (this.distance <= 0) {
        this.finishCatch();
      } else if (this.distance >= FEEL.reelDistanceEscape) {
        this.lose('escaped', 'It ran and shook the hook…');
      }
    },

    // Fish screen position while reeling: distance maps onto the water
    // between the pier edge and the spot, surfacing as it tires.
    fishScreenPos(time) {
      const nearX = 470;
      const farX = this.bobber.x;
      const t = clamp(this.distance / FEEL.reelDistanceStart, 0, 1.25);
      const x = nearX + (farX - nearX) * t;
      const surfaceY = bobberYFor(this.spot);
      const leap = this.surging ? Math.sin(clamp(1 - this.surgeLeft, 0, 1) * Math.PI) : 0;
      const bob = Math.sin(time * 3.1) * 4;
      const y = surfaceY + 26 - leap * 58 + bob - (1 - t) * 10;
      return { x, y, leap };
    },
  };
  return f;
}
