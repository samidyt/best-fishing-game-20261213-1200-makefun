// Stillwater Days — the shop and the day's log. The shop is a panel over the
// water: buy a better rod or bait, sell the creel, and see what the day was
// worth so far. No wallet, no real money: coins are earned only by fishing.

import { BAITS, RODS } from './config.js';

export class Shop {
  constructor(world, sounds) {
    this.world = world;
    this.sounds = sounds;
    this.open = false;
    this.message = '';
    this.messageTimer = 0;
  }

  toggle() {
    this.open = !this.open;
    if (this.open) this.sounds.plip();
  }

  close() { this.open = false; }

  say(text) {
    this.message = text;
    this.messageTimer = 3;
  }

  update(dt) {
    if (this.messageTimer > 0) this.messageTimer -= dt;
  }

  buyRod(rodId) {
    const rod = RODS.find((r) => r.id === rodId);
    if (!rod) return;
    if (this.world.rodId === rodId) { this.say('That rod is already in your hands.'); return; }
    if (rod.price === 0) { this.world.rodId = rodId; this.say('Back to the bamboo pole.'); return; }
    if (this.world.buy(rod)) {
      this.world.rodId = rodId;
      this.sounds.buy();
      this.say(`Bought the ${rod.name} for ${rod.price} coins.`);
    } else {
      this.sounds.error();
      this.say(`Not enough coins for the ${rod.name}. Go fishing first.`);
    }
  }

  buyBait(baitId) {
    const bait = BAITS.find((b) => b.id === baitId);
    if (!bait) return;
    if (this.world.baitId === baitId) { this.say('That bait is already on the hook.'); return; }
    if (bait.price === 0) { this.world.baitId = baitId; this.say('Bread crumb it is.'); return; }
    if (this.world.buy(bait)) {
      this.world.baitId = baitId;
      this.sounds.buy();
      this.say(`Bought ${bait.name} for ${bait.price} coins.`);
    } else {
      this.sounds.error();
      this.say(`Not enough coins for ${bait.name}. Go fishing first.`);
    }
  }

  sellCreel() {
    if (this.world.caught.length === 0) {
      this.sounds.error();
      this.say('Your creel is empty. Catch something first.');
      return 0;
    }
    const value = this.world.sellCreel();
    this.sounds.coin();
    this.say(`Sold the day's catch for ${value} coins. The lake provides.`);
    return value;
  }
}
