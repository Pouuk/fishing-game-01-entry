// The angler, the rod, the line and the bobber. The rod bends with tension
// so the fight is visible in the frame before you read any meter; the line
// sags when slack and sings straight when the fish pulls.

export const ANGLER = { x: 318, seatY: 438 };
export const ROD_LENGTH = 238;

// Rod angle by phase: raised to cast, low and loaded while reeling.
export function rodTip(angle, bend) {
  const gripX = ANGLER.x + 34;
  const gripY = ANGLER.seatY - 62;
  const tipAngle = angle + bend * 0.34;
  return {
    gripX,
    gripY,
    tipX: gripX + Math.cos(tipAngle) * ROD_LENGTH,
    tipY: gripY + Math.sin(tipAngle) * ROD_LENGTH,
    angle,
    bend,
  };
}

export function drawAngler(ctx, time, pose) {
  // pose: {lean, armLift, bob} — lean into the fight, arm up to cast.
  const { lean = 0, armLift = 0, bob = 0 } = pose;
  const x = ANGLER.x;
  const seatY = ANGLER.seatY + bob;
  ctx.save();
  ctx.translate(x, seatY);
  ctx.rotate(lean);

  // Legs braced in the boat.
  ctx.strokeStyle = '#3d4a52';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(34, 8);
  ctx.lineTo(40, 34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(16, 14);
  ctx.lineTo(18, 36);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#2b343a';
  ctx.fillRect(30, 30, 24, 10);
  ctx.fillRect(10, 33, 22, 10);

  // Torso: waxed orange jacket, the one warm note in a teal world.
  const jacket = ctx.createLinearGradient(0, -96, 0, -6);
  jacket.addColorStop(0, '#f08a3c');
  jacket.addColorStop(1, '#c95f22');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.quadraticCurveTo(-30, -58, -16, -88);
  ctx.quadraticCurveTo(0, -100, 18, -90);
  ctx.quadraticCurveTo(30, -56, 24, -4);
  ctx.quadraticCurveTo(0, 4, -24, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,52,16,0.6)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(2, -94);
  ctx.lineTo(2, -6);
  ctx.stroke();
  // Pocket and collar.
  ctx.fillStyle = 'rgba(160,72,24,0.85)';
  ctx.fillRect(-19, -44, 17, 15);
  ctx.fillStyle = '#a64e1c';
  ctx.beginPath();
  ctx.ellipse(2, -92, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head with beanie and beard.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(4, -116, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4030';
  ctx.beginPath();
  ctx.arc(9, -104, 13, 0.15, Math.PI - 0.4);
  ctx.fill();
  ctx.fillStyle = '#2e6f74';
  ctx.beginPath();
  ctx.arc(3, -124, 20, Math.PI * 0.95, Math.PI * 2.02);
  ctx.quadraticCurveTo(3, -136, -17, -124);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-18, -128, 42, 8);
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath();
  ctx.arc(3, -142, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Eye, watching the bobber.
  ctx.fillStyle = '#22303a';
  ctx.beginPath();
  ctx.arc(15, -117, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Arms to the rod grip; the far arm rides lower.
  const gripX = 34;
  const gripY = -62 - armLift * 46;
  ctx.strokeStyle = '#d9732f';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(14, -80);
  ctx.quadraticCurveTo(34, -72 - armLift * 30, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#c95f22';
  ctx.beginPath();
  ctx.moveTo(6, -74);
  ctx.quadraticCurveTo(24, -56 - armLift * 34, gripX - 13, gripY + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gripX - 13, gripY + 9, 7, 0, Math.PI * 2);
  ctx.fill();
  void time;
  ctx.restore();
}

export function drawRod(ctx, rod) {
  const { gripX, gripY, tipX, tipY, angle, bend } = rod;
  // Blank: a quadratic curve whose control point lags the tip under load.
  const midX = gripX + Math.cos(angle) * ROD_LENGTH * 0.55;
  const midY = gripY + Math.sin(angle) * ROD_LENGTH * 0.55 + bend * 26;
  const grad = ctx.createLinearGradient(gripX, gripY, tipX, tipY);
  grad.addColorStop(0, '#4a3520');
  grad.addColorStop(1, '#8a6a42');
  ctx.strokeStyle = grad;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(angle) * 26, gripY - Math.sin(angle) * 26);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#a8825a';
  ctx.beginPath();
  ctx.moveTo(gripX + Math.cos(angle) * ROD_LENGTH * 0.45, gripY + Math.sin(angle) * ROD_LENGTH * 0.45 + bend * 18);
  ctx.quadraticCurveTo(midX + (tipX - midX) * 0.4, midY + (tipY - midY) * 0.4, tipX, tipY);
  ctx.stroke();
  // Cork grip and reel.
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(angle) * 24, gripY - Math.sin(angle) * 24);
  ctx.lineTo(gripX + Math.cos(angle) * 16, gripY + Math.sin(angle) * 16);
  ctx.stroke();
  const reelX = gripX + Math.cos(angle) * 6;
  const reelY = gripY + Math.sin(angle) * 6 + 13;
  ctx.fillStyle = '#33424c';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d4d8';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 6, 0, Math.PI * 2);
  ctx.fill();
  // Guide rings.
  ctx.strokeStyle = 'rgba(220,232,236,0.9)';
  ctx.lineWidth = 1.6;
  for (const t of [0.38, 0.62, 0.84, 1]) {
    const gx = gripX + (tipX - gripX) * t;
    const gy = gripY + (tipY - gripY) * t + bend * 20 * t * t;
    ctx.beginPath();
    ctx.arc(gx, gy + 3.4, 3.6 - t * 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Line from rod tip to a point in the water. slack 0..1 controls the sag;
// a taut line under load gets a faint vibration shimmer; alert turns it
// red when the line is close to snapping.
export function drawLine(ctx, tipX, tipY, endX, endY, slack, time, alert = false) {
  const sag = slack * 120;
  const midX = (tipX + endX) / 2;
  const midY = Math.max(tipY, endY) + sag - 30;
  ctx.strokeStyle = alert && Math.sin(time * 18) > -0.2
    ? 'rgba(232,69,44,0.95)' : 'rgba(248,252,250,0.92)';
  ctx.lineWidth = alert ? 2.6 : 1.9;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  if (slack < 0.08) {
    const vib = Math.sin(time * 46) * 1.1;
    ctx.quadraticCurveTo(midX, (tipY + endY) / 2 + vib, endX, endY);
  } else {
    ctx.quadraticCurveTo(midX, midY, endX, endY);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,60,70,0.35)';
  ctx.lineWidth = 3.4;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY + 1.6);
  ctx.quadraticCurveTo(midX, (slack < 0.08 ? (tipY + endY) / 2 : midY) + 1.6, endX, endY + 1.6);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawBobber(ctx, x, y, sink, time) {
  const bobY = y + Math.sin(time * 2.1) * 2.2 + sink * 13;
  // Ripples.
  ctx.strokeStyle = 'rgba(235,250,248,0.75)';
  for (let i = 0; i < 3; i++) {
    const cycle = (time * 0.55 + i / 3) % 1;
    ctx.globalAlpha = (1 - cycle) * (0.65 - sink * 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 8 + cycle * 34, 2.6 + cycle * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Body: red top, white belly, antenna.
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(Math.sin(time * 1.7) * 0.10 + sink * 0.5);
  ctx.fillStyle = '#f4f6f2';
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8452c';
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,58,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#33424c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(0, -26, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return bobY;
}

// Splash droplets + rings, driven by a particle list the caller owns.
export function spawnSplash(particles, x, y, power, rng) {
  const count = Math.round(14 + power * 30);
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 1.5;
    const speed = 90 + rng() * 260 * power;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      ttl: 0.45 + rng() * 0.5,
      r: 1.6 + rng() * 3.4,
    });
  }
  particles.push({ ring: true, x, y, life: 0, ttl: 0.9, r: 6, power });
}

export function updateSplashes(ctx, particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.ttl) {
      particles.splice(i, 1);
      continue;
    }
    const t = p.life / p.ttl;
    if (p.ring) {
      ctx.strokeStyle = `rgba(240,252,250,${(1 - t) * 0.85})`;
      ctx.lineWidth = 3 - t * 1.8;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 10 + t * (46 + p.power * 70), 3.4 + t * (13 + p.power * 20), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      p.vy += 640 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = `rgba(238,250,252,${1 - t * 0.85})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
