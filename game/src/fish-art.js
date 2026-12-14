// Parametric reef-fish painter. Every species is drawn from its config
// colours plus a shape recipe, so silhouettes stay distinct at thumbnail
// size: sail fin, duckbill beak, lion spines, shark tail, and so on.
// drawFish(ctx, sp, x, y, len, angle, flip, opts) — len is nose-to-tail px.

function bodyPath(ctx, len, depth, blunt = 0) {
  const hl = len / 2;
  const hd = depth / 2;
  ctx.beginPath();
  ctx.moveTo(-hl, 0);
  ctx.bezierCurveTo(-hl * 0.55, -hd, hl * (0.45 - blunt), -hd * 0.92, hl, -hd * 0.12);
  ctx.bezierCurveTo(hl * 1.02, hd * 0.25, hl * 0.5, hd * 0.95, -hl * 0.4, hd);
  ctx.bezierCurveTo(-hl * 0.8, hd * 0.7, -hl, hd * 0.3, -hl, 0);
  ctx.closePath();
}

function fin(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

const SHAPES = {
  clown: { depth: 0.52, tail: 'round' },
  butterfly: { depth: 0.78, tail: 'round' },
  tang: { depth: 0.66, tail: 'fork' },
  parrot: { depth: 0.5, tail: 'round', beak: true },
  idol: { depth: 0.82, tail: 'round', streamer: true },
  lion: { depth: 0.48, tail: 'fan', spines: true },
  trevally: { depth: 0.56, tail: 'fork', steep: true },
  wrasse: { depth: 0.5, tail: 'round', hump: true },
  shark: { depth: 0.34, tail: 'shark', dorsal: true },
  sailfish: { depth: 0.3, tail: 'fork', sail: true, bill: true },
};

export function drawFish(ctx, sp, x, y, len, angle = 0, flip = false, opts = {}) {
  const shape = SHAPES[sp.shape] || SHAPES.tang;
  const depth = len * shape.depth;
  const hl = len / 2;
  const hd = depth / 2;
  const silhouette = opts.silhouette;
  const body = silhouette ? 'rgba(10,38,48,0.82)' : sp.body;
  const belly = silhouette ? 'rgba(10,38,48,0.82)' : sp.belly;
  const finC = silhouette ? 'rgba(10,38,48,0.82)' : sp.fin;
  const stripe = silhouette ? 'rgba(10,38,48,0.82)' : sp.stripe;
  const wiggle = Math.sin((opts.t || 0) * 7 + x * 0.01) * 0.05;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + wiggle);
  if (flip) ctx.scale(-1, 1);

  // tail fin behind the body
  if (shape.tail === 'fork') {
    fin(ctx, [[-hl * 0.92, 0], [-hl * 1.34, -hd * 0.95], [-hl * 1.16, 0], [-hl * 1.34, hd * 0.95]], finC);
  } else if (shape.tail === 'shark') {
    fin(ctx, [[-hl * 0.92, 0], [-hl * 1.4, -hd * 1.7], [-hl * 1.12, -hd * 0.1], [-hl * 1.24, hd * 0.8]], finC);
  } else if (shape.tail === 'fan') {
    fin(ctx, [[-hl * 0.9, 0], [-hl * 1.42, -hd * 1.05], [-hl * 1.5, 0], [-hl * 1.42, hd * 1.05]], finC);
  } else {
    fin(ctx, [[-hl * 0.9, 0], [-hl * 1.3, -hd * 0.8], [-hl * 1.36, 0], [-hl * 1.3, hd * 0.8]], finC);
  }

  // sail / dorsal fin
  if (shape.sail) {
    ctx.beginPath();
    ctx.moveTo(-hl * 0.55, -hd * 0.8);
    ctx.quadraticCurveTo(0, -hd * 3.1, hl * 0.62, -hd * 0.75);
    ctx.quadraticCurveTo(0, -hd * 1.15, -hl * 0.55, -hd * 0.8);
    ctx.fillStyle = finC;
    ctx.globalAlpha = silhouette ? 1 : 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (!silhouette) {
      ctx.strokeStyle = stripe;
      ctx.lineWidth = Math.max(1.4, len * 0.012);
      for (let i = 0; i < 5; i++) {
        const fx = -hl * 0.4 + i * hl * 0.24;
        ctx.beginPath();
        ctx.moveTo(fx, -hd * 0.85);
        ctx.quadraticCurveTo(fx + hl * 0.08, -hd * 2.1, fx + hl * 0.2, -hd * 2.35 + Math.abs(i - 2) * hd * 0.34);
        ctx.stroke();
      }
    }
  } else if (shape.dorsal) {
    fin(ctx, [[-hl * 0.15, -hd * 0.85], [hl * 0.12, -hd * 2.0], [hl * 0.38, -hd * 0.8]], finC);
  } else if (!shape.spines) {
    fin(ctx, [[-hl * 0.5, -hd * 0.82], [-hl * 0.05, -hd * 1.35], [hl * 0.42, -hd * 0.78]], finC);
  }

  // lionfish spines
  if (shape.spines) {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(1.6, len * 0.016);
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const fx = -hl * 0.55 + i * hl * 0.14;
      const lean = -0.5 + i * 0.11;
      ctx.beginPath();
      ctx.moveTo(fx, -hd * 0.75);
      ctx.lineTo(fx + Math.sin(lean) * len * 0.34, -hd * 0.75 - Math.cos(lean) * len * 0.34);
      ctx.stroke();
    }
  }

  // moorish idol streamer
  if (shape.streamer) {
    ctx.strokeStyle = silhouette ? body : '#f8f9fa';
    ctx.lineWidth = Math.max(2.4, len * 0.03);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hl * 0.05, -hd * 0.95);
    ctx.quadraticCurveTo(-hl * 0.7, -hd * 2.2, -hl * 1.7, -hd * 1.5);
    ctx.stroke();
  }

  // body with belly gradient
  bodyPath(ctx, len, depth, shape.steep ? 0.22 : 0);
  const grad = ctx.createLinearGradient(0, -hd, 0, hd);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();

  // napoleon forehead hump
  if (shape.hump) {
    ctx.beginPath();
    ctx.ellipse(hl * 0.62, -hd * 0.72, hl * 0.34, hd * 0.52, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
  }

  // markings, clipped to the body
  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, len, depth, shape.steep ? 0.22 : 0);
    ctx.clip();
    ctx.fillStyle = stripe;
    if (sp.shape === 'clown' || sp.shape === 'lion') {
      const bands = sp.shape === 'clown' ? [0.52, 0.02, -0.48] : [0.6, 0.38, 0.16, -0.06, -0.28, -0.5];
      for (const bx of bands) {
        ctx.save();
        ctx.translate(hl * bx, 0);
        ctx.rotate(0.16);
        ctx.fillRect(-len * 0.045, -hd * 1.2, len * 0.09, hd * 2.4);
        ctx.restore();
      }
      if (sp.shape === 'clown') {
        ctx.strokeStyle = '#1c1c1c';
        ctx.lineWidth = Math.max(1.2, len * 0.01);
        for (const bx of bands) {
          ctx.beginPath();
          ctx.moveTo(hl * bx - len * 0.05, -hd);
          ctx.lineTo(hl * bx - len * 0.02, hd);
          ctx.stroke();
        }
      }
    } else if (sp.shape === 'idol') {
      for (const bx of [0.42, -0.18]) {
        ctx.save();
        ctx.translate(hl * bx, 0);
        ctx.rotate(0.3);
        ctx.fillRect(-len * 0.09, -hd * 1.3, len * 0.18, hd * 2.6);
        ctx.restore();
      }
    } else if (sp.shape === 'tang') {
      ctx.beginPath();
      ctx.ellipse(hl * 0.05, -hd * 0.08, hl * 0.62, hd * 0.52, -0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.shape === 'butterfly') {
      ctx.save();
      ctx.translate(hl * 0.66, 0);
      ctx.rotate(0.12);
      ctx.fillRect(-len * 0.05, -hd * 1.2, len * 0.1, hd * 2.4);
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(-hl * 0.28, hd * 0.18, hl * 0.16, hd * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.shape === 'parrot') {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(-hl * 0.45 + i * hl * 0.3, -hd * 0.25 + (i % 2) * hd * 0.5, hl * 0.17, hd * 0.34, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (sp.shape === 'sailfish') {
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(-hl * 0.6 + i * hl * 0.22, -hd * 0.7, len * 0.02, hd * 1.1);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // beak / bill / mouth
  if (shape.beak) {
    fin(ctx, [[hl * 0.88, -hd * 0.28], [hl * 1.14, -hd * 0.02], [hl * 0.88, hd * 0.34]], silhouette ? body : '#e8f6f3');
  } else if (shape.bill) {
    ctx.strokeStyle = silhouette ? body : '#1e3a5f';
    ctx.lineWidth = Math.max(2, len * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hl * 0.95, -hd * 0.05);
    ctx.lineTo(hl * 1.62, -hd * 0.28);
    ctx.stroke();
  } else if (!silhouette) {
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.lineWidth = Math.max(1.4, len * 0.012);
    ctx.beginPath();
    ctx.arc(hl * 0.86, hd * 0.12, len * 0.045, 0.4, 2.4);
    ctx.stroke();
  }

  // pectoral fin
  fin(ctx, [[hl * 0.28, hd * 0.25], [-hl * 0.08, hd * 0.95], [hl * 0.02, hd * 0.18]],
    silhouette ? body : finC);

  // eye
  if (!silhouette) {
    ctx.beginPath();
    ctx.arc(hl * 0.68, -hd * 0.28, Math.max(2.2, len * 0.032), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hl * 0.7, -hd * 0.28, Math.max(1.4, len * 0.02), 0, Math.PI * 2);
    ctx.fillStyle = '#14202b';
    ctx.fill();
  }

  ctx.restore();
}
