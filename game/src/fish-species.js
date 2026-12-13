// The lake's ten species: where they live, when they feed, how hard they fight,
// and what the ledger pays per kilogram. Rarity weights are per fishing spot.

export const SPOTS = [
  { id: 'dock',    name: 'Old Dock',    key: '1', hint: 'steady bites, modest fish', depth: 0.30 },
  { id: 'shallows',name: 'Sun Shallows',key: '2', hint: 'fast small fish, dawn & dusk', depth: 0.18 },
  { id: 'reeds',   name: 'Reed Beds',   key: '3', hint: 'pike country, snags bite back', depth: 0.45 },
  { id: 'deep',    name: 'Amber Deep',  key: '4', hint: 'slow, heavy, legendary', depth: 0.72 },
];

// phase: 0 dawn, 1 morning, 2 afternoon, 3 dusk. appetite multiplies bite weight.
export const SPECIES = [
  { id:'minnow', name:'Glass Minnow',   spots:{dock:30,shallows:46,reeds:10,deep:2},  kg:[0.05,0.22], price:14,  fight:0.35, appetite:[1.2,1,0.8,1.2], body:'#cfe3d8', belly:'#f4f8e8', fin:'#8fb8a4', mark:'plain',  blurb:'Bait-shop silver, gone in a blink.' },
  { id:'perch',  name:'Ember Perch',    spots:{dock:26,shallows:24,reeds:22,deep:6},  kg:[0.25,0.9],  price:22,  fight:0.55, appetite:[1.3,1,0.9,1.3], body:'#e88a3c', belly:'#f7d9a0', fin:'#b6532a', mark:'stripes',blurb:'Orange fins, temper to match.' },
  { id:'roach',  name:'Moon Roach',     spots:{dock:20,shallows:18,reeds:14,deep:8},  kg:[0.3,1.1],   price:18,  fight:0.5,  appetite:[1,1.1,1,1.1],   body:'#9db8c9', belly:'#eef4f2', fin:'#d96a5a', mark:'plain',  blurb:'Pale as first light on the water.' },
  { id:'bream',  name:'Copper Bream',   spots:{dock:12,shallows:6,reeds:18,deep:14},  kg:[0.8,2.6],   price:26,  fight:0.8,  appetite:[0.9,1.2,1.1,0.9],body:'#b07a3e', belly:'#e8c98f', fin:'#7c5226', mark:'scales', blurb:'A slow bronze disc that pulls sideways.' },
  { id:'trout',  name:'Speckled Trout', spots:{dock:6,shallows:10,reeds:8,deep:16},   kg:[0.6,2.2],   price:44,  fight:1.15, appetite:[1.5,0.9,0.7,1.5],body:'#7d9b76', belly:'#f2e3c2', fin:'#c46a4a', mark:'spots',  blurb:'Dawn and dusk only, and it knows it.' },
  { id:'pike',   name:'Reed Pike',      spots:{dock:3,shallows:2,reeds:20,deep:8},    kg:[1.4,5.2],   price:38,  fight:1.45, appetite:[1.2,1,0.9,1.3], body:'#5d7d4a', belly:'#dfe6bd', fin:'#3e5a30', mark:'long',   blurb:'A green torpedo with opinions.' },
  { id:'carp',   name:'Amber Carp',     spots:{dock:5,shallows:4,reeds:10,deep:18},   kg:[1.8,6.5],   price:34,  fight:1.3,  appetite:[0.8,1.1,1.2,0.9],body:'#c9932f', belly:'#f0d48a', fin:'#9a6a1e', mark:'scales', blurb:'The lake namesake. Heavy, patient, rich.' },
  { id:'catfish',name:'Mud Catfish',    spots:{dock:2,shallows:0,reeds:6,deep:16},    kg:[2.5,9.0],   price:40,  fight:1.6,  appetite:[0.7,0.8,0.9,1.5],body:'#5a6470', belly:'#aeb8ba', fin:'#39424c', mark:'whiskers',blurb:'Whiskers first, questions later.' },
  { id:'koi',    name:'Lantern Koi',    spots:{dock:1,shallows:3,reeds:2,deep:3},     kg:[0.9,3.0],   price:120, fight:1.0,  appetite:[1.4,0.7,0.7,1.4],body:'#f3ede0', belly:'#ffffff', fin:'#e4572e', mark:'patches',blurb:'Worth more alive in the ledger than anywhere.' },
  { id:'sturgeon',name:'Old Amber Sturgeon', spots:{dock:0,shallows:0,reeds:1,deep:4}, kg:[6,16],    price:95,  fight:2.1,  appetite:[0.8,0.8,0.8,1.2],body:'#6b7f8c', belly:'#cfd8d2', fin:'#46565f', mark:'armour', blurb:'Older than the dock. The day-maker.' },
];

export function rarityLabel(species) {
  const total = Object.values(species.spots).reduce((a, b) => a + b, 0);
  if (total <= 9) return 'LEGENDARY';
  if (total <= 24) return 'RARE';
  if (total <= 55) return 'UNCOMMON';
  return 'COMMON';
}

// Pick the fish that takes the bait: spot table x time-of-day appetite x bait luck.
export function rollSpecies(spotId, phase, baitLuck, rng) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const base = s.spots[spotId] || 0;
    const rareBoost = rarityLabel(s) === 'COMMON' ? 1 : 1 + baitLuck;
    const w = base * s.appetite[phase] * rareBoost;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// Weight skews small; a trophy roll stretches toward the species ceiling.
export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6);
  return lo + (hi - lo) * t;
}

export function fishValue(species, kg) {
  return Math.max(1, Math.round(species.price * kg));
}
