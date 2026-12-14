// Interface drawn on the canvas: top bar, spot and bait picker, cast and
// tension meters, catch card, tackle shop and catch log. Panels stay at the
// edges so the water — and the fish — own the middle of the frame. Every
// clickable rect is registered in `buttons` for the main loop to hit-test.

import { SPOTS, BAITS, WEATHERS, GEAR_TRACKS, RARITY_COLORS, DAY_TARGET_COINS, gearTier } from './config.js';
import { clockLabel, unsoldValue } from './mechanics.js';
import { drawFish } from './fish-art.js';
import { VIEW_W } from './scene.js';

const INK = '#173f47';
const PAPER = 'rgba(250,246,234,0.95)';
const ACCENT = '#e8732a';
const TEAL = '#2e6f74';

export const buttons = [];

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = 'rgba(23,63,71,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, weight = 700, color = INK, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function chip(ctx, x, y, label, value, accent = false) {
  ctx.font = '800 14px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const labelW = ctx.measureText(label).width;
  ctx.font = '800 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const valueW = ctx.measureText(value).width;
  const w = 16 + labelW + 9 + valueW + 16;
  ctx.fillStyle = accent ? ACCENT : 'rgba(23,63,71,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 38, 19);
  ctx.fill();
  text(ctx, label, x + 16, y + 20, 14, 800, 'rgba(255,255,255,0.78)');
  text(ctx, value, x + 16 + labelW + 9, y + 20, 19, 800, '#ffffff');
  return w;
}

export function drawTopBar(ctx, state) {
  buttons.length = 0;
  let x = 18;
  const y = 16;
  ctx.font = '800 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  x += chip(ctx, x, y, 'COINS', String(state.coins), true) + 10;
  x += chip(ctx, x, y, 'TIME', clockLabel(state.minutes)) + 10;
  x += chip(ctx, x, y, 'WEATHER', WEATHERS[state.weather].name) + 10;
  x += chip(ctx, x, y, 'CAUGHT', `${state.caught}`) + 10;
  if (state.streak >= 2) x += chip(ctx, x, y, 'STREAK', `x${state.streak}`) + 10;

  // Day target progress, right side.
  const earned = state.log.reduce((sum, e) => sum + e.value, 0);
  const w = 252;
  const px = VIEW_W - w - 18;
  panel(ctx, px, y, w, 38, 19);
  const frac = Math.min(1, earned / DAY_TARGET_COINS);
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.roundRect(px + 5, y + 22, (w - 10) * frac, 10, 5);
  ctx.fill();
  text(ctx, `DAY TARGET  ${earned} / ${DAY_TARGET_COINS}`, px + 16, y + 13, 13.5, 800);
}

// Spot + bait picker, left edge. Visible depth and target species make the
// choice a real decision, and it shows in screenshots.
export function drawSpotPanel(ctx, state, interactive) {
  const x = 18;
  const y = 70;
  const w = 252;
  panel(ctx, x, y, w, 294);
  text(ctx, 'FISHING SPOT', x + 16, y + 24, 14, 800, TEAL);
  SPOTS.forEach((spot, i) => {
    const rowY = y + 44 + i * 56;
    const active = state.spotId === spot.id;
    ctx.fillStyle = active ? TEAL : 'rgba(46,111,116,0.10)';
    ctx.beginPath();
    ctx.roundRect(x + 10, rowY, w - 20, 48, 10);
    ctx.fill();
    text(ctx, `${i + 1}  ${spot.name}`, x + 22, rowY + 17, 17.5, 800, active ? '#ffffff' : INK);
    const targets = Object.keys(spot.speciesWeights).slice(0, 3)
      .map((id) => id === 'leviathan' ? '???' : id).join(' · ');
    const stir = spot.id === 'glacierdeep' && state.weather === 'mist';
    text(ctx, stir ? `${spot.depth} · something stirs…` : `${spot.depth} · ${targets}`,
      x + 22, rowY + 36, 12.5, 600, active ? 'rgba(255,255,255,0.8)' : 'rgba(23,63,71,0.66)');
    if (interactive) buttons.push({ x: x + 10, y: rowY, w: w - 20, h: 48, intent: `spot${i}` });
  });
  const baitY = y + 44 + 3 * 56 + 6;
  text(ctx, 'BAIT  (B)', x + 16, baitY + 8, 14, 800, TEAL);
  BAITS.forEach((bait, i) => {
    const bx = x + 10 + i * 79;
    const active = state.baitId === bait.id;
    // A star marks bait the selected spot's fish actually favour.
    const spot = SPOTS.find((s) => s.id === state.spotId);
    const favoured = bait.favored.filter((id) => spot.speciesWeights[id]).length >= 2;
    ctx.fillStyle = active ? ACCENT : 'rgba(232,115,42,0.13)';
    ctx.beginPath();
    ctx.roundRect(bx, baitY + 20, 72, 34, 9);
    ctx.fill();
    text(ctx, bait.name.split(' ').pop() + (favoured ? ' ★' : ''), bx + 36, baitY + 38, 14.5, 800, active ? '#ffffff' : INK, 'center');
    if (interactive) buttons.push({ x: bx, y: baitY + 20, w: 72, h: 34, intent: `bait${i}` });
  });
}

export function drawCastMeter(ctx, power, spot, goldenHalf) {
  const w = 520;
  const x = (VIEW_W - w) / 2;
  const y = 712;
  panel(ctx, x, y, w, 58, 16);
  text(ctx, 'CAST POWER', x + 20, y + 20, 14, 800, TEAL);
  const [lo, hi] = spot.castRange;
  const center = (lo + hi) / 2;
  const barX = x + 20;
  const barW = w - 40;
  const barY = y + 34;
  ctx.fillStyle = 'rgba(23,63,71,0.16)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 14, 7);
  ctx.fill();
  // Spot range and golden zone.
  ctx.fillStyle = 'rgba(46,111,116,0.55)';
  ctx.fillRect(barX + barW * lo, barY, barW * (hi - lo), 14);
  ctx.fillStyle = '#f2b63c';
  ctx.fillRect(barX + barW * (center - goldenHalf), barY - 3, barW * goldenHalf * 2, 20);
  // Power fill and needle.
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#4fae8f');
  grad.addColorStop(0.7, '#f2b63c');
  grad.addColorStop(1, '#e8452c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * power, 14, 7);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(barX + barW * power - 2, barY - 6, 4, 26);
  text(ctx, spot.name, x + w - 20, y + 20, 14, 800, INK, 'right');
}

export function drawTensionMeter(ctx, fight) {
  const w = 560;
  const x = (VIEW_W - w) / 2;
  const y = 692;
  panel(ctx, x, y, w, 72, 16);
  text(ctx, 'TENSION', x + 20, y + 19, 14, 800, TEAL);
  const patternLabel = {
    surge: 'IT RUNS — ease off!',
    dive: 'IT DIVES — steady pressure',
    shake: 'IT SHAKES — ride the meter',
    rest: 'IT RESTS — reel now!',
  }[fight.pattern];
  text(ctx, patternLabel, x + w - 20, y + 19, 15, 800, ACCENT, 'right');
  const barX = x + 20;
  const barW = w - 40;
  const barY = y + 32;
  // Zones: slack / green / danger.
  ctx.fillStyle = 'rgba(120,150,160,0.5)';
  ctx.fillRect(barX, barY, barW * 0.34, 16);
  ctx.fillStyle = '#3fae6a';
  ctx.fillRect(barX + barW * 0.34, barY, barW * 0.48, 16);
  ctx.fillStyle = '#e8452c';
  ctx.fillRect(barX + barW * 0.82, barY, barW * 0.18, 16);
  ctx.strokeStyle = 'rgba(23,63,71,0.4)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(barX, barY, barW, 16);
  const needleX = barX + barW * Math.min(1, fight.tension / 100);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(needleX - 7, barY - 8);
  ctx.lineTo(needleX + 7, barY - 8);
  ctx.lineTo(needleX, barY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 2, barY, 4, 16);
  // Stamina and strain mini-bars.
  text(ctx, 'FISH', barX, y + 62, 11.5, 800, TEAL);
  ctx.fillStyle = 'rgba(23,63,71,0.16)';
  ctx.fillRect(barX + 44, y + 57, 150, 9);
  ctx.fillStyle = '#4f8fd0';
  ctx.fillRect(barX + 44, y + 57, 150 * fight.staminaFraction, 9);
  text(ctx, 'LINE', barX + 220, y + 62, 11.5, 800, TEAL);
  ctx.fillStyle = 'rgba(23,63,71,0.16)';
  ctx.fillRect(barX + 262, y + 57, 150, 9);
  ctx.fillStyle = fight.strainFraction > 0.65 ? '#e8452c' : '#f2b63c';
  ctx.fillRect(barX + 262, y + 57, 150 * fight.strainFraction, 9);
  text(ctx, `${fight.distance.toFixed(0)} m`, x + w - 20, y + 62, 14, 800, INK, 'right');
}

export function drawPrompt(ctx, main, sub, pulse) {
  const scale = 1 + Math.sin(pulse * 6) * 0.03;
  ctx.save();
  ctx.translate(VIEW_W / 2, 196);
  ctx.scale(scale, scale);
  ctx.font = '900 44px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(main).width + 64;
  ctx.fillStyle = 'rgba(23,63,71,0.88)';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -36, w, sub ? 92 : 72, 20);
  ctx.fill();
  text(ctx, main, 0, sub ? -6 : 2, 44, 900, '#ffffff', 'center');
  if (sub) text(ctx, sub, 0, 30, 18, 700, 'rgba(255,255,255,0.85)', 'center');
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(16,44,52,0.42)';
  ctx.font = '900 76px Georgia, "Times New Roman", serif';
  ctx.fillText('MISTFALL RIVER', 42, 116);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('MISTFALL RIVER', 38, 112);
  ctx.font = '700 21px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('One misty day. Nine kinds of fish. One legend.', 42, 150);
  void state;
  ctx.restore();
}

export function drawCatchCard(ctx, entry, species, time) {
  const w = 460;
  const h = 300;
  const x = (VIEW_W - w) / 2;
  const y = 168;
  panel(ctx, x, y, w, h, 20);
  const color = RARITY_COLORS[entry.rarity];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 54, 20);
  ctx.fill();
  ctx.fillRect(x, y + 34, w, 20);
  text(ctx, entry.perfect ? 'PERFECT HOOK!' : 'CAUGHT!', x + w / 2, y + 28, 27, 900, '#ffffff', 'center');
  ctx.save();
  ctx.translate(x + w / 2, y + 138 + Math.sin(time * 3) * 4);
  drawFish(ctx, species, 300, { flip: true });
  ctx.restore();
  text(ctx, entry.name, x + w / 2, y + 222, 30, 900, INK, 'center');
  text(ctx, `${entry.kg.toFixed(2)} kg   ·   ${entry.rarity}   ·   ${entry.value} coins`,
    x + w / 2, y + 254, 19, 700, TEAL, 'center');
  text(ctx, 'SPACE to keep fishing', x + w / 2, y + 282, 15, 700, 'rgba(23,63,71,0.6)', 'center');
}

export function drawShop(ctx, state) {
  const w = 760;
  const h = 486;
  const x = (VIEW_W - w) / 2;
  const y = 118;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'TACKLE SHOP', x + 34, y + 42, 32, 900, INK);
  text(ctx, `${state.coins} coins`, x + w - 34, y + 42, 24, 900, ACCENT, 'right');

  // Sell row: the day's worth, front and centre.
  const unsold = state.log.filter((e) => !e.sold);
  const total = unsoldValue(state);
  ctx.fillStyle = 'rgba(46,111,116,0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 26, y + 70, w - 52, 64, 14);
  ctx.fill();
  text(ctx, unsold.length ? `Sell ${unsold.length} fish` : 'Nothing to sell yet', x + 48, y + 94, 22, 800);
  const biggest = unsold.reduce((b, e) => (!b || e.kg > b.kg ? e : b), null);
  text(ctx, biggest ? `biggest: ${biggest.name} ${biggest.kg.toFixed(2)} kg` : 'catch something first',
    x + 48, y + 120, 15, 600, 'rgba(23,63,71,0.66)');
  if (unsold.length) {
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.roundRect(x + w - 236, y + 82, 188, 42, 12);
    ctx.fill();
    text(ctx, `SELL  +${total}`, x + w - 142, y + 104, 20, 900, '#ffffff', 'center');
    buttons.push({ x: x + w - 236, y: y + 82, w: 188, h: 42, intent: 'sell' });
  }

  // Gear ladders.
  GEAR_TRACKS.forEach((track, i) => {
    const colX = x + 26 + i * 242;
    const colY = y + 158;
    text(ctx, track.name.toUpperCase(), colX + 8, colY + 14, 15, 800, TEAL);
    track.tiers.forEach((tier, t) => {
      const rowY = colY + 34 + t * 74;
      const owned = state.gear[track.id] >= t;
      const current = state.gear[track.id] === t;
      const next = state.gear[track.id] === t - 1;
      ctx.fillStyle = current ? TEAL : owned ? 'rgba(46,111,116,0.22)' : 'rgba(23,63,71,0.07)';
      ctx.beginPath();
      ctx.roundRect(colX, rowY, 228, 64, 12);
      ctx.fill();
      text(ctx, tier.name, colX + 14, rowY + 21, 16.5, 800, current ? '#ffffff' : INK);
      const detail = track.id === 'rod' ? `zone ${Math.round(tier.goldenZone * 100)}% · x${tier.reelPower}`
        : track.id === 'line' ? `strain cap ${tier.strainCapacity}`
        : `bite x${tier.biteRate} · rare +${tier.rareBoost}`;
      text(ctx, detail, colX + 14, rowY + 43, 12.5, 600, current ? 'rgba(255,255,255,0.85)' : 'rgba(23,63,71,0.66)');
      if (next) {
        const afford = state.coins >= tier.price;
        ctx.fillStyle = afford ? ACCENT : 'rgba(23,63,71,0.3)';
        ctx.beginPath();
        ctx.roundRect(colX + 138, rowY + 14, 78, 36, 10);
        ctx.fill();
        text(ctx, `${tier.price}`, colX + 177, rowY + 33, 17, 900, '#ffffff', 'center');
        buttons.push({ x: colX + 138, y: rowY + 14, w: 78, h: 36, intent: `buy-${track.id}` });
      } else if (owned) {
        text(ctx, current ? 'EQUIPPED' : 'OWNED', colX + 214, rowY + 21, 11.5, 800,
          current ? '#ffd23e' : TEAL, 'right');
      }
    });
  });

  const earned = state.log.reduce((sum, e) => sum + e.value, 0);
  text(ctx, `Day target ${earned} / ${DAY_TARGET_COINS} coins   ·   S or SPACE to close`,
    x + w / 2, y + h - 30, 16, 700, 'rgba(23,63,71,0.7)', 'center');
  void gearTier;
}

export function drawLog(ctx, state) {
  const w = 560;
  const h = 500;
  const x = (VIEW_W - w) / 2;
  const y = 128;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'CATCH LOG', x + 34, y + 42, 30, 900, INK);
  text(ctx, `${state.caught} caught · best streak x${state.bestStreak}`,
    x + w - 34, y + 42, 16, 700, TEAL, 'right');
  const rows = state.log.slice(-11).reverse();
  if (!rows.length) {
    text(ctx, 'Nothing yet. The mist is patient; be patient too.',
      x + w / 2, y + 150, 18, 600, 'rgba(23,63,71,0.66)', 'center');
  }
  rows.forEach((entry, i) => {
    const rowY = y + 84 + i * 36;
    ctx.fillStyle = i % 2 ? 'rgba(46,111,116,0.06)' : 'rgba(46,111,116,0.12)';
    ctx.beginPath();
    ctx.roundRect(x + 24, rowY, w - 48, 31, 8);
    ctx.fill();
    ctx.fillStyle = RARITY_COLORS[entry.rarity];
    ctx.beginPath();
    ctx.arc(x + 44, rowY + 16, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, entry.name + (entry.perfect ? '  ★' : ''), x + 60, rowY + 16, 16.5, 800);
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + w - 170, rowY + 16, 15.5, 700, TEAL, 'right');
    text(ctx, entry.sold ? 'sold' : `${entry.value}c`, x + w - 44, rowY + 16, 15.5, 800,
      entry.sold ? 'rgba(23,63,71,0.45)' : ACCENT, 'right');
  });
  text(ctx, 'L or SPACE to close', x + w / 2, y + h - 28, 15, 700, 'rgba(23,63,71,0.6)', 'center');
}

export function drawToast(ctx, message, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 20px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(message).width + 52;
  ctx.fillStyle = 'rgba(23,63,71,0.9)';
  ctx.beginPath();
  ctx.roundRect((VIEW_W - w) / 2, 646, w, 44, 22);
  ctx.fill();
  text(ctx, message, VIEW_W / 2, 669, 20, 800, '#ffffff', 'center');
  ctx.restore();
}

export function drawHintBar(ctx, hint) {
  text(ctx, hint, VIEW_W / 2, 786, 16.5, 700, 'rgba(255,255,255,0.92)', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(14,38,46,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 800);
  text(ctx, 'PAUSED', VIEW_W / 2, 368, 54, 900, '#ffffff', 'center');
  text(ctx, 'P to resume · M to mute', VIEW_W / 2, 416, 19, 700, 'rgba(255,255,255,0.85)', 'center');
}

export function drawDaySummary(ctx, summary, state) {
  const w = 620;
  const h = 440;
  const x = (VIEW_W - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'THE DAY IS DONE', x + w / 2, y + 52, 36, 900, INK, 'center');
  text(ctx, summary.targetMet ? 'Target met — the river provides.' : 'The mist keeps its secrets tonight.',
    x + w / 2, y + 92, 18, 600, TEAL, 'center');
  const lines = [
    ['Fish caught', `${summary.caught} of ${summary.casts} casts`],
    ['Best streak', `x${summary.bestStreak}`],
    ['Biggest catch', summary.biggest ? `${summary.biggest.name}, ${summary.biggest.kg.toFixed(2)} kg` : '—'],
    ['Value landed', `${summary.earned} coins (target ${summary.target})`],
    ['Coins in pocket', `${state.coins}`],
  ];
  lines.forEach(([label, value], i) => {
    const rowY = y + 148 + i * 44;
    text(ctx, label, x + 70, rowY, 19, 700, 'rgba(23,63,71,0.72)');
    text(ctx, value, x + w - 70, rowY, 20, 900, INK, 'right');
  });
  text(ctx, 'SPACE for a new day', x + w / 2, y + h - 40, 17, 800, ACCENT, 'center');
}
