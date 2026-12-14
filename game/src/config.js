// Mistfall River — static game data: spots, baits, species, gear, weather.
// Every table the mechanics and the renderer read lives here, so tuning the
// game never means hunting through logic files.

export const DAY_TARGET_COINS = 500;
export const DAY_START_MINUTES = 5 * 60 + 30; // 05:30, first light
export const DAY_END_MINUTES = 21 * 60; // 21:00, lanterns out

export const SPOTS = [
  {
    id: 'shallows',
    name: 'Pine Shallows',
    depth: '1–2 m',
    blurb: 'Sun-warmed edges under the pines. Small, eager fish.',
    castRange: [0.25, 0.55], // fraction of full cast power that lands here
    speciesWeights: { minnow: 34, rainbow: 26, grayling: 18, brown: 12, char: 6, pike: 4 },
  },
  {
    id: 'fallspool',
    name: 'Falls Pool',
    depth: '3–5 m',
    blurb: 'The plunge pool below the falls. Trout hold in the foam.',
    castRange: [0.5, 0.8],
    speciesWeights: { rainbow: 26, brown: 24, char: 18, grayling: 12, salmon: 12, pike: 8 },
  },
  {
    id: 'glacierdeep',
    name: 'Glacier Deep',
    depth: '8–12 m',
    blurb: 'Cold, dark and patient. Old fish live down there.',
    castRange: [0.75, 1.0],
    speciesWeights: { char: 22, salmon: 20, sturgeon: 18, pike: 16, brown: 12, leviathan: 2, rainbow: 10 },
  },
];

export const BAITS = [
  {
    id: 'worm',
    name: 'Worm',
    blurb: 'Everything eats a worm. Nothing dreams about it.',
    favored: ['minnow', 'brown', 'sturgeon'],
    biteRate: 1.0,
    rareBoost: 0,
  },
  {
    id: 'fly',
    name: 'Dry Fly',
    blurb: 'A feathered lie for surface feeders.',
    favored: ['rainbow', 'grayling', 'salmon'],
    biteRate: 0.9,
    rareBoost: 0.6,
  },
  {
    id: 'spoon',
    name: 'Copper Spoon',
    blurb: 'Flash and wobble. Predators cannot leave it alone.',
    favored: ['pike', 'char', 'leviathan'],
    biteRate: 0.8,
    rareBoost: 1.4,
  },
];

export const WEATHERS = {
  clear: { id: 'clear', name: 'Clear', biteRate: 1.0, mist: 0.35, rain: 0 },
  mist: { id: 'mist', name: 'Mist', biteRate: 1.25, mist: 1.0, rain: 0 },
  rain: { id: 'rain', name: 'Rain', biteRate: 1.45, mist: 0.55, rain: 1 },
};

// Species art parameters are read by fish-art.js: body proportions, palette,
// pattern and fin shapes, so each fish reads as itself at thumbnail size.
export const SPECIES = {
  minnow: {
    id: 'minnow', name: 'Brook Minnow', rarity: 'common',
    minKg: 0.05, maxKg: 0.3, baseValue: 4, strength: 0.35, stamina: 0.5,
    activeHours: [5, 21],
    art: { length: 0.55, depth: 0.30, back: '#7d8f6a', belly: '#e8ecd9', stripe: '#a9b98a', pattern: 'plain', tailFork: 0.4, dorsal: 'small', snout: 'round' },
  },
  rainbow: {
    id: 'rainbow', name: 'Rainbow Trout', rarity: 'common',
    minKg: 0.3, maxKg: 1.6, baseValue: 14, strength: 0.7, stamina: 0.9,
    activeHours: [5, 20],
    art: { length: 0.85, depth: 0.34, back: '#4e7d86', belly: '#f2ead8', stripe: '#e56b8c', pattern: 'spots', tailFork: 0.5, dorsal: 'small', snout: 'round' },
  },
  grayling: {
    id: 'grayling', name: 'Grayling', rarity: 'uncommon',
    minKg: 0.3, maxKg: 1.2, baseValue: 20, strength: 0.65, stamina: 0.8,
    activeHours: [6, 19],
    art: { length: 0.8, depth: 0.32, back: '#6a7fa8', belly: '#e6e2f2', stripe: '#9a8fd0', pattern: 'plain', tailFork: 0.7, dorsal: 'sail', snout: 'pointed' },
  },
  char: {
    id: 'char', name: 'Alpine Char', rarity: 'uncommon',
    minKg: 0.4, maxKg: 2.2, baseValue: 26, strength: 0.85, stamina: 1.1,
    activeHours: [5, 10],
    art: { length: 0.9, depth: 0.36, back: '#2e5f63', belly: '#f0a35e', stripe: '#d97b4f', pattern: 'pale-spots', tailFork: 0.45, dorsal: 'small', snout: 'round' },
  },
  brown: {
    id: 'brown', name: 'Brown Trout', rarity: 'uncommon',
    minKg: 0.4, maxKg: 2.8, baseValue: 30, strength: 0.95, stamina: 1.2,
    activeHours: [5, 21],
    art: { length: 0.95, depth: 0.38, back: '#8a6a3b', belly: '#f0dfae', stripe: '#b98d4e', pattern: 'dark-spots', tailFork: 0.35, dorsal: 'small', snout: 'round' },
  },
  pike: {
    id: 'pike', name: 'Northern Pike', rarity: 'rare',
    minKg: 1.0, maxKg: 5.5, baseValue: 55, strength: 1.25, stamina: 1.3,
    activeHours: [6, 20],
    art: { length: 1.28, depth: 0.26, back: '#4a6b3f', belly: '#e9e4c8', stripe: '#7fa05c', pattern: 'light-spots', tailFork: 0.55, dorsal: 'back', snout: 'duckbill' },
  },
  salmon: {
    id: 'salmon', name: 'Crystal Salmon', rarity: 'rare',
    minKg: 1.2, maxKg: 6.0, baseValue: 70, strength: 1.35, stamina: 1.5,
    activeHours: [5, 9],
    art: { length: 1.12, depth: 0.34, back: '#3f6f9e', belly: '#eef4f8', stripe: '#8fc3e8', pattern: 'plain', tailFork: 0.85, dorsal: 'small', snout: 'hooked' },
  },
  sturgeon: {
    id: 'sturgeon', name: 'River Sturgeon', rarity: 'rare',
    minKg: 2.0, maxKg: 9.0, baseValue: 85, strength: 1.15, stamina: 1.9,
    activeHours: [17, 21],
    art: { length: 1.38, depth: 0.30, back: '#5d6066', belly: '#d8d5c9', stripe: '#8b8e94', pattern: 'scutes', tailFork: 0.9, dorsal: 'back', snout: 'shark' },
  },
  leviathan: {
    id: 'leviathan', name: 'Mistfall Leviathan', rarity: 'legendary',
    minKg: 12.0, maxKg: 22.0, baseValue: 400, strength: 1.9, stamina: 2.6,
    activeHours: [5, 8],
    art: { length: 1.62, depth: 0.40, back: '#14424a', belly: '#cfe8dd', stripe: '#e8b34b', pattern: 'glow-spots', tailFork: 0.8, dorsal: 'sail', snout: 'hooked' },
  },
};

export const RARITY_COLORS = {
  common: '#8fa3a8',
  uncommon: '#4fae8f',
  rare: '#4f8fd0',
  legendary: '#e8a13b',
};

// Gear tracks: three ladders of three tiers. Tier 0 is what you start with.
export const GEAR_TRACKS = [
  {
    id: 'rod', name: 'Rod',
    tiers: [
      { name: 'Willow Rod', price: 0, goldenZone: 0.10, reelPower: 1.0 },
      { name: 'Split-Cane Rod', price: 120, goldenZone: 0.15, reelPower: 1.2 },
      { name: 'Mistfall Rod', price: 320, goldenZone: 0.21, reelPower: 1.45 },
    ],
  },
  {
    id: 'line', name: 'Line',
    tiers: [
      { name: 'Hemp Line', price: 0, strainCapacity: 100, tensionForgiveness: 1.0 },
      { name: 'Braided Line', price: 100, strainCapacity: 150, tensionForgiveness: 0.85 },
      { name: 'Glacier Silk', price: 280, strainCapacity: 220, tensionForgiveness: 0.7 },
    ],
  },
  {
    id: 'tackle', name: 'Tackle',
    tiers: [
      { name: 'Tin Tackle', price: 0, biteRate: 1.0, rareBoost: 0 },
      { name: 'Copper Tackle', price: 90, biteRate: 1.2, rareBoost: 0.5 },
      { name: 'Master Tackle', price: 240, biteRate: 1.45, rareBoost: 1.1 },
    ],
  },
];

export function gearTier(state, trackId) {
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  return track.tiers[state.gear[trackId] || 0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}
