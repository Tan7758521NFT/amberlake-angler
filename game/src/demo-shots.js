// Deterministic showcase states for screenshots (?shot=reel|wait|catch|shop).
// Each is a real moment of the game, pre-played to the interesting second:
// a fish on the line, a bobber about to plunge, a rare catch, the ledger shop.

import { SPECIES } from './fish-species.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function seedLedger(g) {
  const rows = [
    ['trout', 1.84, 81, 'Dawn', 'Sun Shallows'],
    ['perch', 0.72, 16, 'Dawn', 'Old Dock'],
    ['carp', 4.10, 139, 'Morning', 'Amber Deep'],
    ['bream', 1.65, 43, 'Morning', 'Reed Beds'],
    ['pike', 2.90, 110, 'Afternoon', 'Reed Beds'],
    ['roach', 0.88, 16, 'Afternoon', 'Old Dock'],
    ['perch', 0.61, 13, 'Dusk', 'Sun Shallows'],
  ];
  g.log = rows.map(([id, kg, value, phase, spot]) => ({ species: species(id), kg, value, phase, spot }));
  g.catchCount = 7;
  g.earnings = 286;
  g.wallet = 172;
  g.best = g.log[2];
  g.upgrades = { rod: 1, bait: 1, line: 1, luck: 0 };
  g.dayTime = 0.82; // golden dusk
}

export function applyDemoShot(g, name) {
  if (!name) return false;
  g.demo = name;
  seedLedger(g);
  if (name === 'reel') {
    g.state = 'reel';
    g.spotIndex = 3;
    g.tension = 72;
    g.holding = true;
    g.hooked = {
      species: species('carp'), kg: 5.24, value: 178,
      stamina: 38, distance: 44, surge: 0, surgeT: 0.4, mood: 'telegraph',
      x: 0.565, y: 0.685, dir: -1,
    };
    g.message = 'Hold to reel — ease off when it surges!';
    g.messageT = 99;
  } else if (name === 'wait') {
    g.state = 'wait';
    g.spotIndex = 2;
    g.dayTime = 0.10;
    g.bobber = { x: 0.72, y: 0.665 };
    g.waitT = 2;
    g.biteAt = 999;
    g.nibbleAt = -1;
    g.nibbleT = 0.3;
    g.ripples.push({ x: 0.72, y: 0.665, r: 0.028, t: 0.25, life: 1.6 });
    g.ripples.push({ x: 0.72, y: 0.665, r: 0.05, t: 0.7, life: 1.8 });
    g.message = 'A shadow circles the bobber in the Reed Beds…';
    g.messageT = 99;
  } else if (name === 'catch') {
    g.state = 'catch';
    g.spotIndex = 1;
    g.catchCount = 8;
    g.earnings = 406;
    g.lastCatch = { species: species('koi'), kg: 2.35, value: 282, phase: 'Dusk', spot: 'Sun Shallows' };
    g.log.unshift(g.lastCatch);
    g.best = g.lastCatch;
  } else if (name === 'shop') {
    g.state = 'shop';
    g.spotIndex = 0;
  } else {
    g.demo = null;
    return false;
  }
  return true;
}
