// The eight fish of Duskwater Lake. Each species carries everything the
// game needs about it: where and when it bites, how hard it fights, what it
// is worth, and how it is drawn (body shape, pattern, colours) so a perch
// never looks like a catfish.

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];

// fight: 1 (a minnow) .. 5 (the koi). weightKg: [min, max] typical catch.
// spots / phases: relative bite weights; a missing key means it never
// bites there or then, which is what makes spot and time choices matter.
export const SPECIES = [
  {
    id: 'sun-perch',
    name: 'Sun Perch',
    rarity: 0,
    weightKg: [0.2, 0.9],
    baseValue: 6,
    valuePerKg: 18,
    fight: 1,
    spots: { shallows: 10, dropoff: 4 },
    phases: { dawn: 6, day: 10, dusk: 6 },
    look: {
      body: '#e8a34c', belly: '#f6d492', fin: '#c97a2e', pattern: 'stripes',
      patternColor: 'rgba(120, 66, 20, 0.55)', length: 64, depth: 0.62,
      tail: 'fan', dorsal: 'spiky',
    },
    blurb: 'Warm as the shallows it haunts.',
  },
  {
    id: 'reed-minnow',
    name: 'Reed Minnow',
    rarity: 0,
    weightKg: [0.05, 0.3],
    baseValue: 3,
    valuePerKg: 12,
    fight: 1,
    spots: { shallows: 12 },
    phases: { dawn: 8, day: 10, dusk: 8, night: 3 },
    look: {
      body: '#b9c9c4', belly: '#eef3ec', fin: '#8fa8a2', pattern: 'stripe-line',
      patternColor: 'rgba(70, 100, 96, 0.7)', length: 44, depth: 0.34,
      tail: 'fork', dorsal: 'small',
    },
    blurb: 'Barely a mouthful, always eager.',
  },
  {
    id: 'silver-dace',
    name: 'Silver Dace',
    rarity: 0,
    weightKg: [0.3, 1.2],
    baseValue: 10,
    valuePerKg: 22,
    fight: 2,
    spots: { dropoff: 10, shallows: 3, deep: 3 },
    phases: { dawn: 5, day: 9, dusk: 7 },
    look: {
      body: '#a8c4cf', belly: '#f2f6f4', fin: '#7d9dab', pattern: 'scales',
      patternColor: 'rgba(90, 130, 145, 0.5)', length: 78, depth: 0.4,
      tail: 'fork', dorsal: 'small',
    },
    blurb: 'A flash of tin in open water.',
  },
  {
    id: 'mud-catfish',
    name: 'Mud Catfish',
    rarity: 0,
    weightKg: [0.8, 3.5],
    baseValue: 16,
    valuePerKg: 20,
    fight: 3,
    spots: { deep: 9, dropoff: 4 },
    phases: { dusk: 8, night: 10, dawn: 3 },
    look: {
      body: '#6e5a44', belly: '#c9b18c', fin: '#54432f', pattern: 'mottled',
      patternColor: 'rgba(52, 40, 26, 0.55)', length: 104, depth: 0.44,
      tail: 'round', dorsal: 'small', whiskers: true,
    },
    blurb: 'Whiskers first, questions later.',
  },
  {
    id: 'ember-trout',
    name: 'Ember Trout',
    rarity: 1,
    weightKg: [0.5, 2.0],
    baseValue: 34,
    valuePerKg: 38,
    fight: 3,
    spots: { dropoff: 8, deep: 3 },
    phases: { dawn: 10, dusk: 10, day: 2 },
    look: {
      body: '#c96a4a', belly: '#f2c48d', fin: '#a34d33', pattern: 'spots',
      patternColor: 'rgba(90, 34, 22, 0.75)', length: 92, depth: 0.42,
      tail: 'fork', dorsal: 'small',
    },
    blurb: 'It carries the sunset on its flank.',
  },
  {
    id: 'moon-carp',
    name: 'Moon Carp',
    rarity: 1,
    weightKg: [1.5, 5.0],
    baseValue: 42,
    valuePerKg: 30,
    fight: 4,
    spots: { deep: 8, dropoff: 2 },
    phases: { night: 10, dusk: 5 },
    look: {
      body: '#d9c9a3', belly: '#f4ead2', fin: '#b3a075', pattern: 'scales',
      patternColor: 'rgba(140, 120, 80, 0.55)', length: 124, depth: 0.55,
      tail: 'fan', dorsal: 'long',
    },
    blurb: 'Pale, patient, and heavier than it looks.',
  },
  {
    id: 'glass-eel',
    name: 'Glass Eel',
    rarity: 2,
    weightKg: [0.4, 1.4],
    baseValue: 90,
    valuePerKg: 70,
    fight: 4,
    spots: { deep: 6 },
    phases: { night: 10 },
    look: {
      body: 'rgba(150, 220, 215, 0.75)', belly: 'rgba(220, 245, 240, 0.8)',
      fin: 'rgba(110, 190, 190, 0.7)', pattern: 'glowline',
      patternColor: 'rgba(240, 255, 250, 0.9)', length: 150, depth: 0.16,
      tail: 'ribbon', dorsal: 'ribbon',
    },
    blurb: 'You see through it before you see it.',
  },
  {
    id: 'golden-koi',
    name: 'Golden Koi',
    rarity: 3,
    weightKg: [0.8, 2.5],
    baseValue: 220,
    valuePerKg: 110,
    fight: 5,
    spots: { shallows: 3 },
    phases: { dawn: 10 },
    look: {
      body: '#e8b84c', belly: '#fbeecb', fin: '#d19a2e', pattern: 'patches',
      patternColor: 'rgba(250, 246, 235, 0.95)', length: 110, depth: 0.5,
      tail: 'fan', dorsal: 'long',
    },
    blurb: 'One dawn in a hundred, the shallows turn to gold.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Which species can bite at this spot in this phase, with bite weights.
// Bait tier lifts the rare end of the table: each tier multiplies the
// weight of uncommon-and-better fish.
export function biteTable(spotId, phase, baitTier) {
  const rows = [];
  for (const species of SPECIES) {
    const spotWeight = species.spots[spotId] || 0;
    const phaseWeight = species.phases[phase] || 0;
    if (spotWeight === 0 || phaseWeight === 0) continue;
    let weight = spotWeight * phaseWeight;
    if (species.rarity >= 1) weight *= 1 + 0.55 * baitTier * species.rarity;
    rows.push({ species, weight });
  }
  return rows;
}

// Roll one catch: species, weight and coin value. Perfect casts (bobber
// dead centre of the spot) also lift the rare end.
export function rollCatch(rng, spotId, phase, baitTier, perfectCast) {
  const rows = biteTable(spotId, phase, baitTier + (perfectCast ? 1 : 0));
  const { species } = rng.weighted(rows);
  // Skew toward the small end; the big ones stay special.
  const t = Math.pow(rng.next(), 1.6);
  const kg = species.weightKg[0] + t * (species.weightKg[1] - species.weightKg[0]);
  const value = Math.round(species.baseValue + species.valuePerKg * kg);
  return { species, kg, value };
}
