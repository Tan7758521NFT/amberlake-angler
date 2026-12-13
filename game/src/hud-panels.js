// Interface that stays out of the water: top ledger bar, spot tabs, cast meter,
// tension gauge, catch card, and the ledger shop with the day's log.

import { SPOTS, rarityLabel } from './fish-species.js';
import { DAY_GOAL, UPGRADES, phaseName, spot } from './game-state.js';
import { drawFish } from './render-scene.js';

const INK = '#fff7e6';
const PAPER = 'rgba(24,34,48,0.88)';
const GOLD = '#ffd94d';

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, g, W, H) {
  drawTopBar(ctx, g, W);
  drawSpotTabs(ctx, g, W, H);
  if (g.state === 'aim' || g.state === 'charge') drawCastMeter(ctx, g, W, H);
  if (g.state === 'reel' && g.hooked) drawTensionGauge(ctx, g, W, H);
  if (g.state === 'wait' || g.state === 'bite') drawWaitPrompt(ctx, g, W, H);
  if (g.messageT > 0 && !['title', 'shop', 'dayend', 'reel', 'catch'].includes(g.state)) {
    const w = Math.min(W * 0.72, 760);
    panel(ctx, (W - w) / 2, H - 58, w, 42, 21);
    text(ctx, g.message, W / 2, H - 37, Math.max(15, Math.min(19, W / 68)), INK, 'center');
  }
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.min(1, (f.life - f.t) / 0.5);
    ctx.strokeStyle = 'rgba(60,38,0,0.85)';
    ctx.lineWidth = 5;
    ctx.font = `900 ${f.size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.strokeText(f.text, f.x * W, f.y * H);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * W, f.y * H);
    ctx.globalAlpha = 1;
  }
}

function drawTopBar(ctx, g, W) {
  panel(ctx, 14, 12, W - 28, 58, 16);
  text(ctx, 'AMBERLAKE ANGLER', 32, 34, 21, GOLD);
  text(ctx, `Day ${g.day} · ${phaseName(g)}`, 32, 57, 14.5, '#cfe0ea');
  // day arc
  const arcX = W * 0.335, arcW = W * 0.20;
  ctx.strokeStyle = 'rgba(255,247,230,0.35)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(arcX, 48); ctx.quadraticCurveTo(arcX + arcW / 2, 8, arcX + arcW, 48); ctx.stroke();
  const t = g.dayTime;
  const sx = arcX + arcW * t;
  const sy = 48 - Math.sin(Math.PI * t) * 30;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 6.29); ctx.fill();
  text(ctx, 'dawn', arcX, 62, 11.5, '#9fb8c8', 'center', 'normal');
  text(ctx, 'dusk', arcX + arcW, 62, 11.5, '#9fb8c8', 'center', 'normal');
  // ledger numbers
  const lx = W * 0.60;
  text(ctx, `CATCH  ×${g.catchCount}`, lx, 32, 20, INK);
  text(ctx, `TODAY  $${g.earnings} / $${DAY_GOAL}`, lx, 57, 16, g.earnings >= DAY_GOAL ? '#8fe388' : GOLD);
  const barW = Math.min(120, W * 0.095);
  ctx.fillStyle = 'rgba(255,247,230,0.18)';
  ctx.beginPath(); ctx.roundRect(lx + 205, 50, barW, 12, 6); ctx.fill();
  ctx.fillStyle = g.earnings >= DAY_GOAL ? '#8fe388' : GOLD;
  ctx.beginPath(); ctx.roundRect(lx + 205, 50, barW * Math.min(1, g.earnings / DAY_GOAL), 12, 6); ctx.fill();
  text(ctx, `PURSE  $${g.wallet}`, W - 32, 32, 20, INK, 'right');
  text(ctx, 'Ledger shop [B] · Mute [M]', W - 32, 57, 13.5, '#cfe0ea', 'right', 'normal');
}

export const spotTabRects = [];
function drawSpotTabs(ctx, g, W, H) {
  spotTabRects.length = 0;
  const tw = Math.min(196, W * 0.165);
  const total = tw * 4 + 30;
  let x = W - total - 14;
  const y = 82;
  SPOTS.forEach((s, i) => {
    const active = i === g.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,180,60,0.94)' : 'rgba(24,34,48,0.78)';
    ctx.strokeStyle = active ? '#fff0c0' : 'rgba(255,247,230,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, tw, 46, 11); ctx.fill(); ctx.stroke();
    text(ctx, `${s.key}  ${s.name}`, x + tw / 2, y + 16, 15.5, active ? '#3a2405' : INK, 'center');
    text(ctx, s.hint, x + tw / 2, y + 34, 11.5, active ? '#6b4510' : '#b9cfdd', 'center', 'normal');
    spotTabRects.push({ x, y, w: tw, h: 46, index: i });
    x += tw + 10;
  });
}

function drawCastMeter(ctx, g, W, H) {
  const w = Math.min(430, W * 0.36);
  const x = W * 0.345;
  const y = H - 118;
  panel(ctx, x, y, w, 52, 13);
  text(ctx, g.state === 'charge' ? 'RELEASE IN THE GOLD!' : 'HOLD mouse / SPACE to charge the cast', x + 16, y + 16, 15, INK);
  const bx = x + 16, bw = w - 32;
  ctx.fillStyle = 'rgba(255,247,230,0.16)';
  ctx.beginPath(); ctx.roundRect(bx, y + 28, bw, 14, 7); ctx.fill();
  // sweet zone around 62% power
  ctx.fillStyle = 'rgba(255,217,77,0.85)';
  ctx.fillRect(bx + bw * 0.55, y + 28, bw * 0.14, 14);
  ctx.fillStyle = '#5ec8e8';
  ctx.beginPath(); ctx.roundRect(bx, y + 28, bw * (g.charge / 100), 14, 7); ctx.fill();
  text(ctx, `${spot(g).name}`, x + w - 16, y + 16, 14, GOLD, 'right');
}

function drawWaitPrompt(ctx, g, W, H) {
  const label = g.state === 'bite' ? 'STRIKE! CLICK / SPACE NOW!' : 'Waiting… strike only when the bobber plunges';
  const w = g.state === 'bite' ? 430 : 520;
  const x = (W - w) / 2;
  const y = 140;
  ctx.fillStyle = g.state === 'bite' ? 'rgba(196,58,32,0.94)' : PAPER;
  ctx.strokeStyle = g.state === 'bite' ? '#ffd94d' : 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, 48, 24); ctx.fill(); ctx.stroke();
  text(ctx, label, W / 2, y + 25, g.state === 'bite' ? 24 : 18, '#fff', 'center', '900');
}

function drawTensionGauge(ctx, g, W, H) {
  const h = g.hooked;
  const w = Math.min(560, W * 0.47);
  const x = W - w - 18;
  const y = H - 132;
  panel(ctx, x, y, w, 116, 15);
  text(ctx, `ON THE LINE: ${h.species.name} · ${h.kg.toFixed(2)} kg · $${h.value}`, x + 18, y + 21, 18, GOLD);
  // distance
  text(ctx, 'DISTANCE', x + 18, y + 47, 12.5, '#b9cfdd');
  const bx = x + 108, bw = w - 126;
  ctx.fillStyle = 'rgba(255,247,230,0.16)';
  ctx.beginPath(); ctx.roundRect(bx, y + 40, bw, 13, 6); ctx.fill();
  ctx.fillStyle = '#5ec8e8';
  ctx.beginPath(); ctx.roundRect(bx, y + 40, bw * Math.max(0, Math.min(1, h.distance / 132)), 13, 6); ctx.fill();
  text(ctx, `${Math.max(0, h.distance).toFixed(0)}m`, bx + bw, y + 47, 13, INK, 'right');
  // tension with green sweet zone
  text(ctx, 'TENSION', x + 18, y + 74, 12.5, '#b9cfdd');
  ctx.fillStyle = 'rgba(255,247,230,0.16)';
  ctx.beginPath(); ctx.roundRect(bx, y + 67, bw, 15, 7); ctx.fill();
  ctx.fillStyle = 'rgba(110,220,120,0.55)';
  ctx.fillRect(bx + bw * 0.38, y + 67, bw * 0.50, 15);
  ctx.fillStyle = 'rgba(255,90,70,0.75)';
  ctx.fillRect(bx + bw * 0.88, y + 67, bw * 0.12, 15);
  const tc = g.tension > 88 ? '#ff5a46' : g.tension >= 38 ? '#8fe388' : '#ffd94d';
  ctx.fillStyle = tc;
  ctx.beginPath(); ctx.roundRect(bx, y + 67, bw * Math.min(1, g.tension / 100), 15, 7); ctx.fill();
  // stamina + mood
  text(ctx, 'FISH', x + 18, y + 99, 12.5, '#b9cfdd');
  ctx.fillStyle = 'rgba(255,247,230,0.16)';
  ctx.beginPath(); ctx.roundRect(bx, y + 93, bw * 0.55, 11, 5); ctx.fill();
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath(); ctx.roundRect(bx, y + 93, bw * 0.55 * Math.max(0, Math.min(1, h.stamina / 100)), 11, 5); ctx.fill();
  const mood = h.mood === 'surge' ? 'IT SURGES — EASE OFF!'
    : h.mood === 'telegraph' ? 'It is gathering…'
    : h.stamina <= 0 ? 'It is spent — reel it in!' : 'Hold to reel · green tires it';
  text(ctx, mood, x + w - 18, y + 99, 15.5, h.mood === 'surge' ? '#ff8a70' : INK, 'right', '900');
}

export function drawTitle(ctx, g, W, H) {
  ctx.fillStyle = 'rgba(16,26,40,0.42)';
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(700, W * 0.62);
  const h = Math.min(430, H * 0.78);
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'AMBERLAKE ANGLER', W / 2, y + 58, Math.min(52, W / 24), GOLD, 'center', '900');
  text(ctx, 'One day, one ledger — earn $350 before dusk', W / 2, y + 98, 20, INK, 'center', 'normal');
  const lines = [
    '1–4 / click tabs   choose your spot — spots and hours matter',
    'HOLD + RELEASE     charge the cast, land in the gold ring',
    'CLICK / SPACE      strike the instant the bobber plunges',
    'HOLD to reel       keep tension in the green; ease off on surges',
    'B                  ledger shop: sell the day, upgrade your gear',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 56, y + 150 + i * 34, 17.5, '#e8f0f4', 'left', 'normal'));
  const pulse = 0.75 + Math.sin(g.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start fishing', W / 2, y + h - 42, 23, GOLD, 'center', '900');
  ctx.globalAlpha = 1;
}

export function drawCatchCard(ctx, g, W, H) {
  const c = g.lastCatch;
  if (!c) return;
  const w = Math.min(620, W * 0.55);
  const h = 300;
  const x = W - w - 26;
  const y = Math.max(140, H * 0.20);
  panel(ctx, x, y, w, h, 20);
  const rare = rarityLabel(c.species);
  text(ctx, rare === 'COMMON' ? 'CAUGHT!' : `${rare} CATCH!`, x + 30, y + 38, 30, GOLD, 'left', '900');
  text(ctx, `Catch #${g.catchCount} of the day`, x + w - 30, y + 38, 16, '#cfe0ea', 'right', 'normal');
  ctx.save();
  ctx.translate(x + w / 2, y + 128);
  ctx.rotate(Math.sin(g.time * 5) * 0.05);
  drawFish(ctx, c.species, Math.min(330, 150 + c.kg * 26), 1, g.time * 9);
  ctx.restore();
  text(ctx, c.species.name, W - w / 2 - 26, y + 196, 30, INK, 'center', '900');
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.spot} · ${c.phase}`, W - w / 2 - 26, y + 226, 17, '#cfe0ea', 'center', 'normal');
  text(ctx, `“${c.species.blurb}”`, W - w / 2 - 26, y + 252, 15.5, '#f2d492', 'center', 'normal');
  text(ctx, `Ledger +$${c.value}   ·   Today $${g.earnings} / $${DAY_GOAL}`, W - w / 2 - 26, y + 280, 18, GOLD, 'center');
}

export const shopRowRects = [];
export function drawShop(ctx, g, W, H) {
  ctx.fillStyle = 'rgba(13,22,34,0.66)';
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(1080, W * 0.92);
  const h = Math.min(560, H * 0.90);
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'THE LEDGER SHOP', x + 34, y + 42, 32, GOLD, 'left', '900');
  text(ctx, `What today was worth: $${g.earnings} of $${DAY_GOAL} · ${g.catchCount} fish · purse $${g.wallet}`,
    x + 34, y + 76, 18, INK);
  // left: today's log
  const logW = w * 0.47;
  text(ctx, "TODAY'S CATCH LOG", x + 34, y + 112, 16, '#9fd8ef');
  if (g.log.length === 0) {
    text(ctx, 'No fish yet. The lake is waiting.', x + 34, y + 146, 16, '#cfe0ea', 'left', 'normal');
  }
  const logStep = Math.min(40, (h - 205) / 7);
  g.log.slice(0, 7).forEach((entry, i) => {
    const ly = y + 138 + i * logStep;
    ctx.save();
    ctx.translate(x + 66, ly);
    drawFish(ctx, entry.species, 74, 1, g.time * 6 + i);
    ctx.restore();
    text(ctx, entry.species.name, x + 122, ly - 8, 16.5, INK);
    text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.spot} · ${entry.phase}`, x + 122, ly + 12, 13, '#b9cfdd', 'left', 'normal');
    text(ctx, `$${entry.value}`, x + logW, ly, 18, GOLD, 'right');
  });
  if (g.best) {
    text(ctx, `Best of the day: ${g.best.species.name}, ${g.best.kg.toFixed(2)} kg — $${g.best.value}`,
      x + 34, y + h - 34, 16, '#f2d492');
  }
  // divider
  ctx.strokeStyle = 'rgba(255,247,230,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + logW + 26, y + 104); ctx.lineTo(x + logW + 26, y + h - 58); ctx.stroke();
  // right: upgrades
  const ux = x + logW + 52;
  const uw = w - logW - 86;
  text(ctx, 'GEAR UPGRADES', ux, y + 112, 16, '#9fd8ef');
  shopRowRects.length = 0;
  const rowStep = Math.min(84, (h - 190) / 4);
  UPGRADES.forEach((up, i) => {
    const ly = y + 130 + i * rowStep;
    const level = g.upgrades[up.id];
    const maxed = level >= up.max;
    const cost = maxed ? null : up.costs[level];
    const afford = !maxed && g.wallet >= cost;
    ctx.fillStyle = afford ? 'rgba(255,180,60,0.16)' : 'rgba(255,247,230,0.06)';
    ctx.strokeStyle = afford ? 'rgba(255,217,77,0.8)' : 'rgba(255,247,230,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(ux, ly, uw, rowStep - 10, 13); ctx.fill(); ctx.stroke();
    text(ctx, up.name, ux + 18, ly + 22, 19, INK);
    text(ctx, up.blurb, ux + 18, ly + 47, 14, '#b9cfdd', 'left', 'normal');
    for (let p = 0; p < up.max; p++) {
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,247,230,0.22)';
      ctx.beginPath(); ctx.arc(ux + uw - 118 + p * 24, ly + 22, 8, 0, 6.29); ctx.fill();
    }
    text(ctx, maxed ? 'MAX' : `$${cost}`, ux + uw - 18, ly + 47, 20, maxed ? '#8fe388' : afford ? GOLD : '#ff9a86', 'right', '900');
    shopRowRects.push({ x: ux, y: ly, w: uw, h: rowStep - 10, id: up.id });
  });
  text(ctx, 'Click a row to buy · B / Esc to return to the dock', W / 2, y + h - 26, 15.5, '#cfe0ea', 'center', 'normal');
}

export function drawDayEnd(ctx, g, W, H) {
  ctx.fillStyle = 'rgba(13,20,34,0.62)';
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(720, W * 0.66);
  const h = Math.min(470, H * 0.86);
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 22);
  const won = g.earnings >= DAY_GOAL;
  text(ctx, won ? 'A DAY WORTH FRAMING' : 'DUSK ON AMBERLAKE', W / 2, y + 56, 36, GOLD, 'center', '900');
  text(ctx, won ? `You beat the $${DAY_GOAL} ledger goal.` : `The ledger wanted $${DAY_GOAL}. The lake keeps the rest.`,
    W / 2, y + 94, 18, INK, 'center', 'normal');
  text(ctx, `Today was worth  $${g.earnings}`, W / 2, y + 146, 34, GOLD, 'center', '900');
  text(ctx, `${g.catchCount} fish caught · purse $${g.wallet} · gear kept for tomorrow`, W / 2, y + 184, 17, '#cfe0ea', 'center', 'normal');
  g.log.slice(0, 5).forEach((entry, i) => {
    const ly = y + 228 + i * 36;
    ctx.save();
    ctx.translate(x + 120, ly);
    drawFish(ctx, entry.species, 66, 1, g.time * 6 + i * 2);
    ctx.restore();
    text(ctx, entry.species.name, x + 172, ly, 17, INK);
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + w - 150, ly, 16, '#b9cfdd', 'right', 'normal');
    text(ctx, `$${entry.value}`, x + w - 70, ly, 18, GOLD, 'right');
  });
  const pulse = 0.75 + Math.sin(g.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE for the next day', W / 2, y + h - 36, 21, GOLD, 'center', '900');
  ctx.globalAlpha = 1;
}
