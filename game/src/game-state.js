// Amberlake Angler core simulation: one day on the lake, cast to ledger.
// States: title -> aim -> charge -> cast -> wait -> bite -> reel -> catch -> aim,
// with the ledger shop and the day-end reckoning layered over the top.

import { SPOTS, rollSpecies, rollWeight, fishValue, rarityLabel } from './fish-species.js';
import { sfx } from './audio.js';

export const DAY_SECONDS = 240;
export const DAY_GOAL = 350;
export const PHASE_NAMES = ['Dawn', 'Morning', 'Afternoon', 'Dusk'];

export const UPGRADES = [
  { id: 'rod',  name: 'Split-cane Rod',  max: 3, costs: [60, 130, 240], blurb: 'Reels faster, casts farther' },
  { id: 'bait', name: 'Honeyed Bait',    max: 3, costs: [45, 100, 190], blurb: 'Quicker bites, rarer fish' },
  { id: 'line', name: 'Braided Line',    max: 3, costs: [50, 110, 210], blurb: 'Tension climbs slower' },
  { id: 'luck', name: 'Amber Charm',     max: 3, costs: [70, 150, 280], blurb: 'Heavier fish, kinder prices' },
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 7) {
  const rng = mulberry(seed);
  const g = {
    rng,
    state: 'title',
    time: 0,               // seconds since load, drives all animation
    dayTime: 0.04,         // 0..1 across the fishing day
    day: 1,
    spotIndex: 0,
    wallet: 40,
    earnings: 0,           // what today was worth, the ledger headline
    spent: 0,
    catchCount: 0,
    log: [],               // {species, kg, value, phase, spot}
    best: null,
    upgrades: { rod: 0, bait: 0, line: 0, luck: 0 },
    message: '',
    messageT: 0,
    // cast + bobber
    charge: 0, chargeDir: 1,
    castT: 0, castFrom: null, castTo: null, perfectCast: false,
    bobber: null,          // {x, y} in lake fractions (x of width, y of height)
    waitT: 0, biteAt: 0, nibbleAt: 0, nibbleT: 0,
    hooked: null,          // {species, kg, value, stamina, distance, surge, surgeT, mood}
    tension: 0,
    lastCatch: null,
    holding: false,
    mouse: { x: 0.6, y: 0.4 },
    ripples: [], particles: [], floaters: [],
    ambientFish: [],
    shake: 0,
    demo: null,
  };
  for (let i = 0; i < 9; i++) {
    g.ambientFish.push({
      x: 0.3 + rng() * 0.68, y: 0.58 + rng() * 0.36,
      dir: rng() < 0.5 ? -1 : 1, speed: 0.008 + rng() * 0.02,
      size: 14 + rng() * 30, wob: rng() * 6.28, hue: rng(),
    });
  }
  return g;
}

export function spot(g) { return SPOTS[g.spotIndex]; }
export function phase(g) { return Math.min(3, Math.floor(g.dayTime * 4)); }
export function phaseName(g) { return PHASE_NAMES[phase(g)]; }

export function say(g, text, seconds = 2.6) {
  g.message = text;
  g.messageT = seconds;
}

export function splash(g, x, y, n = 16, color = '#dff3ff') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (g.rng() - 0.5) * 0.14, vy: -0.05 - g.rng() * 0.16,
      life: 0.5 + g.rng() * 0.5, t: 0, size: 1.5 + g.rng() * 2.6, color,
    });
  }
  g.ripples.push({ x, y, r: 0.006, t: 0, life: 1.4 });
}

export function floater(g, x, y, text, color = '#ffe9a8', size = 22) {
  g.floaters.push({ x, y, text, color, size, t: 0, life: 1.8 });
}

// ---- player actions -------------------------------------------------------

export function startDay(g) {
  g.state = 'aim';
  say(g, `Day ${g.day} on Amberlake — earn $${DAY_GOAL} before dusk. Hold to charge a cast.`, 4);
}

export function beginCharge(g) {
  if (g.state !== 'aim') return;
  g.state = 'charge';
  g.charge = 0;
  g.chargeDir = 1;
}

export function releaseCast(g) {
  if (g.state !== 'charge') return;
  const power = g.charge / 100;
  const reach = 0.40 + power * (0.52 + g.upgrades.rod * 0.03);
  const targetX = Math.min(0.965, 0.30 + reach * 0.68);
  const depth = spot(g).depth;
  const targetY = 0.545 + depth * 0.34 + (power - 0.62) * 0.05;
  // The sweet ring sits where this spot fishes best; landing in it is a perfect cast.
  const sweetX = 0.30 + (0.40 + 0.62 * 0.52) * 0.68;
  g.perfectCast = Math.abs(targetX - sweetX) < 0.035;
  g.castFrom = { x: 0.235, y: 0.40 };
  g.castTo = { x: targetX, y: Math.min(0.93, targetY) };
  g.castT = 0;
  g.state = 'cast';
  sfx.cast();
  if (g.perfectCast) floater(g, targetX, targetY - 0.10, 'PERFECT CAST!', '#ffd94d', 26);
}

export function tryHook(g) {
  if (g.state === 'bite') {
    const sp = rollSpecies(spot(g).id, phase(g), g.upgrades.bait * 0.22 + (g.perfectCast ? 0.25 : 0), g.rng);
    let kg = rollWeight(sp, g.rng) * (1 + g.upgrades.luck * 0.08);
    kg = Math.round(kg * 100) / 100;
    g.hooked = {
      species: sp, kg,
      value: Math.round(fishValue(sp, kg) * (1 + g.upgrades.luck * 0.06)),
      stamina: 55 + sp.fight * 45 + kg * 4,
      distance: 62 + g.rng() * 22,
      surge: 0, surgeT: 1.6 + g.rng() * 2.2, mood: 'calm',
      x: g.bobber.x, y: Math.min(0.94, g.bobber.y + 0.10), dir: -1,
    };
    g.tension = 34;
    g.state = 'reel';
    g.shake = 0.35;
    splash(g, g.bobber.x, g.bobber.y, 26);
    sfx.hook();
    say(g, `Hooked! Something ${rarityLabel(sp) === 'COMMON' ? 'solid' : rarityLabel(sp).toLowerCase()} is on — hold to reel, ease off when it surges!`, 3.2);
  } else if (g.state === 'wait') {
    // Striking at shadows: usually scares the swim, sometimes just a warning.
    if (g.rng() < 0.55) {
      sfx.escape();
      say(g, 'Too soon! You struck at a nibble and scared the swim. Cast again.', 2.8);
      g.state = 'aim';
      g.bobber = null;
    } else {
      say(g, 'Easy… that was only a nibble. Wait for the plunge.', 2);
      g.biteAt += 1.2;
    }
  }
}

export function openShop(g) {
  if (g.state === 'aim' || g.state === 'title') g.state = 'shop';
}
export function closeShop(g) {
  if (g.state === 'shop') g.state = 'aim';
}

export function buyUpgrade(g, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = g.upgrades[id];
  if (!up || level >= up.max) { sfx.denied(); return false; }
  const cost = up.costs[level];
  if (g.wallet < cost) { sfx.denied(); say(g, `Not enough in the purse — ${up.name} costs $${cost}.`, 2.2); return false; }
  g.wallet -= cost;
  g.spent += cost;
  g.upgrades[id] += 1;
  sfx.buy();
  say(g, `${up.name} upgraded to level ${g.upgrades[id]}. ${up.blurb}.`, 2.6);
  return true;
}

export function nextDay(g) {
  g.day += 1;
  g.dayTime = 0.04;
  g.earnings = 0;
  g.catchCount = 0;
  g.log = [];
  g.best = null;
  g.state = 'aim';
  say(g, `Day ${g.day}. The ledger is blank, the lake is not. Earn $${DAY_GOAL}.`, 3.6);
}

// ---- simulation -----------------------------------------------------------

function landCatch(g) {
  const h = g.hooked;
  const entry = { species: h.species, kg: h.kg, value: h.value, phase: phaseName(g), spot: spot(g).name };
  g.log.unshift(entry);
  g.catchCount += 1;
  g.earnings += h.value;
  g.wallet += h.value;
  if (!g.best || h.value > g.best.value) g.best = entry;
  g.lastCatch = entry;
  g.hooked = null;
  g.bobber = null;
  g.state = 'catch';
  g.catchT = 0;
  splash(g, 0.30, 0.56, 30, '#fff3c4');
  floater(g, 0.32, 0.42, `+$${h.value}`, '#ffd94d', 34);
  sfx.catchJingle(rarityLabel(h.species) !== 'COMMON');
  setTimeout(() => sfx.coin(), 320);
}

function loseFish(g, snapped) {
  const name = g.hooked ? g.hooked.species.name : 'fish';
  g.hooked = null;
  g.bobber = null;
  g.state = 'aim';
  g.shake = snapped ? 0.5 : 0.25;
  if (snapped) { sfx.snap(); say(g, `SNAP! The line parted — that ${name} keeps the story. Braided line helps.`, 3.2); }
  else { sfx.escape(); say(g, `It threw the hook and is gone. Keep the tension in the green.`, 3); }
}

export function update(g, dt) {
  g.time += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 1.6);

  const fishing = ['aim', 'charge', 'cast', 'wait', 'bite', 'reel', 'catch'].includes(g.state);
  if (fishing && !g.demo) {
    g.dayTime += dt / DAY_SECONDS;
    if (g.dayTime >= 1) {
      g.dayTime = 1;
      g.state = 'dayend';
      g.hooked = null;
      g.bobber = null;
      sfx.dayEnd();
      return;
    }
  }

  // ambient life
  for (const f of g.ambientFish) {
    f.wob += dt * 2.2;
    let tx = null;
    if ((g.state === 'wait' || g.state === 'bite') && g.bobber) tx = g.bobber.x;
    if (tx !== null && Math.abs(f.x - tx) > 0.05) f.dir = Math.sign(tx - f.x);
    f.x += f.dir * f.speed * dt * (tx !== null ? 1.7 : 1);
    if (f.x < 0.30) { f.x = 0.30; f.dir = 1; }
    if (f.x > 0.985) { f.x = 0.985; f.dir = -1; }
  }
  for (const r of g.ripples) { r.t += dt; r.r += dt * 0.035; }
  g.ripples = g.ripples.filter((r) => r.t < r.life);
  for (const p of g.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.55 * dt;
  }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const f of g.floaters) { f.t += dt; f.y -= dt * 0.035; }
  g.floaters = g.floaters.filter((f) => f.t < f.life);

  if (g.demo) return; // showcase states hold their moment; the lake still lives
  switch (g.state) {
    case 'charge': {
      g.charge += g.chargeDir * dt * 95;
      if (g.charge >= 100) { g.charge = 100; g.chargeDir = -1; }
      if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
      break;
    }
    case 'cast': {
      g.castT += dt / 0.85;
      if (g.castT >= 1) {
        g.bobber = { ...g.castTo };
        g.state = 'wait';
        g.waitT = 0;
        const baitSpeed = 1 - g.upgrades.bait * 0.16 - (g.perfectCast ? 0.22 : 0);
        const phaseAppetite = [0.72, 1, 1.12, 0.72][phase(g)];
        g.biteAt = (2.2 + g.rng() * 4.6) * baitSpeed * phaseAppetite;
        g.nibbleAt = g.biteAt * (0.35 + g.rng() * 0.35);
        splash(g, g.bobber.x, g.bobber.y, 18);
        sfx.splash();
        say(g, g.perfectCast ? 'Right in the sweet water. Watch the bobber…' : 'Cast away. Watch the bobber — strike on the plunge!', 2.4);
      }
      break;
    }
    case 'wait': {
      g.waitT += dt;
      if (g.nibbleT > 0) g.nibbleT -= dt;
      if (g.waitT >= g.nibbleAt && g.nibbleAt > 0) {
        g.nibbleAt = -1;
        g.nibbleT = 0.45;
        sfx.nibble();
        g.ripples.push({ x: g.bobber.x, y: g.bobber.y, r: 0.004, t: 0, life: 0.9 });
      }
      if (g.waitT >= g.biteAt) {
        g.state = 'bite';
        g.biteWindow = 0.95;
        splash(g, g.bobber.x, g.bobber.y, 22);
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        sfx.escape();
        say(g, 'It spat the bait. Strike the instant the bobber plunges!', 2.6);
        g.state = 'aim';
        g.bobber = null;
      }
      break;
    }
    case 'reel': {
      const h = g.hooked;
      h.surgeT -= dt;
      if (h.surgeT <= 0) {
        if (h.mood === 'calm') { h.mood = 'telegraph'; h.surgeT = 0.55; }
        else if (h.mood === 'telegraph') {
          h.mood = 'surge'; h.surgeT = 0.9 + g.rng() * 0.9;
          splash(g, h.x, Math.max(0.545, h.y - 0.06), 20);
        } else { h.mood = 'calm'; h.surgeT = 1.5 + g.rng() * 2.4 - h.species.fight * 0.35; }
      }
      const pull = h.species.fight * (h.mood === 'surge' ? 1.9 : h.mood === 'telegraph' ? 1.25 : 0.75);
      const tired = h.stamina <= 0 ? 0.35 : 1;
      if (g.holding) {
        const reelPower = (13 + g.upgrades.rod * 3.2) * (h.stamina <= 0 ? 1.5 : 1);
        h.distance -= Math.max(1.2, reelPower - pull * 5.2 * tired) * dt;
        g.tension += (16 + pull * 13 * tired) * (1 - g.upgrades.line * 0.16) * dt;
        if (g.rng() < dt * 9) sfx.reelTick();
        if (g.tension >= 38 && g.tension <= 88) h.stamina -= dt * (7 + pull * 3);
      } else {
        g.tension -= 34 * dt;
        h.distance += pull * 3.4 * tired * dt;
        h.stamina = Math.min(100, h.stamina + dt * 2.2);
      }
      g.tension = Math.max(0, g.tension);
      // fish position eases toward the dock as distance falls
      const targetX = 0.30 + (h.distance / 130) * 0.62;
      h.x += (targetX - h.x) * Math.min(1, dt * 2.4);
      h.y = 0.60 + (h.distance / 130) * 0.26 + Math.sin(g.time * 3.1) * 0.012;
      if (g.rng() < dt * (h.mood === 'surge' ? 7 : 1.6)) {
        splash(g, h.x, Math.max(0.545, h.y - 0.05), h.mood === 'surge' ? 10 : 4);
      }
      if (g.tension >= 100) loseFish(g, true);
      else if (h.distance >= 132) loseFish(g, false);
      else if (h.distance <= 0) landCatch(g);
      break;
    }
    case 'catch': {
      g.catchT = (g.catchT || 0) + dt;
      break;
    }
    default: break;
  }
}

export function dismissCatch(g) {
  if (g.state === 'catch') { g.state = 'aim'; say(g, 'Into the ledger it goes. Cast again, or open the shop [B].', 2.4); }
}
