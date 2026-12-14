// Coral Hour boot: canvas letterboxing, keyboard/mouse input, the frame
// loop, and deterministic screenshot staging via ?shot=cover|bite|reel|shop.
import { speciesById } from './config.js';
import {
  buyGear, createGame, cycleBait, sellAll, setSpot, update,
} from './mechanics.js';
import { drawScene } from './scene.js';
import { drawHud } from './hud.js';
import { initAudio, playEvent } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const G = createGame(20261214);
G.showTitle = true;
const input = { hold: false, pressed: false };

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  const cssW = Math.floor(1280 * scale);
  const cssH = Math.floor(800 * scale);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 800,
  };
}

function press() {
  initAudio();
  if (!input.hold) input.pressed = true;
  input.hold = true;
  if (G.phase === 'idle') G.showTitle = false;
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toGameCoords(event);
  const zone = [...G.clickZones].reverse()
    .find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
  if (zone) {
    initAudio();
    if (zone.action === 'spot') setSpot(G, zone.data);
    else if (zone.action === 'bait') cycleBait(G, 1);
    else if (zone.action === 'sell') sellAll(G);
    else if (zone.action === 'buy') buyGear(G, zone.data);
    return;
  }
  press();
});
window.addEventListener('pointerup', () => { input.hold = false; });
window.addEventListener('pointercancel', () => { input.hold = false; });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'arrowdown') {
    event.preventDefault();
    press();
  } else if (key >= '1' && key <= '3') setSpot(G, Number(key) - 1);
  else if (key === 'q') cycleBait(G, -1);
  else if (key === 'e') cycleBait(G, 1);
  else if (key === 's') { G.shopOpen = !G.shopOpen; G.bookOpen = false; initAudio(); }
  else if (key === 'c') { G.bookOpen = !G.bookOpen; G.shopOpen = false; initAudio(); }
  else if (key === 'p') G.paused = !G.paused;
  else if (key === 'm') G.muted = !G.muted;
  else if (key === 'escape') { G.shopOpen = false; G.bookOpen = false; G.paused = false; }
  else if (key === 'enter' && G.shopOpen) sellAll(G);
  else if (G.shopOpen && key === '4') buyGear(G, 'rod');
  else if (G.shopOpen && key === '5') buyGear(G, 'line');
  else if (G.shopOpen && key === '6') buyGear(G, 'reel');
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'ArrowDown') input.hold = false;
});

// ---- deterministic screenshot staging -------------------------------------
function stageFish(id, kg, opts) {
  const sp = speciesById(id);
  G.fish = {
    sp, kg, sizeFrac: 0.72, perfectHook: true,
    stamina: sp.stamina * 0.55, maxStamina: sp.stamina,
    distance: 62, tension: 68, strain: 0, slack: 0,
    pattern: 'run', patternT: 1.4, x: 880, y: 500, angle: -0.45, jumpT: 0,
    ...opts,
  };
  G.phase = 'fight';
}

function stageSplash(x, y, count, spread) {
  // scattered droplets, deterministic pseudo-random so shots replay exactly
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < count; i++) {
    const dx = (rand() * 2 - 1) * spread;
    const lift = (1 - Math.abs(dx) / spread) * 64 * rand();
    G.particles.push({
      x: x + dx, y: y - lift - rand() * 18,
      vx: dx * 1.4, vy: -80 - rand() * 130,
      life: 0.35 + rand() * 0.45, maxLife: 0.8, r: 1.8 + rand() * 2.6,
    });
  }
  G.ripples.push({ x, y: y + 14, r: 40, a: 0.55 });
}

function stageShot(name) {
  G.time = 12.34;
  G.message = '';
  G.messageT = 0;
  if (name === 'cover') {
    G.clock = 1062; // 17:42 golden hour
    G.coins = 486; G.caughtToday = 7; G.streak = 3; G.soldToday = 310;
    G.spotIdx = 2; G.baitIdx = 2; G.gear = { rod: 1, line: 1, reel: 1 };
    G.creel = [{ id: 'tang', name: 'Royal Blue Tang', kg: 0.9, value: 38 }];
    stageFish('sailfish', 31.5, { x: 855, y: 500, angle: 0.5, tension: 71, pattern: 'run' });
    stageSplash(845, 612, 42, 150);
  } else if (name === 'bite') {
    G.showTitle = false;
    G.clock = 452; // 07:32 dawn
    G.coins = 210; G.caughtToday = 3; G.streak = 2; G.soldToday = 96;
    G.spotIdx = 1; G.baitIdx = 1;
    G.phase = 'bite';
    G.biteAge = 0.17;
    G.bobber = { x: 985, y: 617, dip: 1 };
    G.shadow = { x: 1032, y: 652, visible: true };
    stageSplash(985, 612, 18, 70);
  } else if (name === 'reel') {
    G.showTitle = false;
    G.clock = 1086; // 18:06 dusk
    G.coins = 512; G.caughtToday = 9; G.streak = 4; G.soldToday = 402;
    G.spotIdx = 2; G.baitIdx = 3; G.gear = { rod: 1, line: 1, reel: 1 };
    stageFish('shark', 16.8, {
      x: 820, y: 512, angle: 0.42, tension: 79, strain: 63,
      pattern: 'shake', stamina: 52,
    });    stageSplash(820, 612, 38, 140);
  } else if (name === 'shop') {
    G.showTitle = false;
    G.clock = 1018;
    G.coins = 640; G.caughtToday = 11; G.streak = 2; G.soldToday = 355;
    G.gear = { rod: 1, line: 1, reel: 1 };
    G.creel = [
      { id: 'parrot', name: 'Rainbow Parrotfish', kg: 2.1, value: 71 },
      { id: 'tang', name: 'Royal Blue Tang', kg: 0.9, value: 38 },
      { id: 'trevally', name: 'Giant Trevally', kg: 6.4, value: 148 },
      { id: 'idol', name: 'Moorish Idol', kg: 1.1, value: 82 },
      { id: 'clown', name: 'Clown Anemonefish', kg: 0.3, value: 17 },
    ];
    for (const f of G.creel) G.collection[f.id] = { count: 2, best: f.kg };
    G.collection.butterfly = { count: 3, best: 0.6 };
    G.collection.lion = { count: 1, best: 1.4 };
    G.shopOpen = true;
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    update(G, dt, input);
    for (const name of G.events) playEvent(name, G.muted);
  }
  input.pressed = false;
  const scale = canvas.width / 1280;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawScene(ctx, G);
  drawHud(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
