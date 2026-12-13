// Stillwater Days — the lake itself: the day clock, the spot, which fish are
// about, and the catch log that remembers what the day was worth.

import { DAY_PHASES, PHASE_FAVOURITES, SPECIES, SPOTS, START_COINS } from './config.js';
import { makeRng, pickWeighted, range } from './random.js';
import { Fish } from './fish.js';

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.phaseIndex = 0;
    this.spot = SPOTS[1]; // Old Pier by default
    this.coins = START_COINS;
    this.rodId = 'bamboo';
    this.baitId = 'bread';
    this.caught = []; // {speciesId, name, weightKg, value, phase, spot}
    this.soldValue = 0;
    this.lost = 0; // fish lost (snapped or escaped)
    this.casts = 0;
    this.dayOver = false;
    this.wavePhase = 0;
  }

  get phase() { return DAY_PHASES[this.phaseIndex]; }
  get catchCount() { return this.caught.length; }

  get creelValue() {
    return this.caught.reduce((sum, c) => sum + c.value, 0);
  }

  // Everything the day has earned so far: sold fish plus the creel's worth.
  get dayWorth() {
    return this.soldValue + this.creelValue;
  }

  setSpot(spotId) {
    const next = SPOTS.find((s) => s.id === spotId);
    if (next) this.spot = next;
  }

  // Pick the next fish to bite, weighted by spot, bait and time of day.
  nextFish(bait) {
    const entries = [];
    for (const [id, spec] of Object.entries(SPECIES)) {
      let w = 1;
      if (this.spot.bonus.includes(id)) w *= 2.2;
      if (PHASE_FAVOURITES[this.phase.id].includes(id)) w *= 1.8;
      if (bait.tempts.includes(id)) w *= 1.6;
      // Big fish are rarer.
      w /= 0.4 + spec.weightKg[1];
      entries.push([id, w]);
    }
    return new Fish(pickWeighted(this.rng, entries), this.rng);
  }

  // How long until the next bite, in seconds.
  biteDelay(bait) {
    const [lo, hi] = this.spot.biteDelay;
    return range(this.rng, lo, hi) / bait.speed / (1 - this.spot.shy * 0.4);
  }

  recordCatch(fish) {
    const entry = {
      speciesId: fish.speciesId,
      name: fish.label,
      weightKg: fish.weightKg,
      value: fish.value,
      phase: this.phase.label,
      spot: this.spot.name,
    };
    this.caught.push(entry);
    // The day moves on with every catch; dusk ends it.
    if (this.phaseIndex < DAY_PHASES.length - 1) this.phaseIndex += 1;
    if (this.caught.length >= 8) this.dayOver = true;
    return entry;
  }

  recordLoss() {
    this.lost += 1;
  }

  // Sell the whole creel at the shop.
  sellCreel() {
    const value = this.creelValue;
    this.coins += value;
    this.soldValue += value;
    this.caught = [];
    return value;
  }

  buy(item) {
    if (this.coins < item.price) return false;
    this.coins -= item.price;
    return true;
  }
}
