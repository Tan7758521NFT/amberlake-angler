// Amberlake Angler entry point: canvas sizing, input, and the frame loop.
// Keyboard and mouse both play every verb: charge, strike, reel, shop, spots.

import {
  createGame, update, startDay, beginCharge, releaseCast, tryHook,
  openShop, closeShop, buyUpgrade, nextDay, dismissCatch, say,
} from './game-state.js';
import { drawScene } from './render-scene.js';
import {
  drawHud, drawTitle, drawCatchCard, drawShop, drawDayEnd,
  spotTabRects, shopRowRects,
} from './hud-panels.js';
import { applyDemoShot } from './demo-shots.js';
import { wakeAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const g = createGame(Number(params.get('seed')) || 7);
applyDemoShot(g, params.get('shot'));

let W = 1280;
let H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce() {
  status.textContent = `${g.state}. Catch ${g.catchCount}, today $${g.earnings}, purse $${g.wallet}. ${g.message}`;
}

function pressStart(x, y) {
  wakeAudio();
  g.holding = true;
  if (g.state === 'title') { startDay(g); return; }
  if (g.state === 'dayend') { nextDay(g); return; }
  if (g.state === 'catch') { dismissCatch(g); return; }
  if (g.state === 'shop') {
    const row = shopRowRects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (row) buyUpgrade(g, row.id);
    return;
  }
  const tab = spotTabRects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (tab && (g.state === 'aim')) {
    g.spotIndex = tab.index;
    g.holding = false;
    say(g, `Moved to the ${['Old Dock', 'Sun Shallows', 'Reed Beds', 'Amber Deep'][tab.index]}.`, 1.8);
    return;
  }
  if (g.state === 'aim') beginCharge(g);
  else if (g.state === 'wait' || g.state === 'bite') tryHook(g);
}

function pressEnd() {
  g.holding = false;
  if (g.state === 'charge') releaseCast(g);
}

canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pressStart(e.clientX, e.clientY); });
canvas.addEventListener('pointerup', pressEnd);
canvas.addEventListener('pointercancel', pressEnd);
canvas.addEventListener('pointermove', (e) => { g.mouse.x = e.clientX / W; g.mouse.y = e.clientY / H; });

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  wakeAudio();
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    e.preventDefault();
    pressStart(W / 2, H / 2);
  } else if (key >= '1' && key <= '4') {
    if (g.state === 'aim') {
      g.spotIndex = Number(key) - 1;
      say(g, `Moved to the ${['Old Dock', 'Sun Shallows', 'Reed Beds', 'Amber Deep'][g.spotIndex]}.`, 1.8);
    }
  } else if (key === 'b') {
    if (g.state === 'shop') closeShop(g); else openShop(g);
  } else if (key === 'escape') {
    closeShop(g);
  } else if (key === 'm') {
    say(g, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') pressEnd();
});

let last = performance.now();
let announceT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(g, dt);
  drawScene(ctx, g, W, H);
  drawHud(ctx, g, W, H);
  if (g.state === 'title') drawTitle(ctx, g, W, H);
  if (g.state === 'catch') drawCatchCard(ctx, g, W, H);
  if (g.state === 'shop') drawShop(ctx, g, W, H);
  if (g.state === 'dayend') drawDayEnd(ctx, g, W, H);
  announceT -= dt;
  if (announceT <= 0) { announce(); announceT = 1.5; }
  requestAnimationFrame(frame);
}
frame(performance.now()); // paint once synchronously so the lake is never blank
