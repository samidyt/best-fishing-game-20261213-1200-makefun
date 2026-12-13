// Stillwater Days — the game itself: one day on the lake, from the first cast
// to dusk. States: title → idle → casting → waiting → bite → fight → caught
// → (shop) → day end. A ?shot= parameter drops the game into a fixed, real
// state so its screenshots are honest renders of the game's own code.

import { BAITS, CANVAS_H, CANVAS_W, DAY_CATCH_LIMIT, FIGHT, RODS, SPOTS, WATER_Y } from './config.js';
import { clamp, makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer, drawFishShape } from './render.js';
import { Shop } from './shop.js';
import { World } from './world.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // cast | bite | catch | shop | title | null
const SHOT_SEED = 20261213;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const render = new Renderer(ctx);
const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World(SHOT ? SHOT_SEED : (Date.now() % 2147483647));
const shop = new Shop(world, sounds);

const game = {
  state: 'title', // title | idle | casting | waiting | bite | fight | caught | dayend
  t: 0,
  castPower: 0,
  castX: 0,
  castY: 0,
  bobberX: 0,
  bobberY: 0,
  biteTimer: 0,
  biteWindow: 0,
  fish: null,
  tension: 0,
  rodTip: { x: 300, y: 500 },
  ripples: [], // {x, y, r, alpha}
  caughtEntry: null,
  logOpen: false,
  reelSoundTimer: 0,
};

function rod() { return RODS.find((r) => r.id === world.rodId); }
function bait() { return BAITS.find((b) => b.id === world.baitId); }

function rodTipFor(power) {
  // The rod tip rises and reaches further as the cast charges.
  return { x: 300 + power * 60, y: 500 - power * 90 };
}

function addRipple(x, y) {
  game.ripples.push({ x, y, r: 6, alpha: 0.7 });
}

function startCast() {
  game.state = 'casting';
  game.castPower = 0;
  sounds.ensure();
  sounds.startAmbient();
}

function releaseCast() {
  const power = 0.25 + game.castPower * 0.75;
  const reach = 260 + power * 560 * rod().power;
  game.bobberX = clamp(360 + reach, 380, 1180);
  game.bobberY = WATER_Y + 60 + (1 - power) * 60;
  game.state = 'waiting';
  game.biteTimer = world.biteDelay(bait());
  game.fish = world.nextFish(bait());
  world.casts += 1;
  sounds.cast();
  setTimeout(() => sounds.splash(), 320);
  setTimeout(() => addRipple(game.bobberX, game.bobberY), 340);
}

function setHook() {
  game.state = 'fight';
  game.tension = 20;
  game.fish.distance = 150;
  game.fish.x = 0;
  sounds.bite();
}

function loseFish(reason) {
  world.recordLoss();
  game.fish = null;
  game.state = 'idle';
  game.tension = 0;
  sounds.snap();
  shop.say(reason === 'snap' ? 'The line snapped! Too much tension.' : 'It got away… the line went slack too long.');
}

function landFish() {
  const entry = world.recordCatch(game.fish);
  entry.color = game.fish.spec.color;
  entry.belly = game.fish.spec.belly;
  game.caughtEntry = entry;
  game.fish = null;
  game.state = 'caught';
  game.tension = 0;
  sounds.catchChime();
  if (world.dayOver) {
    // A beat on the catch banner, then dusk.
    setTimeout(() => { if (game.state === 'caught') game.state = 'dayend'; }, 2600);
  }
}

function resetDay() {
  const seed = Date.now() % 2147483647;
  const fresh = new World(seed);
  world.phaseIndex = fresh.phaseIndex;
  world.coins = fresh.coins;
  world.caught = fresh.caught;
  world.soldValue = fresh.soldValue;
  world.lost = fresh.lost;
  world.casts = fresh.casts;
  world.dayOver = fresh.dayOver;
  world.spot = fresh.spot;
  game.state = 'idle';
  game.caughtEntry = null;
  shop.close();
}

// ---- screenshot states: the same code paths, frozen mid-play ----
function applyShot() {
  if (!SHOT) return;
  game.state = 'idle';
  if (SHOT === 'title') { game.state = 'title'; return; }
  if (SHOT === 'cast') {
    game.state = 'casting';
    game.castPower = 0.8;
    game.rodTip = rodTipFor(0.8);
    return;
  }
  if (SHOT === 'bite' || SHOT === 'catch') {
    // A real fish, hooked, mid-fight — or just landed.
    game.fish = world.nextFish(bait());
    game.fish.distance = 90;
    game.fish.x = 60;
    game.fish.depth = 0.3;
    game.bobberX = 820;
    game.bobberY = WATER_Y + 90;
    if (SHOT === 'bite') {
      game.state = 'fight';
      game.tension = 62;
      game.fish.runDir = 1;
      game.fish.runStrength = 0.8;
    } else {
      const entry = world.recordCatch(game.fish);
      entry.color = game.fish.spec.color;
      entry.belly = game.fish.spec.belly;
      game.caughtEntry = entry;
      game.fish = null;
      game.state = 'caught';
      // A fuller log for the catch shot.
      const second = world.nextFish(bait());
      world.recordCatch(second);
    }
    return;
  }
  if (SHOT === 'shop') {
    // A day with catches in the creel, so the log and the shop mean something.
    for (let i = 0; i < 3; i++) {
      const f = world.nextFish(bait());
      world.recordCatch(f);
    }
    world.coins = 186;
    shop.open = true;
    game.state = 'idle';
  }
}

// Exposed for play-testing and debugging only: the live state, read-only.
window.__stillwater = { game, world, shop };

applyShot();

// ---- spot buttons and shop clicks (canvas hit-testing) ----
function spotButtons() {
  return SPOTS.map((s, i) => ({ spot: s, x: 980 + i * 0 + 0, y: 0, w: 0, h: 0, i }));
}

function handleClick() {
  sounds.ensure();
  if (game.state === 'title') {
    game.state = 'idle';
    sounds.startAmbient();
    return;
  }
  if (game.state === 'dayend') {
    resetDay();
    return;
  }
  if (shop.open) {
    const panel = { x: 290, y: 90, w: 700, h: 540 };
    // Rods
    for (let i = 0; i < RODS.length; i++) {
      const yy = panel.y + 66 + 8 + (i + 1) * 30 - 14;
      if (input.inside(panel.x + 16, yy, panel.w - 32, 28)) { shop.buyRod(RODS[i].id); return; }
    }
    const baitTop = panel.y + 66 + 8 + RODS.length * 30 + 22 + 8;
    for (let i = 0; i < BAITS.length; i++) {
      const yy = baitTop + (i + 1) * 30 - 14;
      if (input.inside(panel.x + 16, yy, panel.w - 32, 28)) { shop.buyBait(BAITS[i].id); return; }
    }
    const sellY = baitTop + BAITS.length * 30 + 44;
    if (input.inside(panel.x + 60, sellY, panel.w - 120, 40)) { shop.sellCreel(); return; }
    if (input.inside(panel.x + 60, sellY + 54, panel.w - 120, 36)) { shop.close(); return; }
    return;
  }
  if (game.state === 'caught') {
    game.state = 'idle';
    return;
  }
  // Spot picker: three small buttons under the HUD, right side.
  for (let i = 0; i < SPOTS.length; i++) {
    const bx = 880 + i * 130;
    if (game.state === 'idle' && input.inside(bx, 84, 120, 30)) {
      world.setSpot(SPOTS[i].id);
      sounds.plip();
      return;
    }
  }
  // Shop button
  if (input.inside(1140, 84, 120, 30)) {
    shop.toggle();
    return;
  }
  // Log button
  if (input.inside(1140, 122, 120, 30)) {
    game.logOpen = !game.logOpen;
    sounds.plip();
    return;
  }
  if (game.state === 'idle') {
    startCast();
    return;
  }
  if (game.state === 'waiting') {
    // A click while waiting does nothing unless the fish is biting.
    if (game.biteWindow > 0) setHook();
    return;
  }
  if (game.state === 'bite') {
    setHook();
  }
}

// ---- per-frame update ----
function update(dt) {
  game.t += dt;
  world.wavePhase += dt;
  shop.update(dt);
  for (const r of game.ripples) { r.r += dt * 26; r.alpha -= dt * 0.9; }
  game.ripples = game.ripples.filter((r) => r.alpha > 0);

  if (input.keyPressed.has('KeyS')) shop.toggle();
  if (input.keyPressed.has('KeyM')) sounds.toggleMute();
  if (input.keyPressed.has('KeyL')) game.logOpen = !game.logOpen;

  if (input.clicked) handleClick();

  if (game.state === 'casting') {
    if (input.down || input.spaceDown) {
      game.castPower = clamp(game.castPower + dt * 0.9, 0, 1);
    } else if (game.castPower > 0) {
      releaseCast();
    }
    game.rodTip = rodTipFor(game.castPower);
  } else {
    game.rodTip = rodTipFor(game.state === 'fight' ? 0.4 : 0);
  }

  if (game.state === 'waiting' && game.fish) {
    game.biteTimer -= dt;
    if (game.biteTimer <= 0 && game.biteWindow <= 0) {
      game.state = 'bite';
      game.biteWindow = 1.4;
      addRipple(game.bobberX, game.bobberY);
      sounds.bite();
    }
  }
  if (game.state === 'bite') {
    game.biteWindow -= dt;
    if (game.biteWindow <= 0) {
      // Missed it: the fish takes the bait and goes.
      game.fish = null;
      game.state = 'idle';
      shop.say('Too slow — it took the bait and vanished.');
    }
  }

  if (game.state === 'fight' && game.fish) {
    const reeling = input.reeling;
    game.fish.update(dt, reeling, rod());
    game.tension = clamp(game.tension + game.fish.tensionDelta(dt, reeling, rod()), 0, 130);
    if (reeling) {
      game.reelSoundTimer -= dt;
      if (game.reelSoundTimer <= 0) {
        sounds.reelTick();
        game.reelSoundTimer = 0.09;
      }
    }
    if (game.tension >= 100 * rod().strength) {
      loseFish('snap');
    } else if (game.fish.escaped) {
      loseFish('escape');
    } else if (game.fish.landed) {
      landFish();
    }
  }

  input.endFrame();
}

// ---- per-frame draw ----
function draw() {
  const t = game.t;
  render.drawSky(world.phase, t);
  render.drawWater(world.phase, t, world.spot);
  // Ripples
  for (const r of game.ripples) render.drawRipple(ctx, r.x, r.y, r.r, Math.max(0, r.alpha));

  // The line and bobber / fish, by state.
  const tip = game.rodTip;
  if (game.state === 'casting') {
    render.drawAngler(ctx, tip, game.castPower, 'casting');
    // A ghost arc showing where the cast will land.
    const power = 0.25 + game.castPower * 0.75;
    const reach = 260 + power * 560 * rod().power;
    const lx = clamp(360 + reach, 380, 1180);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(lx, WATER_Y + 60 + (1 - power) * 60, 5, 0, Math.PI * 2);
    ctx.fill();
    render.drawLine(ctx, tip, { x: lx, y: WATER_Y + 40 }, 30);
    // Power bar
    ctx.fillStyle = 'rgba(16,28,34,0.72)';
    ctx.fillRect(500, 660, 280, 16);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(500, 660, 280 * game.castPower, 16);
    render.drawHint('Hold to charge the cast — release to throw. Further out, deeper fish.');
  } else {
    render.drawAngler(ctx, tip, game.castPower, game.state);
    if (game.state === 'waiting' || game.state === 'bite') {
      const bob = Math.sin(t * 2.2) * 3;
      render.drawLine(ctx, tip, { x: game.bobberX, y: game.bobberY + bob }, 26);
      render.drawBobber(ctx, game.bobberX, game.bobberY, bob, game.state === 'bite');
      if (game.state === 'bite') render.drawBiteAlert(ctx, t);
      else render.drawHint('Watch the bobber… when it dips and the water rings, click to set the hook.');
    }
    if (game.state === 'fight' && game.fish) {
      const fx = game.bobberX + game.fish.x;
      const fy = game.bobberY + game.fish.y;
      // The fish under the surface, on the end of the line.
      render.drawLine(ctx, tip, { x: fx, y: fy }, game.tension > 60 ? 2 : 18);
      if (game.fish.splash > 0) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(fx + (i - 2.5) * 8, fy - 14 - Math.abs(i - 2.5) * 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 0.9;
      drawFishShape(ctx, fx, fy, 90 + game.fish.weightKg * 12, game.fish.spec.color, game.fish.spec.belly, t * 9, game.fish.x < 0);
      ctx.globalAlpha = 1;
      render.drawTension(ctx, game.tension, rod().strength);
      render.drawHint(`A ${game.fish.label} is on! Reel when it rests, ease off when it runs.`);
    }
  }

  render.drawHud(ctx, world, game.state);

  // Spot picker + shop/log buttons (idle only, so they never cover the fight).
  if (game.state === 'idle' && !shop.open) {
    for (let i = 0; i < SPOTS.length; i++) {
      const bx = 880 + i * 130;
      const active = world.spot.id === SPOTS[i].id;
      ctx.fillStyle = active ? 'rgba(255,215,106,0.85)' : 'rgba(16,28,34,0.66)';
      ctx.beginPath();
      ctx.roundRect(bx, 84, 120, 30, 8);
      ctx.fill();
      ctx.fillStyle = active ? '#22303a' : '#e8f2ee';
      ctx.font = "700 14px Georgia, serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(SPOTS[i].name, bx + 60, 100);
    }
    ctx.fillStyle = 'rgba(16,28,34,0.66)';
    ctx.beginPath(); ctx.roundRect(1140, 84, 120, 30, 8); ctx.fill();
    ctx.beginPath(); ctx.roundRect(1140, 122, 120, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = "700 14px Georgia, serif";
    ctx.textAlign = 'center';
    ctx.fillText('Tackle Shop (S)', 1200, 100);
    ctx.fillText("Today's Log (L)", 1200, 138);
    if (game.state === 'idle') render.drawHint('Click the water to cast · pick a spot above · S opens the shop');
  }

  if (game.logOpen && !shop.open) {
    render.drawLog(ctx, world, 930, 170, 330, 240);
  }
  if (shop.open) {
    const rects = {
      panel: { x: 290, y: 90, w: 700, h: 540 },
      rods: RODS.map((r) => ({ ...r })),
      baits: BAITS.map((b) => ({ ...b })),
      sell: { x: 350, y: 0, w: 580, h: 40 },
      close: { x: 350, y: 0, w: 580, h: 36 },
    };
    render.drawShop(ctx, world, shop, rects);
  }
  if (game.state === 'caught' && game.caughtEntry) {
    render.drawCatchBanner(ctx, game.caughtEntry, world.catchCount);
  }
  if (game.state === 'title') render.drawTitle(ctx, t);
  if (game.state === 'dayend') render.drawDayEnd(ctx, world);
}

// ---- main loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else {
    // Frozen screenshot states still animate the water gently.
    game.t += dt;
    world.wavePhase += dt;
    input.endFrame();
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
