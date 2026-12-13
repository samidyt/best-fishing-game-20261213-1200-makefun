// Stillwater Days — everything the eye sees. One canvas, drawn by hand:
// sky and water that carry the time of day, the angler and his rod, the line,
// the bobber, the fish under the surface, and the panels for the log, the shop
// and the catch. No images: every pixel is code.

import { CANVAS_H, CANVAS_W, WATER_Y } from './config.js';
import { clamp, lerp } from './random.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// A side-view fish, drawn from its species colours. wag makes the tail sway.
export function drawFishShape(ctx, x, y, len, color, belly, wag, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const h = len * 0.32;
  // Body
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.28, -h * 0.55);
  ctx.quadraticCurveTo(len * 0.48, 0, len * 0.28, h * 0.55);
  ctx.quadraticCurveTo(-len * 0.1, h, -len / 2, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // Belly
  ctx.beginPath();
  ctx.moveTo(-len * 0.28, h * 0.28);
  ctx.quadraticCurveTo(0, h * 0.85, len * 0.3, h * 0.3);
  ctx.quadraticCurveTo(0, h * 0.45, -len * 0.28, h * 0.28);
  ctx.closePath();
  ctx.fillStyle = belly;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Tail, wagging
  const wagY = Math.sin(wag) * len * 0.12;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.lineTo(-len * 0.72, -h * 0.7 + wagY);
  ctx.lineTo(-len * 0.62, wagY * 0.5);
  ctx.lineTo(-len * 0.72, h * 0.7 + wagY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -h * 0.55);
  ctx.quadraticCurveTo(len * 0.1, -h * 1.15, len * 0.25, -h * 0.5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Eye
  ctx.beginPath();
  ctx.arc(len * 0.32, -h * 0.12, len * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a1a';
  ctx.fill();
  ctx.restore();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  drawSky(phase, t) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    g.addColorStop(0, phase.skyTop);
    g.addColorStop(0.55, phase.skyMid);
    g.addColorStop(1, phase.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_W, WATER_Y);
    // Sun or moon
    const sunX = 980;
    const sunY = WATER_Y - phase.sun * 300;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
    glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fillStyle = phase.id === 'dusk' || phase.id === 'dawn' ? '#f2b06a' : '#fff3c8';
    ctx.fill();
    // Drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + t * (6 + i * 2)) % (CANVAS_W + 240)) - 120;
      const cy = 70 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant treeline
    ctx.fillStyle = '#3d5a3a';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= CANVAS_W; x += 40) {
      const h = 18 + Math.sin(x * 0.02 + 3) * 10;
      ctx.lineTo(x, WATER_Y - h);
    }
    ctx.lineTo(CANVAS_W, WATER_Y);
    ctx.closePath();
    ctx.fill();
    // Sun path shimmer on the water's edge
    ctx.fillStyle = 'rgba(255, 230, 170, 0.25)';
    ctx.beginPath();
    ctx.moveTo(sunX - 90, WATER_Y);
    ctx.lineTo(sunX + 90, WATER_Y);
    ctx.lineTo(sunX + 40, WATER_Y + 26);
    ctx.lineTo(sunX - 40, WATER_Y + 26);
    ctx.closePath();
    ctx.fill();
  }

  drawWater(phase, t, spot) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS_H);
    g.addColorStop(0, '#4a7d8c');
    g.addColorStop(0.5, '#2e5a6a');
    g.addColorStop(1, '#1d3d4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);
    // Moving wave lines
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = WATER_Y + 34 + row * 48;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_W; x += 16) {
        const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 1.7) * 4;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Spot dressing: reeds on the left, pier planks on the right.
    if (spot.id === 'reeds' || spot.id === 'hollow') this._drawReeds(t);
    if (spot.id === 'pier') this._drawPier(t);
    if (spot.id === 'hollow') this._drawDeepShade();
  }

  _drawReeds(t) {
    const ctx = this.ctx;
    for (let i = 0; i < 14; i++) {
      const x = 30 + i * 26 + Math.sin(i * 7) * 8;
      const sway = Math.sin(t * 0.8 + i) * 6;
      const h = 90 + (i % 4) * 26;
      ctx.strokeStyle = '#4a6a2e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, CANVAS_H);
      ctx.quadraticCurveTo(x + sway * 0.5, CANVAS_H - h * 0.6, x + sway, CANVAS_H - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#6a4a2e';
        ctx.beginPath();
        ctx.ellipse(x + sway, CANVAS_H - h - 8, 5, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawPier(t) {
    const ctx = this.ctx;
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(1050, WATER_Y - 40, 230, 26);
    ctx.fillStyle = '#6e4f30';
    for (let i = 0; i < 6; i++) ctx.fillRect(1060 + i * 38, WATER_Y - 52, 30, 14);
    ctx.fillStyle = '#4a3420';
    for (const px of [1080, 1180, 1250]) {
      ctx.fillRect(px, WATER_Y - 14, 14, CANVAS_H - WATER_Y + 14);
    }
    // Pier shadow on the water
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(1160, WATER_Y + 60, 130, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    void t;
  }

  _drawDeepShade() {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(880, 560, 40, 880, 560, 320);
    g.addColorStop(0, 'rgba(6,20,28,0.55)');
    g.addColorStop(1, 'rgba(6,20,28,0)');
    ctx.fillStyle = g;
    ctx.fillRect(560, WATER_Y, 640, CANVAS_H - WATER_Y);
  }

  drawRipple(ctx, x, y, radius, alpha) {
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The angler stands on the near bank at the left; the rod reaches out.
  drawAngler(ctx, rodTip, castPower, state) {
    const bx = 150;
    const by = CANVAS_H - 8;
    // Bank
    ctx.fillStyle = '#6a5a38';
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_H);
    ctx.lineTo(0, WATER_Y + 190);
    ctx.quadraticCurveTo(180, WATER_Y + 150, 330, WATER_Y + 205);
    ctx.lineTo(330, CANVAS_H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d8a4a';
    ctx.beginPath();
    ctx.ellipse(160, WATER_Y + 185, 170, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Angler: simple, warm figure with a hat
    ctx.fillStyle = '#3a4a6a';
    ctx.beginPath();
    ctx.moveTo(bx - 16, by);
    ctx.lineTo(bx - 12, by - 96);
    ctx.quadraticCurveTo(bx, by - 112, bx + 12, by - 96);
    ctx.lineTo(bx + 16, by);
    ctx.closePath();
    ctx.fill();
    // Head + hat
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(bx + 2, by - 118, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath();
    ctx.ellipse(bx + 2, by - 128, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 8, by - 142, 20, 14);
    // Arm toward the rod
    ctx.strokeStyle = '#3a4a6a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 6, by - 88);
    ctx.lineTo(bx + 44, by - 128);
    ctx.stroke();
    // Rod: from the hands, angled up and out; power bends it while casting.
    const gripX = bx + 44;
    const gripY = by - 128;
    const bend = state === 'casting' ? castPower * 26 : state === 'fight' ? 14 : 4;
    ctx.strokeStyle = '#7a4a26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gripX, gripY);
    ctx.quadraticCurveTo(
      gripX + (rodTip.x - gripX) * 0.5, gripY + (rodTip.y - gripY) * 0.5 + bend,
      rodTip.x, rodTip.y,
    );
    ctx.stroke();
    // Reel
    ctx.fillStyle = '#c8c8c8';
    ctx.beginPath();
    ctx.arc(gripX + 18, gripY + 16, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // The line: a sagging curve from the rod tip to the bobber or the fish.
  drawLine(ctx, tip, end, slack) {
    const midX = (tip.x + end.x) / 2;
    const midY = Math.min(tip.y, end.y) + Math.abs(end.x - tip.x) * 0.08 + slack;
    ctx.strokeStyle = 'rgba(240,240,220,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }

  drawBobber(ctx, x, y, bobbing, biting) {
    const dip = biting ? 10 : 0;
    ctx.save();
    ctx.translate(x, y + bobbing + dip);
    ctx.fillStyle = '#d83a2e';
    ctx.beginPath();
    ctx.arc(0, -6, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.arc(0, 2, 8, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#d83a2e';
    ctx.fillRect(-1.5, -18, 3, 12);
    ctx.restore();
  }

  // Top bar: time, spot, coins, creel, day worth.
  drawHud(ctx, world, state) {
    ctx.fillStyle = 'rgba(16, 28, 34, 0.72)';
    roundRect(ctx, 12, 12, CANVAS_W - 24, 52, 12);
    ctx.fill();
    text(ctx, 'STILLWATER DAYS', 28, 38, 22, '#f2e2b0', 'left', '700');
    text(ctx, `${world.phase.label}  ·  ${world.phase.start}`, 300, 38, 17, '#cfe0d8');
    text(ctx, world.spot.name, 480, 38, 17, '#cfe0d8');
    text(ctx, `Coins  ${world.coins}`, 700, 38, 17, '#ffd76a', 'left', '700');
    text(ctx, `Creel  ${world.caught.length} fish`, 850, 38, 17, '#e8f2ee');
    text(ctx, `Day's worth  ${world.dayWorth} coins`, 1010, 38, 17, '#ffd76a', 'left', '700');
  }

  drawHint(str) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(16, 28, 34, 0.66)';
    roundRect(ctx, 320, CANVAS_H - 46, 640, 34, 10);
    ctx.fill();
    text(ctx, str, 640, CANVAS_H - 28, 16, '#f2f2f2', 'center');
  }

  // Tension gauge while fighting.
  drawTension(ctx, tension, rodStrength) {
    const x = 440;
    const y = 96;
    const w = 400;
    const h = 22;
    const limit = 100 * rodStrength;
    ctx.fillStyle = 'rgba(16,28,34,0.72)';
    roundRect(ctx, x - 10, y - 8, w + 20, h + 30, 10);
    ctx.fill();
    text(ctx, 'LINE TENSION', x, y + 2, 13, '#cfe0d8', 'left', '700');
    ctx.fillStyle = '#22303a';
    roundRect(ctx, x + 130, y - 4, w - 130, 14, 7);
    ctx.fill();
    const frac = clamp(tension / 100, 0, 1);
    const col = tension > limit * 0.92 ? '#e83a2e' : tension > limit * 0.7 ? '#f2a83a' : '#5ec96a';
    ctx.fillStyle = col;
    roundRect(ctx, x + 130, y - 4, (w - 130) * frac, 14, 7);
    ctx.fill();
    // The rod's safe limit marker
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 130 + (w - 130) * rodStrength - 1, y - 6, 2, 18);
    text(ctx, tension > limit * 0.92 ? 'EASE OFF!' : 'reel steady', x + w - 8, y + 2, 13, '#fff', 'right', '700');
  }

  // The catch banner: species, weight, value, running count.
  drawCatchBanner(ctx, entry, count) {
    ctx.fillStyle = 'rgba(16, 28, 34, 0.82)';
    roundRect(ctx, 390, 150, 500, 262, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    roundRect(ctx, 390, 150, 500, 262, 16);
    ctx.stroke();
    text(ctx, 'CAUGHT!', 640, 188, 30, '#ffd76a', 'center', '700');
    drawFishShape(ctx, 640, 250, 150, entry.color, entry.belly, 1.2);
    text(ctx, entry.name, 640, 306, 26, '#fff', 'center', '700');
    text(ctx, `${entry.weightKg.toFixed(2)} kg  ·  worth ${entry.value} coins`, 640, 336, 18, '#cfe0d8', 'center');
    text(ctx, `${entry.phase} at ${entry.spot} — catch #${count} of the day`, 640, 362, 15, '#9fb8ac', 'center');
    text(ctx, 'Click to keep fishing', 640, 402, 15, '#ffd76a', 'center');
  }

  // The log: every catch of the day, and what the day is worth.
  drawLog(ctx, world, x, y, w, h) {
    ctx.fillStyle = 'rgba(16, 28, 34, 0.78)';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    text(ctx, "TODAY'S LOG", x + 16, y + 24, 16, '#ffd76a', 'left', '700');
    if (world.caught.length === 0) {
      text(ctx, 'No fish yet. The water is waiting.', x + 16, y + 56, 15, '#cfe0d8');
    } else {
      world.caught.slice(-6).forEach((c, i) => {
        const yy = y + 52 + i * 24;
        text(ctx, `${i + 1}. ${c.name}`, x + 16, yy, 15, '#e8f2ee');
        text(ctx, `${c.weightKg.toFixed(2)} kg — ${c.value} coins`, x + w - 16, yy, 15, '#ffd76a', 'right');
      });
    }
    const ly = y + h - 34;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 16, ly - 14);
    ctx.lineTo(x + w - 16, ly - 14);
    ctx.stroke();
    text(ctx, `Creel worth: ${world.creelValue} coins`, x + 16, ly + 4, 15, '#fff', 'left', '700');
    text(ctx, `Day's worth: ${world.dayWorth} coins`, x + w - 16, ly + 4, 15, '#ffd76a', 'right', '700');
  }

  // The shop panel: rods, bait, sell.
  drawShop(ctx, world, shop, rects) {
    const { x, y, w, h } = rects.panel;
    ctx.fillStyle = 'rgba(12, 22, 28, 0.92)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
    text(ctx, 'THE TACKLE SHOP', x + 24, y + 32, 22, '#ffd76a', 'left', '700');
    text(ctx, `Your coins: ${world.coins}`, x + w - 24, y + 32, 18, '#fff', 'right', '700');
    let yy = y + 66;
    text(ctx, 'RODS', x + 24, yy, 15, '#9fb8ac', 'left', '700');
    yy += 8;
    for (const rod of rects.rods) {
      yy += 30;
      const owned = world.rodId === rod.id;
      ctx.fillStyle = owned ? 'rgba(255,215,106,0.16)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x + 16, yy - 14, w - 32, 28, 8);
      ctx.fill();
      text(ctx, rod.name, x + 28, yy, 16, '#fff');
      text(ctx, rod.blurb, x + 220, yy, 13, '#9fb8ac');
      text(ctx, owned ? 'IN HAND' : rod.price === 0 ? 'FREE' : `${rod.price} coins`, x + w - 28, yy, 15, owned ? '#ffd76a' : '#fff', 'right', '700');
      rod._y = yy;
    }
    yy += 22;
    text(ctx, 'BAIT', x + 24, yy, 15, '#9fb8ac', 'left', '700');
    yy += 8;
    for (const bait of rects.baits) {
      yy += 30;
      const owned = world.baitId === bait.id;
      ctx.fillStyle = owned ? 'rgba(255,215,106,0.16)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x + 16, yy - 14, w - 32, 28, 8);
      ctx.fill();
      text(ctx, bait.name, x + 28, yy, 16, '#fff');
      text(ctx, bait.blurb, x + 220, yy, 13, '#9fb8ac');
      text(ctx, owned ? 'ON HOOK' : bait.price === 0 ? 'FREE' : `${bait.price} coins`, x + w - 28, yy, 15, owned ? '#ffd76a' : '#fff', 'right', '700');
      bait._y = yy;
    }
    yy += 44;
    // Sell button
    const sell = rects.sell;
    sell.y = yy;
    ctx.fillStyle = world.caught.length === 0 ? '#4a5a62' : '#2e8a4a';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
    ctx.fill();
    text(ctx, `SELL CREEL — ${world.creelValue} coins (${world.caught.length} fish)`, sell.x + sell.w / 2, sell.y + sell.h / 2, 17, '#fff', 'center', '700');
    yy += sell.h + 14;
    const close = rects.close;
    close.y = yy;
    ctx.fillStyle = '#5a6a72';
    roundRect(ctx, close.x, close.y, close.w, close.h, 10);
    ctx.fill();
    text(ctx, 'BACK TO THE WATER', close.x + close.w / 2, close.y + close.h / 2, 15, '#fff', 'center', '700');
    if (shop.messageTimer > 0 && shop.message) {
      text(ctx, shop.message, x + w / 2, y + h - 22, 15, '#ffd76a', 'center');
    }
  }

  drawTitle(ctx, t) {
    ctx.fillStyle = 'rgba(10, 20, 26, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'STILLWATER DAYS', 640, 250, 64, '#f2e2b0', 'center', '700');
    text(ctx, 'a quiet day of fishing', 640, 306, 24, '#e8f2ee', 'center');
    text(ctx, 'Cast. Wait. Read the bite. Bring it in — and see what the day was worth.', 640, 352, 18, '#cfe0d8', 'center');
    const pulse = 0.7 + Math.sin(t * 3) * 0.3;
    ctx.globalAlpha = pulse;
    text(ctx, 'Click anywhere to start the day', 640, 430, 20, '#ffd76a', 'center', '700');
    ctx.globalAlpha = 1;
    text(ctx, 'Mouse to cast and reel · Space also reels · S opens the tackle shop · M mutes', 640, 480, 15, '#9fb8ac', 'center');
  }

  drawDayEnd(ctx, world) {
    ctx.fillStyle = 'rgba(10, 20, 26, 0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'DUSK ON STILLWATER', 640, 190, 44, '#f2e2b0', 'center', '700');
    text(ctx, 'The light goes. The lake keeps your secrets.', 640, 238, 19, '#e8f2ee', 'center');
    text(ctx, `Fish caught: ${world.caught.length + (world.soldValue > 0 ? ' (creel sold)' : '')}`, 640, 310, 20, '#fff', 'center');
    text(ctx, `Fish lost: ${world.lost}`, 640, 344, 20, '#fff', 'center');
    text(ctx, `What the day was worth: ${world.dayWorth} coins`, 640, 392, 24, '#ffd76a', 'center', '700');
    text(ctx, 'Click to fish another day', 640, 470, 18, '#ffd76a', 'center');
  }

  drawBiteAlert(ctx, t) {
    const scale = 1 + Math.sin(t * 10) * 0.08;
    ctx.save();
    ctx.translate(640, 200);
    ctx.scale(scale, scale);
    text(ctx, 'BITE!', 0, 0, 54, '#ffd76a', 'center', '700');
    ctx.restore();
    text(ctx, 'Click NOW to set the hook!', 640, 250, 20, '#fff', 'center', '700');
  }
}
