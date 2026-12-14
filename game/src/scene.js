// Coral Hour scenery painter: golden-hour lagoon, boat and angler, rod and
// line, splash particles. Reads game state, never mutates it.
import { VIEW, speciesById } from './config.js';
import { drawFish } from './fish-art.js';

const { w: W, h: H, horizon: HORIZON } = VIEW;

// palette keyframes by clock minute: dawn, morning, afternoon, dusk, last light
const KEYS = [
  { at: 360, sky: [[74, 62, 128], [214, 96, 140], [255, 170, 92]], sea: [[32, 168, 160], [8, 92, 110]], sun: [255, 190, 110] },
  { at: 560, sky: [[64, 140, 210], [140, 205, 235], [255, 226, 170]], sea: [[38, 196, 182], [10, 110, 128]], sun: [255, 236, 180] },
  { at: 950, sky: [[70, 150, 205], [150, 205, 228], [255, 214, 150]], sea: [[34, 190, 176], [9, 104, 124]], sun: [255, 228, 165] },
  { at: 1080, sky: [[86, 64, 140], [232, 106, 128], [255, 150, 74]], sea: [[28, 160, 158], [7, 82, 104]], sun: [255, 168, 88] },
  { at: 1200, sky: [[44, 38, 92], [150, 70, 118], [240, 120, 80]], sea: [[20, 118, 128], [5, 58, 82]], sun: [255, 140, 76] },
];

function lerp(a, b, k) { return a + (b - a) * k; }
function mix(c1, c2, k) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], k))},${Math.round(lerp(c1[1], c2[1], k))},${Math.round(lerp(c1[2], c2[2], k))})`;
}

function palette(clock) {
  let i = 0;
  while (i < KEYS.length - 2 && clock > KEYS[i + 1].at) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = Math.min(1, Math.max(0, (clock - a.at) / (b.at - a.at)));
  return {
    sky: a.sky.map((c, j) => mix(c, b.sky[j], k)),
    sea: a.sea.map((c, j) => mix(c, b.sea[j], k)),
    sun: mix(a.sun, b.sun, k),
  };
}

export function surfaceY(x) {
  return 596 + Math.max(0, x - 610) * 0.055;
}

export function rodTip(G) {
  if (G.phase === 'charging') {
    const pull = G.power / 100;
    return { x: 560 - pull * 95, y: 415 - pull * 55 };
  }
  if (G.phase === 'fight' && G.fish) {
    const bend = G.fish.tension / 100;
    return { x: 545 + bend * 95, y: 420 + bend * 88 };
  }
  if (G.phase === 'casting') return { x: 585, y: 400 };
  return { x: 558, y: 414 + Math.sin(G.time * 1.6) * 3 };
}

function lineTarget(G) {
  if (G.phase === 'casting') return G.lure;
  if (G.phase === 'fight' && G.fish) {
    // the hook sits in the mouth: nose of the flipped sprite
    const f = G.fish;
    const hl = 150 * f.sp.size * (0.8 + f.sizeFrac * 0.45) / 2;
    return {
      x: f.x - Math.cos(f.angle) * hl * 0.94,
      y: f.y - Math.sin(f.angle) * hl * 0.94,
    };
  }
  if (G.phase === 'waiting' || G.phase === 'bite') {
    return { x: G.bobber.x, y: G.bobber.y + G.bobber.dip * 12 };
  }
  return null;
}

function drawSky(ctx, G, pal, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  // sun with halo, drifting west as the day runs
  const dayK = (G.clock - 360) / 840;
  const sunX = 760 + dayK * 340;
  const sunY = HORIZON - 150 + Math.abs(dayK - 0.45) * 190;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,214,150,0.85)');
  halo.addColorStop(0.35, 'rgba(255,180,110,0.35)');
  halo.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();

  // lit clouds
  ctx.fillStyle = 'rgba(255,205,190,0.75)';
  const clouds = [[210, 96, 150], [520, 64, 110], [930, 120, 170], [1150, 70, 120], [700, 170, 90]];
  for (const [cx, cy, s] of clouds) {
    const drift = ((cx + t * 4) % (W + 260)) - 130;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 0.08, 0.24], [0.34, 0.1, 0.26], [0.05, -0.16, 0.24]]) {
      ctx.beginPath();
      ctx.ellipse(drift + ox * s, cy + oy * s, s * r, s * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // gulls
  ctx.strokeStyle = 'rgba(40,50,80,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 263 + t * (14 + i * 3)) % (W + 120)) - 60;
    const gy = 92 + i * 34 + Math.sin(t * 1.7 + i * 2) * 7;
    const flap = Math.sin(t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
  return { sunX, sunY };
}

function palm(ctx, x, y, s, lean, dark) {
  ctx.strokeStyle = dark;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 26 * s, y - 62 * s, x + lean * 58 * s, y - 104 * s);
  ctx.stroke();
  const tx = x + lean * 58 * s;
  const ty = y - 104 * s;
  ctx.lineWidth = 4.4 * s;
  for (let i = 0; i < 7; i++) {
    const ang = -0.25 - i * 0.42;
    const len = (64 - Math.abs(i - 3) * 7) * s;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(ang) * len * 0.6, ty + Math.sin(ang) * len * 0.6 - 12 * s,
      tx + Math.cos(ang) * len, ty + Math.sin(ang) * len + 20 * s,
    );
    ctx.stroke();
  }
  ctx.fillStyle = dark;
  for (const [ox, oy] of [[-6, 6], [7, 8], [0, 13]]) {
    ctx.beginPath();
    ctx.arc(tx + ox * s, ty + oy * s, 5.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIslands(ctx) {
  // far island right
  ctx.fillStyle = 'rgba(52,84,104,0.85)';
  ctx.beginPath();
  ctx.moveTo(1010, HORIZON + 4);
  ctx.quadraticCurveTo(1120, HORIZON - 52, 1245, HORIZON + 4);
  ctx.closePath();
  ctx.fill();
  palm(ctx, 1135, HORIZON - 34, 0.62, 0.7, 'rgba(30,62,72,0.9)');
  palm(ctx, 1185, HORIZON - 22, 0.5, -0.5, 'rgba(30,62,72,0.9)');

  // near island left with palms
  ctx.fillStyle = '#1d5c50';
  ctx.beginPath();
  ctx.moveTo(-30, HORIZON + 26);
  ctx.quadraticCurveTo(120, HORIZON - 58, 330, HORIZON + 16);
  ctx.quadraticCurveTo(180, HORIZON + 44, -30, HORIZON + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath();
  ctx.ellipse(150, HORIZON + 26, 185, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  palm(ctx, 74, HORIZON - 6, 1.25, 0.85, '#14453c');
  palm(ctx, 168, HORIZON - 22, 1.0, 0.45, '#175144');
  palm(ctx, 248, HORIZON - 2, 0.8, -0.6, '#14453c');
}

function drawWater(ctx, G, pal, sunX, t) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.sea[0]);
  grad.addColorStop(0.45, pal.sea[1]);
  grad.addColorStop(1, '#04384a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // sun glitter path
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const y = HORIZON + 8 + ((i * 37) % 330);
    const spread = 26 + (y - HORIZON) * 0.55;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 2.2 + i) * 7;
    const w = 12 + ((i * 29) % 42) * (0.4 + (y - HORIZON) / 330);
    ctx.fillStyle = `rgba(255,196,120,${0.1 + ((i * 13) % 10) / 55})`;
    ctx.fillRect(x - w / 2, y, w, 2.6);
  }
  ctx.restore();

  // moving wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const rows = G.weather.id === 'breeze' ? 26 : 17;
  for (let i = 0; i < rows; i++) {
    const y = HORIZON + 18 + i * 15.5;
    const speed = 12 + i * 2.4;
    for (let j = 0; j < 4; j++) {
      const x = ((j * 347 + i * 131 + t * speed) % (W + 160)) - 80;
      const w = 26 + ((i + j) % 4) * 13;
      ctx.beginPath();
      ctx.moveTo(x, y + Math.sin(t * 2 + i + j) * 1.6);
      ctx.quadraticCurveTo(x + w / 2, y - 3.4, x + w, y);
      ctx.stroke();
    }
  }
}

function drawReef(ctx, t) {
  // underwater silhouettes: coral heads, fans, weed, ambient fish
  const corals = [
    [560, 792, 1.15, '#ff7e67'], [700, 800, 0.9, '#c86dd7'], [860, 794, 1.3, '#ff9f43'],
    [1020, 802, 1.0, '#ff6b9d'], [1170, 790, 1.2, '#f368e0'], [430, 802, 0.8, '#ee5253'],
  ];
  for (const [x, y, s, color] of corals) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.72;
    ctx.lineCap = 'round';
    for (let b = -2; b <= 2; b++) {
      ctx.lineWidth = (7 - Math.abs(b)) * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + b * 17 * s + Math.sin(t * 1.3 + b + x) * 3, y - 34 * s,
        x + b * 27 * s, y - (52 - Math.abs(b) * 9) * s,
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + b * 27 * s, y - (52 - Math.abs(b) * 9) * s, 4.6 * s, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // seaweed
  ctx.strokeStyle = 'rgba(24,140,96,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 500 + i * 66 + ((i * 37) % 23);
    const sway = Math.sin(t * 1.5 + i * 1.3) * 11;
    ctx.beginPath();
    ctx.moveTo(x, 804);
    ctx.quadraticCurveTo(x - sway, 768, x + sway * 1.6, 738 - (i % 3) * 12);
    ctx.stroke();
  }
  // ambient reef fish silhouettes
  const ids = ['clown', 'tang', 'butterfly', 'parrot', 'idol'];
  for (let i = 0; i < 7; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = 16 + i * 4;
    const raw = (i * 211 + t * speed * dir) % (W + 240);
    const x = dir > 0 ? raw - 120 : W + 120 - ((i * 211 + t * speed) % (W + 240));
    const y = 668 + (i % 4) * 27 + Math.sin(t * 2 + i * 2.1) * 6;
    ctx.globalAlpha = 0.5;
    drawFish(ctx, speciesById(ids[i % ids.length]), x, y, 52 + (i % 3) * 14, 0, dir < 0,
      { silhouette: true, t: t + i });
    ctx.globalAlpha = 1;
  }
}

function drawBoatAndAngler(ctx, G, t) {
  const bob = Math.sin(t * 1.35) * 4;
  const tilt = Math.sin(t * 0.9) * 0.008;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(tilt);

  // hull reflection shadow
  ctx.fillStyle = 'rgba(4,44,58,0.4)';
  ctx.beginPath();
  ctx.ellipse(255, 668, 235, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // hull
  const hull = ctx.createLinearGradient(0, 585, 0, 675);
  hull.addColorStop(0, '#a9713f');
  hull.addColorStop(1, '#6e4423');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(38, 592);
  ctx.lineTo(452, 592);
  ctx.quadraticCurveTo(492, 596, 478, 618);
  ctx.quadraticCurveTo(430, 668, 330, 674);
  ctx.lineTo(120, 674);
  ctx.quadraticCurveTo(56, 660, 38, 592);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,40,18,0.55)';
  ctx.lineWidth = 2.4;
  for (const y of [616, 638, 656]) {
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.quadraticCurveTo(260, y + 9, 466, y - 4);
    ctx.stroke();
  }
  // painted stripe + rim
  ctx.fillStyle = '#0e7c86';
  ctx.fillRect(44, 592, 420, 13);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(34, 582, 452, 13);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(34, 592, 452, 4);

  // bench, cooler, bucket with tails
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(96, 560, 150, 12);
  ctx.fillRect(110, 572, 12, 18);
  ctx.fillRect(218, 572, 12, 18);
  ctx.fillStyle = '#e8f4f8';
  ctx.fillRect(392, 548, 58, 38);
  ctx.fillStyle = '#0e7c86';
  ctx.fillRect(392, 548, 58, 11);
  ctx.strokeStyle = '#90a4ae';
  ctx.lineWidth = 2;
  ctx.strokeRect(392, 548, 58, 38);
  ctx.beginPath();
  ctx.moveTo(406, 548);
  ctx.quadraticCurveTo(421, 534, 436, 548);
  ctx.stroke();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.moveTo(150, 548);
  ctx.lineTo(196, 548);
  ctx.lineTo(190, 588);
  ctx.lineTo(156, 588);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.fillRect(147, 542, 52, 9);
  if (G.creel.length > 0) {
    drawFish(ctx, speciesById(G.creel[G.creel.length - 1].id), 173, 538, 46, 0.55, false, { t });
  }

  // angler: legs, shorts, shirt, arms, head, hat
  const ax = 318;
  const deckY = 584;
  ctx.strokeStyle = '#8d5524';
  ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(ax - 4, deckY - 58); ctx.lineTo(ax - 16, deckY - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10, deckY - 58); ctx.lineTo(ax + 26, deckY - 2); ctx.stroke();
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.ellipse(ax - 12, deckY - 1, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 31, deckY - 1, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.moveTo(ax - 24, deckY - 96);
  ctx.lineTo(ax + 30, deckY - 96);
  ctx.lineTo(ax + 34, deckY - 52);
  ctx.lineTo(ax + 8, deckY - 52);
  ctx.lineTo(ax + 2, deckY - 74);
  ctx.lineTo(ax - 8, deckY - 52);
  ctx.lineTo(ax - 28, deckY - 52);
  ctx.closePath();
  ctx.fill();
  const shirt = ctx.createLinearGradient(0, deckY - 168, 0, deckY - 92);
  shirt.addColorStop(0, '#ff8c42');
  shirt.addColorStop(1, '#e85d3d');
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(ax - 26, deckY - 92);
  ctx.quadraticCurveTo(ax - 32, deckY - 150, ax - 12, deckY - 164);
  ctx.lineTo(ax + 24, deckY - 164);
  ctx.quadraticCurveTo(ax + 40, deckY - 140, ax + 34, deckY - 92);
  ctx.closePath();
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#a9713f';
  ctx.beginPath();
  ctx.arc(ax + 6, deckY - 182, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(ax + 13, deckY - 186, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(ax + 12, deckY - 174, 6, 0.3, 2.2);
  ctx.stroke();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath();
  ctx.ellipse(ax + 6, deckY - 196, 34, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ax + 6, deckY - 202, 19, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e7c86';
  ctx.fillRect(ax - 13, deckY - 200, 38, 5);

  // arms to the rod grip
  const tip = rodTip(G);
  const grip = { x: 392, y: deckY - 118 };
  ctx.strokeStyle = '#8d5524';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(ax + 26, deckY - 148);
  ctx.quadraticCurveTo(ax + 58, deckY - 128, grip.x - 14, grip.y + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + 20, deckY - 138);
  ctx.quadraticCurveTo(ax + 62, deckY - 112, grip.x + 16, grip.y - 4);
  ctx.stroke();

  // rod: grip to tip with a bend curve
  const bendK = G.phase === 'fight' && G.fish ? G.fish.tension / 100 : 0.12;
  const ctrl = {
    x: (grip.x + tip.x) / 2 + bendK * 26,
    y: (grip.y + tip.y) / 2 - 34 + bendK * 52,
  };
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 34, grip.y + 20);
  ctx.lineTo(grip.x + 6, grip.y - 2);
  ctx.stroke();
  ctx.strokeStyle = '#6e4a2a';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y + bob * 0);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#37474f';
  ctx.beginPath();
  ctx.arc(grip.x - 6, grip.y + 14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(grip.x - 6, grip.y + 14, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return { tip: { x: tip.x, y: tip.y + bob } };
}

function drawLineAndTackle(ctx, G, tip, t) {
  const target = lineTarget(G);
  if (target) {
    const strain = G.phase === 'fight' && G.fish ? G.fish.strain : 0;
    const tension = G.phase === 'fight' && G.fish ? G.fish.tension : 30;
    let color = 'rgba(255,255,255,0.9)';
    if (strain > 55) color = Math.floor(t * 7) % 2 ? '#ff3b30' : '#ffd23e';
    else if (tension > 80) color = '#ffd23e';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.1;
    const sag = G.phase === 'fight' ? -4 : 42;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
    ctx.stroke();
  }

  if (G.phase === 'casting') {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(G.lure.x, G.lure.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e85d3d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(G.lure.x - 8, G.lure.y + 4);
    ctx.lineTo(G.lure.x + 8, G.lure.y + 4);
    ctx.stroke();
  }

  if (G.phase === 'waiting' || G.phase === 'bite') {
    // approaching shadow fish
    if (G.shadow.visible) {
      ctx.globalAlpha = 0.38;
      drawFish(ctx, speciesById('tang'), G.shadow.x, G.shadow.y, 100, 0, true,
        { silhouette: true, t });
      ctx.globalAlpha = 1;
    }
    const by = G.bobber.y + G.bobber.dip * 13 + Math.sin(t * 3.2) * 2.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(G.bobber.x, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(G.bobber.x, by, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,60,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(G.bobber.x, by, 10, 0, Math.PI * 2);
    ctx.stroke();
    if (G.phase === 'bite') {
      // shrinking hook ring: gold zone = perfect
      const k = Math.max(0, 1 - G.biteAge / 0.95);
      ctx.strokeStyle = G.biteAge < 0.32 ? '#ffd23e' : '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(G.bobber.x, by, 16 + k * 44, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 30px Verdana, Geneva, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(10,40,60,0.85)';
      ctx.lineWidth = 6;
      const label = 'SPACE — HOOK!';
      ctx.strokeText(label, G.bobber.x, by - 66);
      ctx.fillText(label, G.bobber.x, by - 66);
    }
  }

  if (G.phase === 'fight' && G.fish) {
    const f = G.fish;
    const len = 150 * f.sp.size * (0.8 + f.sizeFrac * 0.45);
    drawFish(ctx, f.sp, f.x, f.y, len, f.angle, true, { t });
    if (f.y > 600) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(f.x, 618, len * 0.42, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (G.phase === 'caught' && G.lastCatch) {
    drawFish(ctx, G.lastCatch.sp, 505, 545 + Math.sin(t * 6) * 7,
      150 * G.lastCatch.sp.size, 0.3 + Math.sin(t * 6) * 0.12, true, { t });
  }
}

function drawParticles(ctx, G) {
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,252,255,0.92)';
  for (const p of G.particles) {
    ctx.globalAlpha = Math.min(1, p.life / 0.4);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWeather(ctx, G, t) {
  if (G.weather.id !== 'shower') return;
  ctx.fillStyle = 'rgba(70,90,120,0.2)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(220,240,255,0.55)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const x = ((i * 173 + t * 420) % (W + 80)) - 40;
    const y = ((i * 271 + t * 640) % (H + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
    ctx.stroke();
  }
}

export function drawScene(ctx, G) {
  const t = G.time;
  const pal = palette(G.clock);
  const { sunX } = drawSky(ctx, G, pal, t);
  drawIslands(ctx);
  drawWater(ctx, G, pal, sunX, t);
  drawReef(ctx, t);
  const { tip } = drawBoatAndAngler(ctx, G, t);
  drawLineAndTackle(ctx, G, tip, t);
  drawParticles(ctx, G);
  drawWeather(ctx, G, t);
}
