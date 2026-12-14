// Parametric fish portraits. Each species in config.js carries proportions,
// palette, pattern and fin shapes; this module turns those numbers into a
// fish that reads as itself — in the water, on the line, and on the catch
// card. Drawn facing left (head at -x), centred on the origin.

import { makeRng } from './rng.js';

function bodyPath(ctx, len, depth, snout) {
  const noseX = -len / 2;
  const tailX = len / 2;
  const noseDip = snout === 'duckbill' ? depth * 0.10
    : snout === 'shark' ? depth * 0.16
    : snout === 'hooked' ? -depth * 0.06 : 0;
  ctx.beginPath();
  ctx.moveTo(noseX, noseDip);
  // Back: rises to the shoulder, tapers to the tail stock.
  ctx.bezierCurveTo(noseX + len * 0.18, -depth * 0.62, -len * 0.05, -depth * 0.58, len * 0.22, -depth * 0.34);
  ctx.bezierCurveTo(len * 0.36, -depth * 0.22, tailX - len * 0.04, -depth * 0.10, tailX, -depth * 0.07);
  ctx.lineTo(tailX, depth * 0.07);
  // Belly back to the jaw.
  ctx.bezierCurveTo(len * 0.30, depth * 0.30, -len * 0.02, depth * 0.56, noseX + len * 0.16, depth * 0.40);
  ctx.bezierCurveTo(noseX + len * 0.05, depth * 0.30, noseX, depth * 0.16, noseX, noseDip);
  ctx.closePath();
}

function tailFin(ctx, len, depth, fork, color) {
  const tailX = len / 2;
  const spread = depth * (0.60 + fork * 0.52);
  const notch = depth * fork * 0.42;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tailX - len * 0.02, -depth * 0.08);
  ctx.quadraticCurveTo(tailX + len * 0.16, -spread * 0.72, tailX + len * 0.20, -spread);
  ctx.quadraticCurveTo(tailX + len * 0.10, -notch * 0.4, tailX + len * 0.13, 0);
  ctx.quadraticCurveTo(tailX + len * 0.10, notch * 0.4, tailX + len * 0.20, spread);
  ctx.quadraticCurveTo(tailX + len * 0.16, spread * 0.72, tailX - len * 0.02, depth * 0.08);
  ctx.closePath();
  ctx.fill();
}

function dorsalFin(ctx, len, depth, kind, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (kind === 'sail') {
    // Grayling / leviathan sail: tall, arched, ray-striped.
    ctx.moveTo(-len * 0.14, -depth * 0.44);
    ctx.quadraticCurveTo(len * 0.02, -depth * 1.22, len * 0.22, -depth * 0.30);
    ctx.quadraticCurveTo(len * 0.04, -depth * 0.52, -len * 0.14, -depth * 0.44);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-len * 0.14, -depth * 0.44);
    ctx.quadraticCurveTo(len * 0.02, -depth * 1.22, len * 0.22, -depth * 0.30);
    ctx.quadraticCurveTo(len * 0.04, -depth * 0.52, -len * 0.14, -depth * 0.44);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, depth * 0.03);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(-len * 0.10 + len * 0.28 * t, -depth * 0.46);
      ctx.quadraticCurveTo(-len * 0.01 + len * 0.14 * t, -depth * (1.02 - 0.42 * t), len * 0.01 + len * 0.17 * t, -depth * (1.08 - 0.66 * t));
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'back') {
    // Pike / sturgeon: fin set far back, near the tail.
    ctx.moveTo(len * 0.16, -depth * 0.30);
    ctx.quadraticCurveTo(len * 0.30, -depth * 0.95, len * 0.42, -depth * 0.14);
    ctx.quadraticCurveTo(len * 0.28, -depth * 0.26, len * 0.16, -depth * 0.30);
    ctx.fill();
  } else {
    ctx.moveTo(-len * 0.08, -depth * 0.50);
    ctx.quadraticCurveTo(len * 0.06, -depth * 0.95, len * 0.20, -depth * 0.36);
    ctx.quadraticCurveTo(len * 0.05, -depth * 0.48, -len * 0.08, -depth * 0.50);
    ctx.fill();
  }
}

function patternMarks(ctx, species, len, depth) {
  const art = species.art;
  const rng = makeRng(species.id.length * 7919 + len | 0);
  ctx.save();
  bodyPath(ctx, len, depth, art.snout);
  ctx.clip();
  if (art.pattern === 'spots' || art.pattern === 'dark-spots' || art.pattern === 'pale-spots'
    || art.pattern === 'light-spots' || art.pattern === 'glow-spots') {
    const dark = art.pattern === 'spots' || art.pattern === 'dark-spots';
    ctx.fillStyle = art.pattern === 'glow-spots' ? 'rgba(255,214,120,0.8)'
      : dark ? 'rgba(38,44,40,0.5)' : 'rgba(255,250,230,0.7)';
    const count = art.pattern === 'glow-spots' ? 30 : 46;
    for (let i = 0; i < count; i++) {
      const x = -len * 0.42 + rng() * len * 0.88;
      const y = -depth * 0.52 + rng() * depth * 0.85;
      const r = depth * (0.026 + rng() * 0.038);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (art.pattern === 'dark-spots') {
      ctx.fillStyle = 'rgba(200,84,52,0.8)';
      for (let i = 0; i < 12; i++) {
        const x = -len * 0.3 + rng() * len * 0.7;
        const y = -depth * 0.1 + rng() * depth * 0.45;
        ctx.beginPath();
        ctx.arc(x, y, depth * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (art.pattern === 'scutes') {
    // Sturgeon armour: two rows of bony plates.
    ctx.fillStyle = 'rgba(230,228,216,0.85)';
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -len * 0.34 + i * len * 0.095;
        const y = -depth * (0.34 - row * 0.34);
        const s = depth * 0.11;
        ctx.beginPath();
        ctx.moveTo(x - s, y);
        ctx.lineTo(x, y - s * 0.8);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x, y + s * 0.8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Draw one fish. sizePx is the body length in pixels; flip mirrors it to
// face right; bend curls the body (fighting fish arc); shadow draws the
// underwater silhouette version instead of the full portrait.
export function drawFish(ctx, species, sizePx, options = {}) {
  const { flip = false, bend = 0, shadow = false, alpha = 1 } = options;
  const art = species.art;
  const len = sizePx * art.length;
  const depth = sizePx * art.depth;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (flip) ctx.scale(-1, 1);
  if (bend) ctx.rotate(bend);

  if (shadow) {
    ctx.fillStyle = 'rgba(10,42,48,0.55)';
    tailFin(ctx, len, depth, art.tailFork, 'rgba(10,42,48,0.55)');
    bodyPath(ctx, len, depth, art.snout);
    ctx.fill();
    ctx.restore();
    return;
  }

  const finColor = shade(art.back, -18);
  tailFin(ctx, len, depth, art.tailFork, finColor);
  dorsalFin(ctx, len, depth, art.dorsal, finColor);

  // Body: back colour over belly colour with a soft lateral stripe.
  const grad = ctx.createLinearGradient(0, -depth * 0.6, 0, depth * 0.6);
  grad.addColorStop(0, art.back);
  grad.addColorStop(0.40, art.back);
  grad.addColorStop(0.55, art.stripe);
  grad.addColorStop(0.70, art.belly);
  grad.addColorStop(1, art.belly);
  bodyPath(ctx, len, depth, art.snout);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,38,44,0.35)';
  ctx.lineWidth = Math.max(1, depth * 0.035);
  ctx.stroke();

  patternMarks(ctx, species, len, depth);

  // Pectoral fin, swept back.
  ctx.fillStyle = shade(art.stripe, -12);
  ctx.beginPath();
  ctx.moveTo(-len * 0.24, depth * 0.08);
  ctx.quadraticCurveTo(-len * 0.12, depth * 0.34, -len * 0.02, depth * 0.44);
  ctx.quadraticCurveTo(-len * 0.13, depth * 0.24, -len * 0.24, depth * 0.08);
  ctx.fill();

  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(12,38,44,0.45)';
  ctx.lineWidth = Math.max(1.2, depth * 0.045);
  ctx.beginPath();
  ctx.arc(-len * 0.26, 0, depth * 0.42, -1.05, 1.05);
  ctx.stroke();
  const eyeX = -len * 0.38;
  const eyeY = -depth * 0.16;
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, depth * 0.092, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14262b';
  ctx.beginPath();
  ctx.arc(eyeX - depth * 0.016, eyeY, depth * 0.052, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(eyeX - depth * 0.036, eyeY - depth * 0.032, depth * 0.023, 0, Math.PI * 2);
  ctx.fill();

  // Mouth line; hooked jaws get a visible kype.
  ctx.strokeStyle = 'rgba(12,38,44,0.55)';
  ctx.lineWidth = Math.max(1.2, depth * 0.04);
  ctx.beginPath();
  if (art.snout === 'hooked') {
    ctx.moveTo(-len / 2, depth * 0.02);
    ctx.quadraticCurveTo(-len * 0.44, depth * 0.16, -len * 0.38, depth * 0.13);
  } else if (art.snout === 'duckbill') {
    ctx.moveTo(-len / 2, depth * 0.10);
    ctx.lineTo(-len * 0.34, depth * 0.10);
  } else {
    ctx.moveTo(-len / 2, depth * 0.06);
    ctx.quadraticCurveTo(-len * 0.44, depth * 0.14, -len * 0.39, depth * 0.10);
  }
  ctx.stroke();
  ctx.restore();
}

// Lighten/darken a #rrggbb colour by an amount in [-100, 100].
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

// Blend two #rrggbb colours; t=0 gives a, t=1 gives b.
export function blend(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const mix = (shift) => Math.round(((pa >> shift) & 0xff) * (1 - t) + ((pb >> shift) & 0xff) * t);
  return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
}
