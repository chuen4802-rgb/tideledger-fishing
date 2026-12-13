// Gear and the dockside shop. A better rod casts further and forgives tension,
// bait pulls chosen species, a painted bobber widens the strike window.

export const RODS = [
  { id: 'twig', name: 'Hazel Twig Rod', price: 0, cast: 0.72, control: 0.8,
    desc: 'A bent hazel branch and optimism.' },
  { id: 'cane', name: 'Split-Cane Rod', price: 90, cast: 0.88, control: 1.0,
    desc: 'Casts further, steadier in the fight.' },
  { id: 'carbon', name: 'Carbon Ledger Rod', price: 240, cast: 1.05, control: 1.25,
    desc: 'Reaches the deep channel. Forgives a heavy hand.' },
  { id: 'king', name: 'Old King Rod', price: 520, cast: 1.22, control: 1.5,
    desc: 'Built for the sturgeon. Nothing snaps this.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worms', price: 0, power: 1.0, attracts: [],
    desc: 'Free from the dockside soil. Everything nibbles.' },
  { id: 'corn', name: 'Sweet Corn', price: 25, power: 2.2,
    attracts: ['carp', 'bream', 'tench', 'koi'],
    desc: 'Carp, bream, tench and koi cannot leave it alone.' },
  { id: 'minnowbait', name: 'Silver Minnow Lure', price: 45, power: 2.4,
    attracts: ['pike', 'trout', 'perch', 'chub'],
    desc: 'Flashing lure for the hunters: pike, trout, perch.' },
  { id: 'nightpaste', name: 'Night Paste', price: 60, power: 2.6,
    attracts: ['catfish', 'eel', 'smelt', 'sturgeon'],
    desc: 'Smells dreadful. The night shift loves it.' },
  { id: 'goldcrumb', name: 'Golden Crumb', price: 120, power: 3.2,
    attracts: ['ledger', 'koi', 'sturgeon'],
    desc: 'Ground marigold and honey. For fish that keep accounts.' },
];

export const BOBBERS = [
  { id: 'cork', name: 'Plain Cork', price: 0, window: 1.0,
    desc: 'It floats. Mostly upright.' },
  { id: 'painted', name: 'Painted Bobber', price: 55, window: 1.35,
    desc: 'Red-and-white, easy to read: longer strike window.' },
  { id: 'lantern', name: 'Lantern Bobber', price: 140, window: 1.7,
    desc: 'Glows at dusk. Bites announce themselves.' },
];

export const EXTRAS = [
  { id: 'hat', name: 'Fisher\u2019s Hat', price: 70, luck: 0.12,
    desc: 'A proper hat. Fish respect it (+12% trophy size).' },
  { id: 'creel', name: 'Wicker Creel', price: 110, luck: 0.2,
    desc: 'Keeps the catch fresh: +20% sale prices.' },
  { id: 'lantern', name: 'Dock Lantern', price: 85, luck: 0.1,
    desc: 'Night bites come faster under its light.' },
];

export const GEAR_BY_ID = Object.fromEntries(
  [...RODS, ...BAITS, ...BOBBERS, ...EXTRAS].map((g) => [g.id, g]));

export function rodOf(state) { return GEAR_BY_ID[state.gear.rod]; }
export function baitOf(state) { return GEAR_BY_ID[state.gear.bait]; }
export function bobberOf(state) { return GEAR_BY_ID[state.gear.bobber]; }

export function saleMultiplier(state) {
  return state.gear.extras.includes('creel') ? 1.2 : 1.0;
}
export function trophyBoost(state) {
  return state.gear.extras.includes('hat') ? 0.12 : 0;
}
