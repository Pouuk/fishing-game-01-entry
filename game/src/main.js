// Mistfall River — main loop and state machine. One misty day of fishing:
// pick a spot and bait, charge the cast into the golden zone, read the
// bobber, hook on the sink, then fight the fish pattern by pattern.
// Sell the creel, climb the gear ladders, beat the day target by dark.

import { SPOTS, BAITS, WEATHERS, SPECIES, gearTier, spotById } from './config.js';
import {
  createDay, advanceClock, phaseOfDay, judgeCast, pickFish, biteSchedule,
  ReelFight, landFish, loseFish, sellAll, buyGear, daySummary,
} from './mechanics.js';
import { drawScene, drawBoat, VIEW_W, VIEW_H, WATERLINE } from './scene.js';
import { drawAngler, drawRod, drawLine, drawBobber, rodTip, spawnSplash, updateSplashes, ANGLER } from './angler.js';
import { drawFish } from './fish-art.js';
import {
  buttons, drawTopBar, drawSpotPanel, drawCastMeter, drawTensionMeter,
  drawPrompt, drawTitle, drawCatchCard, drawShop, drawLog, drawToast,
  drawHintBar, drawPaused, drawDaySummary,
} from './hud.js';
import { createInput } from './input.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  offsetX = (window.innerWidth - VIEW_W * scale) / 2;
  offsetY = (window.innerHeight - VIEW_H * scale) / 2;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas, (event) => ({
  x: (event.clientX - offsetX) / scale,
  y: (event.clientY - offsetY) / scale,
}));

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');

const game = {
  state: createDay(20261214),
  phase: 'title',
  paused: false,
  time: 0,
  power: 0,
  powerDir: 1,
  cast: null,
  fish: null,
  schedule: null,
  waitElapsed: 0,
  nibblesDone: 0,
  biteElapsed: 0,
  fight: null,
  entry: null,
  bobberX: 900,
  lureT: 0,
  leap: null,
  leapCooldown: 0,
  particles: [],
  toast: null,
  toastT: 0,
  reelClickT: 0,
  visualRng: makeRng(13579),
  ambient: [],
};
for (let i = 0; i < 5; i++) {
  game.ambient.push({
    species: SPECIES[['rainbow', 'grayling', 'char', 'brown', 'minnow'][i]],
    x: 560 + i * 150,
    y: 560 + (i % 3) * 62,
    dir: i % 2 ? -1 : 1,
    speed: 16 + i * 5,
    size: 92 + i * 9,
  });
}

function toast(message) {
  game.toast = message;
  game.toastT = 0;
}

function fishSizePx(fish) {
  return 124 + Math.min(158, fish.kg * 23);
}

function startCharge() {
  game.phase = 'charging';
  game.power = 0;
  game.powerDir = 1;
  sfx.castCharge();
}

function releaseCast() {
  game.cast = judgeCast(game.state, game.power);
  game.state.casts += 1;
  game.phase = 'casting';
  game.lureT = 0;
  game.bobberX = 545 + game.power * 615;
  sfx.castRelease();
}

function lureLands() {
  game.fish = pickFish(game.state, game.cast);
  game.schedule = biteSchedule(game.state, game.cast);
  game.waitElapsed = 0;
  game.nibblesDone = 0;
  game.phase = 'waiting';
  spawnSplash(game.particles, game.bobberX, WATERLINE + 4, 0.55, game.visualRng);
  sfx.plop();
  if (game.cast.perfect) toast('Perfect cast — right in the golden zone');
  else if (!game.cast.inSpot) toast(`Off the ${spotById(game.state.spotId).name} mark…`);
}

function startBite() {
  game.phase = 'bite';
  game.biteElapsed = 0;
  spawnSplash(game.particles, game.bobberX, WATERLINE + 4, 0.8, game.visualRng);
  sfx.bite();
}

function hookFish() {
  const perfect = game.biteElapsed <= 0.30;
  game.fight = new ReelFight(game.state, game.fish, game.cast, perfect);
  game.phase = 'reeling';
  game.leap = null;
  game.leapCooldown = 0.4;
  spawnSplash(game.particles, game.bobberX, WATERLINE + 4, 1.1, game.visualRng);
  sfx.hook();
  sfx.splash(true);
  if (perfect) toast('Perfect hook!');
}

function resolveFight(outcome) {
  const state = game.state;
  if (outcome === 'caught') {
    game.entry = landFish(state, game.fish, game.fight.perfectHook);
    game.phase = 'caught';
    sfx.catchJingle(game.fish.species.rarity === 'legendary');
    spawnSplash(game.particles, 470, WATERLINE + 4, 1.2, game.visualRng);
  } else {
    loseFish(state);
    game.phase = 'aim';
    toast(outcome === 'line-break' ? 'The line snapped!' : 'It threw the hook…');
    if (outcome === 'line-break') sfx.lineBreak(); else sfx.escape();
  }
  game.fight = null;
  advanceClock(state, 12);
}

function handleIntent(intent) {
  const state = game.state;
  ensureAudio();
  if (intent === 'pause') { game.paused = !game.paused; return; }
  if (intent === 'mute') {
    setMuted(!isMuted());
    toast(isMuted() ? 'Sound off' : 'Sound on');
    return;
  }
  if (game.paused) return;

  if (intent.startsWith('spot') && (game.phase === 'aim' || game.phase === 'title')) {
    state.spotId = SPOTS[Number(intent.slice(4))].id;
    sfx.uiClick();
    return;
  }
  if (intent.startsWith('bait') && intent.length > 4 && (game.phase === 'aim' || game.phase === 'title')) {
    state.baitId = BAITS[Number(intent.slice(4))].id;
    sfx.uiClick();
    return;
  }
  if (intent === 'bait' && (game.phase === 'aim' || game.phase === 'title')) {
    const idx = BAITS.findIndex((b) => b.id === state.baitId);
    state.baitId = BAITS[(idx + 1) % BAITS.length].id;
    sfx.uiClick();
    return;
  }
  if (intent === 'shop' && (game.phase === 'aim' || game.phase === 'shop')) {
    game.phase = game.phase === 'shop' ? 'aim' : 'shop';
    sfx.uiClick();
    return;
  }
  if (intent === 'log' && (game.phase === 'aim' || game.phase === 'log')) {
    game.phase = game.phase === 'log' ? 'aim' : 'log';
    sfx.uiClick();
    return;
  }
  if (intent === 'sell' && game.phase === 'shop') {
    const total = sellAll(state);
    if (total > 0) { sfx.coin(); toast(`Sold for ${total} coins`); }
    return;
  }
  if (intent.startsWith('buy-') && game.phase === 'shop') {
    const result = buyGear(state, intent.slice(4));
    if (result.ok) { sfx.buy(); toast(`${result.tier.name} equipped`); }
    else sfx.denied();
    return;
  }

  if (intent !== 'action') return;
  switch (game.phase) {
    case 'title':
      game.phase = 'aim';
      break;
    case 'aim':
      startCharge();
      break;
    case 'bite':
      hookFish();
      break;
    case 'caught':
      game.phase = state.dayOver ? 'summary' : 'aim';
      break;
    case 'shop':
    case 'log':
      game.phase = 'aim';
      break;
    case 'summary': {
      const seed = (state.seed * 1103515245 + 12345) >>> 0;
      game.state = createDay(seed);
      game.phase = 'title';
      break;
    }
    default:
      break;
  }
}

function update(dt) {
  const state = game.state;
  game.time += dt;
  if (game.toast) {
    game.toastT += dt;
    if (game.toastT > 2.6) game.toast = null;
  }
  for (const a of game.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > 1240) a.dir = -1;
    if (a.x < 480) a.dir = 1;
  }

  while (input.pressed.length) handleIntent(input.pressed.shift());
  while (input.clicks.length) {
    const click = input.clicks.shift();
    const hit = buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w
      && click.y >= b.y && click.y <= b.y + b.h);
    if (hit) {
      // A panel click is not a cast: swallow the queued action press.
      const idx = input.pressed.indexOf('action');
      if (idx >= 0) input.pressed.splice(idx, 1);
      handleIntent(hit.intent);
    }
  }
  if (game.paused) return;

  switch (game.phase) {
    case 'charging': {
      game.power += game.powerDir * dt / 1.05;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      if (!input.held) releaseCast();
      break;
    }
    case 'casting': {
      game.lureT += dt / 0.72;
      if (game.lureT >= 1) lureLands();
      break;
    }
    case 'waiting': {
      game.waitElapsed += dt;
      advanceClock(state, dt * 2.4);
      const nibbleAt = game.schedule.wait * (0.35 + 0.2 * game.nibblesDone);
      if (game.nibblesDone < game.schedule.nibbles && game.waitElapsed >= nibbleAt) {
        game.nibblesDone += 1;
        sfx.nibble();
        spawnSplash(game.particles, game.bobberX, WATERLINE + 4, 0.3, game.visualRng);
      }
      if (game.waitElapsed >= game.schedule.wait) startBite();
      break;
    }
    case 'bite': {
      game.biteElapsed += dt;
      if (game.biteElapsed > game.schedule.hookWindow) {
        loseFish(state);
        game.phase = 'aim';
        toast('Too slow — it spat the bait');
        sfx.escape();
        advanceClock(state, 8);
      }
      break;
    }
    case 'reeling': {
      const fight = game.fight;
      const outcome = fight.update(dt, input.held);
      advanceClock(state, dt * 2.4);
      if (input.held) {
        game.reelClickT -= dt;
        if (game.reelClickT <= 0) { sfx.reelClick(); game.reelClickT = 0.09; }
      }
      if (fight.tension > 88 && game.visualRng() < dt * 3) sfx.strain();
      // Leaps: surge and shake throw the fish clear of the water.
      game.leapCooldown -= dt;
      if (!game.leap && game.leapCooldown <= 0
        && (fight.pattern === 'surge' || fight.pattern === 'shake')) {
        game.leap = { t: 0, dur: 0.78 };
        spawnSplash(game.particles, fishScreenX(), WATERLINE + 4, 1.15, game.visualRng);
        sfx.splash(true);
      }
      if (game.leap) {
        game.leap.t += dt;
        if (game.leap.t >= game.leap.dur) {
          spawnSplash(game.particles, fishScreenX(), WATERLINE + 4, 1.25, game.visualRng);
          sfx.splash(true);
          game.leap = null;
          game.leapCooldown = 1.1 + game.visualRng() * 1.6;
        }
      }
      if (outcome) resolveFight(outcome);
      break;
    }
    default:
      break;
  }
}

function fishScreenX() {
  if (!game.fight) return game.bobberX;
  return 462 + game.fight.distance * 16.5;
}

function rodPose() {
  switch (game.phase) {
    case 'charging': return { angle: -1.12 + game.power * 0.25, bend: 0.12, lean: -0.05, armLift: 1 };
    case 'casting': return { angle: -1.12 + game.lureT * 0.85, bend: 0.3 * (1 - game.lureT), lean: 0.06, armLift: 1 - game.lureT };
    case 'waiting': return { angle: -0.55, bend: 0.05, lean: 0.01, armLift: 0 };
    case 'bite': return { angle: -0.62, bend: 0.34, lean: 0.05, armLift: 0.15 };
    case 'reeling': {
      const t = game.fight ? game.fight.tension / 100 : 0.4;
      return { angle: -0.52, bend: 0.25 + t * 0.75, lean: -0.04 - t * 0.07, armLift: 0.1 };
    }
    case 'caught': return { angle: -0.85, bend: 0.1, lean: -0.03, armLift: 0.5 };
    default: return { angle: -0.66, bend: 0.04, lean: 0, armLift: 0.08 };
  }
}

function drawFightFish() {
  const fight = game.fight;
  const fish = game.fish;
  const x = fishScreenX();
  let y = WATERLINE + 92 + Math.sin(game.time * 2.2) * 10;
  let rotation = 0.12;
  if (game.leap) {
    const t = game.leap.t / game.leap.dur;
    y = WATERLINE + 26 - Math.sin(t * Math.PI) * 196;
    rotation = -0.85 + t * 1.7;
  } else if (fight.pattern === 'dive') {
    y = WATERLINE + 168;
    rotation = 0.5;
  }
  const size = fishSizePx(fish);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  drawFish(ctx, fish.species, size, { bend: Math.sin(game.time * 9) * 0.05 });
  ctx.restore();
  return { mouthX: x - size * fish.species.art.length * 0.48, mouthY: y - 6, x, y };
}

function drawWaitingFish() {
  // The shadow that circles the bobber while you wait.
  const t = game.phase === 'bite' ? 1 : Math.min(1, game.waitElapsed / game.schedule.wait);
  const approach = 1 - Math.pow(1 - t, 2);
  const circle = Math.sin(game.time * 0.9) * (1 - approach) * 90;
  const x = game.bobberX + (1 - approach) * 260 + circle;
  const y = WATERLINE + 74 + Math.sin(game.time * 1.7) * 12;
  ctx.save();
  ctx.translate(x, y);
  drawFish(ctx, game.fish.species, fishSizePx(game.fish) * 0.8, { shadow: true });
  ctx.restore();
}

function render() {
  const state = game.state;
  const phase = phaseOfDay(state.minutes);
  const weather = WEATHERS[state.weather];
  drawScene(ctx, game.time, phase, weather);

  // Ambient shadows drift through the deep water.
  for (const a of game.ambient) {
    ctx.save();
    ctx.translate(a.x, a.y + Math.sin(game.time * 1.3 + a.x * 0.01) * 7);
    drawFish(ctx, a.species, a.size, { shadow: true, flip: a.dir > 0, alpha: 0.34 });
    ctx.restore();
  }

  const bob = drawBoat(ctx, 316, WATERLINE - 26, game.time);
  const pose = rodPose();
  drawAngler(ctx, game.time, { lean: pose.lean, armLift: pose.armLift, bob });
  const rod = rodTip(pose.angle, pose.bend);
  rod.gripY += bob;
  rod.tipY += bob;
  drawRod(ctx, rod);

  // Line and whatever is on the end of it.
  if (game.phase === 'casting') {
    const t = game.lureT;
    const startX = rod.tipX;
    const startY = rod.tipY;
    const x = startX + (game.bobberX - startX) * t;
    const y = startY + (WATERLINE - startY) * t - Math.sin(t * Math.PI) * 190;
    drawLine(ctx, rod.tipX, rod.tipY, x, y, 0.25, game.time);
    ctx.fillStyle = '#e8452c';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (game.phase === 'waiting' || game.phase === 'bite') {
    drawWaitingFish();
    const sink = game.phase === 'bite' ? Math.min(1, game.biteElapsed * 5) : 0.12;
    const bobY = drawBobber(ctx, game.bobberX, WATERLINE + 2, sink, game.time);
    drawLine(ctx, rod.tipX, rod.tipY, game.bobberX, bobY - 22, game.phase === 'bite' ? 0.05 : 0.55, game.time);
    if (game.phase === 'bite') {
      // Shrinking ring: the hook window, made visible.
      const left = Math.max(0, 1 - game.biteElapsed / game.schedule.hookWindow);
      ctx.strokeStyle = left > 0.35 ? '#ffd23e' : '#e8452c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(game.bobberX, bobY - 8, 16 + left * 30, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
      ctx.stroke();
    }
  } else if (game.phase === 'reeling' && game.fight) {
    const mouth = drawFightFish();
    drawLine(ctx, rod.tipX, rod.tipY, mouth.mouthX, mouth.mouthY,
      game.fight.tension < 20 ? 0.5 : 0.02, game.time, game.fight.strainFraction > 0.5);
  } else if (game.phase === 'aim' || game.phase === 'charging' || game.phase === 'title') {
    const dangleX = rod.tipX + 6;
    const dangleY = rod.tipY + 64 + Math.sin(game.time * 2) * 4;
    drawLine(ctx, rod.tipX, rod.tipY, dangleX, dangleY, 0.9, game.time);
    ctx.fillStyle = '#e8452c';
    ctx.beginPath();
    ctx.arc(dangleX, dangleY, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  updateSplashes(ctx, game.particles, game.paused ? 0 : lastDt);

  // Interface.
  drawTopBar(ctx, state);
  if (game.phase === 'title') drawTitle(ctx, state);
  if (['aim', 'charging', 'waiting', 'bite'].includes(game.phase)) {
    drawSpotPanel(ctx, state, game.phase === 'aim' || game.phase === 'title');
  }
  if (game.phase === 'charging') {
    drawCastMeter(ctx, game.power, spotById(state.spotId), gearTier(state, 'rod').goldenZone / 2);
  }
  if (game.phase === 'reeling' && game.fight) drawTensionMeter(ctx, game.fight);
  if (game.phase === 'bite') drawPrompt(ctx, 'SPACE — HOOK!', 'strike before it spits the bait', game.time);
  if (game.phase === 'caught' && game.entry) {
    drawCatchCard(ctx, game.entry, SPECIES[game.entry.speciesId], game.time);
  }
  if (game.phase === 'shop') drawShop(ctx, state);
  if (game.phase === 'log') drawLog(ctx, state);
  if (game.phase === 'summary') drawDaySummary(ctx, daySummary(state), state);
  if (game.toast) {
    const alpha = game.toastT < 0.2 ? game.toastT / 0.2 : game.toastT > 2.1 ? (2.6 - game.toastT) / 0.5 : 1;
    drawToast(ctx, game.toast, Math.max(0, Math.min(1, alpha)));
  }
  const hints = {
    title: 'SPACE to start · 1/2/3 spot · B bait · S shop · L log',
    aim: 'HOLD SPACE to charge the cast · release in the golden zone',
    charging: 'Release in the golden zone!',
    waiting: 'Watch the bobber… nibbles are teases',
    reeling: 'HOLD to reel · ease off in the red · slack line loses fish',
  };
  if (hints[game.phase]) drawHintBar(ctx, hints[game.phase]);
  if (game.paused) drawPaused(ctx);
}

// --- Screenshot staging -------------------------------------------------
// ?shot=1..4 freezes a representative moment for the entry screenshots.
function freezeSplash(x, power) {
  spawnSplash(game.particles, x, WATERLINE + 4, power, game.visualRng);
  for (const p of game.particles) {
    p.life = p.ttl * 0.34;
    if (!p.ring) {
      p.x += p.vx * p.life;
      p.y += p.vy * p.life + 320 * p.life * p.life;
      p.vy += 640 * p.life;
    }
  }
}

function stagedLog(values) {
  return values.map((value, i) => ({
    speciesId: 'rainbow', name: 'Rainbow Trout', rarity: 'common',
    kg: 1 + i * 0.2, value, perfect: false, sold: false,
  }));
}

function stageShot(n) {
  const state = game.state;
  game.time = 12.4;
  if (n === 1) {
    // Cover: title over a Crystal Salmon leaping on a taut line.
    state.coins = 186;
    state.caught = 7;
    state.streak = 3;
    state.minutes = 6 * 60 + 5;
    state.log = stagedLog([38, 44, 52, 47, 58, 41, 66]);
    game.phase = 'reeling';
    game.cast = judgeCast(state, 0.66);
    game.fish = { speciesId: 'salmon', species: SPECIES.salmon, kg: 4.6, value: 64 };
    game.fight = new ReelFight(state, game.fish, game.cast, true);
    game.fight.pattern = 'surge';
    game.fight.tension = 66;
    game.fight.distance = 20.5;
    game.leap = { t: 0.34, dur: 0.78 };
    freezeSplash(fishScreenX(), 1.3);
    game.shotTitle = true;
  } else if (n === 2) {
    state.coins = 124;
    state.caught = 4;
    state.minutes = 6 * 60 + 40;
    state.log = stagedLog([34, 42, 51, 58]);
    game.phase = 'bite';
    game.bobberX = 905;
    game.cast = judgeCast(state, 0.65);
    game.fish = { speciesId: 'char', species: SPECIES.char, kg: 1.9, value: 24 };
    game.schedule = { wait: 4, nibbles: 2, hookWindow: 0.85 };
    game.waitElapsed = 4;
    game.biteElapsed = 0.12;
    freezeSplash(game.bobberX, 0.9);
  } else if (n === 3) {
    state.coins = 262;
    state.caught = 11;
    state.streak = 4;
    state.minutes = 6 * 60 + 50;
    state.log = stagedLog([30, 38, 44, 52, 47, 58, 41, 66, 39, 55, 62]);
    state.spotId = 'glacierdeep';
    state.baitId = 'spoon';
    game.phase = 'reeling';
    game.cast = judgeCast(state, 0.88);
    game.fish = { speciesId: 'leviathan', species: SPECIES.leviathan, kg: 16.4, value: 380 };
    game.fight = new ReelFight(state, game.fish, game.cast, false);
    game.fight.pattern = 'shake';
    game.fight.tension = 71;
    game.fight.distance = 21;
    game.fight.stamina = game.fight.maxStamina * 0.58;
    game.fight.strain = game.fight.strainCapacity * 0.34;
    game.leap = { t: 0.3, dur: 0.78 };
    freezeSplash(fishScreenX(), 1.5);
  } else if (n === 4) {
    state.coins = 214;
    state.caught = 9;
    state.minutes = 11 * 60 + 20;
    state.weather = 'clear';
    state.gear.rod = 1;
    state.log = [
      { speciesId: 'rainbow', name: 'Rainbow Trout', rarity: 'common', kg: 1.12, value: 13, perfect: false, sold: false },
      { speciesId: 'char', name: 'Alpine Char', rarity: 'uncommon', kg: 1.86, value: 24, perfect: true, sold: false },
      { speciesId: 'brown', name: 'Brown Trout', rarity: 'uncommon', kg: 2.31, value: 28, perfect: false, sold: false },
      { speciesId: 'salmon', name: 'Crystal Salmon', rarity: 'rare', kg: 4.62, value: 64, perfect: false, sold: false },
      { speciesId: 'pike', name: 'Northern Pike', rarity: 'rare', kg: 3.94, value: 47, perfect: true, sold: false },
    ];
    game.phase = 'shop';
  }
}

let lastDt = 1 / 60;
let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  lastDt = shotMode ? 0 : dt;
  if (!shotMode) update(dt);
  render();
  if (game.shotTitle) drawTitle(ctx, game.state);
  requestAnimationFrame(frame);
}

if (shotMode) stageShot(Number(shotMode));
requestAnimationFrame(frame);
