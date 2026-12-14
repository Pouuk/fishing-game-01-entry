// Mistfall River scenery: a dawn alpine river under layered mountains.
// Sky, light and water colour follow the clock; mist and rain follow the
// weather. Everything is drawn in a 1280x800 design space.

import { blend, shade } from './fish-art.js';
import { makeRng } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WATERLINE = 472;

// Sky palettes per phase of day: [zenith, horizon, sun, mountainFar, mountainNear, water, waterDeep]
const PALETTES = {
  dawn: ['#7fb6c9', '#f6c98b', '#ffb25e', '#5d8a96', '#33565e', '#2e6f74', '#14424a'],
  day: ['#8fd0e8', '#dff3ee', '#fff3c4', '#7fa8b4', '#456e72', '#2f7f86', '#17505a'],
  dusk: ['#5d6fa8', '#f2a56b', '#ff8c42', '#4d5f7d', '#2c3e52', '#2a5d6b', '#12333f'],
  night: ['#16283f', '#33506b', '#e8eef2', '#24384c', '#16242f', '#1b4250', '#0b2530'],
};

export function paletteFor(phase) {
  return PALETTES[phase] || PALETTES.dawn;
}

function ridge(ctx, baseY, amp, seed, color) {
  const rng = makeRng(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, WATERLINE + 4);
  let x = -40;
  let y = baseY;
  while (x < VIEW_W + 40) {
    const step = 90 + rng() * 150;
    const peakY = baseY - rng() * amp;
    ctx.lineTo(x + step * 0.5, peakY);
    ctx.lineTo(x + step, baseY - rng() * amp * 0.35);
    x += step;
    y = peakY;
  }
  void y;
  ctx.lineTo(VIEW_W + 40, WATERLINE + 4);
  ctx.closePath();
  ctx.fill();
}

function snowCaps(ctx, baseY, amp, seed) {
  const rng = makeRng(seed);
  ctx.fillStyle = 'rgba(248,252,252,0.92)';
  let x = -40;
  while (x < VIEW_W + 40) {
    const step = 90 + rng() * 150;
    const peakY = baseY - rng() * amp;
    const valleyY = baseY - rng() * amp * 0.35;
    if (peakY < baseY - amp * 0.55) {
      const w = step * 0.20;
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5 - w, peakY + amp * 0.16);
      ctx.lineTo(x + step * 0.5, peakY);
      ctx.lineTo(x + step * 0.5 + w, peakY + amp * 0.16);
      ctx.lineTo(x + step * 0.5 + w * 0.4, peakY + amp * 0.10);
      ctx.lineTo(x + step * 0.5, peakY + amp * 0.19);
      ctx.lineTo(x + step * 0.5 - w * 0.4, peakY + amp * 0.10);
      ctx.closePath();
      ctx.fill();
    }
    void valleyY;
    x += step;
  }
}

function pineForest(ctx, baseY, seed, color, scale) {
  const rng = makeRng(seed);
  ctx.fillStyle = color;
  for (let x = -20; x < VIEW_W + 20; x += 14 + rng() * 22) {
    const h = (34 + rng() * 52) * scale;
    const w = h * 0.34;
    const y = baseY + rng() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w / 2, y - h * 0.45);
    ctx.lineTo(x + w * 0.28, y - h * 0.45);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x - w / 2, y);
    ctx.lineTo(x - w * 0.28, y - h * 0.45);
    ctx.lineTo(x - w / 2, y - h * 0.45);
    ctx.closePath();
    ctx.fill();
  }
}

function waterfall(ctx, time, alpha) {
  // The falls that feed the pool, far right between the ridges: a tapered
  // ribbon of white water, wider and foamy where it lands.
  const x = 1052;
  const top = 292;
  ctx.save();
  ctx.globalAlpha = alpha * 0.82;
  const grad = ctx.createLinearGradient(0, top, 0, WATERLINE);
  grad.addColorStop(0, 'rgba(240,250,252,0.85)');
  grad.addColorStop(1, 'rgba(200,232,238,0.40)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 7, top);
  ctx.quadraticCurveTo(x - 9, 392, x - 17, WATERLINE);
  ctx.lineTo(x + 19, WATERLINE);
  ctx.quadraticCurveTo(x + 9, 392, x + 7, top);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const off = ((time * 130 + i * 52) % 180);
    ctx.beginPath();
    ctx.moveTo(x - 6 + i * 4.4, top + off);
    ctx.lineTo(x - 8 + i * 4.4, top + off + 30);
    ctx.stroke();
  }
  // Foam where it lands.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 7; i++) {
    const fx = x - 26 + i * 9 + Math.sin(time * 2.4 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.ellipse(fx, WATERLINE + 4 + (i % 3) * 3, 9, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function mistBands(ctx, time, density) {
  if (density <= 0.02) return;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const y = 330 + i * 34;
    const drift = Math.sin(time * 0.07 + i * 1.9) * 60;
    const grad = ctx.createLinearGradient(0, y - 26, 0, y + 26);
    grad.addColorStop(0, 'rgba(244,250,248,0)');
    grad.addColorStop(0.5, `rgba(244,250,248,${0.34 * density})`);
    grad.addColorStop(1, 'rgba(244,250,248,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(VIEW_W / 2 + drift, y, VIEW_W * 0.72, 27, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function waterSurface(ctx, time, palette, weather) {
  const grad = ctx.createLinearGradient(0, WATERLINE, 0, VIEW_H);
  grad.addColorStop(0, palette[5]);
  grad.addColorStop(0.35, blend(palette[5], palette[6], 0.55));
  grad.addColorStop(1, palette[6]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATERLINE, VIEW_W, VIEW_H - WATERLINE);

  // Sun glitter path.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = palette[2];
  const rng = makeRng(4242);
  for (let i = 0; i < 46; i++) {
    const y = WATERLINE + 8 + rng() * 190;
    const spread = 26 + (y - WATERLINE) * 0.55;
    const x = 880 + (rng() - 0.5) * spread * 2 + Math.sin(time * 1.6 + i) * 7;
    const w = 14 + rng() * 42 * (1 - (y - WATERLINE) / 260);
    ctx.globalAlpha = 0.10 + rng() * 0.30 * (1 - (y - WATERLINE) / 240);
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Drifting ripple strokes.
  ctx.strokeStyle = 'rgba(230,248,246,0.28)';
  ctx.lineWidth = 1.6;
  const rng2 = makeRng(777);
  for (let i = 0; i < 34; i++) {
    const y = WATERLINE + 14 + rng2() * 300;
    const x = ((rng2() * (VIEW_W + 200) + time * (9 + (y - WATERLINE) * 0.05)) % (VIEW_W + 200)) - 100;
    const w = 22 + rng2() * 54;
    ctx.globalAlpha = 0.10 + rng2() * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 2.4, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (weather.rain > 0) {
    ctx.strokeStyle = 'rgba(220,240,248,0.55)';
    ctx.lineWidth = 1.4;
    const rng3 = makeRng(99);
    for (let i = 0; i < 90; i++) {
      const x = (rng3() * VIEW_W + time * 260) % VIEW_W;
      const y = (rng3() * VIEW_H + time * 620) % VIEW_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
      ctx.stroke();
    }
    // Rain rings on the surface.
    ctx.strokeStyle = 'rgba(235,250,248,0.5)';
    for (let i = 0; i < 26; i++) {
      const cycle = (time * 0.9 + rng3()) % 1;
      const x = rng3() * VIEW_W;
      const y = WATERLINE + 16 + rng3() * 260;
      ctx.globalAlpha = (1 - cycle) * 0.55;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + cycle * 15, 1.6 + cycle * 4.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function riverbed(ctx, time) {
  // Rocks and weed beds under the surface, darker with depth.
  const rng = makeRng(31337);
  ctx.fillStyle = 'rgba(8,34,40,0.55)';
  for (let i = 0; i < 12; i++) {
    const x = rng() * VIEW_W;
    const y = 700 + rng() * 92;
    const w = 60 + rng() * 150;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 17 + rng() * 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,120,96,0.65)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 30 + rng() * (VIEW_W - 60);
    const baseY = 792;
    const h = 42 + rng() * 86;
    const sway = Math.sin(time * 0.9 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
    ctx.stroke();
  }
}

// Full backdrop. weather is the WEATHERS entry; phase from phaseOfDay().
export function drawScene(ctx, time, phase, weather) {
  const palette = paletteFor(phase);
  const sky = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  sky.addColorStop(0, palette[0]);
  sky.addColorStop(0.72, blend(palette[0], palette[1], 0.72));
  sky.addColorStop(1, palette[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, WATERLINE + 2);

  // Sun (or moon at night) low over the falls.
  const sunX = 880;
  const sunY = phase === 'night' ? 120 : phase === 'day' ? 110 : 356;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  glow.addColorStop(0, palette[2]);
  glow.addColorStop(0.24, 'rgba(255,190,110,0.38)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = phase === 'night' ? '#eef3f6' : '#fff2cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, phase === 'night' ? 27 : 40, 0, Math.PI * 2);
  ctx.fill();
  if (phase === 'night') {
    ctx.fillStyle = palette[0];
    ctx.beginPath();
    ctx.arc(sunX + 13, sunY - 7, 23, 0, Math.PI * 2);
    ctx.fill();
    const rng = makeRng(5150);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.25 + rng() * 0.75;
      ctx.fillRect(rng() * VIEW_W, rng() * 300, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  ridge(ctx, 392, 215, 1234, blend(palette[3], palette[1], 0.30));
  snowCaps(ctx, 392, 215, 1234);
  ridge(ctx, 438, 168, 987, palette[3]);
  waterfall(ctx, time, phase === 'night' ? 0.55 : 0.95);
  pineForest(ctx, WATERLINE + 2, 2468, blend(palette[4], palette[3], 0.35), 0.8);
  ridge(ctx, WATERLINE + 2, 74, 1357, palette[4]);
  pineForest(ctx, WATERLINE + 4, 8642, shade(palette[4], -14), 1.15);

  waterSurface(ctx, time, palette, weather);
  riverbed(ctx, time);
  mistBands(ctx, time, weather.mist * (phase === 'day' ? 0.45 : 1));
}

// The little wooden boat the angler fishes from, bobbing on the swell.
export function drawBoat(ctx, x, y, time) {
  const bob = Math.sin(time * 1.15) * 3.2;
  const tilt = Math.sin(time * 0.9 + 0.6) * 0.016;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt);
  // Reflection smear.
  ctx.fillStyle = 'rgba(10,40,46,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 118, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull.
  const hull = ctx.createLinearGradient(0, -16, 0, 34);
  hull.addColorStop(0, '#8a5a36');
  hull.addColorStop(1, '#5d3a20');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-118, -14);
  ctx.quadraticCurveTo(-96, 26, -46, 32);
  ctx.lineTo(58, 32);
  ctx.quadraticCurveTo(104, 24, 122, -18);
  ctx.quadraticCurveTo(60, -6, 0, -6);
  ctx.quadraticCurveTo(-66, -6, -118, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,14,0.65)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Plank lines and rim.
  ctx.strokeStyle = 'rgba(66,40,20,0.55)';
  ctx.lineWidth = 2;
  for (const yy of [2, 14, 24]) {
    ctx.beginPath();
    ctx.moveTo(-104 + yy * 0.7, yy);
    ctx.quadraticCurveTo(0, yy + 7, 108 - yy * 0.6, yy - 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#a06a3e';
  ctx.beginPath();
  ctx.ellipse(2, -11, 121, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4525';
  ctx.beginPath();
  ctx.ellipse(2, -11, 104, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bench and tackle box.
  ctx.fillStyle = '#7c4f2a';
  ctx.fillRect(-58, -20, 74, 8);
  ctx.fillStyle = '#2e6f74';
  ctx.fillRect(-102, -26, 34, 17);
  ctx.fillStyle = '#e8b34b';
  ctx.fillRect(-102, -19, 34, 3.4);
  ctx.restore();
  return bob;
}
