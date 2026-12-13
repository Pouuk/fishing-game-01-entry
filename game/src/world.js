// The lake itself: three fishing spots, the day clock and its light.
// Render asks this module what colour the sky is; fishing asks what phase
// it is; neither needs to know how the other works.

import { SECONDS_PER_GAME_MINUTE, DAY_START_HOUR, HORIZON_Y } from './config.js';
import { clamp, lerp } from './random.js';

// Cast zones on the water surface, left (near the pier) to right (far).
// depth drives how dark the water patch is and how far the bobber sinks.
export const SPOTS = [
  {
    id: 'shallows', name: 'The Shallows', key: '1',
    x0: 486, x1: 648, depth: 0.25,
    note: 'Lily pads and perch. Koi at dawn.',
  },
  {
    id: 'dropoff', name: 'The Drop-off', key: '2',
    x0: 692, x1: 884, depth: 0.6,
    note: 'Where the shelf falls away. Trout at dusk.',
  },
  {
    id: 'deep', name: 'The Deep Hole', key: '3',
    x0: 928, x1: 1196, depth: 1,
    note: 'Dark water. Catfish, carp, stranger things.',
  },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id);
}

export function phaseForHour(hour) {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export const PHASE_LABEL = {
  dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night',
};

// Sky anchors through the day: [hour, top, mid, horizon, sunHeight, dark]
// sunHeight is -1..1 across the horizon; dark 0..1 dims the whole scene.
const SKY_KEYS = [
  [0, '#101c2e', '#1b2c42', '#2c4258', -0.7, 0.85],
  [4.5, '#14243a', '#243a52', '#43586a', -0.45, 0.8],
  [6, '#3d5a7d', '#b87a6b', '#f0b27a', 0.02, 0.25],
  [8, '#5d8fb0', '#a8c8c4', '#e8e0bc', 0.45, 0],
  [12, '#4f93b8', '#9fd0d4', '#e6efc8', 0.95, 0],
  [16, '#4a7fa5', '#c2b490', '#f2c98a', 0.5, 0.05],
  [18.2, '#3d4a72', '#b85f63', '#f09a5c', 0.06, 0.3],
  [19.6, '#232f52', '#6b4a63', '#c46a58', -0.18, 0.62],
  [21, '#131f33', '#20344c', '#33475e', -0.55, 0.85],
  [24, '#101c2e', '#1b2c42', '#2c4258', -0.7, 0.85],
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(lerp(ca[0], cb[0], t));
  const g = Math.round(lerp(ca[1], cb[1], t));
  const bl = Math.round(lerp(ca[2], cb[2], t));
  return `rgb(${r},${g},${bl})`;
}

// Interpolated sky for a fractional hour.
export function skyAt(hour) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1][0] <= hour) i++;
  const a = SKY_KEYS[i];
  const b = SKY_KEYS[i + 1];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  return {
    top: mixColor(a[1], b[1], t),
    mid: mixColor(a[2], b[2], t),
    horizon: mixColor(a[3], b[3], t),
    sunHeight: lerp(a[4], b[4], t),
    darkness: lerp(a[5], b[5], t),
  };
}

export function makeWorld() {
  return {
    day: 1,
    minutes: DAY_START_HOUR * 60, // minutes since midnight
    get hour() { return this.minutes / 60; },
    get phase() { return phaseForHour(this.hour); },
    clockText() {
      const h = Math.floor(this.hour);
      const m = Math.floor(this.minutes % 60);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    },
    // Advance the clock; returns true when a new day begins.
    tick(dt) {
      this.minutes += dt / SECONDS_PER_GAME_MINUTE;
      if (this.minutes >= 24 * 60) {
        this.minutes -= 24 * 60;
        this.day += 1;
        return true;
      }
      return false;
    },
  };
}

// Where the bobber floats for a spot: centre plus the cast offset (-1..1).
export function bobberXFor(spot, offset) {
  const centre = (spot.x0 + spot.x1) / 2;
  const half = (spot.x1 - spot.x0) / 2;
  return centre + offset * half * 0.82;
}

export function bobberYFor(spot) {
  return HORIZON_Y + 46 + spot.depth * 150;
}
