// Painting Amberlake: sky that ages with the day, layered hills, a wooden dock,
// gradient water with living shadows, and every fish drawn as its species.

import { phase, spot } from './game-state.js';

const SKIES = [
  { top: '#3a4a7a', mid: '#c96f4a', low: '#f7c873', sun: '#ffe3a3', waterTop: '#7a6a8a', waterDeep: '#22384f' },
  { top: '#4a90c4', mid: '#8fc7e8', low: '#dff2f2', sun: '#fff6d8', waterTop: '#3f8fae', waterDeep: '#173d57' },
  { top: '#3f7fb8', mid: '#7fb6d9', low: '#f2e3b8', sun: '#ffedb8', waterTop: '#357d9c', waterDeep: '#14344c' },
  { top: '#2e3560', mid: '#a44a63', low: '#f59a56', sun: '#ffb066', waterTop: '#5d5a7d', waterDeep: '#1a2c44' },
];

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function skyAt(dayTime) {
  const scaled = Math.min(3.999, Math.max(0, dayTime * 4));
  const i = Math.floor(scaled);
  const t = scaled - i;
  const a = SKIES[i];
  const b = SKIES[Math.min(3, i + 1)];
  const out = {};
  for (const k of Object.keys(a)) out[k] = lerpColor(a[k], b[k], t);
  return out;
}

export function drawScene(ctx, g, W, H) {
  const sky = skyAt(g.dayTime);
  const horizon = H * 0.525;
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 14 : 0;
  const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 10 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawSky(ctx, g, W, horizon, sky);
  drawHills(ctx, g, W, horizon, sky);
  drawWater(ctx, g, W, H, horizon, sky);
  drawAmbientFish(ctx, g, W, H);
  drawReedsAndLilies(ctx, g, W, H, horizon);
  drawDockAndAngler(ctx, g, W, H, horizon);
  drawLineAndBobber(ctx, g, W, H);
  if (g.hooked) drawHookedFish(ctx, g, W, H);
  drawRipplesAndParticles(ctx, g, W, H);
  ctx.restore();
}

function drawSky(ctx, g, W, horizon, sky) {
  const grad = ctx.createLinearGradient(0, 0, 0, horizon);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, horizon + 2);

  // sun travels the arc of the day
  const t = g.dayTime;
  const sunX = W * (0.10 + t * 0.80);
  const sunY = horizon - Math.sin(Math.PI * Math.min(1, t * 1.04)) * horizon * 0.72 - 14;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(0.25, 'rgba(255,220,150,0.55)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 25, 0, 6.29); ctx.fill();

  // drifting clouds, two parallax layers
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 7; i++) {
    const speed = i % 2 ? 3.2 : 6.5;
    const cx = ((i * 0.19 + g.time * speed / W) % 1.25 - 0.12) * W;
    const cy = horizon * (0.14 + (i % 3) * 0.16);
    const s = 26 + (i % 3) * 15;
    cloud(ctx, cx, cy, s);
  }
  // birds at dawn and dusk
  if (phase(g) === 0 || phase(g) === 3) {
    ctx.strokeStyle = 'rgba(30,35,55,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((g.time * 14 + i * 90) % (W + 160)) - 80;
      const by = horizon * 0.30 + Math.sin(g.time * 2 + i) * 7 + i * 9;
      const flap = Math.sin(g.time * 9 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 10, by + flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.5, s * 0.52, 0, 0, 6.29);
  ctx.ellipse(x - s * 0.8, y + s * 0.16, s * 0.9, s * 0.4, 0, 0, 6.29);
  ctx.ellipse(x + s * 0.85, y + s * 0.14, s, s * 0.44, 0, 0, 6.29);
  ctx.fill();
}

function hillLayer(ctx, W, horizon, base, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 2);
  for (let x = 0; x <= W; x += 16) {
    const y = horizon - base
      - Math.sin(x * 0.004 + seed) * amp
      - Math.sin(x * 0.011 + seed * 2.3) * amp * 0.45;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon + 2);
  ctx.closePath();
  ctx.fill();
}

function drawHills(ctx, g, W, horizon, sky) {
  hillLayer(ctx, W, horizon, horizon * 0.30, 26, 1.7, lerpColor('#5d7396', '#2c3a5e', g.dayTime));
  hillLayer(ctx, W, horizon, horizon * 0.16, 18, 4.2, lerpColor('#3f6b5a', '#22384a', g.dayTime));
  // pine silhouettes on the near shore
  ctx.fillStyle = lerpColor('#2c5244', '#182c3a', g.dayTime);
  for (let i = 0; i < 26; i++) {
    const x = W * 0.30 + ((i * 173) % 1000) / 1000 * W * 0.70;
    const h = 26 + ((i * 37) % 30);
    pine(ctx, x, horizon + 2, h);
  }
  // far shore grass band
  ctx.fillStyle = lerpColor('#4a7a58', '#243c40', g.dayTime);
  ctx.fillRect(0, horizon - 5, W, 8);
}

function pine(ctx, x, baseY, h) {
  ctx.fillRect(x - 1.6, baseY - h * 0.22, 3.2, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.10);
    const y = baseY - h * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - h * 0.38);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, g, W, H, horizon, sky) {
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.35, sky.waterDeep);
  grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizon, W, H - horizon);

  // sun glitter path
  const t = g.dayTime;
  const sunX = W * (0.10 + t * 0.80);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const yy = horizon + 8 + (i / 46) * (H - horizon - 16);
    const spread = 26 + (yy - horizon) * 0.55;
    const wob = Math.sin(g.time * 2.4 + i * 1.9) * spread * 0.35;
    const len = 14 + ((i * 29) % 40) * (0.4 + (yy - horizon) / (H - horizon));
    ctx.fillStyle = `rgba(255,214,140,${0.20 - (yy - horizon) / (H - horizon) * 0.11})`;
    ctx.fillRect(sunX + wob - len / 2, yy, len, 2.4);
  }
  ctx.restore();

  // moving surface streaks
  ctx.strokeStyle = 'rgba(230,248,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const yy = horizon + 10 + ((i * 47) % 100) / 100 * (H - horizon - 24);
    const xx = ((i * 211 + g.time * (9 + (i % 5) * 3)) % (W + 120)) - 60;
    const len = 22 + (i % 4) * 16;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.quadraticCurveTo(xx + len / 2, yy - 2.5, xx + len, yy);
    ctx.stroke();
  }
  // depth tint for the chosen spot
  const depth = spot(g).depth;
  ctx.fillStyle = `rgba(10,30,55,${depth * 0.16})`;
  ctx.fillRect(W * 0.30, horizon, W * 0.70, H - horizon);
}

function drawAmbientFish(ctx, g, W, H) {
  for (const f of g.ambientFish) {
    const x = f.x * W;
    const y = f.y * H + Math.sin(f.wob) * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(f.dir, 1);
    ctx.fillStyle = 'rgba(12,34,52,0.42)';
    fishSilhouette(ctx, f.size);
    ctx.restore();
  }
}

export function fishSilhouette(ctx, len) {
  const h = len * 0.34;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.55);
  ctx.quadraticCurveTo(len / 2, -h * 0.2, len / 2, 0);
  ctx.quadraticCurveTo(len / 2, h * 0.2, len * 0.34, h * 0.55);
  ctx.quadraticCurveTo(-len * 0.1, h, -len / 2, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 2, 0);
  ctx.lineTo(-len / 2 - len * 0.26, -h * 0.85);
  ctx.lineTo(-len / 2 - len * 0.20, 0);
  ctx.lineTo(-len / 2 - len * 0.26, h * 0.85);
  ctx.closePath();
  ctx.fill();
}

function drawReedsAndLilies(ctx, g, W, H, horizon) {
  // reed beds right side + left foreground
  drawReedClump(ctx, g, W * 0.905, H * 0.60, H, 9);
  drawReedClump(ctx, g, W * 0.965, H * 0.70, H, 7);
  drawReedClump(ctx, g, W * 0.035, H * 0.86, H, 6);
  // lily pads with one lotus
  const pads = [[0.52, 0.80, 30], [0.585, 0.845, 22], [0.78, 0.76, 26], [0.835, 0.815, 18]];
  for (const [px, py, r] of pads) {
    const x = px * W, y = py * H + Math.sin(g.time * 1.4 + px * 9) * 2;
    ctx.fillStyle = '#3d7a4e';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.ellipse(x, y, r, r * 0.34, 0, 0.5, 5.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - 2, r * 0.5, r * 0.16, -0.2, 0, 6.29); ctx.fill();
  }
  const lx = W * 0.52, ly = H * 0.80 - 10 + Math.sin(g.time * 1.4 + 4.7) * 2;
  ctx.fillStyle = '#f2a7c3';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(i * 0.42);
    ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 11, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(lx, ly - 4, 4, 0, 6.29); ctx.fill();
}

function drawReedClump(ctx, g, x, baseY, H, count) {
  for (let i = 0; i < count; i++) {
    const rx = x + (i - count / 2) * 9 + Math.sin(i * 7.3) * 4;
    const h = H * (0.16 + ((i * 31) % 40) / 100 * 0.14);
    const sway = Math.sin(g.time * 1.3 + i * 1.1 + x) * 7;
    ctx.strokeStyle = i % 2 ? '#3a6b46' : '#4c8557';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.quadraticCurveTo(rx + sway * 0.4, baseY - h * 0.6, rx + sway, baseY - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a4a26';
      ctx.save();
      ctx.translate(rx + sway, baseY - h);
      ctx.rotate(sway * 0.012);
      ctx.beginPath(); ctx.ellipse(0, -12, 4.6, 15, 0, 0, 6.29); ctx.fill();
      ctx.restore();
    }
  }
}

export function rodTip(g, W, H) {
  const bend = g.state === 'reel' ? g.tension / 100 * 0.055
    : g.state === 'charge' ? g.charge / 100 * 0.03 : 0.008;
  return { x: W * (0.272 - bend * 0.4), y: H * (0.355 + bend) };
}

function drawDockAndAngler(ctx, g, W, H, horizon) {
  const dockY = H * 0.585;
  // posts into the water
  ctx.fillStyle = '#4e3826';
  for (const px of [0.045, 0.14, 0.235, 0.305]) {
    ctx.fillRect(W * px, dockY, 13, H * 0.30);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(W * px, dockY + H * 0.10, 13, 3);
    ctx.fillStyle = '#4e3826';
  }
  // planks
  for (let i = 0; i < 9; i++) {
    const x = W * 0.012 + i * W * 0.0365;
    ctx.fillStyle = i % 2 ? '#8a6544' : '#966f4b';
    ctx.fillRect(x, dockY - 13, W * 0.034, 15);
    ctx.fillStyle = 'rgba(60,38,20,0.55)';
    ctx.fillRect(x, dockY - 13, 2, 15);
  }
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(W * 0.008, dockY + 2, W * 0.335, 7);
  // lantern post + creel basket + bucket
  ctx.fillStyle = '#4e3826';
  ctx.fillRect(W * 0.318, dockY - H * 0.17, 7, H * 0.17);
  const lampGlow = phase(g) === 0 || phase(g) === 3 ? 0.85 : 0.25;
  const lg = ctx.createRadialGradient(W * 0.322, dockY - H * 0.175, 2, W * 0.322, dockY - H * 0.175, 54);
  lg.addColorStop(0, `rgba(255,196,92,${lampGlow})`);
  lg.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(W * 0.322 - 56, dockY - H * 0.175 - 56, 112, 112);
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(W * 0.322 - 8, dockY - H * 0.175 - 11, 16, 22);
  ctx.fillStyle = '#ffc45c';
  ctx.fillRect(W * 0.322 - 5, dockY - H * 0.175 - 8, 10, 16);

  drawCreel(ctx, W * 0.055, dockY - 13, g.catchCount);
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath();
  ctx.moveTo(W * 0.105, dockY - 34); ctx.lineTo(W * 0.132, dockY - 34);
  ctx.lineTo(W * 0.129, dockY - 13); ctx.lineTo(W * 0.108, dockY - 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8c8d8';
  ctx.fillRect(W * 0.106, dockY - 36, W * 0.025, 4);

  drawAngler(ctx, g, W, H, dockY);
}

function drawCreel(ctx, x, baseY, count) {
  ctx.fillStyle = '#a97c46';
  ctx.beginPath();
  ctx.moveTo(x - 30, baseY - 38); ctx.lineTo(x + 30, baseY - 38);
  ctx.lineTo(x + 24, baseY); ctx.lineTo(x - 24, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,26,0.7)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - 30 + i * 2, baseY - i * 9.5); ctx.lineTo(x + 30 - i * 2, baseY - i * 9.5); ctx.stroke();
  }
  ctx.fillStyle = '#8a6234';
  ctx.fillRect(x - 32, baseY - 44, 64, 8);
  if (count > 0) {
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${count}`, x, baseY - 16);
  }
}

function drawAngler(ctx, g, W, H, dockY) {
  const x = W * 0.185;
  const feetY = dockY - 13;
  const bob = Math.sin(g.time * 1.8) * 1.6;
  const lean = g.state === 'charge' ? -g.charge / 100 * 7
    : g.state === 'reel' ? -6 - g.tension / 100 * 7 : 0;
  ctx.save();
  ctx.translate(x, feetY + bob);
  ctx.rotate(lean * 0.006);
  // legs + boots
  ctx.fillStyle = '#3d4a5c';
  ctx.fillRect(-13, -52, 11, 46);
  ctx.fillRect(4, -52, 11, 46);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-16, -8, 17, 8);
  ctx.fillRect(3, -8, 17, 8);
  // coat
  ctx.fillStyle = '#c25e3a';
  ctx.beginPath();
  ctx.moveTo(-19, -108); ctx.lineTo(19, -108); ctx.lineTo(23, -46); ctx.lineTo(-23, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a34c2d';
  ctx.fillRect(-3, -108, 6, 62);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-19, -62, 42, 7);
  // head + hat
  ctx.fillStyle = '#f0bd93';
  ctx.beginPath(); ctx.arc(2, -122, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath(); ctx.ellipse(2, -134, 27, 7, -0.06, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6e4c2a';
  ctx.beginPath(); ctx.ellipse(2, -140, 16, 11, 0, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#c25e3a';
  ctx.fillRect(-14, -138, 32, 5);
  // scarf tail in the breeze
  ctx.strokeStyle = '#2e7d74';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -110);
  ctx.quadraticCurveTo(-30, -104 + Math.sin(g.time * 3) * 4, -42, -92 + Math.sin(g.time * 3 + 1) * 6);
  ctx.stroke();
  // arms to the rod grip
  const gripX = 34, gripY = -88;
  ctx.strokeStyle = '#c25e3a';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -102); ctx.quadraticCurveTo(28, -96, gripX, gripY); ctx.stroke();
  ctx.strokeStyle = '#a34c2d';
  ctx.beginPath(); ctx.moveTo(8, -94); ctx.quadraticCurveTo(24, -84, gripX - 4, gripY + 7); ctx.stroke();
  ctx.fillStyle = '#f0bd93';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, 6.29); ctx.fill();
  ctx.restore();

  // rod: grip to bent tip
  const tip = rodTip(g, W, H);
  const grip = { x: x + 34, y: feetY - 88 + bob };
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 30, grip.y + 18);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2 + 6, (grip.y + tip.y) / 2 - 8, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6544';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x + 14, grip.y - 16);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2 + 8, (grip.y + tip.y) / 2 - 9, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#39424c';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c8d4da';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 4.5, 0, 6.29); ctx.fill();
}

function drawLineAndBobber(ctx, g, W, H) {
  const tip = rodTip(g, W, H);
  ctx.lineCap = 'round';
  if (g.state === 'cast' && g.castFrom && g.castTo) {
    const t = Math.min(1, g.castT);
    const x = (g.castFrom.x + (g.castTo.x - g.castFrom.x) * t) * W;
    const arc = Math.sin(t * Math.PI) * H * 0.20;
    const y = (g.castFrom.y + (g.castTo.y - g.castFrom.y) * t) * H - arc;
    ctx.strokeStyle = 'rgba(245,250,255,0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 30, x, y);
    ctx.stroke();
    drawBobber(ctx, x, y, 1);
    return;
  }
  if (g.state === 'reel' && g.hooked) {
    const fx = g.hooked.x * W;
    const fy = Math.max(H * 0.545, (g.hooked.y - 0.045) * H);
    const taut = g.tension / 100;
    ctx.strokeStyle = g.tension > 86 ? 'rgba(255,120,90,0.98)' : 'rgba(245,250,255,0.95)';
    ctx.lineWidth = 1.6 + taut * 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = (1 - taut) * H * 0.07;
    ctx.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 + sag, fx, fy);
    ctx.stroke();
    return;
  }
  if (!g.bobber) {
    // idle line dangling from the tip with the bobber at rest
    if (g.state === 'aim' || g.state === 'charge' || g.state === 'title' || g.state === 'shop') {
      const sway = Math.sin(g.time * 1.7) * 6;
      ctx.strokeStyle = 'rgba(245,250,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + H * 0.09, tip.x + 26 + sway, tip.y + H * 0.16);
      ctx.stroke();
      drawBobber(ctx, tip.x + 26 + sway, tip.y + H * 0.16 + 6, 0.9);
    }
    return;
  }
  const bx = g.bobber.x * W;
  let by = g.bobber.y * H + Math.sin(g.time * 2.6) * 2.5;
  if (g.state === 'bite') by += 13;
  else if (g.nibbleT > 0) by += Math.sin(g.nibbleT * 22) * 4 + 3;
  ctx.strokeStyle = 'rgba(245,250,255,0.92)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - H * 0.05, bx, by - 8);
  ctx.stroke();
  drawBobber(ctx, bx, by, 1);
  if (g.state === 'bite') {
    ctx.fillStyle = '#ffdf4d';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 5;
    ctx.font = '900 54px Georgia, serif';
    ctx.textAlign = 'center';
    const pop = 1 + Math.sin(g.time * 18) * 0.08;
    ctx.save();
    ctx.translate(bx, by - 52);
    ctx.scale(pop, pop);
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawBobber(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-1.6, -17, 3.2, 9);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, -18, 3.6, 0, 6.29); ctx.fill();
  ctx.restore();
}

// A fish drawn as its species: body, belly, fins, markings, eye, tail beat.
export function drawFish(ctx, species, len, flip = 1, beat = 0) {
  const h = len * (species.mark === 'long' ? 0.20 : species.mark === 'scales' ? 0.44 : 0.34);
  ctx.save();
  ctx.scale(flip, 1);
  const tailSwing = Math.sin(beat) * len * 0.06;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.95 + tailSwing, -len * 0.70, -h * 1.05 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.60, tailSwing * 0.5, -len * 0.70, h * 1.05 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.95 + tailSwing, -len * 0.42, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.22, -h * 0.72);
  ctx.quadraticCurveTo(len * 0.02, -h * 1.45, len * 0.24, -h * 0.70);
  ctx.quadraticCurveTo(0, -h * 0.52, -len * 0.22, -h * 0.72);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.58, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.12, -h, len * 0.30, -h * 0.62);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.24, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.24, len * 0.30, h * 0.62);
  ctx.quadraticCurveTo(-len * 0.12, h, -len * 0.46, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawMarkings(ctx, species, len, h);
  // sheen
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(len * 0.05, -h * 0.48, len * 0.34, h * 0.30, -0.12, 0, 6.29); ctx.fill();
  ctx.restore();
  // pectoral fin
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(len * 0.16, h * 0.30);
  ctx.rotate(0.7 + Math.sin(beat * 1.4) * 0.25);
  ctx.beginPath(); ctx.ellipse(0, len * 0.09, len * 0.055, len * 0.13, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(30,40,40,0.35)';
  ctx.lineWidth = Math.max(1.6, len * 0.016);
  ctx.beginPath(); ctx.arc(len * 0.30, 0, h * 0.62, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.22, len * 0.052, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#17202a';
  ctx.beginPath(); ctx.arc(len * 0.395, -h * 0.22, len * 0.030, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.405, -h * 0.27, len * 0.011, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,40,0.55)';
  ctx.lineWidth = Math.max(1.6, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.50, h * 0.10, len * 0.045, 2.6, 4.4); ctx.stroke();
  if (species.mark === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.8, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.50, s * h * 0.12);
      ctx.quadraticCurveTo(len * 0.66, s * h * 0.42, len * 0.60, s * h * 0.78);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMarkings(ctx, species, len, h) {
  if (species.mark === 'stripes') {
    ctx.fillStyle = 'rgba(70,40,20,0.45)';
    for (let i = 0; i < 5; i++) {
      const x = -len * 0.30 + i * len * 0.15;
      ctx.save(); ctx.translate(x, 0); ctx.rotate(0.18);
      ctx.fillRect(-len * 0.028, -h, len * 0.056, h * 2);
      ctx.restore();
    }
  } else if (species.mark === 'spots') {
    ctx.fillStyle = 'rgba(40,55,35,0.55)';
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.42 + ((i * 53) % 90) / 100 * len * 0.88;
      const y = -h * 0.75 + ((i * 37) % 100) / 100 * h * 1.3;
      ctx.beginPath(); ctx.arc(x, y, len * 0.018 + (i % 3) * 1.4, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(196,106,74,0.5)';
    ctx.fillRect(-len * 0.46, -h * 0.10, len * 0.98, h * 0.20);
  } else if (species.mark === 'scales' || species.mark === 'armour') {
    ctx.strokeStyle = species.mark === 'armour' ? 'rgba(230,240,240,0.5)' : 'rgba(90,58,18,0.4)';
    ctx.lineWidth = 1.8;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -len * 0.38 + col * len * 0.13 + (row % 2) * len * 0.06;
        const y = -h * 0.62 + row * h * 0.40;
        ctx.beginPath(); ctx.arc(x, y, len * 0.075, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    }
    if (species.mark === 'armour') {
      ctx.fillStyle = 'rgba(230,240,240,0.75)';
      for (let i = 0; i < 6; i++) {
        const x = -len * 0.34 + i * len * 0.14;
        ctx.beginPath();
        ctx.moveTo(x - 6, -h * 0.72); ctx.lineTo(x + 6, -h * 0.72); ctx.lineTo(x, -h * 1.02);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (species.mark === 'patches') {
    ctx.fillStyle = '#e4572e';
    const patches = [[-0.28, -0.3, 0.16], [0.02, 0.25, 0.20], [0.30, -0.35, 0.13], [-0.05, -0.55, 0.11]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath(); ctx.ellipse(px * len, py * h, pr * len, pr * len * 0.62, 0.4, 0, 6.29); ctx.fill();
    }
  } else if (species.mark === 'long') {
    ctx.fillStyle = 'rgba(240,245,200,0.5)';
    for (let i = 0; i < 16; i++) {
      const x = -len * 0.42 + ((i * 61) % 92) / 100 * len * 0.9;
      const y = -h * 0.6 + ((i * 43) % 100) / 100 * h * 1.1;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.035, len * 0.016, 0.3, 0, 6.29); ctx.fill();
    }
  }
}

function drawHookedFish(ctx, g, W, H) {
  const h = g.hooked;
  const x = h.x * W;
  const y = h.y * H;
  const len = 74 + Math.min(120, h.kg * 13);
  // shadow + wake
  ctx.fillStyle = 'rgba(8,26,42,0.35)';
  ctx.beginPath(); ctx.ellipse(x, Math.max(H * 0.55, y - len * 0.16), len * 0.62, len * 0.13, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(g.time * 2.6) * 0.10 - 0.06);
  drawFish(ctx, h.species, len, -1, g.time * (h.mood === 'surge' ? 17 : 10));
  ctx.restore();
  // hook glint at the mouth
  ctx.strokeStyle = '#e8f2f8';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x - len * 0.52, y - 4, 7, 0.4, 4.6); ctx.stroke();
}

function drawRipplesAndParticles(ctx, g, W, H) {
  for (const r of g.ripples) {
    const a = 1 - r.t / r.life;
    ctx.strokeStyle = `rgba(235,250,255,${a * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x * W, r.y * H, r.r * W, r.r * W * 0.30, 0, 0, 6.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x * W, r.y * H, r.r * W * 0.62, r.r * W * 0.19, 0, 0, 6.29);
    ctx.stroke();
  }
  for (const p of g.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
