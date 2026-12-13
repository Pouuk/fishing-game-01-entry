// Interface drawn over the lake: top status bar, bottom controls, cast and
// tension meters, the catch card, and the log / shop panels. Buttons are
// laid out here and exported so main.js can hit-test clicks against the
// exact same rectangles.

import { VIEW, PALETTE, FONT, dailyTarget } from './config.js';
import { clamp } from './random.js';
import { SPOTS, PHASE_LABEL } from './world.js';
import { GEAR_TRACKS } from './player.js';
import { RARITY_NAMES, speciesById } from './species.js';
import { drawFish, roundRect } from './render.js';

const TOP_H = 66;
const BOTTOM_Y = 734;
const PANEL = { x: 824, y: 84, w: 432, h: 632 };

export function hudButtons(game) {
  const buttons = [];
  // Spot selectors, bottom left.
  SPOTS.forEach((spot, i) => {
    buttons.push({
      id: `spot:${spot.id}`, x: 18 + i * 196, y: BOTTOM_Y + 12, w: 184, h: 42,
      label: `${spot.key} ${spot.name}`,
    });
  });
  // Panel + utility buttons, bottom right.
  const utils = [
    ['log', 'Log (L)'], ['shop', 'Shop (B)'],
    ['mute', game.audio.muted ? 'Unmute (M)' : 'Mute (M)'],
    ['pause', game.paused ? 'Resume (P)' : 'Pause (P)'],
  ];
  utils.forEach(([id, label], i) => {
    buttons.push({ id, x: 700 + i * 140, y: BOTTOM_Y + 12, w: 130, h: 42, label });
  });
  if (game.panel === 'log' && game.player.log.length > 0) {
    buttons.push({
      id: 'sell-all', x: PANEL.x + 24, y: PANEL.y + PANEL.h - 76,
      w: PANEL.w - 48, h: 52, label: 'Sell all',
    });
  }
  if (game.panel === 'shop') {
    if (game.player.log.length > 0) {
      buttons.push({
        id: 'sell-all', x: PANEL.x + 24, y: PANEL.y + 76,
        w: PANEL.w - 48, h: 48, label: 'Sell all',
      });
    }
    GEAR_TRACKS.forEach((track, i) => {
      const y = PANEL.y + 168 + i * 148;
      buttons.push({
        id: `buy:${track.id}`, x: PANEL.x + PANEL.w - 152, y: y + 62,
        w: 128, h: 46, label: 'Buy',
      });
    });
  }
  return buttons;
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function coinIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b84c';
  ctx.fill();
  ctx.strokeStyle = '#a87a24';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(168, 122, 36, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawTopBar(ctx, game) {
  const { world, player } = game;
  ctx.fillStyle = 'rgba(18, 30, 40, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, TOP_H);
  ctx.fillStyle = 'rgba(242, 212, 146, 0.35)';
  ctx.fillRect(0, TOP_H, VIEW.width, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  coinIcon(ctx, 36, 33, 15);
  ctx.font = FONT.big;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(String(player.coins), 60, 35);
  ctx.font = FONT.body;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`Day ${world.day}`, 176, 35);

  // Clock, phase and daily target progress, centred.
  ctx.textAlign = 'center';
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`${world.clockText()}  ${PHASE_LABEL[world.phase]}`, 640, 26);
  const target = dailyTarget(world.day);
  const progress = clamp(player.todayEarned / target, 0, 1);
  ctx.fillStyle = 'rgba(246, 234, 210, 0.22)';
  roundRect(ctx, 470, 46, 340, 12, 6);
  ctx.fill();
  ctx.fillStyle = progress >= 1 ? PALETTE.good : PALETTE.amber;
  if (progress > 0) {
    roundRect(ctx, 470, 46, Math.max(14, 340 * progress), 12, 6);
    ctx.fill();
  }
  ctx.font = FONT.tiny;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Target ${player.todayEarned} / ${target} coins`, 640, 52);

  // Today's catch, right.
  ctx.textAlign = 'right';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Fish today: ${player.todayCount}`, 1256, 26);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.cream;
  const gearText = GEAR_TRACKS
    .map((t) => `${t.name} ${'●'.repeat(player.gear[t.id] + 1)}${'○'.repeat(2 - player.gear[t.id])}`)
    .join('   ');
  ctx.fillText(`Catch value ${player.todayValue}c    ${gearText}`, 1256, 52);
  ctx.textBaseline = 'alphabetic';
}

function hintFor(game) {
  const { fishing } = game;
  if (game.screen === 'title') return 'Press Enter to start fishing';
  if (game.paused) return 'Paused — press P to resume';
  switch (fishing.state) {
    case 'idle':
      return fishing.spot
        ? `${fishing.spot.name}: ${fishing.spot.note}  Hold SPACE to cast.`
        : 'Pick a spot with 1, 2 or 3.';
    case 'charging': return 'Release in the golden zone for a perfect cast…';
    case 'casting': return 'Away it goes…';
    case 'waiting': return 'Wait for the bobber to plunge. Do not strike at nibbles!';
    case 'bite': return 'NOW! Press SPACE to hook it!';
    case 'reeling':
      return fishing.surging
        ? 'It is running — ease off the reel!'
        : 'Hold SPACE to reel. Keep tension in the green.';
    case 'caught': return 'Into the log it goes.';
    default: return '';
  }
}

function drawBottomBar(ctx, game) {
  ctx.fillStyle = 'rgba(18, 30, 40, 0.82)';
  ctx.fillRect(0, BOTTOM_Y, VIEW.width, VIEW.height - BOTTOM_Y);
  ctx.fillStyle = 'rgba(242, 212, 146, 0.35)';
  ctx.fillRect(0, BOTTOM_Y - 2, VIEW.width, 2);

  for (const button of hudButtons(game)) {
    if (button.y < BOTTOM_Y) continue;
    const isSpot = button.id.startsWith('spot:');
    const selected = isSpot && game.fishing.spot
      && button.id === `spot:${game.fishing.spot.id}`;
    const active = (button.id === 'log' && game.panel === 'log')
      || (button.id === 'shop' && game.panel === 'shop');
    ctx.fillStyle = selected || active ? '#8a5f3f' : 'rgba(246, 234, 210, 0.12)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected || active ? PALETTE.cream : 'rgba(246, 234, 210, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = FONT.body;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 28);
  }

  ctx.font = FONT.small;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246, 234, 210, 0.9)';
  // The hint sits above the bottom bar so buttons stay readable; it hides
  // while a panel is open so the two never overlap.
  const hint = game.panel ? '' : hintFor(game);
  if (hint) {
    const w = ctx.measureText(hint).width + 36;
    ctx.fillStyle = 'rgba(18, 30, 40, 0.72)';
    roundRect(ctx, 640 - w / 2, BOTTOM_Y - 44, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(hint, 640, BOTTOM_Y - 22);
  }
}

function drawPowerMeter(ctx, game) {
  const { fishing, stats } = game;
  if (fishing.state !== 'charging') return;
  const x = 466;
  const y0 = 268;
  const h = 260;
  panelBox(ctx, x - 16, y0 - 44, 74, h + 76);
  ctx.font = FONT.small;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('CAST', x + 21, y0 - 18);
  // Track with the golden sweet zone.
  ctx.fillStyle = 'rgba(246, 234, 210, 0.18)';
  roundRect(ctx, x, y0, 42, h, 8);
  ctx.fill();
  const sweetLo = 74 - stats.sweetHalfWidth;
  const sweetHi = 74 + stats.sweetHalfWidth;
  const sweetY = y0 + h - (sweetHi / 100) * h;
  const sweetH = ((sweetHi - sweetLo) / 100) * h;
  ctx.fillStyle = 'rgba(232, 184, 76, 0.85)';
  ctx.fillRect(x, sweetY, 42, sweetH);
  const fillH = (fishing.power / 100) * h;
  ctx.fillStyle = Math.abs(fishing.power - 74) <= stats.sweetHalfWidth
    ? PALETTE.good : PALETTE.amber;
  roundRect(ctx, x, y0 + h - fillH, 42, fillH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y0 + h - fillH);
  ctx.lineTo(x + 48, y0 + h - fillH);
  ctx.stroke();
}

function drawTensionMeter(ctx, game) {
  const { fishing, stats } = game;
  if (fishing.state !== 'reeling') return;
  const x = 1188;
  const y0 = 196;
  const h = 330;
  panelBox(ctx, x - 20, y0 - 52, 84, h + 150);
  ctx.font = FONT.small;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('TENSION', x + 22, y0 - 26);
  // Zones: slack (blue), green (safe), amber, red (snap).
  const zones = [
    [0, 32, '#4a7fa5'], [32, stats.greenHigh, PALETTE.good],
    [stats.greenHigh, 92, PALETTE.warn], [92, 100, PALETTE.bad],
  ];
  for (const [lo, hi, color] of zones) {
    const zy = y0 + h - (hi / 100) * h;
    const zh = ((hi - lo) / 100) * h;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x, zy, 44, zh);
    ctx.globalAlpha = 1;
  }
  const fillH = (fishing.tension / 100) * h;
  ctx.fillStyle = 'rgba(246, 234, 210, 0.92)';
  ctx.fillRect(x, y0 + h - fillH, 44, 5);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y0, 44, h);
  if (fishing.tension > 92) {
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.bad;
    ctx.fillText('SNAP!', x + 22, y0 - 6);
  }
  // Distance to the pier and fish stamina under the meter.
  const distT = clamp(1 - fishing.distance / 100, 0, 1);
  ctx.font = FONT.tiny;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('FISH', x + 22, y0 + h + 24);
  ctx.fillStyle = 'rgba(246, 234, 210, 0.2)';
  roundRect(ctx, x - 8, y0 + h + 32, 60, 11, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.lakeLight;
  roundRect(ctx, x - 8, y0 + h + 32, Math.max(8, 60 * distT), 11, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('STAMINA', x + 22, y0 + h + 62);
  ctx.fillStyle = 'rgba(246, 234, 210, 0.2)';
  roundRect(ctx, x - 8, y0 + h + 70, 60, 11, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.rose;
  roundRect(ctx, x - 8, y0 + h + 70, Math.max(0, 60 * fishing.stamina), 11, 5);
  ctx.fill();
}

function drawBitePrompt(ctx, game, time) {
  const { fishing } = game;
  if (fishing.state !== 'bite') return;
  const x = fishing.bobber.x;
  const y = fishing.bobber.y - 84 + Math.sin(time * 10) * 3;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.amber;
  ctx.fill();
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('!', x, y + 16);
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  const label = 'SPACE — HOOK!';
  const w = ctx.measureText(label).width + 40;
  ctx.fillStyle = 'rgba(18, 30, 40, 0.88)';
  roundRect(ctx, x - w / 2, y + 42, w, 46, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(label, x, y + 74);
}

function rarityStars(rarity) {
  return '★'.repeat(rarity + 1) + '☆'.repeat(3 - rarity);
}

const RARITY_COLORS = ['#cfe8dd', '#7fc96b', '#6bb8e8', '#e8b84c'];

function drawCatchCard(ctx, game, time) {
  const { fishing } = game;
  if (fishing.state !== 'caught' || !fishing.result) return;
  const result = fishing.result;
  const t = clamp(fishing.resultT / 0.45, 0, 1);
  const w = 430;
  const h = 252;
  const x = 640 - w / 2;
  const y = 168 + (1 - t) * -36;
  ctx.save();
  ctx.globalAlpha = t;
  panelBox(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = FONT.heading;
  ctx.fillStyle = RARITY_COLORS[result.species.rarity];
  ctx.fillText(result.species.name, 640, y + 44);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(
    `${RARITY_NAMES[result.species.rarity]}  ${rarityStars(result.species.rarity)}`,
    640, y + 72);
  drawFish(ctx, result.species, 640, y + 128,
    1.05 + result.kg * 0.14, Math.sin(time * 5) * 0.06, 1, 1, time);
  ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`${result.kg.toFixed(2)} kg   ·   ${result.value} coins`, 640, y + 206);
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(246, 234, 210, 0.85)';
  ctx.fillText(result.species.blurb, 640, y + 232);
  ctx.restore();
}

function drawLogPanel(ctx, game) {
  const { player, world } = game;
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.textAlign = 'left';
  ctx.font = FONT.heading;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`Catch Log — Day ${world.day}`, PANEL.x + 24, PANEL.y + 44);
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(246, 234, 210, 0.8)';
  ctx.fillText(
    `${player.todayCount} caught today · ${player.todayValue}c of fish`,
    PANEL.x + 24, PANEL.y + 72);

  if (player.log.length === 0) {
    ctx.font = FONT.body;
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText('The log is empty.', PANEL.x + 24, PANEL.y + 130);
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(246, 234, 210, 0.8)';
    ctx.fillText('Cast a line — the lake is generous at dusk.', PANEL.x + 24, PANEL.y + 158);
    return;
  }
  const rows = player.log.slice(-9);
  rows.forEach((entry, i) => {
    const y = PANEL.y + 108 + i * 52;
    ctx.fillStyle = i % 2 ? 'rgba(246, 234, 210, 0.05)' : 'rgba(246, 234, 210, 0.1)';
    roundRect(ctx, PANEL.x + 16, y - 30, PANEL.w - 32, 46, 9);
    ctx.fill();
    const species = speciesById(entry.speciesId);
    if (species) {
      drawFish(ctx, species, PANEL.x + 66, y - 7, 0.42, 0, 1, 1, 0);
    }
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = RARITY_COLORS[entry.rarity];
    ctx.fillText(entry.name, PANEL.x + 118, y - 2);
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(246, 234, 210, 0.85)';
    ctx.fillText(`${entry.kg.toFixed(2)} kg · ${PHASE_LABEL[entry.phase]}`,
      PANEL.x + 118, y + 20);
    ctx.textAlign = 'right';
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`${entry.value}c`, PANEL.x + PANEL.w - 30, y + 2);
    ctx.textAlign = 'left';
  });
  if (player.log.length > rows.length) {
    ctx.font = FONT.tiny;
    ctx.fillStyle = 'rgba(246, 234, 210, 0.7)';
    ctx.fillText(`…and ${player.log.length - rows.length} earlier catches`,
      PANEL.x + 24, PANEL.y + PANEL.h - 96);
  }
  // Footer: the day in one glance — best catch, lifetime, gear.
  const footY = PANEL.y + 108 + rows.length * 52 + 26;
  if (footY < PANEL.y + PANEL.h - 110) {
    ctx.strokeStyle = 'rgba(242, 212, 146, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 24, footY - 18);
    ctx.lineTo(PANEL.x + PANEL.w - 24, footY - 18);
    ctx.stroke();
    ctx.font = FONT.body;
    ctx.fillStyle = PALETTE.paper;
    if (player.bestCatch) {
      ctx.fillText(
        `Best catch: ${player.bestCatch.name} — ${player.bestCatch.kg.toFixed(2)} kg, ${player.bestCatch.value}c`,
        PANEL.x + 24, footY + 12);
    }
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(246, 234, 210, 0.85)';
    const gearLine = GEAR_TRACKS
      .map((t) => `${t.name} ${'●'.repeat(player.gear[t.id] + 1)}${'○'.repeat(2 - player.gear[t.id])}`)
      .join('    ');
    ctx.fillText(
      `${player.lifetimeCaught} fish lifetime · ${gearLine}`,
      PANEL.x + 24, footY + 42);
  }
  const button = hudButtons(game).find((b) => b.id === 'sell-all');
  if (button) {
    ctx.fillStyle = '#3f7a52';
    roundRect(ctx, button.x, button.y, button.w, button.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(`Sell all — ${player.logValue()} coins`,
      button.x + button.w / 2, button.y + 35);
    ctx.textAlign = 'left';
  }
}

function drawShopPanel(ctx, game) {
  const { player } = game;
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.textAlign = 'left';
  ctx.font = FONT.heading;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Tackle Shop', PANEL.x + 24, PANEL.y + 44);
  coinIcon(ctx, PANEL.x + PANEL.w - 108, PANEL.y + 36, 13);
  ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(String(player.coins), PANEL.x + PANEL.w - 86, PANEL.y + 46);

  const sellButton = hudButtons(game).find((b) => b.id === 'sell-all');
  if (sellButton) {
    ctx.fillStyle = '#3f7a52';
    roundRect(ctx, sellButton.x, sellButton.y, sellButton.w, sellButton.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '800 23px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(`Sell ${player.log.length} fish — ${player.logValue()} coins`,
      sellButton.x + sellButton.w / 2, sellButton.y + 32);
    ctx.textAlign = 'left';
  } else {
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(246, 234, 210, 0.8)';
    ctx.fillText('No fish to sell. The log is empty.', PANEL.x + 24, PANEL.y + 104);
  }

  GEAR_TRACKS.forEach((track, i) => {
    const y = PANEL.y + 168 + i * 148;
    const tier = player.gear[track.id];
    const current = track.tiers[tier];
    const next = player.nextTier(track.id);
    ctx.fillStyle = 'rgba(246, 234, 210, 0.07)';
    roundRect(ctx, PANEL.x + 16, y - 34, PANEL.w - 32, 132, 12);
    ctx.fill();
    ctx.font = '800 23px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(`${track.name}: ${current.name}`, PANEL.x + 32, y);
    ctx.font = FONT.small;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(
      `${'●'.repeat(tier + 1)}${'○'.repeat(2 - tier)}  ${current.note}`,
      PANEL.x + 32, y + 28);
    if (next) {
      ctx.fillStyle = 'rgba(246, 234, 210, 0.9)';
      ctx.fillText(`Next: ${next.name} — ${next.note}`, PANEL.x + 32, y + 56);
      const button = hudButtons(game).find((b) => b.id === `buy:${track.id}`);
      const afford = player.coins >= next.price;
      ctx.fillStyle = afford ? '#8a5f3f' : 'rgba(246, 234, 210, 0.14)';
      roundRect(ctx, button.x, button.y, button.w, button.h, 10);
      ctx.fill();
      ctx.strokeStyle = afford ? PALETTE.cream : 'rgba(246, 234, 210, 0.3)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = afford ? PALETTE.paper : 'rgba(246, 234, 210, 0.55)';
      ctx.fillText(`Buy ${next.price}c`, button.x + button.w / 2, button.y + 30);
      ctx.textAlign = 'left';
    } else {
      ctx.font = FONT.small;
      ctx.fillStyle = PALETTE.good;
      ctx.fillText('Best in the shop. Nothing finer exists.', PANEL.x + 32, y + 56);
    }
  });
}

function drawTitle(ctx, game, time) {
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(10, 20, 28, 0.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.font = FONT.title;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText('DUSKWATER PIER', 640, 156);
  ctx.restore();
  ctx.font = 'italic 600 26px Georgia, "Times New Roman", serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Eight fish, three spots, one long evening.', 640, 198);

  const lines = [
    '1 / 2 / 3 — choose a spot        Hold + release SPACE — cast',
    'SPACE at the plunge — hook        Hold / ease SPACE — reel in the green',
    'L — catch log        B — tackle shop        M — mute        P — pause',
  ];
  ctx.font = FONT.body;
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width + 44;
    ctx.fillStyle = 'rgba(18, 30, 40, 0.62)';
    roundRect(ctx, 640 - w / 2, 216 + i * 38, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(line, 640, 239 + i * 38);
  });

  if (Math.sin(time * 3.4) > -0.25) {
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('Press ENTER to fish', 640, 414);
  }
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(246, 234, 210, 0.9)';
  ctx.fillText(
    `Earn ${dailyTarget(1)} coins before midnight. Dawn hides a golden koi in the shallows.`,
    640, 450);
}

function drawDaySummary(ctx, game) {
  const { world, player, lastDay } = game;
  ctx.fillStyle = 'rgba(10, 18, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 520;
  const h = 330;
  const x = 640 - w / 2;
  const y = 210;
  panelBox(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = FONT.heading;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`Day ${lastDay.day} is done`, 640, y + 56);
  ctx.font = FONT.body;
  ctx.fillStyle = PALETTE.paper;
  const met = lastDay.earned >= lastDay.target;
  ctx.fillText(
    met ? 'Target met. The pier keeper nods, impressed.'
      : 'Target missed. The lake keeps its secrets.',
    640, y + 98);
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Earned ${lastDay.earned} / ${lastDay.target} coins`, 640, y + 148);
  ctx.font = FONT.body;
  ctx.fillText(`Fish caught: ${lastDay.count}`, 640, y + 192);
  if (player.bestCatch) {
    ctx.fillText(
      `Best catch so far: ${player.bestCatch.name} (${player.bestCatch.value}c)`,
      640, y + 228);
  }
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`Press ENTER for Day ${world.day}`, 640, y + 286);
}

function drawToast(ctx, game) {
  const { fishing } = game;
  if (fishing.messageT <= 0 || !fishing.message) return;
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(fishing.message).width + 48;
  ctx.fillStyle = 'rgba(18, 30, 40, 0.85)';
  roundRect(ctx, 640 - w / 2, 84, w, 44, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 212, 146, 0.6)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(fishing.message, 640, 113);
}

export function drawHud(ctx, game, time) {
  drawTopBar(ctx, game);
  drawBottomBar(ctx, game);
  drawPowerMeter(ctx, game);
  drawTensionMeter(ctx, game);
  drawBitePrompt(ctx, game, time);
  drawCatchCard(ctx, game, time);
  if (game.panel === 'log') drawLogPanel(ctx, game);
  if (game.panel === 'shop') drawShopPanel(ctx, game);
  drawToast(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game, time);
  if (game.screen === 'summary') drawDaySummary(ctx, game);
  if (game.paused && game.screen === 'play') {
    ctx.fillStyle = 'rgba(10, 18, 26, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.font = '800 54px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText('Paused', 640, 400);
  }
}
