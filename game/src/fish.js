// Stillwater Days — the fish. A hooked fish is a small argument: it runs,
// it dives, it tires. The fight reads in the line, not in a button mash.

import { clamp, range } from './random.js';
import { FIGHT, SPECIES } from './config.js';

export class Fish {
  constructor(speciesId, rng) {
    const spec = SPECIES[speciesId];
    this.speciesId = speciesId;
    this.spec = spec;
    this.weightKg = range(rng, spec.weightKg[0], spec.weightKg[1]);
    this.value = Math.max(1, Math.round(this.weightKg * spec.valuePerKg));
    // Fight state
    this.distance = 150; // how far out the fish is, in pixels of line
    this.depth = 0; // 0 surface, 1 deep
    this.stamina = 1; // 1 fresh, 0 spent
    this.runTimer = 0; // seconds left in the current run
    this.runDir = 0; // -1 left, 1 right, 0 calm
    this.runStrength = 0;
    this.x = 0; // lateral offset from the bobber, pixels
    this.y = 0;
    this.splash = 0; // splash particle timer
    this.rng = rng;
  }

  // One tick of the fight. reeling: player holds the reel. dt in seconds.
  update(dt, reeling, rod) {
    const fight = this.spec.fight;
    // Decide a new run now and then: stronger fish run more often.
    this.runTimer -= dt;
    if (this.runTimer <= 0) {
      if (this.rng() < 0.35 + fight * 0.45) {
        this.runTimer = range(this.rng, 0.5, 1.6);
        this.runDir = this.rng() < 0.5 ? -1 : 1;
        this.runStrength = range(this.rng, 0.5, 1) * fight;
      } else {
        this.runTimer = range(this.rng, 0.4, 1.2);
        this.runDir = 0;
        this.runStrength = 0;
      }
    }
    // Lateral movement while running.
    this.x += this.runDir * this.runStrength * 90 * dt;
    this.x = clamp(this.x, -180, 180);
    // Depth: fish dive when they run, rise as they tire.
    const targetDepth = this.runDir !== 0 ? 0.55 + fight * 0.3 : 0.25 * (1 - this.stamina);
    this.depth += (targetDepth - this.depth) * Math.min(1, dt * 2);
    // Distance: reeling pulls in, the fish pulls out while running or slack.
    if (reeling) {
      this.distance -= FIGHT.reelGain * rod.reel * dt;
      this.stamina = Math.max(0, this.stamina - dt * 0.10 * (0.5 + fight));
    } else {
      this.distance += FIGHT.slackGain * (0.4 + fight * 0.6) * dt;
    }
    if (this.runDir !== 0) this.distance += FIGHT.slackGain * 0.5 * this.runStrength * dt;
    this.distance = Math.max(10, this.distance);
    // Splash when the fish breaks the surface fighting.
    if (this.runDir !== 0 && this.depth < 0.35 && this.rng() < dt * 6) this.splash = 0.25;
    this.splash = Math.max(0, this.splash - dt);
    this.y = this.depth * 90;
  }

  // Tension change this tick. Positive means the line is loading up.
  tensionDelta(dt, reeling, rod) {
    let d = 0;
    if (reeling) d += FIGHT.tensionReel * rod.reel;
    if (this.runDir !== 0) d += FIGHT.tensionRun * this.runStrength;
    if (!reeling && this.runDir === 0) d -= FIGHT.tensionRelief;
    if (!reeling) d -= FIGHT.tensionRelief * 0.4;
    // A tired fish loads the line less.
    d *= 0.55 + this.stamina * 0.45;
    return d * dt;
  }

  get escaped() { return this.distance >= FIGHT.escapeDistance; }
  get landed() { return this.distance <= FIGHT.hookDistance; }
  get label() { return this.spec.name; }
}
