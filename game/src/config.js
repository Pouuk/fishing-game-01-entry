// Coral Hour data tables: species, spots, baits and gear. Everything the
// simulation and the painter need to agree on lives here, nowhere else.

export const VIEW = { w: 1280, h: 800, horizon: 428 };
export const DAY = { startMin: 360, endMin: 1200, targetCoins: 600 };
export const WEATHERS = [
  { id: 'clear', label: 'Clear', bite: 1.0 },
  { id: 'breeze', label: 'Trade breeze', bite: 1.18 },
  { id: 'shower', label: 'Warm shower', bite: 1.32 },
];
export const TIDES = ['Low', 'Rising', 'High', 'Falling'];

// spots: castX is where a full-power cast lands; depth/temp are shown in the
// spot panel and feed species weights through each species' `spots` map.
export const SPOTS = [
  {
    id: 'shelf', name: 'Coral Shelf', depth: '4 m', temp: '28°C',
    castX: 880, blurb: 'Sunlit coral heads, small bright fish',
    tideBonus: { Low: 1.25, Rising: 1.1, High: 0.9, Falling: 1.0 },
  },
  {
    id: 'cove', name: 'Turtle Cove', depth: '11 m', temp: '26°C',
    castX: 1000, blurb: 'Seagrass beds where the big grazers drift',
    tideBonus: { Low: 0.9, Rising: 1.3, High: 1.15, Falling: 1.0 },
  },
  {
    id: 'drop', name: 'The Blue Drop', depth: '38 m', temp: '23°C',
    castX: 1130, blurb: 'The reef falls away into open blue water',
    tideBonus: { Low: 1.0, Rising: 1.1, High: 1.3, Falling: 1.2 },
  },
];

export const BAITS = [
  { id: 'shrimp', name: 'Reef Shrimp', bite: 1.0, rare: 1.0, note: 'Everything nibbles shrimp' },
  { id: 'crab', name: 'Sand Crab', bite: 0.9, rare: 1.25, note: 'Slow bite, bigger mouths' },
  { id: 'squid', name: 'Night Squid', bite: 0.95, rare: 1.55, note: 'Hunters cannot resist it' },
  { id: 'glow', name: 'Glow Lure', bite: 1.15, rare: 1.8, note: 'Shines at dawn and dusk', lockedBy: 'reel' },
];

// gear tracks: three tiers each, bought in the shop with coins.
export const GEAR = {
  rod: {
    name: 'Rod', tiers: ['Bamboo Rod', 'Glass Rod', 'Carbon Rod'],
    prices: [0, 220, 520], blurb: 'Softer tension climb, longer casts',
  },
  line: {
    name: 'Line', tiers: ['Cotton Line', 'Braided Line', 'Titan Line'],
    prices: [0, 180, 460], blurb: 'Strain builds slower before a snap',
  },
  reel: {
    name: 'Reel', tiers: ['Hand Reel', 'Smooth Reel', 'Tournament Reel'],
    prices: [0, 260, 600], blurb: 'Drains stamina faster; first upgrade unlocks Glow Lure',
  },
};

// species: shape drives the parametric painter; spots/baits/times/tides are
// affinity multipliers; fight stats drive the reeling minigame.
export const SPECIES = [
  {
    id: 'clown', name: 'Clown Anemonefish', shape: 'clown', rarity: 30,
    kg: [0.1, 0.4], coins: 14, stamina: 26, aggression: 0.25, size: 0.55,
    body: '#ff7a1a', belly: '#ffd9a8', fin: '#ff9a3d', stripe: '#ffffff',
    spots: { shelf: 3.2, cove: 1.0, drop: 0.15 }, baits: { shrimp: 1.6 },
    times: { dawn: 1.1, day: 1.3, dusk: 0.9 }, tides: { Low: 1.3 },
  },
  {
    id: 'butterfly', name: 'Golden Butterflyfish', shape: 'butterfly', rarity: 24,
    kg: [0.2, 0.7], coins: 22, stamina: 32, aggression: 0.3, size: 0.65,
    body: '#ffd23e', belly: '#fff3b0', fin: '#ffb703', stripe: '#22223b',
    spots: { shelf: 2.8, cove: 1.4, drop: 0.3 }, baits: { shrimp: 1.4, crab: 1.1 },
    times: { dawn: 1.0, day: 1.4, dusk: 0.8 }, tides: { Rising: 1.2 },
  },
  {
    id: 'tang', name: 'Royal Blue Tang', shape: 'tang', rarity: 20,
    kg: [0.3, 1.1], coins: 34, stamina: 42, aggression: 0.42, size: 0.8,
    body: '#2456e6', belly: '#7fb2ff', fin: '#ffd23e', stripe: '#101d42',
    spots: { shelf: 2.2, cove: 1.8, drop: 0.5 }, baits: { shrimp: 1.2, crab: 1.2 },
    times: { dawn: 1.1, day: 1.2, dusk: 1.0 }, tides: { Rising: 1.25, High: 1.1 },
  },
  {
    id: 'parrot', name: 'Rainbow Parrotfish', shape: 'parrot', rarity: 15,
    kg: [0.8, 2.6], coins: 52, stamina: 58, aggression: 0.5, size: 1.0,
    body: '#12b5a5', belly: '#a7f3ea', fin: '#ff5d8f', stripe: '#0b6e63',
    spots: { shelf: 1.6, cove: 2.4, drop: 0.4 }, baits: { crab: 1.7, shrimp: 0.9 },
    times: { dawn: 0.9, day: 1.35, dusk: 0.9 }, tides: { Low: 1.2, Rising: 1.15 },
  },
  {
    id: 'idol', name: 'Moorish Idol', shape: 'idol', rarity: 11,
    kg: [0.4, 1.4], coins: 68, stamina: 55, aggression: 0.58, size: 0.85,
    body: '#f8f9fa', belly: '#ffffff', fin: '#ffd23e', stripe: '#141414',
    spots: { shelf: 1.8, cove: 1.6, drop: 0.8 }, baits: { shrimp: 1.3, glow: 1.4 },
    times: { dawn: 1.35, day: 0.9, dusk: 1.3 }, tides: { High: 1.2 },
  },
  {
    id: 'lion', name: 'Lionfish', shape: 'lion', rarity: 9,
    kg: [0.5, 1.8], coins: 84, stamina: 62, aggression: 0.55, size: 0.95,
    body: '#a63d2a', belly: '#f4e1c1', fin: '#d97b54', stripe: '#5e2417',
    spots: { shelf: 1.2, cove: 2.0, drop: 1.0 }, baits: { crab: 1.5, squid: 1.3 },
    times: { dawn: 1.2, day: 0.8, dusk: 1.45 }, tides: { Falling: 1.25 },
  },
  {
    id: 'trevally', name: 'Giant Trevally', shape: 'trevally', rarity: 8,
    kg: [2.5, 9.0], coins: 120, stamina: 95, aggression: 0.78, size: 1.35,
    body: '#8fa6b8', belly: '#e8f1f5', fin: '#5b7a8c', stripe: '#46606f',
    spots: { shelf: 0.5, cove: 1.7, drop: 2.0 }, baits: { squid: 1.6, crab: 1.2 },
    times: { dawn: 1.4, day: 0.9, dusk: 1.35 }, tides: { Rising: 1.3, High: 1.2 },
  },
  {
    id: 'wrasse', name: 'Napoleon Wrasse', shape: 'wrasse', rarity: 5,
    kg: [4.0, 14.0], coins: 175, stamina: 115, aggression: 0.7, size: 1.55,
    body: '#2e9e7b', belly: '#b8ecd9', fin: '#1f7a5c', stripe: '#14532d',
    spots: { shelf: 0.7, cove: 2.2, drop: 1.1 }, baits: { crab: 1.8, squid: 1.1 },
    times: { dawn: 1.0, day: 1.15, dusk: 1.1 }, tides: { High: 1.35 },
  },
  {
    id: 'shark', name: 'Reef Shark', shape: 'shark', rarity: 4,
    kg: [6.0, 22.0], coins: 230, stamina: 140, aggression: 0.9, size: 1.8,
    body: '#6b7f8e', belly: '#f2f5f7', fin: '#4c5f6d', stripe: '#33424d',
    spots: { shelf: 0.25, cove: 1.0, drop: 2.6 }, baits: { squid: 1.9, glow: 1.2 },
    times: { dawn: 1.25, day: 0.75, dusk: 1.5 }, tides: { Falling: 1.3, High: 1.15 },
  },
  {
    id: 'sailfish', name: 'Sunset Sailfish', shape: 'sailfish', rarity: 1.6, legendary: true,
    kg: [18.0, 42.0], coins: 650, stamina: 185, aggression: 1.0, size: 2.2,
    body: '#274690', belly: '#dbeafe', fin: '#7c3aed', stripe: '#f59e0b',
    spots: { shelf: 0.02, cove: 0.25, drop: 3.2 }, baits: { squid: 1.7, glow: 2.2 },
    times: { dawn: 2.4, day: 0.12, dusk: 2.6 }, tides: { Rising: 1.4, Falling: 1.4 },
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function timeBand(clockMin) {
  if (clockMin < 480) return 'dawn';      // before 08:00
  if (clockMin >= 1020) return 'dusk';    // from 17:00
  return 'day';
}

export function tideAt(clockMin) {
  const phase = ((clockMin - DAY.startMin) / 360) % 1;
  return TIDES[Math.floor(phase * 4) % 4];
}

export function clockLabel(clockMin) {
  const h = Math.floor(clockMin / 60);
  const m = Math.floor(clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
