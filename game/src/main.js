// Duskwater Pier — entry point. Owns the canvas (responsive 16:10
// letterbox, DPR-aware), the game loop, screen flow (title / play / day
// summary) and the wiring between input, fishing, render, HUD and audio.

import { VIEW, dailyTarget } from './config.js';
import { makeRng } from './random.js';
import { SPOTS, spotById } from './world.js';
import { makeWorld } from './world.js';
import { makePlayer, gearStats } from './player.js';
import { makeFishing } from './fishing.js';
import { makeParticles, drawScene } from './render.js';
import { drawHud, hudButtons } from './hud.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 7;
const shot = Number(params.get('shot')) || 0;

const rng = makeRng(seed * 7919 + 13);
const game = {
  world: makeWorld(),
  player: makePlayer(),
  fishing: makeFishing(rng),
  particles: makeParticles(),
  audio: makeAudio(),
  screen: 'title',
  panel: null,
  paused: false,
  lastDay: null,
  shotTime: null,
  get stats() { return gearStats(this.player.gear); },
};
game.fishing.spot = SPOTS[1];
if (shot >= 1 && shot <= 4) applyShot(game, shot);

// --- responsive canvas -----------------------------------------------------
let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  viewScale = Math.min(w / VIEW.width, h / VIEW.height);
  viewOffsetX = (w - VIEW.width * viewScale) / 2;
  viewOffsetY = (h - VIEW.height * viewScale) / 2;
  canvas.dataset.dpr = String(dpr);
}
window.addEventListener('resize', resize);
resize();

function toDesign(clientX, clientY) {
  return {
    x: (clientX - viewOffsetX) / viewScale,
    y: (clientY - viewOffsetY) / viewScale,
  };
}

const input = makeInput(canvas, toDesign);

// --- actions -----------------------------------------------------------------
function startPlay() {
  game.screen = 'play';
  game.audio.unlock();
  game.audio.play('click');
}

function togglePanel(name) {
  game.panel = game.panel === name ? null : name;
  game.audio.play('click');
}

function handleButton(id) {
  const { player, fishing } = game;
  if (id.startsWith('spot:')) {
    fishing.chooseSpot(spotById(id.slice(5)));
    game.audio.play('click');
    return true;
  }
  if (id === 'log' || id === 'shop') { togglePanel(id); return true; }
  if (id === 'mute') { game.audio.toggleMute(); return true; }
  if (id === 'pause') { game.paused = !game.paused; return true; }
  if (id === 'sell-all') {
    const total = player.sellAll();
    if (total > 0) {
      game.audio.play('coin');
      fishing.say(`Sold the catch for ${total} coins.`);
    }
    return true;
  }
  if (id.startsWith('buy:')) {
    if (player.buy(id.slice(4))) {
      game.audio.play('buy');
      fishing.say('New gear rigged and ready.');
    } else {
      fishing.say('Not enough coins for that yet.');
    }
    return true;
  }
  return false;
}

input.on('click', (pos) => {
  game.audio.unlock();
  if (game.screen !== 'play') return;
  for (const button of hudButtons(game)) {
    if (pos.x >= button.x && pos.x <= button.x + button.w
      && pos.y >= button.y && pos.y <= button.y + button.h) {
      if (handleButton(button.id)) game.suppressPress = true;
      return;
    }
  }
});

input.on('press', () => {
  game.audio.unlock();
  if (game.screen === 'title' || game.screen === 'summary') {
    startPlay();
    return;
  }
  if (game.paused || game.panel) return;
  if (game.suppressPress) { game.suppressPress = false; return; }
  game.fishing.press(game.stats);
});

input.on('release', () => {
  if (game.screen !== 'play' || game.paused || game.panel) return;
  game.fishing.release(game.stats, game.world.phase);
});

input.on('key', ({ code }) => {
  game.audio.unlock();
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    game.fishing.chooseSpot(SPOTS[Number(code.slice(-1)) - 1]);
  } else if (code === 'KeyL') {
    togglePanel('log');
  } else if (code === 'KeyB') {
    togglePanel('shop');
  } else if (code === 'KeyM') {
    game.audio.toggleMute();
  } else if (code === 'KeyP' || code === 'Escape') {
    if (game.panel) game.panel = null;
    else game.paused = !game.paused;
  }
});

// --- event cues from the fishing machine --------------------------------------
function drainEvents() {
  const { fishing, particles, audio, player, world } = game;
  for (const event of fishing.events) {
    audio.play(event.kind, event);
    if (event.kind === 'plop' || event.kind === 'bite' || event.kind === 'nibble') {
      particles.splash(event.x, event.y + 4, event.kind === 'bite' ? 1.3 : 0.7);
    }
    if (event.kind === 'caught' && fishing.result) {
      player.addCatch(fishing.result, world.day, world.phase);
      particles.sparkle(430, 380);
      particles.splash(500, 470, 1.1);
    }
  }
  fishing.events.length = 0;
}

// --- main loop ------------------------------------------------------------------
let lastStamp = performance.now();
let elapsed = 0;
let rippleTimer = 0;

function frame(stamp) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  elapsed += dt;
  const time = game.shotTime !== null ? game.shotTime : elapsed;

  if (game.shotTime === null && !game.paused && game.screen === 'play') {
    const newDay = game.world.tick(dt);
    if (newDay) {
      game.lastDay = {
        day: game.world.day - 1,
        earned: game.player.todayEarned,
        target: dailyTarget(game.world.day - 1),
        count: game.player.todayCount,
      };
      game.player.startNewDay();
      game.screen = 'summary';
      game.panel = null;
      game.audio.play('day');
    }
    if (!game.panel) {
      game.fishing.update(dt, game.stats, game.world.phase, input.holding);
    }
    drainEvents();
    game.particles.update(dt);
    // Idle ripples keep the water alive.
    rippleTimer -= dt;
    if (rippleTimer <= 0) {
      rippleTimer = 0.7 + Math.random() * 0.9;
      const spot = SPOTS[Math.floor(Math.random() * SPOTS.length)];
      game.particles.ripple(
        spot.x0 + Math.random() * (spot.x1 - spot.x0),
        400 + Math.random() * 260);
    }
  }

  const dpr = Number(canvas.dataset.dpr || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0d1a24';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.translate(viewOffsetX, viewOffsetY);
  ctx.scale(viewScale, viewScale);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();

  drawScene(ctx, game, time);
  drawHud(ctx, game, time);
}
requestAnimationFrame(frame);
