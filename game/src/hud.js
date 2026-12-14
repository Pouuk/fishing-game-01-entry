// Coral Hour interface painter: top bar, spot/bait panel, cast and fight
// meters, catch card, shop and collection overlays. Registers click zones
// on the game state for the input handler in main.js.
import {
  BAITS, DAY, GEAR, SPECIES, SPOTS, clockLabel,
} from './config.js';
import { PATTERNS, bait, creelValue, earnedToday, spot, tide } from './mechanics.js';
import { drawFish } from './fish-art.js';

const PANEL = 'rgba(7,36,50,0.80)';
const PANEL_EDGE = 'rgba(255,255,255,0.20)';
const INK = '#f4fbff';
const DIM = '#bfe3ee';
const GOLD = '#ffd23e';

function panel(ctx, x, y, w, h, r = 14, solid = false) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = solid ? 'rgba(7,36,50,0.96)' : PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, back = 'rgba(255,255,255,0.16)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function drawTopBar(ctx, G) {
  panel(ctx, 16, 14, 1248, 56, 16);
  // coin
  ctx.beginPath();
  ctx.arc(48, 42, 15, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, '¢', 48, 43, 19, '#7a5200', 'center');
  text(ctx, `${G.coins}`, 72, 42, 24);
  text(ctx, `Day ${G.day}  ${clockLabel(G.clock)}`, 196, 42, 21);
  text(ctx, `${G.weather.label} · ${tide(G)} tide`, 392, 42, 16, DIM, 'left', 'normal');
  text(ctx, `Caught ${G.caughtToday}`, 700, 42, 20);
  if (G.streak >= 2) text(ctx, `Streak ×${G.streak}`, 838, 42, 20, GOLD);
  // day target
  const earned = earnedToday(G);
  text(ctx, `Target ${earned}/${DAY.targetCoins}`, 1246, 30, 16, DIM, 'right');
  bar(ctx, 1006, 46, 240, 11, earned / DAY.targetCoins,
    earned >= DAY.targetCoins ? '#3ddc84' : GOLD);
  if (G.muted) text(ctx, 'muted', 1246, 62, 13, DIM, 'right', 'normal');
}

const FAVORITE_BAIT = { shelf: 'shrimp', cove: 'crab', drop: 'squid' };

function drawSpotPanel(ctx, G) {
  if (G.shopOpen || G.bookOpen) return;
  if (G.phase !== 'idle' && G.phase !== 'charging') return;
  const x = 16;
  const y = 478;
  panel(ctx, x, y, 318, 238);
  text(ctx, 'FISHING SPOT', x + 18, y + 24, 15, GOLD);
  SPOTS.forEach((s, i) => {
    const ry = y + 48 + i * 44;
    const selected = i === G.spotIdx;
    if (selected) {
      ctx.beginPath();
      ctx.roundRect(x + 10, ry - 19, 298, 40, 10);
      ctx.fillStyle = 'rgba(255,210,62,0.20)';
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    text(ctx, `${i + 1}`, x + 30, ry, 17, selected ? GOLD : DIM, 'center');
    text(ctx, s.name, x + 52, ry - 8, 18, selected ? INK : DIM);
    const bonus = s.tideBonus[tide(G)];
    const arrow = bonus >= 1.2 ? '▲ hot now' : bonus <= 0.92 ? '▼ quiet' : '';
    text(ctx, `${s.depth} · ${s.temp} ${arrow}`, x + 52, ry + 12, 14,
      bonus >= 1.2 ? '#3ddc84' : DIM, 'left', 'normal');
    G.clickZones.push({ x: x + 10, y: ry - 19, w: 298, h: 40, action: 'spot', data: i });
  });
  const by = y + 196;
  const b = bait(G);
  const fav = FAVORITE_BAIT[spot(G).id] === b.id
    || (b.id === 'glow' && (G.clock < 480 || G.clock >= 1020));
  text(ctx, `Bait: ${b.name}${fav ? ' ★' : ''}`, x + 18, by, 18);
  text(ctx, 'Q/E change', x + 316, by, 14, DIM, 'right', 'normal');
  G.clickZones.push({ x: x + 10, y: by - 16, w: 298, h: 32, action: 'bait', data: 1 });
}

function drawPowerMeter(ctx, G) {
  if (G.phase !== 'charging') return;
  const x = 390;
  const y = 724;
  const w = 500;
  panel(ctx, x - 16, y - 34, w + 32, 66);
  text(ctx, 'CAST POWER', x, y - 16, 15, GOLD);
  text(ctx, 'release in the gold!', x + w, y - 16, 15, DIM, 'right', 'normal');
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,210,62,0.55)';
  ctx.fillRect(x + w * 0.76, y, w * 0.16, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3ddc84');
  grad.addColorStop(0.7, '#ffd23e');
  grad.addColorStop(1, '#ff5d3d');
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(20, w * G.power / 100), 20, 10);
  ctx.fillStyle = grad;
  ctx.fill();
}

function drawFightMeter(ctx, G) {
  if (G.phase !== 'fight' || !G.fish) return;
  const f = G.fish;
  const x = 896;
  const y = 92;
  panel(ctx, x, y, 368, 196);
  text(ctx, f.sp.name.toUpperCase(), x + 20, y + 26, 19, GOLD);
  text(ctx, `${f.kg.toFixed(1)} kg`, x + 348, y + 26, 17, DIM, 'right');
  const pat = PATTERNS[f.pattern];  const patColor = f.pattern === 'run' ? '#ff8a75' : f.pattern === 'rest' ? '#3ddc84' : INK;
  text(ctx, pat.label, x + 20, y + 58, 20, patColor);

  // tension bar with zones
  const bx = x + 20;
  const bw = 328;
  const by = y + 84;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 22, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.fillStyle = 'rgba(61,220,132,0.65)';
  ctx.fillRect(bx + bw * 0.32, by, bw * 0.46, 22);
  ctx.fillStyle = 'rgba(255,59,48,0.65)';
  ctx.fillRect(bx + bw * 0.82, by, bw * 0.18, 22);
  const tx = bx + bw * f.tension / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, by - 7);
  ctx.lineTo(tx - 8, by - 19);
  ctx.lineTo(tx + 8, by - 19);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(tx - 2.4, by - 4, 4.8, 30);
  text(ctx, 'LINE TENSION', bx, by + 36, 13, DIM);
  text(ctx, 'hold SPACE to reel · release to ease', bx + bw, by + 36, 13, DIM, 'right', 'normal');

  text(ctx, 'FISH STAMINA', bx, by + 62, 13, DIM);
  bar(ctx, bx, by + 72, bw, 13, Math.max(0, f.stamina / f.maxStamina), '#38b6ff');
  if (f.strain > 40) {
    text(ctx, `⚠ LINE STRAIN ${Math.round(f.strain)}%`, bx, y + 182, 16, '#ff8a75');
  } else if (f.slack > 40) {
    text(ctx, `⚠ HOOK SLIPPING ${Math.round(f.slack)}%`, bx, y + 182, 16, '#ffd23e');
  } else {
    text(ctx, `Distance ${Math.max(0, Math.round(f.distance))} m`, bx, y + 182, 15, DIM, 'left', 'normal');
  }
}

function drawCatchCard(ctx, G) {
  if (G.phase !== 'caught' || !G.lastCatch) return;
  const c = G.lastCatch;
  const x = 770;
  const y = 300;
  panel(ctx, x, y, 430, 210, 18);
  text(ctx, c.sp.legendary ? '★ LEGENDARY CATCH ★' : 'CAUGHT!', x + 215, y + 34, 25,
    c.sp.legendary ? GOLD : '#3ddc84', 'center');
  drawFish(ctx, c.sp, x + 215, y + 102, 210 * Math.min(1.25, c.sp.size), -0.08, false, { t: G.time });
  text(ctx, `${c.name} · ${c.kg.toFixed(1)} kg`, x + 215, y + 160, 21, INK, 'center');
  text(ctx, `worth ${c.value} coins${c.streak >= 2 ? ` · streak ×${c.streak}` : ''}`,
    x + 215, y + 188, 17, GOLD, 'center');
}

function drawTitle(ctx, G) {
  if (!G.showTitle) return;
  const cx = G.phase === 'fight' ? 505 : 640;
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Verdana, Geneva, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(8,44,62,0.88)';
  ctx.strokeText('CORAL HOUR', cx, 168);
  const grad = ctx.createLinearGradient(0, 110, 0, 210);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffb347');
  grad.addColorStop(1, '#ff7e67');
  ctx.fillStyle = grad;
  ctx.fillText('CORAL HOUR', cx, 168);
  ctx.font = 'bold 25px Verdana, Geneva, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeText('golden-hour lagoon fishing', cx, 222);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('golden-hour lagoon fishing', cx, 222);
}

function drawHint(ctx, G) {
  if (G.shopOpen || G.bookOpen) return;
  const hints = {
    idle: 'Hold SPACE / mouse to cast · 1-3 spot · Q/E bait · S shop · C collection',
    charging: 'Release to cast — gold zone is perfect',
    casting: '',
    waiting: 'Wait for the plunge… striking early scares it off',
    bite: '',
    fight: '',
    caught: 'SPACE to keep fishing · S to sell',
    escaped: 'SPACE to cast again',
  };
  const hint = hints[G.phase];
  if (!hint) return;
  ctx.font = 'bold 18px Verdana, Geneva, sans-serif';
  const w = ctx.measureText(hint).width + 44;
  panel(ctx, 640 - w / 2, 742, w, 42, 21);
  text(ctx, hint, 640, 764, 18, INK, 'center');
}

function drawMessage(ctx, G) {
  if (G.messageT <= 0 || !G.message || G.phase === 'caught') return;
  ctx.font = 'bold 22px Verdana, Geneva, sans-serif';
  const w = ctx.measureText(G.message).width + 48;
  panel(ctx, 640 - w / 2, 84, w, 46, 23);
  text(ctx, G.message, 640, 108, 22, INK, 'center');
}

function drawShop(ctx, G) {
  if (!G.shopOpen) return;
  ctx.fillStyle = 'rgba(4,24,36,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = 300;
  const y = 120;
  panel(ctx, x, y, 680, 560, 20, true);
  text(ctx, 'LAGOON TACKLE SHOP', x + 340, y + 42, 30, GOLD, 'center');
  text(ctx, `${G.coins} coins`, x + 640, y + 42, 22, INK, 'right');

  // sell row
  const value = creelValue(G);
  ctx.beginPath();
  ctx.roundRect(x + 36, y + 78, 608, 64, 14);
  ctx.fillStyle = value > 0 ? 'rgba(61,220,132,0.22)' : 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.strokeStyle = value > 0 ? '#3ddc84' : PANEL_EDGE;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(ctx, G.creel.length
    ? `Sell ${G.creel.length} fish — ${value} coins`
    : 'Nothing to sell yet', x + 60, y + 110, 23);
  text(ctx, '[Enter]', x + 620, y + 110, 17, DIM, 'right', 'normal');
  G.clickZones.push({ x: x + 36, y: y + 78, w: 608, h: 64, action: 'sell' });

  // today's log, latest first
  const log = [...G.creel].slice(-5).reverse();
  log.forEach((f, i) => {
    text(ctx, `${f.name} · ${f.kg.toFixed(1)} kg · ${f.value}¢`,
      x + 60, y + 166 + i * 24, 16, DIM, 'left', 'normal');
  });

  // gear tracks
  const tracks = ['rod', 'line', 'reel'];
  tracks.forEach((track, i) => {
    const gy = y + 292 + i * 82;
    const tier = G.gear[track];
    text(ctx, GEAR[track].name.toUpperCase(), x + 36, gy, 16, GOLD);
    text(ctx, GEAR[track].tiers[tier], x + 150, gy, 21);
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc(x + 430 + p * 30, gy, 10, 0, Math.PI * 2);
      ctx.fillStyle = p <= tier ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    text(ctx, GEAR[track].blurb, x + 36, gy + 28, 15, DIM, 'left', 'normal');
    if (tier < 2) {
      const price = GEAR[track].prices[tier + 1];
      const afford = G.coins >= price;
      ctx.beginPath();
      ctx.roundRect(x + 516, gy - 24, 128, 48, 12);
      ctx.fillStyle = afford ? 'rgba(255,210,62,0.28)' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = afford ? GOLD : PANEL_EDGE;
      ctx.stroke();
      text(ctx, `${price}¢ [${4 + i}]`, x + 580, gy, 19, afford ? INK : DIM, 'center');
      G.clickZones.push({ x: x + 516, y: gy - 24, w: 128, h: 48, action: 'buy', data: track });
    } else {
      text(ctx, 'TOP TIER', x + 580, gy, 17, '#3ddc84', 'center');
    }
  });
  text(ctx, 'S / Esc to close', x + 340, y + 528, 16, DIM, 'center', 'normal');
}

function drawBook(ctx, G) {
  if (!G.bookOpen) return;
  ctx.fillStyle = 'rgba(4,24,36,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = 140;
  const y = 104;
  panel(ctx, x, y, 1000, 592, 20, true);
  const found = SPECIES.filter((s) => G.collection[s.id]).length;
  text(ctx, `SPECIES COLLECTION  ${found}/${SPECIES.length}`, x + 500, y + 42, 29, GOLD, 'center');
  SPECIES.forEach((sp, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const cx = x + 36 + col * 188;
    const cy = y + 84 + row * 232;
    const entry = G.collection[sp.id];
    ctx.beginPath();
    ctx.roundRect(cx, cy, 172, 212, 14);
    ctx.fillStyle = entry ? 'rgba(56,182,255,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = sp.legendary ? GOLD : PANEL_EDGE;
    ctx.lineWidth = sp.legendary ? 2.4 : 1.4;
    ctx.stroke();
    drawFish(ctx, sp, cx + 86, cy + 78, 128 * Math.min(1.15, sp.size), -0.06, false,
      { t: G.time + i, silhouette: !entry });
    if (entry) {
      text(ctx, sp.name, cx + 86, cy + 142, 15, INK, 'center');
      text(ctx, `caught ×${entry.count}`, cx + 86, cy + 168, 15, DIM, 'center', 'normal');
      text(ctx, `best ${entry.best.toFixed(1)} kg`, cx + 86, cy + 192, 15, GOLD, 'center');
    } else {
      text(ctx, sp.legendary ? '★ ??? ★' : '???', cx + 86, cy + 142, 17, DIM, 'center');
      text(ctx, sp.legendary ? 'golden hours, deep water' : 'not caught yet',
        cx + 86, cy + 172, 13, DIM, 'center', 'normal');
    }
  });
  text(ctx, 'C / Esc to close', x + 500, y + 560, 16, DIM, 'center', 'normal');
}

function drawSpotChip(ctx, G) {
  if (G.phase !== 'waiting' && G.phase !== 'bite' && G.phase !== 'casting') return;
  const bonus = spot(G).tideBonus[tide(G)];
  const label = `${spot(G).name} · ${bait(G).name} · ${tide(G)} tide${bonus >= 1.2 ? ' ▲' : ''}`;
  ctx.font = 'bold 16px Verdana, Geneva, sans-serif';
  const w = ctx.measureText(label).width + 36;
  panel(ctx, 16, 84, w, 40, 20);
  text(ctx, label, 16 + w / 2, 105, 16, bonus >= 1.2 ? '#3ddc84' : INK, 'center');
}

function drawFloaters(ctx, G) {
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    ctx.font = 'bold 27px Verdana, Geneva, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(8,44,62,0.88)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawStrainVignette(ctx, G) {
  if (G.phase !== 'fight' || !G.fish) return;
  const danger = Math.max(G.fish.strain, G.fish.slack);
  if (danger < 45) return;
  const pulse = 0.16 + 0.1 * Math.sin(G.time * 9);
  const grad = ctx.createRadialGradient(640, 400, 380, 640, 400, 820);
  grad.addColorStop(0, 'rgba(255,59,48,0)');
  grad.addColorStop(1, `rgba(255,59,48,${pulse * (danger / 100)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
}

export function drawHud(ctx, G) {
  G.clickZones.length = 0;
  drawStrainVignette(ctx, G);
  drawTitle(ctx, G);
  drawTopBar(ctx, G);
  drawSpotPanel(ctx, G);
  drawSpotChip(ctx, G);
  drawPowerMeter(ctx, G);
  drawFightMeter(ctx, G);
  drawCatchCard(ctx, G);
  drawFloaters(ctx, G);
  drawMessage(ctx, G);
  drawHint(ctx, G);
  if (G.paused) {
    ctx.fillStyle = 'rgba(4,24,36,0.5)';
    ctx.fillRect(0, 0, 1280, 800);
    text(ctx, 'PAUSED', 640, 380, 54, INK, 'center');
    text(ctx, 'P to resume', 640, 432, 20, DIM, 'center', 'normal');
  }
  drawShop(ctx, G);
  drawBook(ctx, G);
}
