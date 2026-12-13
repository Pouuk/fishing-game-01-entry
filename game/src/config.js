// Duskwater Pier — shared constants: design space, palette, tuning knobs.
// Every other module reads sizes and colours from here so the whole game
// keeps one consistent dusk-lake look.

export const VIEW = { width: 1280, height: 800 };
export const HORIZON_Y = 332;          // where sky meets water
export const DECK_Y = 478;             // top of the wooden pier deck
export const DECK_END_X = 438;         // pier reaches this far into the lake
export const ANGLER_X = 356;           // where the angler stands on the deck

// One palette for sky, water, wood and UI. Phase tints in world.js blend
// between these anchors as the clock moves.
export const PALETTE = {
  ink: '#17242e',
  paper: '#f6ead2',
  cream: '#f2d492',
  amber: '#e8a34c',
  ember: '#d96f3c',
  rose: '#b8546b',
  duskBlue: '#33566e',
  deepTeal: '#17414d',
  lakeTeal: '#1d5a63',
  lakeLight: '#3d8a8a',
  foam: '#cfe8dd',
  wood: '#6b4630',
  woodDark: '#4c2f20',
  woodLight: '#8a5f3f',
  reed: '#3f6b4f',
  reedDark: '#2c4f3a',
  panel: 'rgba(23, 34, 42, 0.92)',
  panelEdge: '#8a5f3f',
  good: '#7fc96b',
  warn: '#e8c34c',
  bad: '#e05a4c',
};

export const FONT = {
  title: '700 92px Georgia, "Times New Roman", serif',
  heading: '700 30px Georgia, "Times New Roman", serif',
  body: '600 19px "Segoe UI", system-ui, sans-serif',
  small: '600 15px "Segoe UI", system-ui, sans-serif',
  tiny: '600 13px "Segoe UI", system-ui, sans-serif',
  big: '800 44px "Segoe UI", system-ui, sans-serif',
};

// Clock: one game minute every 0.35 real seconds, so a full day of fishing
// lasts a little over eight minutes.
export const SECONDS_PER_GAME_MINUTE = 0.35;
export const DAY_START_HOUR = 6;
export const DAILY_TARGET_BASE = 300;
export const DAILY_TARGET_STEP = 175;

export function dailyTarget(day) {
  return DAILY_TARGET_BASE + DAILY_TARGET_STEP * (day - 1);
}

// Fishing feel, grouped so balance tweaks live in one place.
export const FEEL = {
  castFlightSeconds: 0.85,
  biteWaitMin: 2.4,
  biteWaitMax: 6.2,
  hookWindowSeconds: 0.85,
  tensionSnapSeconds: 0.65,   // cumulative time pinned at full tension
  reelDistanceStart: 100,
  reelDistanceEscape: 132,
};
