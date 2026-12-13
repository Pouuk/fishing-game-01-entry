// The angler's side of the pier: coins, gear tiers, the catch log and the
// shop. Gear is three permanent upgrade tracks; each tier changes how the
// cast, the fight or the bite behaves (see gearStats).

export const GEAR_TRACKS = [
  {
    id: 'rod', name: 'Rod',
    tiers: [
      { name: 'Bamboo Rod', price: 0, note: 'Trusty, if bendy.' },
      { name: 'Cedar Rod', price: 150, note: 'Wider sweet spot, faster reel.' },
      { name: 'Carbon Rod', price: 400, note: 'Feather-light, lightning hook.' },
    ],
  },
  {
    id: 'line', name: 'Line',
    tiers: [
      { name: 'Twine Line', price: 0, note: 'Snaps if you bully it.' },
      { name: 'Braided Line', price: 120, note: 'Forgives a hard surge.' },
      { name: 'Ghost Line', price: 320, note: 'Nearly unbreakable.' },
    ],
  },
  {
    id: 'bait', name: 'Bait',
    tiers: [
      { name: 'Garden Worms', price: 0, note: 'The classics.' },
      { name: 'River Shrimp', price: 80, note: 'Bites come quicker, rarer fish notice.' },
      { name: 'Glow Lure', price: 300, note: 'A small moon on a hook.' },
    ],
  },
];

// Derived numbers the fishing state machine actually consumes.
export function gearStats(gear) {
  return {
    sweetHalfWidth: 11 + gear.rod * 5,        // cast power sweet zone, of 100
    hookWindowBonus: gear.rod * 0.12,          // extra seconds to strike
    reelRate: 13 + gear.rod * 3.5,             // distance units per second
    snapTolerance: 1 + gear.line * 0.7,        // multiplier on snap time
    greenHigh: 74 + gear.line * 5,             // tension meter safe ceiling
    biteSpeed: 1 - gear.bait * 0.18,           // multiplier on bite wait
    baitTier: gear.bait,
  };
}

export function makePlayer() {
  return {
    coins: 40,
    gear: { rod: 0, line: 0, bait: 0 },
    log: [],            // unsold catches: {speciesId, name, kg, value, rarity, day, phase}
    todayCount: 0,
    todayValue: 0,      // value of today's catches, sold or not
    todayEarned: 0,     // coins actually banked today (target progress)
    lifetimeCaught: 0,
    bestCatch: null,

    addCatch(catchInfo, day, phase) {
      const entry = {
        speciesId: catchInfo.species.id,
        name: catchInfo.species.name,
        kg: catchInfo.kg,
        value: catchInfo.value,
        rarity: catchInfo.species.rarity,
        day,
        phase,
      };
      this.log.push(entry);
      this.todayCount += 1;
      this.todayValue += entry.value;
      this.lifetimeCaught += 1;
      if (!this.bestCatch || entry.value > this.bestCatch.value) {
        this.bestCatch = entry;
      }
      return entry;
    },

    logValue() {
      return this.log.reduce((sum, e) => sum + e.value, 0);
    },

    sellAll() {
      const total = this.logValue();
      this.coins += total;
      this.todayEarned += total;
      this.log = [];
      return total;
    },

    nextTier(trackId) {
      const track = GEAR_TRACKS.find((t) => t.id === trackId);
      const tier = this.gear[trackId] + 1;
      return tier < track.tiers.length ? track.tiers[tier] : null;
    },

    buy(trackId) {
      const next = this.nextTier(trackId);
      if (!next || this.coins < next.price) return false;
      this.coins -= next.price;
      this.gear[trackId] += 1;
      return true;
    },

    startNewDay() {
      this.todayCount = 0;
      this.todayValue = 0;
      this.todayEarned = 0;
    },
  };
}
