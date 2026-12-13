// All canvas drawing of the lake scene: sky and light, water, the pier and
// angler, rod and line, bobber, fish (shadow and full colour), splashes.
// HUD and panels live in hud.js; this file keeps the water pretty.

import { VIEW, HORIZON_Y, DECK_Y, DECK_END_X, ANGLER_X, PALETTE } from './config.js';
import { clamp, lerp, easeOutCubic } from './random.js';
import { SPOTS, skyAt, bobberYFor } from './world.js';

// --- particles: splash droplets, ripple rings, sparkles ------------------
export function makeParticles() {
  const items = [];
  return {
    splash(x, y, strength = 1) {
      for (let i = 0; i < 22 * strength; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
        const speed = 70 + Math.random() * 180 * strength;
        items.push({
          kind: 'drop', x, y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          life: 0, maxLife: 0.55 + Math.random() * 0.35,
          size: 2 + Math.random() * 3.2,
        });
      }
      items.push({ kind: 'ring', x, y, life: 0, maxLife: 1.1, size: 6, grow: 90 * strength });
      items.push({ kind: 'ring', x, y, life: 0, maxLife: 1.5, size: 3, grow: 55 * strength });
    },
    ripple(x, y) {
      items.push({ kind: 'ring', x, y, life: 0, maxLife: 1.6, size: 4, grow: 42 });
    },
    sparkle(x, y) {
      for (let i = 0; i < 12; i++) {
        items.push({
          kind: 'spark', x: x + (Math.random() - 0.5) * 90,
          y: y + (Math.random() - 0.5) * 50,
          vx: (Math.random() - 0.5) * 24, vy: -18 - Math.random() * 30,
          life: 0, maxLife: 0.8 + Math.random() * 0.6,
          size: 1.8 + Math.random() * 2.4,
        });
      }
    },
    update(dt) {
      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.life += dt;
        if (p.life >= p.maxLife) { items.splice(i, 1); continue; }
        if (p.kind === 'drop') {
          p.vy += 520 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        } else if (p.kind === 'spark') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }
    },
    draw(ctx) {
      for (const p of items) {
        const t = p.life / p.maxLife;
        if (p.kind === 'ring') {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size + p.grow * t, (p.size + p.grow * t) * 0.32, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(207, 232, 221, ${0.55 * (1 - t)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (p.kind === 'drop') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(220, 240, 235, ${0.9 * (1 - t)})`;
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 3);
          ctx.fillStyle = `rgba(242, 212, 146, ${1 - t})`;
          ctx.fillRect(-p.size, -p.size * 0.32, p.size * 2, p.size * 0.64);
          ctx.fillRect(-p.size * 0.32, -p.size, p.size * 0.64, p.size * 2);
          ctx.restore();
        }
      }
    },
  };
}

// Deterministic pseudo-random from an integer, for stars and shimmer that
// must not flicker between frames or screenshots.
function hash01(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 13;
  x = (x * 1274126177) >>> 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967296;
}

// --- sky, hills, water -----------------------------------------------------
function drawSky(ctx, world, time) {
  const sky = skyAt(world.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 30);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, HORIZON_Y + 2);

  // Stars fade in with darkness.
  if (sky.darkness > 0.35) {
    for (let i = 0; i < 110; i++) {
      const x = hash01(i * 3 + 1) * VIEW.width;
      const y = hash01(i * 3 + 2) * (HORIZON_Y - 60);
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + i);
      ctx.fillStyle = `rgba(240, 244, 230, ${(sky.darkness - 0.3) * tw})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Sun low over the far shore, moon opposite when it is dark.
  const sunX = 980;
  const sunY = HORIZON_Y - sky.sunHeight * 240;
  if (sky.sunHeight > -0.28) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(250, 205, 130, 0.85)');
    glow.addColorStop(0.25, 'rgba(240, 160, 92, 0.38)');
    glow.addColorStop(1, 'rgba(240, 160, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#f7cf8e';
    ctx.fill();
  }
  if (sky.darkness > 0.45) {
    const moonX = 240;
    const moonY = 92;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(238, 240, 226, 0.95)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(moonX + 13, moonY - 6, 22, 0, Math.PI * 2);
    ctx.fillStyle = sky.top;
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Slow clouds: soft stacked ellipses, tinted by the hour.
  ctx.fillStyle = `rgba(246, 234, 210, ${0.34 - sky.darkness * 0.2})`;
  for (let i = 0; i < 5; i++) {
    const baseX = ((hash01(i * 7 + 4) * 1500 + time * (4 + i)) % 1500) - 120;
    const y = 52 + hash01(i * 7 + 5) * 130;
    const w = 130 + hash01(i * 7 + 6) * 150;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(baseX + j * w * 0.22, y + Math.sin(j * 1.7) * 7,
        w * (0.34 - j * 0.045), 15 - j * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Distant birds at first and last light.
  if (sky.darkness > 0.08 && sky.darkness < 0.6) {
    ctx.strokeStyle = 'rgba(23, 36, 46, 0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const bx = 620 + i * 46 + Math.sin(time * 0.4 + i) * 8;
      const by = 118 + (i % 3) * 22 + Math.sin(time * 2 + i * 1.3) * 3;
      const flap = Math.sin(time * 7 + i * 2.1) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 10, by + flap);
      ctx.stroke();
    }
  }
  return sky;
}

function drawHills(ctx, sky) {
  // Two tree-lined ridges; the nearer one darker.
  const layers = [
    { base: HORIZON_Y - 46, amp: 44, color: mixDark('#4a6b72', sky.darkness), seed: 11 },
    { base: HORIZON_Y - 8, amp: 30, color: mixDark('#2e4f4a', sky.darkness), seed: 29 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_Y + 2);
    for (let x = 0; x <= VIEW.width; x += 16) {
      const n = Math.sin(x * 0.004 + layer.seed) * 0.6
        + Math.sin(x * 0.011 + layer.seed * 2) * 0.4;
      ctx.lineTo(x, layer.base - Math.abs(n) * layer.amp);
    }
    ctx.lineTo(VIEW.width, HORIZON_Y + 2);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
    // Pine silhouettes along the ridge.
    ctx.fillStyle = layer.color;
    for (let i = 0; i < 46; i++) {
      const x = hash01(layer.seed * 100 + i) * VIEW.width;
      const n = Math.sin(x * 0.004 + layer.seed) * 0.6
        + Math.sin(x * 0.011 + layer.seed * 2) * 0.4;
      const y = layer.base - Math.abs(n) * layer.amp;
      const h = 20 + hash01(i * 5 + layer.seed) * 22;
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x - h * 0.24, y + 2);
      ctx.lineTo(x + h * 0.24, y + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Darken a hex colour toward night ink by t (0..1).
function mixDark(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - t * 0.72) + 16 * t * 0.72);
  const g = Math.round(((n >> 8) & 255) * (1 - t * 0.72) + 26 * t * 0.72);
  const b = Math.round((n & 255) * (1 - t * 0.72) + 38 * t * 0.72);
  return `rgb(${r},${g},${b})`;
}

function drawWater(ctx, world, sky, time, fishing) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW.height);
  grad.addColorStop(0, mixDark('#7fae9d', sky.darkness * 0.8));
  grad.addColorStop(0.18, mixDark(PALETTE.lakeTeal, sky.darkness * 0.75));
  grad.addColorStop(1, mixDark('#0d2c38', sky.darkness * 0.6));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, VIEW.width, VIEW.height - HORIZON_Y);

  // Sun / moon glitter path.
  const glitterX = sky.darkness > 0.45 ? 240 : 980;
  const glitterAlpha = sky.darkness > 0.45 ? 0.35 : 0.5;
  for (let i = 0; i < 46; i++) {
    const y = HORIZON_Y + 8 + i * 9.5;
    const spread = 26 + i * 3.4;
    const wobble = Math.sin(time * 1.6 + i * 1.9) * spread * 0.4;
    const len = 14 + hash01(i * 13) * (30 + i * 1.6);
    ctx.strokeStyle = `rgba(247, 207, 142, ${glitterAlpha * (1 - i / 52)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(glitterX + wobble - len / 2, y);
    ctx.lineTo(glitterX + wobble + len / 2, y);
    ctx.stroke();
  }

  // General shimmer strokes across the surface.
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const row = hash01(i * 17 + 3);
    const y = HORIZON_Y + 14 + row * 400;
    const drift = Math.sin(time * 0.7 + i * 2.3) * 14;
    const x = hash01(i * 17 + 4) * VIEW.width + drift;
    const len = 18 + hash01(i * 17 + 5) * 46 * (0.4 + row);
    ctx.strokeStyle = `rgba(207, 232, 221, ${0.05 + row * 0.13})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  // Depth patches under each spot; the deep hole is visibly darker.
  for (const spot of SPOTS) {
    const cx = (spot.x0 + spot.x1) / 2;
    const cy = bobberYFor(spot) + 66;
    const rx = (spot.x1 - spot.x0) * 0.62;
    const patch = ctx.createRadialGradient(cx, cy, 8, cx, cy, rx);
    patch.addColorStop(0, `rgba(8, 34, 44, ${0.16 + spot.depth * 0.34})`);
    patch.addColorStop(1, 'rgba(8, 34, 44, 0)');
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLilyPads(ctx, time);
  drawReeds(ctx, time, sky);
  drawLakeBed(ctx, time, sky);
}

// Weed tufts, rocks and slow ambient fish shadows give the lower water
// depth instead of leaving it a flat gradient.
function drawLakeBed(ctx, time, sky) {
  const weed = mixDark('#1e4a3e', sky.darkness * 0.6);
  for (let i = 0; i < 15; i++) {
    const x = 470 + hash01(i * 23 + 1) * 760;
    const baseY = 726 + hash01(i * 23 + 2) * 40;
    const h = 46 + hash01(i * 23 + 3) * 66;
    ctx.strokeStyle = weed;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let blade = -1; blade <= 1; blade++) {
      const sway = Math.sin(time * 0.9 + i * 1.7 + blade) * 7;
      ctx.beginPath();
      ctx.moveTo(x + blade * 7, baseY);
      ctx.quadraticCurveTo(x + blade * 10 + sway * 0.4, baseY - h * 0.6,
        x + blade * 13 + sway, baseY - h);
      ctx.stroke();
    }
  }
  ctx.fillStyle = mixDark('#274b52', sky.darkness * 0.6);
  for (let i = 0; i < 8; i++) {
    const x = 500 + hash01(i * 31 + 4) * 720;
    const y = 742 + hash01(i * 31 + 5) * 34;
    const r = 16 + hash01(i * 31 + 6) * 30;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Two unhurried shadows cruising the deep water.
  for (let i = 0; i < 2; i++) {
    const speed = 14 + i * 6;
    const span = 760;
    const raw = ((time * speed + i * 420) % (span * 2));
    const t = raw < span ? raw / span : 2 - raw / span;
    const facing = raw < span ? 1 : -1;
    const x = 500 + t * span;
    const y = 648 + i * 54 + Math.sin(time * 0.8 + i * 2.4) * 9;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y, 52 - i * 10, 14 - i * 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#081e28';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - facing * (48 - i * 9), y);
    ctx.lineTo(x - facing * (74 - i * 12), y - 15 + i * 3);
    ctx.lineTo(x - facing * (74 - i * 12), y + 15 - i * 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawLilyPads(ctx, time) {
  const pads = [
    [520, 452, 30], [586, 478, 22], [626, 438, 18], [548, 508, 26],
    [668, 492, 16], [492, 492, 15],
  ];
  for (let i = 0; i < pads.length; i++) {
    const [x, y, r] = pads[i];
    const bob = Math.sin(time * 1.3 + i * 1.8) * 2;
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y + bob);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#3f7a52' : '#356b47';
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 50, 36, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // One lotus flower among the pads.
  const fx = 586;
  const fy = 466 + Math.sin(time * 1.3 + 1.8) * 2;
  ctx.fillStyle = '#e8a7b8';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(fx + i * 6, fy - Math.abs(i) * -2 - 4, 6, 10 - Math.abs(i) * 2,
      i * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(fx, fy - 3, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#f2d492';
  ctx.fill();
}

function drawReeds(ctx, time, sky) {
  const clusters = [
    { x: 462, n: 7, h: 120 }, { x: 660, n: 5, h: 92 },
    { x: 1218, n: 8, h: 138 }, { x: 1168, n: 5, h: 96 },
  ];
  for (const cluster of clusters) {
    for (let i = 0; i < cluster.n; i++) {
      const x = cluster.x + (hash01(cluster.x + i * 3) - 0.5) * 44;
      const h = cluster.h * (0.7 + hash01(cluster.x + i * 5) * 0.5);
      const sway = Math.sin(time * 1.1 + i * 1.4 + cluster.x) * 5;
      const baseY = HORIZON_Y + 150 + hash01(cluster.x + i) * 60;
      ctx.strokeStyle = mixDark(i % 2 ? PALETTE.reed : PALETTE.reedDark, sky.darkness * 0.7);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
      ctx.stroke();
      if (i % 3 === 0) {
        // Cattail head.
        ctx.beginPath();
        ctx.ellipse(x + sway, baseY - h + 12, 4.5, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fillStyle = mixDark('#7a4f2c', sky.darkness * 0.7);
        ctx.fill();
      }
    }
  }
}

// --- pier and angler -------------------------------------------------------
function drawPier(ctx, sky, time) {
  const dark = sky.darkness;
  // Posts with wobbly reflections.
  for (const px of [56, 196, 332, 420]) {
    ctx.fillStyle = mixDark(PALETTE.woodDark, dark * 0.7);
    ctx.fillRect(px, DECK_Y + 8, 17, 168);
    ctx.fillStyle = `rgba(23, 36, 46, ${0.24 - dark * 0.1})`;
    for (let i = 0; i < 7; i++) {
      const wob = Math.sin(time * 2 + i * 1.6 + px) * 3;
      ctx.fillRect(px + wob, DECK_Y + 176 + i * 13, 17 - i * 1.4, 5);
    }
  }
  // Deck planks.
  ctx.fillStyle = mixDark(PALETTE.wood, dark * 0.65);
  ctx.fillRect(0, DECK_Y, DECK_END_X, 17);
  ctx.fillStyle = mixDark(PALETTE.woodLight, dark * 0.65);
  ctx.fillRect(0, DECK_Y, DECK_END_X, 5);
  ctx.strokeStyle = `rgba(40, 24, 14, ${0.55})`;
  ctx.lineWidth = 2;
  for (let x = 34; x < DECK_END_X; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, DECK_Y + 1);
    ctx.lineTo(x, DECK_Y + 16);
    ctx.stroke();
  }
  // Cross beams under the deck.
  ctx.fillStyle = mixDark(PALETTE.woodDark, dark * 0.7);
  ctx.fillRect(0, DECK_Y + 17, DECK_END_X - 8, 10);

  drawLantern(ctx, sky, time);
  drawProps(ctx, sky);
}

function drawLantern(ctx, sky, time) {
  const postX = 116;
  ctx.fillStyle = mixDark(PALETTE.woodDark, sky.darkness * 0.7);
  ctx.fillRect(postX, 336, 9, DECK_Y - 336);
  ctx.fillRect(postX, 336, 44, 8);
  const lx = postX + 38;
  const ly = 372 + Math.sin(time * 1.4) * 2;
  ctx.strokeStyle = mixDark(PALETTE.woodDark, sky.darkness * 0.7);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lx, 344);
  ctx.lineTo(lx, ly - 16);
  ctx.stroke();
  // Glow grows as the light fades.
  const glowR = 44 + sky.darkness * 120;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, glowR);
  glow.addColorStop(0, `rgba(250, 196, 110, ${0.5 + sky.darkness * 0.4})`);
  glow.addColorStop(1, 'rgba(250, 196, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
  // Lantern body.
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(lx - 11, ly - 17, 22, 6);
  ctx.fillRect(lx - 11, ly + 12, 22, 5);
  const flame = 0.85 + Math.sin(time * 11) * 0.15;
  ctx.fillStyle = `rgba(252, 214, 140, ${flame})`;
  ctx.fillRect(lx - 8, ly - 11, 16, 23);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 2, 4.4, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lantern light spilling on the water: a soft, broken reflection.
  for (let i = 0; i < 9; i++) {
    const wob = Math.sin(time * 1.9 + i * 1.7) * 12;
    ctx.fillStyle = `rgba(250, 196, 110, ${(0.16 + sky.darkness * 0.2) * (1 - i / 10)})`;
    ctx.beginPath();
    ctx.ellipse(lx + 18 + wob, DECK_Y + 66 + i * 15, 46 - i * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProps(ctx, sky) {
  const dark = sky.darkness * 0.65;
  // Bucket beside the angler.
  const bx = 286;
  ctx.fillStyle = mixDark('#7d8b8f', dark);
  ctx.beginPath();
  ctx.moveTo(bx, DECK_Y - 34);
  ctx.lineTo(bx + 38, DECK_Y - 34);
  ctx.lineTo(bx + 33, DECK_Y);
  ctx.lineTo(bx + 5, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mixDark('#5d6b6f', dark);
  ctx.fillRect(bx - 2, DECK_Y - 39, 42, 7);
  // Tackle box.
  ctx.fillStyle = mixDark('#a34d33', dark);
  ctx.fillRect(196, DECK_Y - 26, 56, 26);
  ctx.fillStyle = mixDark('#7e3a26', dark);
  ctx.fillRect(196, DECK_Y - 26, 56, 8);
  ctx.fillStyle = mixDark('#d9c9a3', dark);
  ctx.fillRect(216, DECK_Y - 20, 16, 7);
  // Coiled rope.
  ctx.strokeStyle = mixDark('#c9b18c', dark);
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(160, DECK_Y - 4 - i * 3, 24 - i * 5, 7 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Rod tip position by state; the line and rod both hang off this point.
export function rodTipFor(fishing, time) {
  const handX = ANGLER_X + 34;
  const handY = DECK_Y - 76;
  switch (fishing.state) {
    case 'charging': {
      const pull = fishing.power / 100;
      return { x: handX + 150 - pull * 66, y: handY - 168 - pull * 26, handX, handY };
    }
    case 'casting': {
      const t = fishing.castT;
      const swing = Math.sin(t * Math.PI * 0.62);
      return { x: handX + 96 + swing * 120, y: handY - 196 + t * 74, handX, handY };
    }
    case 'waiting':
    case 'bite':
      return { x: handX + 168, y: handY - 128 + Math.sin(time * 1.6) * 2, handX, handY };
    case 'reeling': {
      const bend = fishing.tension / 100;
      return {
        x: handX + 176 - bend * 34,
        y: handY - 138 + bend * 52,
        handX, handY,
      };
    }
    case 'caught':
      return { x: handX + 120, y: handY - 186, handX, handY };
    default:
      return { x: handX + 158, y: handY - 158 + Math.sin(time * 1.3) * 2, handX, handY };
  }
}

function drawAngler(ctx, sky, fishing, time) {
  const dark = sky.darkness * 0.55;
  const x = ANGLER_X;
  const feetY = DECK_Y;
  const lean = fishing.state === 'reeling' ? -fishing.tension * 0.05
    : fishing.state === 'charging' ? -fishing.power * 0.04 : 0;
  const hipX = x + lean;
  const hipY = feetY - 62;
  const shoulderX = x + 8 + lean * 1.6;
  const shoulderY = feetY - 112;
  const headX = shoulderX + 6;
  const headY = shoulderY - 24;

  // Legs and boots.
  ctx.strokeStyle = mixDark('#3c4a55', dark);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(x - 14, feetY - 6);
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(x + 22, feetY - 6);
  ctx.stroke();
  ctx.fillStyle = mixDark('#2c2620', dark);
  ctx.fillRect(x - 26, feetY - 9, 26, 9);
  ctx.fillRect(x + 12, feetY - 9, 28, 9);

  // Jacket torso.
  ctx.strokeStyle = mixDark('#2e6b63', dark);
  ctx.lineWidth = 27;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 4);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  // Amber scarf.
  ctx.strokeStyle = mixDark('#c97a2e', dark);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 26,
    shoulderX - 16 + Math.sin(time * 2.2) * 3, shoulderY + 48);
  ctx.stroke();

  // Head and wide-brim hat.
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fillStyle = mixDark('#d9a37e', dark);
  ctx.fill();
  ctx.fillStyle = mixDark('#8a5f3f', dark);
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 10, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 16, 15, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Eye looking at the water.
  ctx.fillStyle = '#22303a';
  ctx.beginPath();
  ctx.arc(headX + 9, headY - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms reaching to the rod grip.
  const tip = rodTipFor(fishing, time);
  ctx.strokeStyle = mixDark('#2e6b63', dark);
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 30, tip.handX, tip.handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 2, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 16, shoulderY + 44, tip.handX - 14, tip.handY + 10);
  ctx.stroke();
  ctx.fillStyle = mixDark('#d9a37e', dark);
  ctx.beginPath();
  ctx.arc(tip.handX, tip.handY, 6.5, 0, Math.PI * 2);
  ctx.fill();

  drawRod(ctx, sky, fishing, tip);
  return tip;
}

function drawRod(ctx, sky, fishing, tip) {
  const bend = fishing.state === 'reeling' ? fishing.tension / 100
    : fishing.state === 'bite' ? 0.35 : 0.08;
  const midX = (tip.handX + tip.x) / 2 + 14;
  const midY = (tip.handY + tip.y) / 2 - 20 + bend * 46;
  ctx.strokeStyle = mixDark('#5a4030', sky.darkness * 0.6);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.handX - 22, tip.handY + 14);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = mixDark('#8a6a4a', sky.darkness * 0.6);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 22, tip.handY + 14);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // Reel spool under the grip.
  ctx.beginPath();
  ctx.arc(tip.handX - 4, tip.handY + 13, 8, 0, Math.PI * 2);
  ctx.fillStyle = mixDark('#3c4a55', sky.darkness * 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tip.handX - 4, tip.handY + 13, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
}

// --- line, bobber, fish ------------------------------------------------------
function drawLine(ctx, fishing, tip, time) {
  const state = fishing.state;
  let end = null;
  let sag = 26;
  if (state === 'casting') {
    const t = easeOutCubic(fishing.castT);
    const targetX = fishing.spot
      ? (fishing.spot.x0 + fishing.spot.x1) / 2
        + fishing.castOffset * (fishing.spot.x1 - fishing.spot.x0) * 0.41
      : tip.x + 200;
    const targetY = fishing.spot ? bobberYFor(fishing.spot) : HORIZON_Y + 90;
    const arcY = Math.min(tip.y, targetY) - 130 * Math.sin(t * Math.PI);
    end = { x: lerp(tip.x, targetX, t), y: lerp(tip.y, targetY, t) + (arcY - lerp(tip.y, targetY, t)) * Math.sin(t * Math.PI) };
    sag = 8;
    drawBobber(ctx, end.x, end.y, 0, time);
  } else if (state === 'waiting' || state === 'bite') {
    const dip = state === 'bite' ? 13 : Math.max(0, Math.sin(time * 2.4)) * 2.5;
    end = { x: fishing.bobber.x, y: fishing.bobber.y + dip };
    sag = state === 'bite' ? 4 : 30;
    drawBobber(ctx, end.x, end.y, dip, time);
  } else if (state === 'reeling') {
    const pos = fishing.fishScreenPos(time);
    end = { x: pos.x + 18, y: pos.y - 6 };
    sag = clamp(30 - fishing.tension * 0.34, 0, 30);
  } else if (state === 'caught') {
    const t = clamp(fishing.resultT / 0.9, 0, 1);
    const from = { x: 500, y: HORIZON_Y + 130 };
    const to = { x: ANGLER_X + 66, y: DECK_Y - 96 };
    end = {
      x: lerp(from.x, to.x, easeOutCubic(t)),
      y: lerp(from.y, to.y, t) - Math.sin(t * Math.PI) * 120,
    };
    sag = 6;
  }
  if (!end) return null;
  ctx.strokeStyle = 'rgba(240, 244, 238, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();
  return end;
}

function drawBobber(ctx, x, y, dip, time) {
  const bob = Math.sin(time * 2.4) * 2;
  const cy = y + bob * (dip > 6 ? 0.2 : 1);
  // Ripple seat.
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 17, 5, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(207, 232, 221, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Stem and ball.
  ctx.strokeStyle = '#f2ead2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, cy - 4);
  ctx.lineTo(x, cy - 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, cy - 19, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = '#e05a4c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, cy, 9, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#e05a4c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, cy, 9, 0, Math.PI);
  ctx.fillStyle = '#f6ead2';
  ctx.fill();
  ctx.strokeStyle = 'rgba(23, 36, 46, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, cy, 9, 0, Math.PI * 2);
  ctx.stroke();
}

// Parametric fish. facing: 1 = nose right, -1 = nose left. alpha for the
// underwater shadow version.
export function drawFish(ctx, species, x, y, scale, angle, facing, alpha = 1, time = 0) {
  const look = species.look;
  const L = look.length * scale;
  const D = L * look.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  const wiggle = Math.sin(time * 9) * 0.08;
  ctx.rotate(wiggle);

  if (look.tail === 'ribbon') {
    drawEel(ctx, look, L, D, time);
    ctx.restore();
    return;
  }

  // Tail fin behind the body.
  ctx.fillStyle = look.fin;
  ctx.beginPath();
  const tailBaseX = -L * 0.36;
  if (look.tail === 'fork') {
    ctx.moveTo(tailBaseX, 0);
    ctx.lineTo(-L * 0.62, -D * 0.62);
    ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.62, D * 0.62);
    ctx.closePath();
  } else if (look.tail === 'fan') {
    ctx.moveTo(tailBaseX, -D * 0.16);
    ctx.quadraticCurveTo(-L * 0.66, -D * 0.58, -L * 0.6, 0);
    ctx.quadraticCurveTo(-L * 0.66, D * 0.58, tailBaseX, D * 0.16);
    ctx.closePath();
  } else {
    ctx.ellipse(-L * 0.48, 0, L * 0.17, D * 0.5, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  if (look.dorsal === 'spiky') {
    const spikes = 5;
    ctx.moveTo(-L * 0.18, -D * 0.42);
    for (let i = 0; i < spikes; i++) {
      const px = -L * 0.18 + (i / spikes) * L * 0.42;
      ctx.lineTo(px + L * 0.04, -D * (0.72 - i * 0.05));
      ctx.lineTo(px + L * 0.085, -D * 0.44);
    }
    ctx.closePath();
  } else if (look.dorsal === 'long') {
    ctx.moveTo(-L * 0.3, -D * 0.4);
    ctx.quadraticCurveTo(0, -D * 0.78, L * 0.26, -D * 0.42);
    ctx.quadraticCurveTo(0, -D * 0.52, -L * 0.3, -D * 0.4);
    ctx.closePath();
  } else {
    ctx.moveTo(-L * 0.08, -D * 0.46);
    ctx.quadraticCurveTo(L * 0.06, -D * 0.8, L * 0.2, -D * 0.44);
    ctx.closePath();
  }
  ctx.fill();

  // Body silhouette path, reused for fill, belly and pattern clip.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.34, -D * 0.52, -L * 0.1, -D * 0.56, -L * 0.38, -D * 0.14);
    ctx.quadraticCurveTo(-L * 0.44, 0, -L * 0.38, D * 0.14);
    ctx.bezierCurveTo(-L * 0.1, D * 0.56, L * 0.34, D * 0.52, L * 0.5, 0);
    ctx.closePath();
  };
  bodyPath();
  ctx.fillStyle = look.body;
  ctx.fill();

  ctx.save();
  bodyPath();
  ctx.clip();
  // Belly light.
  ctx.beginPath();
  ctx.ellipse(L * 0.05, D * 0.42, L * 0.42, D * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.belly;
  ctx.globalAlpha = alpha * 0.85;
  ctx.fill();
  ctx.globalAlpha = alpha;
  drawPattern(ctx, look, L, D);
  ctx.restore();

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = look.fin;
  ctx.beginPath();
  ctx.ellipse(L * 0.16, D * 0.18, L * 0.13, D * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(23, 36, 46, 0.35)';
  ctx.lineWidth = Math.max(1.4, L * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, D * 0.4, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L * 0.38, -D * 0.14, Math.max(2.4, L * 0.045), 0, Math.PI * 2);
  ctx.fillStyle = '#17242e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(L * 0.4, -D * 0.18, Math.max(0.9, L * 0.016), 0, Math.PI * 2);
  ctx.fillStyle = '#f6ead2';
  ctx.fill();
  ctx.strokeStyle = 'rgba(23, 36, 46, 0.5)';
  ctx.lineWidth = Math.max(1.2, L * 0.018);
  ctx.beginPath();
  ctx.arc(L * 0.47, D * 0.05, L * 0.05, 0.4, 2.2);
  ctx.stroke();

  if (look.whiskers) {
    ctx.strokeStyle = look.fin;
    ctx.lineWidth = Math.max(1.6, L * 0.022);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, D * 0.1 * s);
      ctx.quadraticCurveTo(L * 0.66, D * 0.34 * s, L * 0.6, D * 0.62 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, look, L, D) {
  ctx.fillStyle = look.patternColor;
  ctx.strokeStyle = look.patternColor;
  switch (look.pattern) {
    case 'stripes': {
      for (let i = 0; i < 5; i++) {
        const x = L * 0.3 - i * L * 0.15;
        ctx.beginPath();
        ctx.ellipse(x, 0, L * 0.035, D * 0.52, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stripe-line': {
      ctx.fillRect(-L * 0.4, -D * 0.09, L * 0.88, D * 0.18);
      break;
    }
    case 'spots': {
      for (let i = 0; i < 26; i++) {
        const x = -L * 0.36 + hash01(i * 7 + 2) * L * 0.78;
        const y = (hash01(i * 7 + 3) - 0.62) * D * 0.85;
        ctx.beginPath();
        ctx.arc(x, y, 2 + hash01(i * 7 + 4) * L * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'scales': {
      ctx.lineWidth = Math.max(1.2, L * 0.016);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          const x = -L * 0.34 + col * L * 0.115 + (row % 2) * L * 0.055;
          const y = -D * 0.34 + row * D * 0.22;
          ctx.beginPath();
          ctx.arc(x, y, L * 0.062, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
      break;
    }
    case 'patches': {
      const blobs = [[0.24, -0.2, 0.17], [-0.02, 0.16, 0.2], [-0.28, -0.14, 0.14], [0.38, 0.18, 0.1]];
      for (const [bx, by, br] of blobs) {
        ctx.beginPath();
        ctx.ellipse(bx * L, by * D, br * L, br * D * 1.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'mottled': {
      for (let i = 0; i < 14; i++) {
        const x = -L * 0.36 + hash01(i * 11 + 1) * L * 0.8;
        const y = (hash01(i * 11 + 2) - 0.5) * D * 0.8;
        ctx.beginPath();
        ctx.ellipse(x, y, L * 0.07, D * 0.16, hash01(i) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
}

function drawEel(ctx, look, L, D, time) {
  // A translucent ribbon following a sine wave, head at the right.
  const segments = 26;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = L * 0.5 - t * L;
      const y = Math.sin(t * 6.2 - time * 7) * D * 0.9 * t;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pass === 0 ? look.body : look.patternColor;
    ctx.lineWidth = pass === 0 ? D * 0.85 : D * 0.22;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(L * 0.42, -D * 0.12, Math.max(2.2, L * 0.028), 0, Math.PI * 2);
  ctx.fillStyle = '#17242e';
  ctx.fill();
}

// The approaching fish as a dark shape under the surface while waiting.
function drawFishShadow(ctx, fishing, time) {
  if (fishing.state !== 'waiting' && fishing.state !== 'bite') return;
  const progress = fishing.state === 'bite'
    ? 1
    : clamp(1 - fishing.waitLeft / Math.max(0.001, fishing.waitTotal || 1), 0, 1);
  const orbitR = lerp(120, 16, easeOutCubic(progress));
  const angle = time * 0.9 + progress * 4;
  const x = fishing.bobber.x + Math.cos(angle) * orbitR;
  const y = fishing.bobber.y + 30 + Math.sin(angle) * orbitR * 0.22;
  const facing = Math.cos(angle + Math.PI / 2) >= 0 ? 1 : -1;
  const species = fishing.hooked ? fishing.hooked.species : null;
  ctx.save();
  ctx.globalAlpha = 0.4;
  if (species) {
    drawFish(ctx, species, x, y, 0.95, Math.sin(angle) * 0.16, facing, 0.55, time);
  } else {
    // Before the bite the species is undecided: a generic shadow shape,
    // big and dark enough to read as "something is down there".
    ctx.beginPath();
    ctx.ellipse(x, y, 58, 16, Math.sin(angle) * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 38, 48, 0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - facing * 52, y);
    ctx.lineTo(x - facing * 82, y - 17);
    ctx.lineTo(x - facing * 82, y + 17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Spot zone markers, shown while choosing where to cast. Labels hide while
// a panel is open so they never peek out from behind it.
function drawSpotMarkers(ctx, game, time) {
  const fishing = game.fishing;
  const showLabels = (fishing.state === 'idle' || fishing.state === 'charging')
    && !game.panel;
  for (const spot of SPOTS) {
    const cx = (spot.x0 + spot.x1) / 2;
    const cy = bobberYFor(spot);
    const selected = fishing.spot && fishing.spot.id === spot.id;
    const pulse = 1 + Math.sin(time * 2.6) * 0.04;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, (spot.x1 - spot.x0) * 0.5 * pulse,
      17 * pulse, 0, 0, Math.PI * 2);
    ctx.strokeStyle = selected
      ? 'rgba(242, 212, 146, 0.95)'
      : 'rgba(207, 232, 221, 0.4)';
    ctx.lineWidth = selected ? 3.4 : 2;
    ctx.setLineDash(selected ? [] : [7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (showLabels) {
      ctx.font = selected ? '700 21px "Segoe UI", system-ui, sans-serif'
        : '600 18px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = `${spot.key} · ${spot.name}`;
      const w = ctx.measureText(label).width + 26;
      ctx.fillStyle = selected ? 'rgba(23, 34, 42, 0.88)' : 'rgba(23, 34, 42, 0.55)';
      roundRect(ctx, cx - w / 2, cy - 46, w, 32, 9);
      ctx.fill();
      ctx.fillStyle = selected ? PALETTE.cream : 'rgba(246, 234, 210, 0.85)';
      ctx.fillText(label, cx, cy - 24);
    }
  }
  // A small buoy marking the deep hole.
  const buoyX = 1152;
  const buoyY = bobberYFor(SPOTS[2]) - 34 + Math.sin(time * 1.8) * 3;
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.moveTo(buoyX - 13, buoyY + 12);
  ctx.lineTo(buoyX + 13, buoyY + 12);
  ctx.lineTo(buoyX + 7, buoyY - 12);
  ctx.lineTo(buoyX - 7, buoyY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(buoyX - 10, buoyY - 2, 20, 6);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The whole scene, back to front. Returns the line end for HUD effects.
export function drawScene(ctx, game, time) {
  const { world, fishing, particles } = game;
  const sky = drawSky(ctx, world, time);
  drawHills(ctx, sky);
  drawWater(ctx, world, sky, time, fishing);
  drawSpotMarkers(ctx, game, time);
  drawFishShadow(ctx, fishing, time);
  drawPier(ctx, sky, time);
  const tip = drawAngler(ctx, sky, fishing, time);
  const lineEnd = drawLine(ctx, fishing, tip, time);

  // The hooked fish, full colour, leaping or arcing to the pier.
  if (fishing.state === 'reeling' && fishing.hooked) {
    const pos = fishing.fishScreenPos(time);
    const scale = 0.85 + fishing.hooked.kg * 0.16;
    const angle = fishing.surging ? -0.5 : Math.sin(time * 6) * 0.24;
    drawFish(ctx, fishing.hooked.species, pos.x, pos.y, scale, angle, -1, 1, time);
    if (pos.leap > 0.25 && Math.random() < 0.5) {
      particles.splash(pos.x, bobberYFor(fishing.spot) + 8, 0.7);
    }
  }
  if (fishing.state === 'caught' && fishing.result && lineEnd) {
    const scale = 0.9 + fishing.result.kg * 0.16;
    const spin = Math.sin(clamp(fishing.resultT / 0.9, 0, 1) * Math.PI) * 0.7;
    drawFish(ctx, fishing.result.species, lineEnd.x, lineEnd.y + 16,
      scale, spin, -1, 1, time);
  }

  particles.draw(ctx);

  // Night vignette so the lantern pool of light reads.
  if (sky.darkness > 0.3) {
    const vignette = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, 320, VIEW.width / 2, VIEW.height / 2, 880);
    vignette.addColorStop(0, 'rgba(8, 16, 26, 0)');
    vignette.addColorStop(1, `rgba(8, 16, 26, ${(sky.darkness - 0.3) * 0.55})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  return lineEnd;
}
